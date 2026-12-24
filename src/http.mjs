import { randomUUID, timingSafeEqual } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { CASE } from '../public/case.mjs'
import { PROFILES } from './profiles.mjs'
import { runPanel } from './engine.mjs'
import { createProvider } from './provider.mjs'
import { createStore } from './run-store.mjs'
import { modelPlan } from './models.mjs'
import { createBudget, hearingLimits } from './budget.mjs'

const limit = 16 * 1024

async function readBody(req) {
  if (req.body !== undefined) {
    return Buffer.isBuffer(req.body) || typeof req.body === 'string'
      ? Buffer.from(req.body)
      : Buffer.from(JSON.stringify(req.body))
  }

  const chunks = []
  let size = 0
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    const buffer = Buffer.from(chunk)
    size += buffer.length
    if (size > limit) {
      req.resume()
      return null
    }
    chunks.push(buffer)
  }
  return Buffer.concat(chunks)
}

function matchesToken(expected, supplied) {
  if (typeof supplied !== 'string') return false
  const expectedBytes = Buffer.from(expected)
  const suppliedBytes = Buffer.from(supplied)
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes)
}

const modes = ['single', 'multi']
const deadlineMs = 90_000

export async function handleRun(req, res, { env = process.env, fetchImpl, store } = {}) {
  const send = (status, body, headers = {}) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
    res.end(JSON.stringify(body))
  }

  if (req.method === 'GET') {
    const query = new URL(req.url || '/', 'http://localhost').searchParams
    if (!modes.includes(query.get('mode'))) return send(400, { ok: false, stage: 'request' })
    try {
      store ??= createStore(env)
      const record = await store.replay(query.get('mode'), query.get('id') ?? undefined)
      if (!record) return send(404, { ok: false, stage: 'no_replay' })
      return send(200, { ...record.result, id: record.id, mode: record.mode, recordedAt: record.finishedAt })
    } catch {
      return send(503, { ok: false, stage: 'storage' })
    }
  }
  if (req.method !== 'POST') return send(405, { ok: false, stage: 'request' }, { Allow: 'GET, POST' })
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return send(415, { ok: false, stage: 'request' })
  }

  let mode
  try {
    const body = await readBody(req)
    if (!body || body.length > limit) return send(413, { ok: false, stage: 'request' })
    const data = JSON.parse(body)
    mode = data.mode ?? 'single'
    if (!modes.includes(mode) || !isDeepStrictEqual(data, data.mode === undefined ? { charge: CASE } : { charge: CASE, mode })) {
      return send(400, { ok: false, stage: 'charge' })
    }
  } catch {
    return send(400, { ok: false, stage: 'charge' })
  }

  const token = env.TRIBUNAL_RUN_TOKEN
  if (!env.OPENROUTER_API_KEY || (env.VERCEL && !token)) {
    return send(503, { ok: false, stage: 'configuration' })
  }
  if (token && !matchesToken(token, req.headers['x-tribunal-token'])) {
    return send(403, { ok: false, stage: 'access' })
  }

  let models, limits
  try {
    models = modelPlan(mode, env)
    limits = hearingLimits(env)
  } catch {
    return send(503, { ok: false, stage: 'configuration' })
  }

  const record = {
    id: randomUUID(), caseId: CASE.id, mode,
    source: fetchImpl ? 'mock' : 'live', startedAt: new Date().toISOString()
  }
  try {
    store ??= createStore(env)
    if (record.source === 'live' && !await store.claim(record.startedAt.slice(0, 10), limits.dailyRuns)) {
      return send(429, { ok: false, stage: 'daily_limit' })
    }
    await store.save({ ...record, status: 'running' })
  } catch {
    return send(503, { ok: false, stage: 'storage' })
  }

  const streaming = req.headers.accept?.includes('application/x-ndjson') && typeof res.write === 'function'
  if (streaming) {
    res.writeHead(200, {
      'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no'
    })
    res.flushHeaders?.()
  }
  const emit = event => {
    if (streaming && !res.destroyed && !res.writableEnded) res.write(JSON.stringify(event) + '\n')
  }
  emit({ type: 'start', id: record.id, mode, models, source: record.source })
  const signal = AbortSignal.timeout(deadlineMs)
  const budget = createBudget(limits.dollars, signal, emit)
  const provider = createProvider(env.OPENROUTER_API_KEY, fetchImpl, budget)
  let result
  try {
    result = await runPanel({
      charge: CASE, profiles: PROFILES, models, strictModels: true, onEvent: emit,
      complete: request => provider({ ...request, signal })
    })
  } catch {
    result = { ok: false, stage: 'execution' }
  }

  const finishedAt = new Date().toISOString()
  const response = {
    id: record.id, mode, source: record.source, ...result,
    budget: { ...result.budget, ...budget.snapshot() }
  }
  try {
    const completed = { ...record, finishedAt, status: result.ok ? 'completed' : 'failed', result: response }
    await store.save(completed)
    if (result.ok && record.source === 'live') {
      try { await store.publish(completed) } catch { response.replayIndexUnavailable = true }
    }
  } catch {
    const failed = { id: record.id, mode, ok: false, stage: 'storage', budget: response.budget }
    if (!streaming) return send(503, failed)
    emit({ type: 'result', result: failed })
    return res.end()
  }
  if (!streaming) return send(result.ok ? 200 : 502, response)
  emit({ type: 'result', result: response })
  return res.end()
}
