import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {resolve,sep,extname} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=resolve('apps/site/out')
const types={'.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.css':'text/css','.js':'text/javascript','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain'}
const headers=JSON.parse(await readFile('vercel.json','utf8')).headers[1].headers
createServer(async(req,res)=>{
 try{
  const route=new URL(req.url,'http://localhost').pathname
  if(process.argv.includes('--dev')&&['/','/docs','/docs/'].includes(route)){
   await import(pathToFileURL(resolve('apps/site/build.mjs'))+'?t='+Date.now())
  }
  const file=resolve(root,'.'+route.replace(/^\/docs$/,'/docs/').replace(/\/$/,'/index.html'))
  if(!file.startsWith(root+sep)) throw Error()
  const body=await readFile(file)
  for(const {key,value} of headers)res.setHeader(key,value)
  res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream')
  res.end(body)
 }catch{res.writeHead(404).end('Page not found')}
}).listen(Number(process.env.PORT||3000),'0.0.0.0')
