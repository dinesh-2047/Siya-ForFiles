import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { relative, join, sep } from 'node:path'
const root = 'apps/web/out'
const files = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => '/' + relative(root, join(f.parentPath, f.name)).split(sep).join('/'))
  .filter((f) => !f.endsWith('.map') && !f.endsWith('tar.gz') && !f.endsWith('sw.js'))
const hash = createHash('sha256')
for (const f of files) hash.update(f).update(readFileSync(root + f))
writeFileSync(
  root + '/sw.js',
  `
const name='siya-'+ '${hash.digest('hex').slice(0, 16)}'
self.oninstall=e=>e.waitUntil(caches.open(name).then(c=>c.addAll(${JSON.stringify(files)}).then(()=>c.add('/runtime/english.tar.gz').catch(()=>{}))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('siya-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 const url=new URL(e.request.url)
 if(url.origin===location.origin && e.request.method==='GET') e.respondWith(caches.open(name).then(async c=>(await c.match(url.pathname==='/'?'/index.html':url.pathname))||fetch(e.request)))
}`,
)
