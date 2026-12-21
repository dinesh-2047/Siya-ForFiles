import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
const root = resolve('apps/web/out')
createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
    if (!file.startsWith(root + '/')) throw Error()
    const body = await readFile(file)
    res.setHeader(
      'Content-Type',
      {
        html: 'text/html',
        mjs: 'text/javascript',
        js: 'text/javascript',
        css: 'text/css',
        svg: 'image/svg+xml',
        png: 'image/png',
        woff2: 'font/woff2',
        webmanifest: 'application/manifest+json',
        wasm: 'application/wasm',
      }[file.split('.').pop()] || 'application/octet-stream',
    )
    res.end(body)
  } catch {
    res.writeHead(404).end()
  }
}).listen(+(process.env.PORT || 3000), '0.0.0.0')
