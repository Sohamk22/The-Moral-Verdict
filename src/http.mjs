import { randomUUID, timingSafeEqual } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { CASE } from '../public/case.mjs'
import { PROFILES } from './profiles.mjs'
import { runPanel } from './engine.mjs'
import { createProvider } from './provider.mjs'
import { createStore } from './run-store.mjs'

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

export async function handleRun(req, res, { env = process.env, fetchImpl = globalThis.fetch, store } = {}) {
  const send = (status, body, headers = {}) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
    res.end(JSON.stringify(body))
  }

  if (req.method !== 'POST') return send(405, { ok: false, stage: 'request' }, { Allow: 'POST' })
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return send(415, { ok: false, stage: 'request' })
  }

  try {
    const body = await readBody(req)
    if (!body || body.length > limit) return send(413, { ok: false, stage: 'request' })
    if (!isDeepStrictEqual(JSON.parse(body), { charge: CASE })) return send(400, { ok: false, stage: 'charge' })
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

  const record = { id: randomUUID(), caseId: CASE.id, startedAt: new Date().toISOString() }
  try {
    store ??= createStore(env)
    await store.save({ ...record, status: 'running' })
  } catch {
    return send(503, { ok: false, stage: 'storage' })
  }

  const signal = AbortSignal.timeout(90_000)
  const provider = createProvider(env.OPENROUTER_API_KEY, fetchImpl)
  let result
  try {
    result = await runPanel({
      charge: CASE,
      profiles: PROFILES,
      advocateModel: env.ADVOCATE_MODEL || 'openai/gpt-4.1-mini',
      judgeModel: env.JUDGE_MODEL || 'openai/gpt-4.1-mini',
      complete: request => provider({ ...request, signal })
    })
  } catch {
    result = { ok: false, stage: 'execution' }
  }

  try {
    await store.save({
      ...record,
      finishedAt: new Date().toISOString(),
      status: result.ok ? 'completed' : 'failed',
      result
    })
  } catch {
    return send(503, { id: record.id, ok: false, stage: 'storage', budget: result.budget })
  }
  return send(result.ok ? 200 : 502, { id: record.id, ...result })
}
