import fs from 'node:fs'
import assert from 'node:assert/strict'
import {faces} from './www/cards.mjs'
import {cardName} from './www/game.mjs'

// Input is the approved, month-ordered SVG sheet, with one group per card.
// Keep the original curves and painted order. Replace only the sheet transform.
const sheet=fs.readFileSync(process.argv[2] || 'Hwatu-48-preview.svg','utf8')
const groups=[...sheet.matchAll(/<g id="card-(\d+)" transform="[^"]+">([\s\S]*?)<\/g>/g)]
assert.equal(groups.length,48)
const cards=groups.map(([,number,body],id)=>{
  assert.equal(Number(number),id+1)
  const shapes=body.trim().split(/\r?\n/)
  assert(shapes.every(line=>/^<path (?:fill="#[0-9a-f]{6}"(?: fill-rule="(?:nonzero|evenodd)")?|fill="none" stroke="white" stroke-width="[.\d]+") d="[MLCZ0-9. -]+"\/>$/.test(line)),number)
  // All 48 designs start with their solid red rectangular backing.
  assert(shapes[0].startsWith('<path fill="#ff0000"'))
  const coords=shapes[0].split(' d="')[1].match(/-?\d+(?:\.\d+)?/g).map(Number)
  assert.equal(coords.length,10)
  const xs=coords.filter((_,i)=>i%2===0),ys=coords.filter((_,i)=>i%2)
  const left=Math.min(...xs),top=Math.max(...ys)
  const width=(Math.max(...xs)-left).toFixed(4),height=(top-Math.min(...ys)).toFixed(4)
  assert(Math.abs(width-153.07)<.02&&Math.abs(height-238.11)<.02)
  if(id===47)assert(body.includes('fill="#000000" d="M509.0136 658.5004')&&!body.includes('stroke="white"'),'Missing corrected rain panel')
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="none"><title>'+cardName(id)+'</title><g transform="translate('+(-left)+' '+top+') scale(1 -1)">'+body+'</g></svg>\n'
})
fs.mkdirSync('www/cards',{recursive:true})
cards.forEach((svg,i)=>fs.writeFileSync('www/'+faces[i],svg))
console.log('Exported',cards.length,'cards')
