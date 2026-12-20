import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {deal} from '../www/game.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE || 'playwright-core')
const b=await chromium.launch()
try{
  const page=await b.newPage({hasTouch:true,viewport:{width:1024,height:600}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(6000)
  const url=new URL('../Matgo.html',import.meta.url).href
  const key='woorijip-match-v1'
  await page.goto(url)
  const tap=a=>page.locator('[data-action="'+a+'"]:visible').last().tap()
  const state=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  const shot=async name=>{
    if(process.env.CAPTURE_SCORE)await page.screenshot({path:'.checks/'+name+'.png'})
  }
  async function finish(winner){
    const g=deal()
    const p=winner??0
    g.turn=p
    g.hands=[[45],[46]]
    g.field=[1,5,9]
    if(winner===null){
      g.phase='revealed'
      g.won=[[41,47,2],[4,12,29]]
      g.move={card:13,draw:17,before:{}}
      g.deck=[]
    }else{
      g.phase='ask'
      g.won[p]=[0,8,28,2,3,6,7,10,11,14,15,18,19,22,23,26,27,30,31]
      g.won[1-p]=[34,35,38,39,42,43]
      g.go[p]=3
      g.deck=[20,21]
    }
    await page.evaluate(([k,game])=>localStorage.setItem(k,JSON.stringify({game,voice:false,sound:false,speed:.6,rate:100})),[key,g])
    await page.reload()
    await tap('continue')
    if(winner===0)await tap('stop')
    await page.getByRole('button',{name:'점수 자세히 보기',exact:true}).waitFor()
    const original=await state()
    assert.equal(original.game.result.winner,winner)
    if(winner===0)await shot('summary')
    await tap('details')
    const dialog=page.locator('dialog')
    const math=await dialog.locator('.score-math').innerText()
    assert.equal(await dialog.locator('.score-side').count(),2)
    assert.equal(await dialog.locator('.card').count(),original.game.won.flat().length)
    if(winner===null){
      assert.match(math,/나가리/)
      assert.match(math,/0원/)
      assert.match(await dialog.innerText(),/3장 · 5피/)
    }else{
      assert.match(math,/3고 ×2 · 피박 ×2 · 광박 ×2/)
      assert.match(math,/12점 × 8배 = 96점/)
      assert.ok(math.includes(winner===0?'+9,600원':'-9,600원'))
      assert.match(await dialog.locator('.winner').innerText(),/삼광 3점/)
      assert.match(await dialog.locator('.winner').innerText(),/피 7점/)
    }
    if(winner===0)for(const [width,height] of [[1280,800],[1024,600],[960,600],[800,480],[390,844]]){
      await page.setViewportSize({width,height})
      await shot('detail-'+width)
      const layout=await dialog.evaluate(d=>[d.scrollWidth-d.clientWidth,d.scrollHeight-d.clientHeight])
      assert.ok(layout[0]<=1, width+'px '+layout)
      if(width>=800)assert.ok(layout[1]<=1,width+'px '+layout)
    }
    await page.setViewportSize({width:1024,height:600})
    await tap('back')
    await tap('details')
    await page.keyboard.press('Escape')
    await tap('review')
    await tap('result')
    await tap('details')
    await tap('back')
    assert.deepEqual(await state(),original)
    await tap('again')
    assert.equal((await state()).balance,original.balance)
    assert.equal((await state()).game.carry,winner===null)
    await tap('menu')
    await tap('home')
    console.log('PASS score breakdown and unchanged settlement, winner',winner)
  }
  for(const p of [0,1,null])await finish(p)
  assert.deepEqual(errors,[])
}finally{await b.close()}
