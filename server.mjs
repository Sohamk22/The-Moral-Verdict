import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { handleRun } from './src/http.mjs'

const port = Number(process.env.PORT || 3000)
const files = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.mjs', ['app.mjs', 'text/javascript']],
  ['/case.mjs', ['case.mjs', 'text/javascript']],
  ['/evidence.mjs', ['evidence.mjs', 'text/javascript']]
])

createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  res.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')

  if (path === '/api/run') return handleRun(req, res)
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
}).listen(port, '127.0.0.1', () => {
  console.log(`Tribunal AI at http://127.0.0.1:${port}`)
})
