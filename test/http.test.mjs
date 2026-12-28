import assert from 'node:assert/strict'
import test from 'node:test'
import { Readable } from 'node:stream'
import { CASE } from '../public/case.mjs'
import { handleRun } from '../src/http.mjs'

const fixtureKey = 'sk-or-v1-' + 'fixture'.repeat(8)
function request(body, { method = 'POST', headers = { 'content-type': 'application/json' } } = {}) {
  return Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), { method, headers })
}
async function invoke(req, fetchImpl, env = {OPENROUTER_API_KEY: fixtureKey, VERCEL: '1', TRIBUNAL_RUN_TOKEN: 'obsolete'}) {
  const records = []
  const res = {
    headers: {},
    setHeader(name, value) { this.headers[name.toLowerCase()] = value },
    writeHead(status, headers = {}) {
      this.statusCode = status
      for (const [key, value] of Object.entries(headers)) this.setHeader(key, value)
      return this
    },
    end(body) { this.body = body }
  }
  await handleRun(req, res, { fetchImpl, env, store: {save: async record => records.push(record)} })
  return { status: res.statusCode, body: JSON.parse(res.body), raw: res.body, records }
}
test('validates the case, stores completed runs and fails safely using a mocked OpenRouter response', async () => {
  const noFetch = () => { throw new Error('HTTP input should be rejected prior to model calls') }
  const altered = { ...CASE, title: 'A tampered case' }
  assert.equal((await invoke(request({ charge: altered }), noFetch)).status, 400)
  assert.equal((await invoke(request({ charge: CASE }, { method: 'DELETE' }), noFetch)).status, 405)
  assert.equal((await invoke(request({ charge: CASE }), noFetch, {})).status, 503)
  
  const calls = []
  const reason = { text: 'The record identifies who held military power.', factIds: ['F01'] }
  const common = { objection: 'The risk remained uncertain.', response: 'A separate account of uncertainty is warranted.', doubt: 'The degree of control could change the analysis.' }
  const result = await invoke(request({ charge: CASE }), async (endpoint, options) => {
    assert.equal(endpoint, 'https://openrouter.ai/api/v1/chat/completions')
    assert.equal(new Headers(options.headers).get('authorization'), `Bearer ${fixtureKey}`)
    const data = JSON.parse(options.body)
    assert.equal(data.response_format.json_schema.strict, true)
    assert.equal(data.provider.require_parameters, true)
    const isJudge = Object.hasOwn(data.response_format.json_schema.schema.properties, 'verdict')
    calls.push(isJudge ? 'judge' : 'advocate')
    const value = isJudge
      ? { ...common, verdict: 'JUSTIFIED', principle: 'Prevention of serious harm.', reasons: [reason, reason] }
      : { ...common, position: 'The act was justified under the circumstances.', points: [reason, reason, reason], closing: 'The decision stays with the judges.' }
    return Response.json({
      model: 'fixture/model',
      choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(value) } }],
      usage: { prompt_tokens: 21, completion_tokens: 13, cost: 0.001 }
    })
  })
  assert.equal(result.status, 200)
  assert.equal(result.body.judges.length, 3)
  assert.deepEqual(calls, ['advocate','advocate','advocate','advocate','judge','judge','judge'])
  assert.ok(!result.raw.includes(fixtureKey))
  const failed = await invoke(request({ charge: CASE }), async () => Response.json({ error: { message: fixtureKey } }, { status: 401 }))
  assert.equal(failed.status, 502)
  assert.equal(failed.body.judges, undefined)
  assert.ok(!failed.raw.includes(fixtureKey))
  assert.equal(result.records.length, 2)
  assert.equal(result.records[0].id, result.records[1].id)
  assert.ok(!JSON.stringify(result.records).includes(fixtureKey))
})

test('public starts stop at the daily quota before any paid request', async () => {
  for (const mode of ['single', 'multi']) {
    const response = {
      writeHead(status) { this.status = status },
      end(data) { this.body = JSON.parse(data) }
    }
    let cap
    await handleRun(request({ charge: CASE, mode }), response, {
      env: { VERCEL: '1', OPENROUTER_API_KEY: fixtureKey },
      store: { claim: async (day, limit) => { cap = limit; return false } }
    })
    assert.equal(cap, 8)
    assert.equal(response.status, 429)
    assert.equal(response.body.stage, 'daily_limit')
  }
})
