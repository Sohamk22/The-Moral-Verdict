const endpoint = 'https://openrouter.ai/api/v1/chat/completions'
const text = { type: 'string' }

function object(properties) {
  return { type: 'object', properties, required: Object.keys(properties), additionalProperties: false }
}

const claim = object({ text, factIds: { type: 'array', items: text } })
const claims = { type: 'array', items: claim }
const common = { objection: text, response: text, doubt: text }
const schemas = {
  advocate: object({ position: text, points: claims, closing: text, ...common }),
  judge: object({ verdict: { type: 'string', enum: ['JUSTIFIED', 'NOT JUSTIFIED'] }, principle: text, reasons: claims, ...common })
}

export function createProvider(key, fetchImpl = globalThis.fetch) {
  return async ({ model, messages, stage, signal }) => {
    const schema = schemas[stage]
    if (!schema) throw new Error('Unsupported stage')

    const body = JSON.stringify({
      model,
      messages,
      max_tokens: 1200,
      provider: {
        require_parameters: true,
        allow_fallbacks: false,
        max_price: { prompt: 2, completion: 8, request: 0 }
      },
      response_format: { type: 'json_schema', json_schema: { name: stage, strict: true, schema } }
    })
    if (Buffer.byteLength(body) > 24576) throw new Error('Request exceeds the prompt budget')

    const timeout = AbortSignal.timeout(45_000)
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      redirect: 'error',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout
    })
    if (!response.ok) throw new Error('Model request failed')

    const data = await response.json()
    const choice = data.choices?.[0]
    let value = null
    if (choice?.finish_reason === 'stop' && !choice.message?.refusal && typeof choice.message?.content === 'string') {
      try {
        value = JSON.parse(choice.message.content)
      } catch {
        // Preserve usage for a response rejected by local validation.
      }
    }

    return {
      value,
      model: typeof data.model === 'string' ? data.model : null,
      promptTokens: data.usage?.prompt_tokens ?? null,
      completionTokens: data.usage?.completion_tokens ?? null,
      costUsd: data.usage?.cost ?? null
    }
  }
}
