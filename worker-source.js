// pack.mjs prepends the release id and per-file SHA-256 digests.
const scope=self.registration.scope
const prefix='matgo:'+scope+':'
const cache=prefix+release
const legacy=name=>/^matgo-[a-f0-9]{14}$/.test(name)
const owned=name=>name.startsWith(prefix)||legacy(name)
async function matches(response,expected){
  if(!response || response.status!==200)return false
  const bytes=await response.clone().arrayBuffer()
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return btoa(String.fromCharCode(...new Uint8Array(hash)))===expected
}
async function install(){
  // A new cache is never served during staging. Only verified bytes are reused.
  const previous=(await caches.keys()).filter(key=>owned(key)&&key!==cache)
  const prior=previous.length?await caches.open(previous.at(-1)):null
  const store=await caches.open(cache)
  const queue=Object.entries(assets)
  async function copy(){
    while(queue.length){
      const [path,expected]=queue.shift()
      const url=new URL(path,scope)
      let response=await prior?.match(url)
      if(!await matches(response,expected)){
        const fresh=new URL(url)
        fresh.searchParams.set('rev',release)
        response=await fetch(fresh,{cache:'no-store'})
        if(!await matches(response,expected))throw Error('Invalid update: '+path)
      }
      await store.put(url,response)
    }
  }
  const tasks=await Promise.allSettled(Array.from({length:6},copy))
  const failure=tasks.find(task=>task.status==='rejected')
  if(failure){
    await caches.delete(cache)
    throw failure.reason
  }
  // Older clients cannot signal a safe reload. Let the next navigation
  // receive the new app without forcing a navigation during a game.
  if(previous.length && previous.every(legacy))await self.skipWaiting()
}
self.addEventListener('install',event=>event.waitUntil(install()))
self.addEventListener('message',event=>{
  if(event.data==='APPLY_AT_HOME')event.waitUntil(self.skipWaiting())
  if(event.data==='VERSION')event.source?.postMessage({type:'ACTIVE_VERSION',release})
})
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim()
  const old=(await caches.keys()).filter(name=>owned(name)&&name!==cache)
  await Promise.all(old.map(name=>caches.delete(name)))
})()))
self.addEventListener('fetch',event=>{
  const req=event.request
  if(req.method!=='GET'||!req.url.startsWith(scope))return
  const path=new URL(req.url).pathname.slice(new URL(scope).pathname.length)||'index.html'
  if(!Object.hasOwn(assets,path))return
  event.respondWith((async()=>{
    const cached=await caches.match(new URL(path,scope),{cacheName:cache})
    if(!cached)return fetch(req)
    const range=req.headers.get('Range')?.match(/^bytes=(\d+)-(\d*)$/)
    if(!range)return cached
    const buf=await cached.arrayBuffer(),start=+range[1],end=range[2]?Math.min(+range[2],buf.byteLength-1):buf.byteLength-1
    if(start>end)return new Response(null,{status:416})
    return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':cached.headers.get('Content-Type'),'Content-Range':'bytes '+start+'-'+end+'/'+buf.byteLength,'Content-Length':end-start+1}})
  })())
})
