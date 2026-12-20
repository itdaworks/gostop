const release="1.1.0-2ef3f7c1"
const assets={
  "index.html": "B5zZMWiINFte+QH3eWOyOaarBLq4UIfAh1JyUlTWOPo=",
  "style.css": "huvh8Oi1JMG3pwMth7Vsdr/5aM8gE1lHc1lb5l1zJUQ=",
  "cards/01-1.svg": "YZfOQbHL7wIqmIbVIb1QDsSETdRi3jX4gjHR6lwUYj0=",
  "cards/01-2.svg": "IWdGVlgcceDpY62WUGW3t9mooLjeTZ9Bnz4WXWMKdWw=",
  "cards/01-3.svg": "cuB1+AOnYozgRajxzwa49HkubPWZxSYrt7+sIngH/z4=",
  "cards/01-4.svg": "eCmRATRE04DXWuF03ra+rQZhctQlhRRchi8LrNLS/pU=",
  "cards/02-1.svg": "UWMq4aFjOKrh5GL8Arsc8ZhvO3Daurv4bQ4Em4eJjBo=",
  "cards/02-2.svg": "x1DP/+eH6uh/cGt7Q0i78TUYH72k3JgJcxyGSYiWFGY=",
  "cards/02-3.svg": "tW4ETeVvpXxnsGeFDHyMNTvKCgisH7bQJOZ9/fa0xxU=",
  "cards/02-4.svg": "i8nQlJiGwAZufOu7bHfZqool+fX7bckE5LyNZG5K9nU=",
  "cards/03-1.svg": "hFdajivJt4yVwAVfhlgM3mmIh+gVtKyeVWr6YpTmxz0=",
  "cards/03-2.svg": "mFmyQiDF2Vm4fTVUhE8Rn3CPPz3h1lL0Lj5uKt4AGJw=",
  "cards/03-3.svg": "Gczdf+dfXBvev33baWBENnt1PoLJ8inIAkLVFNPLtDA=",
  "cards/03-4.svg": "25fSCAvF1eJd7TWqwFLb8QAzsoMWz/TbWwYWW/k+JDU=",
  "cards/04-1.svg": "O4O0swme9T2yYF7tta0K2jRNkxavS0DBLumISp+fDvo=",
  "cards/04-2.svg": "WOlL7Sd1PdQTKawyUyIdKcLCnJikYLRmSs+Ib/Au5x8=",
  "cards/04-3.svg": "ioJ/xjPRcGClp60JwUeN0BLveWofSsCXYL2UTRqIYy8=",
  "cards/04-4.svg": "iyyavfwysvjado6ghJ3SZgeXN9oz0upEMQJH9czenr0=",
  "cards/05-1.svg": "H8Zr1TMferPne0/3PcGM9r5IpnwZk4cFOapjNsh3uTU=",
  "cards/05-2.svg": "ixlP3L42+6i0vx8HpjgR7DRtPS2vtxUlluaHd1aj1z4=",
  "cards/05-3.svg": "6+IV+x/hqsMEdg2rshmM6OHoHC88mA5y6JtXR8xABRI=",
  "cards/05-4.svg": "6vaf4jf6YT+xI3JqBkInu37BMeMdZjIxibHhFUoHaQ4=",
  "cards/06-1.svg": "oEW3Z4gq8Kg41kKInJxy0RCoBVSJNxVBLi9BWJtSe8A=",
  "cards/06-2.svg": "KX9lPlGm2AGUmsfBmk1Q0ayD3kMDYRasFxv94KnJCRU=",
  "cards/06-3.svg": "lMRqX/KxD50uxjo1U06klv0kgiGAbtYTS2cviAaRTK0=",
  "cards/06-4.svg": "4CcCrkAb4PJ1eusCOTJnjEmCfHt5lCi1LkUwXkzRXlo=",
  "cards/07-1.svg": "/xj6+oEtugoFJYBAFTz7hK9H3BUDfMYy3NdOZNve9jM=",
  "cards/07-2.svg": "N/UFJk5m4rKHlabJsFFT5lZeytxx+v1CxYoMxDo95nQ=",
  "cards/07-3.svg": "ezETWA+9PWQF4sZtnWJvJifOTC+ov2l63VYxpgm3egA=",
  "cards/07-4.svg": "A5+4hVTWt3OqKL2GL7DOBj4fWmQMenar/pLHWN42hyU=",
  "cards/08-1.svg": "FZQ2KDopDHGjMM9NefH1Pp9Md5OgP95P9/r4tli6b1w=",
  "cards/08-2.svg": "WZxLGezSPCH6JniHqrHSVpgXdSRA1ALSundKnnyKD+0=",
  "cards/08-3.svg": "bUZAttOq2oqlLvO62vLPs9n16+J6+B2V28pKzkAuwRI=",
  "cards/08-4.svg": "FsajAqMjebXQg1JeoZWtdjuo7FQEyLFexI3NcDBmWZs=",
  "cards/09-1.svg": "J1NuU2gPMw2+tcZst41p+QmaFaq6so+tOdAi0JaM+gw=",
  "cards/09-2.svg": "2Q9zt+Romi9HxG/UuNuqGD+9R3vmQOLYKpUBrxd52Fc=",
  "cards/09-3.svg": "0LfJzcw6oHiRHQ6hXS16Mr3RpQLVGA9rB62CZJWvRpQ=",
  "cards/09-4.svg": "XnT0XBf79wGRQKU9GQziGLiXIikDLdGpncSJSz9aZQ4=",
  "cards/10-1.svg": "D8Akf2k6aErsbx8IgGxIYDFE3Sk40ZHgn+uGuM6WU7M=",
  "cards/10-2.svg": "LqkiphV2N/VNQg4d1ieDLkgNlADc62WBUXCNh80UGSg=",
  "cards/10-3.svg": "wOXIITfnjw8TrqK+zRYi5tTD6GM64L6IHWiroIihRlY=",
  "cards/10-4.svg": "6PSl07O1VPRYgfKlhaCIdo5bovlAvFDHIQInhuj4pdc=",
  "cards/11-1.svg": "J2BCaSRHeQOKh3+g/awfWYBIbFPWof6lhNNsuJyHdbY=",
  "cards/11-2.svg": "vprRcBu9cgMWNJaoLG/MpzycA1Uy7UpD832rxAqXG5c=",
  "cards/11-3.svg": "TPpYmhFQT0qCDvJ3wx1lMwZRlhqoLSIJ5qnmuuIRkF0=",
  "cards/11-4.svg": "kYnsg1aXAZ15wfGXl8XLMHHC/9wcJ9F6DmeTWm4R1t8=",
  "cards/12-1.svg": "EpMujBaLQs5H6FrRNh+Khyyrad0hPh6R1ri4hfrj2jM=",
  "cards/12-2.svg": "EG1B7cj/6kVtxB4LO4ZirIugXhxZmdbX9E6jOaiQX/E=",
  "cards/12-3.svg": "jgD3/71DYrEcq5bSWn92PnHKFvK9v8to3BL4ZAgNGho=",
  "cards/12-4.svg": "zOnPH55Ooq09QkedD54sanxp62JVzS64CLqbXWh1EU4=",
  "game.mjs": "6XlowpkKnoyZprYAMyhLod7QjAjBUwnQm3QgoylC5rk=",
  "cards.mjs": "Fme4BWc5ufhFtx5gG+Vfo7MG8jougqChJ8Iv2byFDqA=",
  "audio.mjs": "4CxZ881VU+sUpY9+3zKQnv8ooqqaBQGRi7iBCELc2C4=",
  "app.mjs": "kim1UnNeHgDXFzND8OF1x0L2Qkdq6vHZ0S8YnB5uXuU=",
  "manifest.webmanifest": "RsK2Tw3/nkSmrFCPet/or0+lwZmqSPAoutdnYKWMZ7A=",
  "icon-192.png": "oZ+edStH5Mzqpbh9xyHuqO91YmoYFYZqK5BBSUTX77I=",
  "icon-512.png": "PiJtgbCCuYtuUEvd2X+yVMBlJKwDyJlIIitIQjFW3BQ=",
  "sounds/ask.wav": "dhRyR8UYIgEgjIqToeV8XGcXE/XR5quaYIBdlwC6UTs=",
  "sounds/blue.wav": "jmUAuUv1WD/gwTlz3DNLgNDEAdAIexcIsg3sgh0J0Io=",
  "sounds/bomb.wav": "3R9ZJR0p9BP4NXE5+P4Mnh7nA6Va9D86CA3aunIFh3Y=",
  "sounds/draw.wav": "zRfeU1kVE2yega+XFNVp3GDt0Pr1MjVA/SlD38rrYNI=",
  "sounds/five.wav": "vNT+QkxH3CBt+5G87rULH/9uin6qwSgeuL/SzsXZgaQ=",
  "sounds/four.wav": "mv7pkxQqhzzqgrgKlasYr5F8MToBeMlLz52UOvvMlnM=",
  "sounds/go.wav": "igjBlnorilPwWDAC7puAP6Yyt0ipVktNLE7Bl8yIyVs=",
  "sounds/godori.wav": "fbo1g7bocP5PAfmj8XY91/3Pu/sLt8dQOphg64vwZCE=",
  "sounds/grass.wav": "HbRUP1To6tr2UQMPpWjOkGjsRSOY+NRMOtRT6zbtFe4=",
  "sounds/guk.wav": "vHHXSOAe8BftT2rWetdNMsUPEVWAbGe4dIlfftDCYsI=",
  "sounds/jjok.wav": "xPXPFkO1Nv58E6Xz9i9aHOwsuQPZvBUJFRopE6/3Vbc=",
  "sounds/lose.wav": "KXH6fL1fkLOgvR3jjNhEF0txGmGyv+beKfp0KPRATDA=",
  "sounds/own.wav": "xiUqw6sZh8UHw9Yc0qU/oXRk/rmr2nw5H1UeFpMd1bU=",
  "sounds/ppuk.wav": "ND25SsxRTVoCfINKRX//STDYz/QpJs1Y+pUaEodJa1o=",
  "sounds/red.wav": "RmrAWNqzH+flZd6IcQ58NtxYvsuj1KExRc/bg1tJorw=",
  "sounds/rise.wav": "fT9BSMe+83gaIR+Jkj/5gzVOWsPnXlNUR2QPPccVFes=",
  "sounds/shake.wav": "0m682U9KmXqIasfW9iAE3nYWOu/BMzjxTKMytjMeEg4=",
  "sounds/stop.wav": "gEw4/1OqjLf+AtIoY19DyNdWMSOWOxFzOfaUy4au0pc=",
  "sounds/sweep.wav": "AW9nQruOFvxDNcXp2Jic+aydstwGvq2SWL1B7mV2XDc=",
  "sounds/threego.wav": "z9qAVtRKVYYeFdyLbVNjnGankDWofdQzXEq11gW7/aQ=",
  "sounds/triple.wav": "yednc5nL8A4R+o54Mchpn4vt/iTyRovsRMjxdmO1/8I=",
  "sounds/ttadak.wav": "L31VgHSNHjUVTg6WSh0uvD/fDY+Pj4035iQ/cicsAk8=",
  "sounds/win.wav": "5x/bB1R2jfkwQgjor0Js9u6TMf7n0p1pLEBNJWnUA8c="
}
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
