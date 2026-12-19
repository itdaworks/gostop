import assert from 'node:assert/strict'
import {deal,score,kind,payout,act,options,view,choose} from '../www/game.mjs'
assert.equal(score([0,8,44]).total,2)
assert.equal(score([0,8,40]).total,3)
assert.equal(score([0,8,28,40,44]).total,15)
assert.equal(score([4,12,29]).total,5)
assert.equal(score([13,17,25]).total,3)
assert.equal(score([21,33,37]).total,3)
assert.equal(score([1,5,9]).total,3)
assert.equal(score([41,47,32,2,3,6,7],true).total,1)
assert.equal(score([41,47,32,2,3,6,7],false).total,0)
assert.equal(kind(45),'열')
const mock=deal()
mock.won=[[0,8,28,40,41,47,2,3,6,7,10,11],[14]]
mock.go=[3,1]
assert.equal(payout(mock,0).total,(5+2)*2*2*2*2)
function turn(field,hand,deck,actions) {
  const g=Object.assign(deal(),{field,hands:[hand,[39,38]],deck,won:[[],[14,15,18]]})
  for (const a of actions) act(g,a)
  return g
}
const onward=['advance','advance']
assert.deepEqual(turn([0],[1,5],[9,2],[1,...onward]).events,['ppuk'])
assert.deepEqual(turn([0,1,7],[2,5],[9,3],[2,0,...onward]).events,['ttadak'])
assert.deepEqual(turn([0],[4,5],[9,6],[4,...onward]).events,['jjok'])
assert.deepEqual(turn([0],[1,2,3],[9,7],[1,'bomb',...onward]).hands[0],[-1,-1])
assert.deepEqual(turn([0,1,2],[3,4],[9,7],[3,...onward]).won[0],[3,0,1,2,14])
let seed=111
const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const count=Number(process.argv[2]||1000)
const stats=[0,0,0],events={}
for(let i=0;i<count;i++){
  let g=deal(i%2,false,random), steps=0
  while(g.phase!=='end'){
    assert(++steps<125)
    const action=choose(view(g),i%3,random)
    const t=g.turn
    act(g,action)
    for(const event of g.events)events[event]=(events[event]||0)+1
    if(i<25)g=JSON.parse(JSON.stringify(g))
    const pending=[]
    if(['pick','placed','pickDraw','revealed'].includes(g.phase)){
      pending.push(...(g.move.bomb??[g.move.card]))
      if(g.move.draw!==undefined)pending.push(g.move.draw)
    }
    const all=[...g.deck,...g.field,...g.hands.flat(),...g.won.flat(),...pending].filter(c=>c>=0)
    assert.equal(all.length,48)
    assert.equal(new Set(all).size,48)
    assert.equal(g.hands.flat().length+(pending.length && ['pick','placed'].includes(g.phase)?1:0),g.deck.length)
    if(g.phase==='end' && g.result.winner!==null)assert(g.result.total>=7)
    if(g.phase==='ask')assert(score(g.won[t],g.cup[t]).total>=g.threshold[t])
  }
  stats[g.result.winner??2]++
}
console.log({count,stats,events})
