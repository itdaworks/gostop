import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {act,deal,options} from '../www/game.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE || 'playwright-core')
const browser=await chromium.launch()
try{
  for(const offer of ['bomb','shake']){
    const hand=[0,1,2,4,8,12,16,20,24,28]
    const field=[offer==='bomb'?3:32,5,9,13,17,21,25,29]
    const rest=Array.from({length:48},(_,i)=>i).filter(c=>!hand.includes(c)&&!field.includes(c))
    const game={...deal(),field,hands:[hand,rest.splice(0,10)],deck:rest}
    const pending=act(structuredClone(game),1)
    assert.equal(pending.move.offer,offer)
    assert.deepEqual(act(structuredClone(pending),'reselect'),game)
    assert.ok(!options({...pending,turn:1}).includes('reselect'))
    for(const choice of ['plain',offer]){
      const g=act(structuredClone(pending),choice)
      assert.equal(g.phase,'placed')
      assert.deepEqual(g.shakes[0],choice==='plain'?[]:[1])
      assert.deepEqual(g.hands[0],choice==='bomb'?[...hand.slice(3),-1,-1]:hand.filter(c=>c!==1))
      assert.throws(()=>act(g,'reselect'))
    }
    for(const [width,height,confirm] of [[320,568,true],[568,320,false],[800,1280,false],[1280,800,true]]){
      const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width,height}})
      page.setDefaultTimeout(3500)
      await page.addInitScript(({game,confirm})=>{
        const key='woorijip-match-v1'
        if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({game,confirm,sound:false,voice:false}))
      },{game,confirm})
      const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('woorijip-match-v1')))
      const tap=a=>page.locator('button:visible[data-action="'+a+'"]').tap()
      const select=async i=>{await tap('hand'+i);if(confirm)await tap('hand'+i)}
      await page.goto(new URL('../Matgo.html',import.meta.url).href)
      await tap('continue')
      const before=await state()
      for(const cancel of ['reselect','close','Escape']){
        await select(1)
        assert.deepEqual((await state()).game,pending)
        if(cancel==='close'){await page.reload();await tap('continue')}
        assert.ok(await page.locator('dialog[open] [data-action="'+offer+'"]').isVisible())
        assert.ok(await page.locator('[data-action=reselect]').evaluate(el=>{
          const r=el.getBoundingClientRect(),box=el.closest('dialog').getBoundingClientRect()
          return r.height>=44&&r.bottom<=box.bottom&&r.left>=box.left&&r.right<=box.right
        }))
        if(cancel==='Escape')await page.keyboard.press('Escape')
        else await tap(cancel)
        assert.equal(await page.locator('dialog[open],.selected,.mark').count(),0)
        assert.deepEqual(await state(),before)
      }
      await page.reload();await tap('continue')
      await select(3)
      assert.deepEqual((await state()).game,act(structuredClone(game),4))
      await page.close()
      console.log('PASS',offer,width,height,'cancel, restore, play another card')
    }
  }
}finally{await browser.close()}
