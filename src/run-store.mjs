import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function createStore(env = process.env) {
  const token = env.BLOB_READ_WRITE_TOKEN
  if (env.VERCEL && !token) throw new Error('Private run storage is unavailable')
  const directory = resolve(env.TRIBUNAL_RUN_DIR || '.runs')

  async function write(path, text, exclusive = false) {
    if (token) {
      const { put, head } = await import('@vercel/blob')
      try {
        await put(path, text, {
          access: 'private', allowOverwrite: !exclusive, addRandomSuffix: false,
          contentType: 'application/json', token
        })
      } catch (error) {
        if (!exclusive) throw error
        // The Blob service prevents overwrites. Verify a collision before proceeding to another slot.
        try { await head(path, { token }) } catch { throw error }
        return false
      }
      return true
    }

    await mkdir(directory, { mode: 0o700, recursive: true })
    if (exclusive) {
      try {
        await writeFile(join(directory, path), text, { mode: 0o600, flag: 'wx' })
      } catch (error) {
        if (error.code === 'EEXIST') return false
        throw error
      }
      return true
    }
    const temporary = join(directory, `.${path}.${randomUUID()}.tmp`)
    await writeFile(temporary, text, { mode: 0o600, flag: 'wx' })
    try {
      await rename(temporary, join(directory, path))
    } catch (error) {
      await unlink(temporary).catch(() => {})
      throw error
    }
    return true
  }

  async function read(path) {
    if (token) {
      const { get } = await import('@vercel/blob')
      const response = await get(path, { access: 'private', token, useCache: false })
      return response?.stream ? new Response(response.stream).json() : null
    }
    try {
      return JSON.parse(await readFile(join(directory, path), 'utf8'))
    } catch (error) {
      if (error.code === 'ENOENT') return null
      throw error
    }
  }

  function filename(id) {
    if (typeof id !== 'string' || !uuid.test(id)) throw new Error('Invalid run ID')
    return `${id}.json`
  }

  async function save(record) {
    await write(filename(record.id), JSON.stringify(record))
  }

  async function publish(record) {
    if (!['single', 'multi'].includes(record.mode)) throw new Error('Invalid run mode')
    await write(`latest-${record.mode}.json`, JSON.stringify({ id: record.id }))
  }

  async function replay(mode, id) {
    if (!['single', 'multi'].includes(mode)) return null
    const savedId = id ?? (await read(`latest-${mode}.json`))?.id
    if (!savedId || !uuid.test(savedId)) return null
    const record = await read(filename(savedId))
    if (record?.source !== 'live' || record?.status !== 'completed' || !record.result?.ok
        || record.mode !== mode || record.caseId !== 'TRB-JS-001') return null
    return record
  }

  async function claim(day, cap) {
    for (let slot = 0; slot < cap; slot++) {
      if (await write(`quota-${day}-${slot}.json`, '{}', true)) return true
    }
    return false
  }

  return { save, publish, replay, claim }
}
