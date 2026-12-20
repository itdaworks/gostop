// One audio context, unlocked on a tap. Decoding never blocks the game.
let context
const decoded=new Map(),effects=new Set()
let speaking=null,waiting=null
const prompts=new Set(['ask','guk','win','draw','lose'])
function loadClip(group,key){
  const path=group+'/'+key+'.wav'
  if(!decoded.has(path)){
    const url=window.localVoices?.[path] || './'+path
    const pending=fetch(url).then(r=>{
      if(!r.ok)throw Error(path)
      return r.arrayBuffer()
    }).then(bytes=>context.decodeAudioData(bytes)).catch(()=>{
      decoded.delete(path)
      return null
    })
    decoded.set(path,pending)
  }
  return decoded.get(path)
}
export function enable(){
  if(!window.AudioContext)return
  try{
    context ||= new AudioContext()
    if(context.state!=='running')context.resume().catch(()=>{})
  }catch{ /* A device without audio can still play. */ }
}
function playClip(buffer,volume,rate,onend){
  const src=context.createBufferSource(),gain=context.createGain()
  src.buffer=buffer
  src.playbackRate.value=rate
  gain.gain.value=volume
  src.connect(gain).connect(context.destination)
  src.onended=()=>{src.disconnect();gain.disconnect();onend()}
  src.start()
  return src
}
export function hit(key,delay=0,volume=1,rate=1){
  if(!context)return
  const entry={intro:key==='shuffle'||key==='deal'}
  effects.add(entry)
  const buffer=loadClip('sfx',key)
  entry.timer=setTimeout(async()=>{
    const clip=await buffer
    if(!effects.has(entry))return
    if(!clip||document.hidden||context.state!=='running')return effects.delete(entry)
    entry.source=playClip(clip,volume*(speaking?.source?.buffer ? .62 : 1),rate,()=>effects.delete(entry))
  },delay)
}
function stopEffects(introOnly){
  for(const entry of effects){
    if(introOnly&&!entry.intro)continue
    effects.delete(entry)
    clearTimeout(entry.timer)
    entry.source?.stop()
  }
}
function speakNext(){
  if(speaking||!waiting)return
  const item=speaking=waiting
  waiting=null
  function done(){
    if(speaking!==item)return
    speaking=null
    speakNext()
  }
  item.timer=setTimeout(async()=>{
    const buffer=await item.buffer
    if(speaking!==item)return
    if(!buffer||document.hidden||context.state!=='running')return done()
    item.source=playClip(buffer,.92,1,done)
  },Math.max(0,item.after-performance.now()))
}
export function say(key,delay=0){
  if(!context)return
  // Keep at most one upcoming announcement. A choice or a result wins
  // over an old event when several moves happen in quick succession.
  if(waiting&&prompts.has(waiting.key)&&!prompts.has(key))return
  waiting={key,after:performance.now()+delay,buffer:loadClip('sounds',key)}
  speakNext()
}
export function quiet(){
  waiting=null
  const item=speaking
  speaking=null
  if(item){
    clearTimeout(item.timer)
    item.source?.stop()
  }
  stopEffects(false)
}
export function beginRound(sound,voice){
  if(voice)say('start')
  if(sound){
    hit('shuffle',0,.74)
    for(let i=0;i<4;i++)hit('deal',1230+i*215,.84,[1,1.05,.96,1.02][i])
  }
}
export function finishDeal(){
  stopEffects(true)
}
export function dismissPrompt(){
  if(waiting&&prompts.has(waiting.key))waiting=null
  if(speaking&&prompts.has(speaking.key))quiet()
}
