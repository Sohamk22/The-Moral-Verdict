import assert from 'node:assert/strict'
import test from 'node:test'
import { CASE } from '../public/case.mjs'
import { createProvider } from '../src/provider.mjs'

const messages = [{ role: 'user', content: 'Transport fixture only.' }]
const fakeKey = 'fixture-key-not-valid-for-live-use'
const args = { model: 'fixture/model', messages, stage: 'judge' }

test('sends bounded strict JSON requests to OpenRouter and reads actual usage', async () => {
  const complete = createProvider(fakeKey, async (endpoint, options) => {
    assert.equal(endpoint, 'https://openrouter.ai/api/v1/chat/completions')
    assert.equal(options.redirect, 'error')
    assert.equal(new Headers(options.headers).get('authorization'), `Bearer ${fakeKey}`)
    const body = JSON.parse(options.body)
    assert.equal(body.max_tokens, 1200)
    assert.equal(body.provider.require_parameters, true)
    assert.equal(body.provider.allow_fallbacks, false)
    assert.equal(body.response_format.json_schema.strict, true)
    assert.equal(body.response_format.json_schema.schema.additionalProperties, false)
    const reason = body.response_format.json_schema.schema.properties.reasons.items
    assert.deepEqual(reason.properties.factIds.items.enum, CASE.facts.map(fact => fact.id))
    assert.equal(body.tools, undefined)
    return Response.json({
      model: 'fixture/actual',
      choices: [{ finish_reason: 'stop', message: { content: '{"verdict":"JUSTIFIED"}' } }],
      usage: { prompt_tokens: 9, completion_tokens: 4, cost: 0.002 }
    })
  })
  assert.deepEqual(await complete(args), {
    value: { verdict: 'JUSTIFIED' }, model: 'fixture/actual', promptTokens: 9, completionTokens: 4, costUsd: 0.002
  })
})

test('unavailable usage stays unknown and malformed output returns no parsed value', async () => {
  const complete = createProvider(fakeKey, async () => Response.json({
    choices: [{ finish_reason: 'stop', message: { content: 'invalid JSON' } }]
  }))
  assert.deepEqual(await complete(args), {
    value: null, model: null, promptTokens: null, completionTokens: null, costUsd: null
  })
})
