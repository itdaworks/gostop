import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {deal,kind} from '../www/game.mjs'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE || 'playwright-core')
const b=await chromium.launch()
try{
  const phones=[[390,844],[844,390],[360,660],[320,568],[412,915],[384,740],[568,320],[740,314],[915,412],[640,360],[800,480],[320,500]]
  const tablets=[[600,960],[768,1024],[800,1180],[960,1440],[1024,1366],[800,1280],[1280,800],[800,1280]]
  for(const count of [10,6,5,3]){
    const game=deal()
    game.field=Array.from({length:count===10?8:count===6?12:5},(_,i)=>i*4)
    const rest=Array.from({length:48},(_,i)=>i).filter(id=>!game.field.includes(id))
    if(count<=5){
      game.won[0]=rest.filter(id=>kind(id)==='띠'||kind(id)==='열').slice(0,14)
      game.won[1]=rest.filter(id=>kind(id)==='피').slice(0,12)
      game.go=[3,1]
    }
    const free=rest.filter(id=>!game.won.flat().includes(id))
    game.hands=[free.splice(0,count),free.splice(0,count)]
    game.deck=free
    const page=await b.newPage({isMobile:true,hasTouch:true,deviceScaleFactor:2,viewport:{width:390,height:844}})
    await page.addInitScript(game=>localStorage.setItem('woorijip-match-v1',JSON.stringify({game,confirm:true,balance:10000000})),game)
    await page.goto(new URL('../Matgo.html',import.meta.url).href)
    await page.locator('[data-action=continue]').tap()
    await page.locator('[data-action=hand0]').tap()
    for(const [width,height] of [...phones,...tablets]){
      await page.setViewportSize({width,height})
      const issues=await page.evaluate(()=>{
        const bad=[]
        const rect=s=>document.querySelector(s).getBoundingClientRect()
        const table=rect('#table'),portrait=innerHeight>innerWidth
        if(Math.abs(table.height-innerHeight)>1 || Math.abs(table.width-innerWidth)>1)bad.push('viewport')
        if(!document.querySelector('.hand .card.selected'))bad.push('lost selection')
        const cards=Array.from(document.querySelectorAll('.hand .card'))
        const firstRow=cards.filter(c=>c.offsetTop===cards[0].offsetTop).length
        if(firstRow!==Math.min(cards.length,portrait?5:10))bad.push('row '+firstRow)
        for(const s of ['.player','.backs','.tool','.hint','.cash','.hand .card','.stack .card','.pile .card','.count']){
          for(const el of document.querySelectorAll(s)){
            const r=el.getBoundingClientRect(),box=el.closest('header,.strip,.board,.hand,.counter').getBoundingClientRect()
            const top=s==='.hand .card'?rect('.strip').bottom:box.top
            if(r.left<box.left-1||r.right>box.right+1||r.top<top-1||r.bottom>box.bottom+1)bad.push(s+' outside '+el.parentNode.className)
            if(el.matches('button')&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push('blocked '+s)
          }
        }
        if(portrait&&rect('.hand .card').width<Math.min(43,innerHeight*.075))bad.push('small hand')
        if(portrait&&innerWidth>=600){
          if(rect('.hand .card').width<innerWidth*.11)bad.push('small tablet hand')
          if(getComputedStyle(document.body,'::after').content!=='none')bad.push('rotation prompt')
          if(cards.length===10&&rect('.stack').width>innerWidth/4)bad.push('expected 4 columns')
        }
        if(rect('.tool').height<34)bad.push('small menu')
        return bad
      })
      assert.deepEqual(issues,[],[width,height,count,issues].join(' '))
    }
    await page.setViewportSize(count>5?{width:360,height:720}:{width:800,height:1280})
    await page.locator('.strip .rack').tap()
    assert.equal(await page.locator('#panel .card').count(),game.won[0].length)
    await page.locator('#panel .close').tap()
    await page.locator('.tool.pause').tap()
    assert.ok(await page.locator('[data-action=home]').isVisible())
    await page.close()
    console.log('PASS',count,'cards, phone and tablet sizes, rotation, rack and menu')
  }
}finally{await b.close()}
