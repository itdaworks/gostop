let context, noise, voice
export function enable(){
  if(!window.AudioContext)return
  context ||= new AudioContext()
  if(context.state==='suspended') context.resume().catch(()=>{})
  if(!noise){
    noise=context.createBuffer(1,context.sampleRate*.24,context.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  }
}
export function hit(mode){
  if(!context||context.state!=='running')return
  const flip=mode==='flip', soft=mode==='tap'
  const now=context.currentTime
  function burst(delay,freq,q,amp,duration){
    const t=now+delay
    const src=context.createBufferSource(),f=context.createBiquadFilter(),a=context.createGain()
    src.buffer=noise;f.type='bandpass';f.frequency.value=freq;f.Q.value=q
    a.gain.setValueAtTime(.0001,t)
    a.gain.exponentialRampToValueAtTime(amp,t+.0016)
    a.gain.exponentialRampToValueAtTime(.0001,t+duration)
    src.connect(f).connect(a).connect(context.destination)
    src.start(t);src.stop(t+duration)
  }
  if(soft)return burst(0,1300,.8,.28,.065)
  if(flip)burst(0,5600,.9,.27,.145)
  const start=flip?.085:0
  burst(start,3000,.85,.73,.07)
  burst(start+.006,650,.6,1,.109)
  burst(start+.015,1700,1.8,.47,.084)
  burst(start+.025,260,1.6,.64,.158)
}
export function quiet(){voice?.pause()}
export function say(key){
  quiet()
  voice=new Audio(window.localVoices?.[key] || './sounds/'+key+'.wav')
  voice.play().catch(()=>{})
}
