import { CASE } from '../public/case.mjs'
import { HearingError, MAX_COMPLETION_TOKENS, MAX_REQUEST_BYTES, PRICE_CEILINGS } from './budget.mjs'

const endpoint = 'https://openrouter.ai/api/v1/chat/completions'
const text = { type: 'string' }

function object(properties) {
  return { type: 'object', properties, required: Object.keys(properties), additionalProperties: false }
}

const factId = { type: 'string', enum: CASE.facts.map(fact => fact.id) }
const claim = object({ text, factIds: { type: 'array', items: factId } })
const claims = { type: 'array', items: claim }
const common = { objection: text, response: text, doubt: text }
const schemas = {
  advocate: object({ position: text, points: claims, closing: text, ...common }),
  judge: object({ verdict: { type: 'string', enum: ['JUSTIFIED', 'NOT JUSTIFIED'] }, principle: text, reasons: claims, ...common })
}

export function createProvider(key, fetchImpl = globalThis.fetch, budget) {
  return async ({ model, messages, stage, signal, roleId }) => {
    const schema = schemas[stage]
    if (!schema) throw new Error('Unsupported stage')

    const body = JSON.stringify({
      model,
      messages,
      max_tokens: MAX_COMPLETION_TOKENS,
      provider: {
        require_parameters: true,
        allow_fallbacks: false,
        max_price: PRICE_CEILINGS
      },
      response_format: { type: 'json_schema', json_schema: { name: stage, strict: true, schema } }
    })
    const bytes = Buffer.byteLength(body)
    if (bytes > MAX_REQUEST_BYTES) throw new HearingError('budget')
    const ceiling = (bytes * PRICE_CEILINGS.prompt + MAX_COMPLETION_TOKENS * PRICE_CEILINGS.completion) / 1_000_000
    const attempt = async () => {
      const finish = budget?.reserve(ceiling)
      const timeout = AbortSignal.timeout(38_000)
      let result
      try {
        const response = await fetchImpl(endpoint, {
          method: 'POST', redirect: 'error',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
          body,
          signal: signal ? AbortSignal.any([signal, timeout]) : timeout
        })
        if (!response.ok) {
          if (response.status === 402) throw new HearingError('credits')
          if ([401, 403].includes(response.status)) throw new HearingError('credentials')
          if (response.status === 429) throw new HearingError('rate_limit', true)
          throw new HearingError('provider', response.status >= 500)
        }
        const data = await response.json()
        const choice = data.choices?.[0]
        let value = null
        if (choice?.finish_reason === 'stop' && !choice.message?.refusal && typeof choice.message?.content === 'string') {
          try { value = JSON.parse(choice.message.content) } catch { /* Invalid structured output stays null. */ }
        }
        const number = value => Number.isFinite(value) && value >= 0 ? value : null
        result = {
          value, model: typeof data.model === 'string' ? data.model : null,
          promptTokens: number(data.usage?.prompt_tokens),
          completionTokens: number(data.usage?.completion_tokens),
          costUsd: number(data.usage?.cost)
        }
      } catch (error) {
        const failure = error instanceof HearingError ? error
          : new HearingError(timeout.aborted || signal?.aborted ? 'timeout' : 'provider', !signal?.aborted)
        finish?.({ roleId, requestedModel: model, status: failure.code, costUsd: null })
        throw failure
      }
      const { value, ...usage } = result
      finish?.({ roleId, requestedModel: model, ...usage, status: value ? 'received' : 'invalid_output' })
      return result
    }
    try {
      return await attempt()
    } catch (error) {
      if (budget?.retry(error)) return attempt()
      throw error
    }
  }
}
