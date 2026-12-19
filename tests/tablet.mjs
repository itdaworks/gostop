import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {deal,points} from '../www/game.mjs'
import {faces} from '../www/cards.mjs'
assert.equal(new Set(faces).size,48)
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE || 'playwright-core')
const b=await chromium.launch()
try{
  const page=await b.newPage({hasTouch:true,deviceScaleFactor:2})
  const game=deal()
  game.won=[[0,8,4,12,29,17,25,2,6,10,14,18,22,26,30,41],[40,16,36,5,9,33,37,3,7,11,15,19,23,47]]
  game.field=[24,32,45,21,27,28]
  const rest=Array.from({length:48},(_,i)=>i).filter(c=>![...game.field,...game.won.flat()].includes(c))
  game.hands=[rest.splice(0,3),rest.splice(0,3)]
  game.deck=rest
  await page.addInitScript(game=>{
    localStorage.setItem('woorijip-match-v1',JSON.stringify({game,rate:100,balance:10000000,confirm:true,voice:true,sound:true}))
  },game)
  await page.goto(new URL('../Matgo.html',import.meta.url).href)
  assert.equal(await page.locator('.start button').count(),4)
  await page.locator('[data-action="continue"]').tap()
  for(const [width,height] of [[1280,800],[1024,600],[960,600],[1480,924],[1024,768]]){
    await page.setViewportSize({width,height})
    const clip=await page.evaluate(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect()
      const fits=(box,r)=>r.left>=box.left-1&&r.right<=box.right+1&&r.top>=box.top-1&&r.bottom<=box.bottom+1
      const bad=[]
      for(const rack of document.querySelectorAll('.rack')){
        for(const item of rack.querySelectorAll('.card,.count')){
          const c=item.closest('.counter').getBoundingClientRect()
          if(!fits(c,item.getBoundingClientRect()))bad.push(item.outerHTML.slice(0,100))
        }
      }
      if(rect('header .rack').bottom>=rect('.board').top+1||rect('.strip .rack').bottom>rect('.hand').top||rect('.board').bottom>rect('.strip').top+1)bad.push('collision')
      return bad
    })
    assert.deepEqual(clip,[])
    for(const p of [0,1]){
      const s=points(game,p)
      const rack=page.locator('.rack[data-action="rack'+p+'"]')
      assert.equal(await rack.locator('.card').count(),game.won[p].length)
      assert.deepEqual(await rack.locator('.count').allTextContents(),[s.groups.광.length,s.groups.열.length,s.groups.띠.length,s.pi].map(String))
      assert.equal(await rack.locator('.counter').last().locator('.card').evaluateAll(a=>new Set(a.map(el=>el.style.top)).size),2)
    }
    console.log('PASS',width,height,'2x, both racks')
  }
  await page.setViewportSize({width:1280,height:800})
  await page.locator('.rack[data-action="rack0"]').tap()
  assert.equal(await page.locator('#panel .card').count(),game.won[0].length)
  await page.locator('#panel .close').tap()
  await page.locator('.rack[data-action="rack1"]').tap()
  assert.equal(await page.locator('#panel .card').count(),game.won[1].length)
}finally{await b.close()}
