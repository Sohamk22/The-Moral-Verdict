import { mkdir, rename, unlink, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

export function createStore(env = process.env) {
  const token = env.BLOB_READ_WRITE_TOKEN
  if (env.VERCEL && !token) throw new Error('Private run storage is unavailable')
  const directory = resolve(env.TRIBUNAL_RUN_DIR || '.runs')

  async function save(record) {
    if (typeof record.id !== 'string' || !uuid.test(record.id)) throw new Error('Invalid run ID')
    const filename = `${record.id}.json`
    const text = JSON.stringify(record)
    if (token) {
      const { put } = await import('@vercel/blob')
      await put(`runs/${filename}`, text, {
        access: 'private',
        allowOverwrite: true,
        addRandomSuffix: false,
        contentType: 'application/json',
        token
      })
      return
    }

    await mkdir(directory, { mode: 0o700, recursive: true })
    const temporary = join(directory, `.${filename}.${randomUUID()}.tmp`)
    await writeFile(temporary, text, { mode: 0o600, flag: 'wx' })
    try {
      await rename(temporary, join(directory, filename))
    } catch (error) {
      await unlink(temporary).catch(() => {})
      throw error
    }
  }

  return { save }
}
