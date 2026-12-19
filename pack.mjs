import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {faces} from './www/cards.mjs'
const dir='www/'
const read=file=>fs.readFileSync(dir+file,'utf8')
const voices=Object.fromEntries(fs.readdirSync(dir+'sounds').map(file=>[file.slice(0,-4),'data:audio/wav;base64,'+fs.readFileSync(dir+'sounds/'+file).toString('base64')]))
const modules=['game.mjs','cards.mjs','audio.mjs','app.mjs']
const files=['index.html','style.css',...faces.map(f=>f.slice(2)),...modules,'manifest.webmanifest','icon-192.png','icon-512.png',...Object.keys(voices).map(s=>'sounds/'+s+'.wav')]
const hash=createHash('sha256')
for(const f of files)hash.update(f).update(fs.readFileSync(dir+f))
const cache='matgo-'+hash.digest('hex').slice(0,14)
fs.writeFileSync(dir+'sw.js',`const cache='${cache}'
const files=${JSON.stringify(['./',...files])}
self.addEventListener('install',event=>event.waitUntil(
  caches.open(cache).then(store=>store.addAll(files.map(url=>new Request(url,{cache:'reload'}))))
))
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('matgo-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())
))
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return
  event.respondWith(caches.open(cache).then(async store=>{
    const cached=await store.match(req,{ignoreSearch:true})
    if(!cached)return fetch(req)
    const range=req.headers.get('Range')?.match(/^bytes=(\\d+)-(\\d*)$/)
    if(!range)return cached
    const buf=await cached.arrayBuffer(),start=+range[1],end=range[2]?Math.min(+range[2],buf.byteLength-1):buf.byteLength-1
    if(start>end)return new Response(null,{status:416})
    return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':cached.headers.get('Content-Type'),'Content-Range':'bytes '+start+'-'+end+'/'+buf.byteLength,'Content-Length':end-start+1}})
  }))
})
`)
// Use a short, stable local URL for each embedded vector across rerenders.
const deck='const faces='+JSON.stringify(faces.map(read))+".map(svg=>URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'})));"
const source=modules.map(f=>f==='cards.mjs'?deck:read(f).replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
const css=read('style.css')
const html=read('index.html').replace(/<link .*?>/g,'').replace('</head>','<style>'+css+'</style></head>').replace(/<script .*?<\/script>/,()=>'<script type="module">window.localVoices='+JSON.stringify(voices)+';\n'+source+'</script>')
fs.writeFileSync('Matgo.html',html)
console.log(cache)
