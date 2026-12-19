import {faces} from './www/cards.mjs'
import {trace} from './trace.mjs'
// Run with Node and playwright-core (or set PLAYWRIGHT_PACKAGE).
import {createRequire} from 'node:module'
import fs from 'node:fs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE || 'playwright-core')
const browser=await chromium.launch()
try{
  const page=await browser.newPage()
  const jpg=fs.readFileSync('assets/hwatu.jpg').toString('base64')
  fs.mkdirSync('www/cards',{recursive:true})
  await page.addScriptTag({content:trace.toString()})
  const cards=await page.evaluate(async data=>{
    const src=new Image()
    src.src='data:image/jpeg;base64,'+data
    await src.decode()
    if(src.width!==909||src.height!==1104)throw Error('Unexpected original deck')
    const results=[]
    const scratch=document.createElement('canvas')
    const w=scratch.width=400,h=scratch.height=624
    const ctx=scratch.getContext('2d',{willReadFrequently:true})
    ctx.imageSmoothingEnabled=true
    ctx.imageSmoothingQuality='high'
    const columns=[16,128,239,350,459,572,683,793]
    const rows=[18,184,350,515,681,847]
    // Sharpen edge transitions without drawing additional strokes. The same
    // mixing coefficient is used for RGB, preserving hue at a color boundary.
    const light=new Float32Array(w*h)
    const pixels=new Uint8ClampedArray(w*h*4)
    const step=[1,w+1,w,w-1]
    function restore(image){
      const out=image.data
      pixels.set(out)
      for(let i=0;i<light.length;i++){
        const k=i*4
        light[i]=pixels[k]*.299+pixels[k+1]*.587+pixels[k+2]*.114
      }
      for(let y=6;y<h-6;y++)for(let x=6;x<w-6;x++){
        const i=y*w+x,l=light[i]
        const dx=light[i+2]-light[i-2],dy=light[i+2*w]-light[i-2*w]
        const grad=Math.sqrt(dx*dx+dy*dy)
        if(grad<9)continue
        const dir=Math.abs(dx)>2.414*Math.abs(dy)?0:Math.abs(dy)>2.414*Math.abs(dx)?2:dx*dy>0?1:3
        const normal=step[dir],tan=step[(dir+2)%4],dist=normal*(dir%2?3:4)
        const a=i-dist,b=i+dist,lo=light[a],hi=light[b]
        const range=Math.abs(hi-lo)
        const aa=4*a,bb=4*b,k=4*i
        const smooth=Math.max(0,1-Math.abs(light[i+tan]-light[i-tan])/60)
        const t=(l-lo)/(hi-lo||1)
        const u=Math.max(0,Math.min(1,(t-.21)/.58))
        const target=u*u*(3-2*u)
        const weight=range>24&&t>0&&t<1?Math.min(.82,grad/95)*Math.min(1,range/75):0
        for(let ch=0;ch<3;ch++){
          const idx=k+ch,original=pixels[idx]
          const along=(pixels[idx+tan*4]+pixels[idx-tan*4])*.5
          const v=original+(along-original)*smooth*.38
          out[idx]=v+(pixels[bb+ch]-pixels[aa+ch])*(target-t)*weight
        }
      }
      return image
    }
    for(let row=0;row<6;row++)for(let col=0;col<8;col++){
      const x=columns[col]+(row>=3&&col!==5&&col!==6?1:0)
      const y=rows[row]+(col>=5?1:0)+(col===7?1:0)
      ctx.drawImage(src,x,y,100,156,0,0,w,h)
      results.push(trace(restore(ctx.getImageData(0,0,w,h)).data,row*8+col))
    }
    return results
  },jpg)
  if(cards.length!==48)throw Error('Missing card')
  cards.forEach((svg,i)=>fs.writeFileSync('www/'+faces[i],svg))
  console.log('SVG deck',cards.length,cards.join('').length)
}finally{await browser.close()}
