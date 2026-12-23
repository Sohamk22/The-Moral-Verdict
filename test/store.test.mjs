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
