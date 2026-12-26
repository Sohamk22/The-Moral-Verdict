import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { handleRun } from './src/http.mjs'

const port = Number(process.env.PORT || 3000)
const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/courtroom.css', ['courtroom.css', 'text/css']],
  ['/app.mjs', ['app.mjs', 'text/javascript']],
  ['/case.mjs', ['case.mjs', 'text/javascript']],
  ['/hearing-stream.mjs', ['hearing-stream.mjs', 'text/javascript']],
  ['/hearing-status.mjs', ['hearing-status.mjs', 'text/javascript']],
  ['/entrance.mjs', ['entrance.mjs', 'text/javascript']],
  ...['hall', 'doorLeft', 'doorRight'].map(name => [`/courtroom/${name}.jpg`, [`courtroom/${name}.jpg`, 'image/jpeg']]),
  ...['jon', 'tyrion', 'daenerys', 'greyworm', 'kant', 'mill', 'arendt'].map(name => [`/courtroom/${name}.webp`, [`courtroom/${name}.webp`, 'image/webp']])
])

export function createTribunalServer(options) {
  return createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')

  if (path === '/api/run') return handleRun(req, res, options)
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.writeHead(405, { Allow: 'GET, HEAD' }).end()
  }
  const file = files.get(path)
  if (!file) return res.writeHead(404).end('Not found')

  try {
    const [name, mime] = file
    const content = await readFile(new URL(`./public/${name}`, import.meta.url))
    res.writeHead(200, { 'Content-Type': `${mime}; charset=utf-8`, 'Content-Length': content.length })
    res.end(req.method === 'HEAD' ? undefined : content)
  } catch {
    res.writeHead(500).end('Unable to read this asset')
  }
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  createTribunalServer().listen(port, '127.0.0.1', () => {
    console.log(`The Moral Verdict at http://127.0.0.1:${port}`)
  })
}
