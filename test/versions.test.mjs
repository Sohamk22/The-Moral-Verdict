import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import test from 'node:test'
import { CASE } from '../public/case.mjs'
import { handleRun } from '../src/http.mjs'
import { modelPlan } from '../src/models.mjs'
import { streamHearing } from '../public/hearing-stream.mjs'

const env = { OPENROUTER_API_KEY: 'test-placeholder' }
const point = { text: 'The record establishes military authority.', factIds: ['F01'] }
const common = { objection: 'Alternative reading.', response: 'A reasoned response.', doubt: 'Hypothetical: an alternative could change the outcome.' }
const brief = { ...common, position: 'The killing was justified given the danger.', points: [point, point, point], closing: 'That is the defense.' }
const ruling = { ...common, verdict: 'NOT JUSTIFIED', principle: 'Public authority.', reasons: [point, point] }

async function invoke(mode, fetchImpl, options = {}) {
  const request = Object.assign(Readable.from([JSON.stringify({ charge: CASE, mode })]), {
    method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/x-ndjson' }
  })
  const events = []
  const saved = []
  const response = {
    writeHead(status) { this.status = status },
    write(data) { events.push(JSON.parse(data)) },
    end(data) { if (data) this.json = JSON.parse(data) }
  }
  await handleRun(request, response, { env, fetchImpl, store: { async save(record) { saved.push(record) } }, ...options })
  return { events, saved, response, result: events.at(-1)?.result }
}

function providerFixture(call, fetched) {
  const judge = 'verdict' in call.response_format.json_schema.schema.properties
  fetched.push({ model: call.model, messages: call.messages, judge })
  const value = judge ? ruling : brief
  return Response.json({
    model: call.model, usage: { cost: 0.0005, prompt_tokens: 100, completion_tokens: 80 },
    choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(value) } }]
  })
}

test('both versions send identical prompts and evidence, differing only in the verified model roster', async () => {
  const captured = {}
  for (const mode of ['single', 'multi']) {
    captured[mode] = []
    const { result, events, saved } = await invoke(mode, async (_url, options) =>
      providerFixture(JSON.parse(options.body), captured[mode]))
    assert.ok(result.ok)
    assert.equal(new Set(result.budget.calls.map(call => call.model)).size, mode === 'single' ? 1 : 7)
    assert.equal(result.budget.attempts.length, 7)
    assert.equal(result.advocates.length, 4)
    assert.equal(result.judges.length, 3)
    assert.equal(events.filter(event => event.brief).length, 4)
    assert.ok(!events.slice(0, -1).some(event => JSON.stringify(event).includes('NOT JUSTIFIED')))
    assert.equal(saved.at(-1).source, 'mock')
    assert.equal(saved.at(-1).status, 'completed')
    const stages = events.filter(event => event.type === 'stage').map(event => event.stage)
    assert.deepEqual(stages, ['advocate', 'judge'])
  }
  assert.deepEqual(captured.single.map(({ messages }) => messages), captured.multi.map(({ messages }) => messages))
  assert.throws(() => modelPlan('multi', { TRIBUNAL_MODELS: Array(7).fill('openai/gpt-4.1-mini').join(',') }))
})

test('credits, transient retries and duplicate reported models fail closed or recover within limits', async () => {
  let calls = 0
  const failed = await invoke('single', async () => { calls++; return new Response(null, { status: 402 }) })
  assert.equal(calls, 4)
  assert.equal(failed.result.judges, undefined)
  assert.ok(failed.result.budget.calls.every(call => call.issue === 'credits'))

  const fetched = []
  calls = 0
  const recovered = await invoke('single', async (_url, options) => {
    if (++calls === 1) return new Response(null, { status: 429 })
    return providerFixture(JSON.parse(options.body), fetched)
  })
  assert.ok(recovered.result.ok)
  assert.equal(calls, 8)
  assert.equal(recovered.result.budget.attempts.filter(call => call.status === 'rate_limit').length, 1)

  const duplicate = await invoke('multi', async (_url, options) =>
    providerFixture({ ...JSON.parse(options.body), model: 'fixture/duplicate' }, []))
  assert.equal(duplicate.result.stage, 'models')
  assert.equal(duplicate.result.judges, undefined)
})

test('stream transport joins split chunks and preserves explicit HTTP failures', async () => {
  const events = []
  const chunks = ['{"type":"stage",', '"stage":"advocate"}\n{"type":"result","result":{"ok":true}}\n']
  const body = new ReadableStream({ start(controller) {
    for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk))
    controller.close()
  } })
  const result = await streamHearing({ mode: 'single', charge: CASE, onEvent: event => events.push(event),
    fetchImpl: async () => new Response(body, { headers: { 'content-type': 'application/x-ndjson; charset=utf-8' } }) })
  assert.deepEqual(result, { ok: true })
  assert.deepEqual(events, [{ type: 'stage', stage: 'advocate' }])
  assert.deepEqual(await streamHearing({ mode: 'single', charge: CASE, onEvent: () => {},
    fetchImpl: async () => Response.json({ ok: false, stage: 'configuration' }, { status: 503 }) }),
  { ok: false, stage: 'configuration' })
})

test('a recorded hearing is served without a key or model calls', async () => {
  const response = {
    writeHead(status) { this.status = status },
    end(text) { this.body = JSON.parse(text) }
  }
  const record = {
    id: '1c175dfc-23d3-4526-91ac-728353742d7b',
    mode: 'multi', finishedAt: '2026-12-24T09:00:00.000Z', result: { ok: true, advocates: [], judges: [] }
  }
  await handleRun({ method: 'GET', url: '/api/run?mode=multi' }, response, {
    env: {},
    fetchImpl() { assert.fail('Replay must not invoke the provider') },
    store: { async replay(mode) { assert.equal(mode, 'multi'); return record } }
  })
  assert.equal(response.status, 200)
  assert.equal(response.body.recordedAt, record.finishedAt)
  assert.equal(response.body.id, record.id)
})
