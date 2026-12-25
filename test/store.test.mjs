import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createStore } from '../src/run-store.mjs'

test('keeps a durable terminal record across store instances', async () => {
  const TRIBUNAL_RUN_DIR = await mkdtemp(join(tmpdir(), 'tribunal-test-'))
  try {
    const id = randomUUID()
    await createStore({TRIBUNAL_RUN_DIR}).save({ id, status: 'running' })
    await createStore({TRIBUNAL_RUN_DIR}).save({ id, status: 'failed' })
    assert.deepEqual(await readdir(TRIBUNAL_RUN_DIR), [`${id}.json`])
    assert.deepEqual(JSON.parse(await readFile(join(TRIBUNAL_RUN_DIR, `${id}.json`), 'utf8')), { id, status: 'failed' })
  } finally {
    await rm(TRIBUNAL_RUN_DIR, { recursive: true, force: true })
  }
})

test('enforces quota across store instances and only reads completed live replays', async () => {
  const TRIBUNAL_RUN_DIR = await mkdtemp(join(tmpdir(), 'tribunal-replay-test-'))
  try {
    const store = createStore({ TRIBUNAL_RUN_DIR })
    const ids = await Promise.all(Array.from({ length: 5 }, () =>
      createStore({ TRIBUNAL_RUN_DIR }).claim('2026-12-24', 2)))
    assert.equal(ids.filter(Boolean).length, 2)

    const record = { id: randomUUID(), mode: 'single', caseId: 'TRB-JS-001', status: 'completed', result: { ok: true } }
    await store.save({ ...record, source: 'mock' })
    assert.equal(await store.replay('single', record.id), null)
    await store.save({ ...record, source: 'live', status: 'failed' })
    assert.equal(await store.replay('single', record.id), null)
    const genuineFixture = { ...record, source: 'live' }
    await store.save(genuineFixture)
    await store.publish(genuineFixture)
    assert.deepEqual(await store.replay('single'), genuineFixture)
    assert.equal(await store.replay('multi', record.id), null)
  } finally {
    await rm(TRIBUNAL_RUN_DIR, { recursive: true, force: true })
  }
})

test('prefers production workload identity, with local disk as the development default', async () => {
  const { blobOptions } = await import('../src/blob-config.mjs')
  assert.deepEqual(blobOptions({ VERCEL: '1', BLOB_STORE_ID: 'store_fixture', BLOB_READ_WRITE_TOKEN: 'fixture' }), { storeId: 'store_fixture' })
  assert.deepEqual(blobOptions({ BLOB_READ_WRITE_TOKEN: 'fixture' }), { token: 'fixture' })
  assert.equal(blobOptions({}), null)
  assert.throws(() => blobOptions({ VERCEL: '1' }), /Private run storage is unavailable/)
})
