import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {deal,act,month} from '../www/game.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE || 'playwright-core')
const b=await chromium.launch()
try{
  const context=await b.newContext({hasTouch:true,viewport:{width:1024,height:600}})
  const page=await context.newPage()
  page.setDefaultTimeout(4500)
  let game
  do {
    game=deal()
    const id=game.hands[0].find(c=>game.field.filter(f=>month(c)===month(f)).length===2)
    if(id!==undefined)act(game,id)
  }while(game.phase!=='pick')
  await page.addInitScript(game=>{
    const k='woorijip-match-v1'
    if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({game,balance:13500000,wins:6,losses:2,draws:1}))
  },game)
  const url=new URL('../Matgo.html',import.meta.url)
  await page.goto(url.href)
  const tap=a=>page.locator((a==='continue'||a==='start'?'#table':'dialog[open]')+' [data-action="'+a+'"]').first().tap()
  const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('woorijip-match-v1')))
  await tap('continue')
  const used=await page.locator('dialog .card').evaluateAll(els=>els.map(el=>Number(el.dataset.card)))
  assert.deepEqual(used,game.move.choices)
  await tap('menu')
  await tap('home')
  await page.reload()
  assert.deepEqual((await state()).game,game)
  await tap('continue')
  assert.deepEqual(await page.locator('dialog .card').evaluateAll(els=>els.map(el=>Number(el.dataset.card))),used)
  await tap('menu')
  await tap('home')
  await tap('start')
  await tap('new')
  const fresh=await state()
  assert.equal(fresh.game.hands[0].length,10)
  assert.equal(fresh.game.phase,'play')
  assert.equal(fresh.balance,13500000)
  assert.equal(fresh.wins,6)
  console.log('PASS pause during card choice, retain save, restore choice, new game, keep balance and stats')
  await page.reload()
  await page.locator('#table [data-action="exit"]').tap()
  await tap('quit')
  if(!page.isClosed()){
    await page.locator('dialog[open] [data-action="close"]').tap()
    assert.equal(await page.locator('#table.home').count(),1)
    console.log('PASS manual close fallback')
  }
  const opener=await page.context().newPage()
  await opener.goto(url.href)
  const created=opener.waitForEvent('popup')
  await opener.evaluate(()=>{window.open(location.href,'matgoTest')})
  const popup=await created
  await popup.locator('[data-action="exit"]').tap()
  const closed=popup.waitForEvent('close',{timeout:4500})
  await popup.locator('[data-action="quit"]').tap()
  await closed
  console.log('PASS exit in a closable window')
}finally{await b.close()}

