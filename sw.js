const cache='matgo-e0ea9443decffb'
const files=["./","index.html","style.css","cards/01-1.svg","cards/01-2.svg","cards/01-3.svg","cards/01-4.svg","cards/02-1.svg","cards/02-2.svg","cards/02-3.svg","cards/02-4.svg","cards/03-1.svg","cards/03-2.svg","cards/03-3.svg","cards/03-4.svg","cards/04-1.svg","cards/04-2.svg","cards/04-3.svg","cards/04-4.svg","cards/05-1.svg","cards/05-2.svg","cards/05-3.svg","cards/05-4.svg","cards/06-1.svg","cards/06-2.svg","cards/06-3.svg","cards/06-4.svg","cards/07-1.svg","cards/07-2.svg","cards/07-3.svg","cards/07-4.svg","cards/08-1.svg","cards/08-2.svg","cards/08-3.svg","cards/08-4.svg","cards/09-1.svg","cards/09-2.svg","cards/09-3.svg","cards/09-4.svg","cards/10-1.svg","cards/10-2.svg","cards/10-3.svg","cards/10-4.svg","cards/11-1.svg","cards/11-2.svg","cards/11-3.svg","cards/11-4.svg","cards/12-1.svg","cards/12-2.svg","cards/12-3.svg","cards/12-4.svg","game.mjs","cards.mjs","audio.mjs","app.mjs","manifest.webmanifest","icon-192.png","icon-512.png","sounds/ask.wav","sounds/blue.wav","sounds/bomb.wav","sounds/draw.wav","sounds/five.wav","sounds/four.wav","sounds/go.wav","sounds/godori.wav","sounds/grass.wav","sounds/guk.wav","sounds/jjok.wav","sounds/lose.wav","sounds/own.wav","sounds/ppuk.wav","sounds/red.wav","sounds/rise.wav","sounds/shake.wav","sounds/stop.wav","sounds/sweep.wav","sounds/threego.wav","sounds/triple.wav","sounds/ttadak.wav","sounds/win.wav"]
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
    const range=req.headers.get('Range')?.match(/^bytes=(\d+)-(\d*)$/)
    if(!range)return cached
    const buf=await cached.arrayBuffer(),start=+range[1],end=range[2]?Math.min(+range[2],buf.byteLength-1):buf.byteLength-1
    if(start>end)return new Response(null,{status:416})
    return new Response(buf.slice(start,end+1),{status:206,headers:{'Content-Type':cached.headers.get('Content-Type'),'Content-Range':'bytes '+start+'-'+end+'/'+buf.byteLength,'Content-Length':end-start+1}})
  }))
})
