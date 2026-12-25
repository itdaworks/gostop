// Card indices are grouped in fours, from January to December.
export const month = id => Math.floor(id / 4) + 1
export const flowers = ['송학','매화','벚꽃','흑싸리','난초','모란','홍싸리','공산','국화','단풍','오동','비']
const base = '광띠피피 열띠피피 광띠피피 열띠피피 열띠피피 열띠피피 열띠피피 광열피피 열띠피피 열띠피피 광쌍피피 광열띠쌍'.replaceAll(' ','')
export const kind = (id, cup=false) => id===32 && cup ? '쌍' : base[id]
export const cardName = id => id<0 ? '한 장 뒤집기' : month(id)+'월 '+flowers[month(id)-1]+' '+({열:'열끗',쌍:'쌍피'}[kind(id)] || kind(id))
export const names = {ppuk:'뻑',own:'자뻑',jjok:'쪽',ttadak:'따닥',sweep:'싹쓸이',bomb:'폭탄',shake:'흔들기',godori:'고도리',red:'홍단',grass:'초단',blue:'청단',triple:'삼광',rise:'비삼광',four:'사광',five:'오광',take:'뻑 먹기',pi:'피',animal:'열끗',band:'띠',go:'고',stop:'스톱',draw:'나가리',win:'이겼습니다',lose:'아쉽네요'}
export const sets = {godori:[4,12,29],red:[1,5,9],grass:[13,17,25],blue:[21,33,37]}
const same = (cards,id)=>cards.filter(c=>month(c)===month(id))
const remove = (cards,ids)=>cards.filter(c=>!ids.includes(c))
export function score(cards,cup=false) {
  const groups={광:[],열:[],띠:[],피:[]}, parts={}
  let pi=0
  for(const c of cards){
    const type=kind(c,cup)
    groups[type==='쌍'?'피':type].push(c)
    pi+=type==='쌍'?2:type==='피'?1:0
  }
  const k=groups.광.length
  if(k===3) cards.includes(44)?parts.rise=2:parts.triple=3
  if(k===4) parts.four=4
  if(k===5) parts.five=15
  if(pi>=10) parts.pi=pi-9
  if(groups.열.length>=5) parts.animal=groups.열.length-4
  if(groups.띠.length>=5) parts.band=groups.띠.length-4
  for (const [key,ids] of Object.entries(sets)) if(ids.every(id=>cards.includes(id))) parts[key]=key==='godori'?5:3
  return {groups,pi,parts,total:Object.values(parts).reduce((a,b)=>a+b,0)}
}
export const points=(g,p)=>score(g.won[p],g.cup[p])
export function deal(first=0, carry=false, random=Math.random){
  for(;;){
    const cards=Array.from({length:48},(_,i)=>i)
    for(let i=47;i>0;i--){
      const j=Math.floor(random()*(i+1))
      ;[cards[i],cards[j]]=[cards[j],cards[i]]
    }
    const hands=[cards.splice(0,10),cards.splice(0,10)].map(h=>h.sort((a,b)=>a-b))
    const field=cards.splice(0,8)
    if([...hands,field].some(h=>h.some(c=>same(h,c).length===4))) continue
    return {hands,field,deck:cards,won:[[],[]],go:[0,0],threshold:[7,7],cup:[false,false],
      shakes:[[],[]],stuck:{},turn:first,first,carry,phase:'play',events:[],result:null,move:null}
  }
}
export function payout(g,p){
  const a=points(g,p),b=points(g,1-p),go=g.go[p], bonus=Math.min(2,go), factors=[]
  if(go>=3) factors.push([go+'고',2**(go-2)])
  if(g.shakes[p].length) factors.push(['흔들기·폭탄',2**g.shakes[p].length])
  if(g.carry) factors.push(['나가리',2])
  if(a.pi>=10 && b.pi>0 && b.pi<=7) factors.push(['피박',2])
  if(a.groups.광.length>=3 && !b.groups.광.length) factors.push(['광박',2])
  if(a.groups.열.length>=7) factors.push(['멍따',2])
  if(g.go[1-p]) factors.push(['고박',2])
  const total=(a.total+bonus)*factors.reduce((v,f)=>v*f[1],1)
  return {winner:p,base:a.total,bonus,factors,total}
}
function end(g,winner){
  g.phase='end'
  g.result=winner===null?{winner,total:0}:payout(g,winner)
}
function next(g){
  if(!g.deck.length) return end(g,null)
  g.turn=1-g.turn
  g.phase='play'
  g.move=null
}
function decide(g){
  const p=g.turn, now=points(g,p)
  for(const key of Object.keys(now.parts)){
    if(!g.move.before[key] && !['pi','animal','band'].includes(key)) g.events.push(key)
  }
  if(now.total<g.threshold[p]) return next(g)
  if(!g.hands[p].length) return end(g,p)
  g.phase='ask'
}
function steal(g,n){
  const p=g.turn,other=g.won[1-p]
  while(n-->0){
    const {groups}=points(g,1-p)
    const c=groups.피.find(c=>kind(c,g.cup[1-p])==='피') ?? groups.피[0]
    if(c===undefined) break
    other.splice(other.indexOf(c),1)
    g.won[p].push(c)
    if(c===32) {g.cup[p]=true;g.cup[1-p]=false}
  }
}
function resolve(g){
  const p=g.turn,m=g.move,a=m.card,d=m.draw
  let captures=[], tax=0
  function take(id,choice){
    if(id<0) return
    const found=same(g.field,id)
    if(!found.length){g.field.push(id);return}
    if(found.length===3){
      const own=g.stuck[month(id)]===p
      g.events.push(own?'own':'take')
      tax+=own?2:1
      delete g.stuck[month(id)]
    }
    const picked=found.length===2?[choice]:found
    g.field=remove(g.field,picked)
    captures.push(id,...picked)
  }
  if(m.bomb){
    const matches=same(g.field,a)
    g.field=remove(g.field,matches)
    captures.push(...matches,...m.bomb)
    tax++
    take(d,m.pickDraw)
  }else if(a>=0 && month(a)===month(d)){
    const matches=same(g.field,a)
    if(matches.length===1 && g.hands[p].length){
      g.field.push(a,d)
      g.stuck[month(a)]=p
      g.events.push('ppuk')
    }else{
      if(matches.length!==1){
        g.events.push(matches.length===0?'jjok':'ttadak')
        tax++
      }
      captures.push(...matches,a,d)
      g.field=remove(g.field,matches)
    }
  }else{
    take(a,m.pick)
    take(d,m.pickDraw)
  }
  g.won[p].push(...captures)
  if(!g.field.length && g.hands[p].length){g.events.push('sweep');tax++}
  if(g.hands[p].length) steal(g,tax)
  if(captures.includes(32)) g.phase='cup'
  else decide(g)
}
function play(g,option){
  const m=g.move,p=g.turn,h=g.hands[p]
  if(option==='bomb'||option==='shake'){
    g.shakes[p].push(month(m.card))
    g.events.push(option)
  }
  if(option==='bomb'){
    m.bomb=same(h,m.card)
    g.hands[p]=remove(h,m.bomb)
    g.hands[p].push(-1,-1)
  }else h.splice(h.indexOf(m.card),1)
  m.choices=m.card<0?[]:same(g.field,m.card)
  g.phase=m.choices.length===2?'pick':'placed'
}
export function options(g){
  switch(g.phase){
    case 'play': return [...new Set(g.hands[g.turn])]
    case 'offer': return g.turn===0?[g.move.offer,'plain','reselect']:[g.move.offer,'plain']
    case 'pick': case 'pickDraw': return g.move.choices
    case 'cup': return ['double','animal']
    case 'ask': return ['go','stop']
    case 'placed': case 'revealed': return ['advance']
    default:return []
  }
}
// One action at a time, including the two automatic animation steps.
// Every phase is serializable so resuming never draws a second card.
export function act(g,value){
  if(!options(g).includes(value)) throw Error('Invalid '+g.phase+' action '+value)
  g.events=[]
  const p=g.turn
  switch(g.phase){
    case 'play':{
      g.move={card:value,before:points(g,p).parts}
      if(value>=0 && same(g.hands[p],value).length===3 && !g.shakes[p].includes(month(value))){
        g.move.offer=same(g.field,value).length?'bomb':'shake'
        g.phase='offer'
      }else play(g,'plain')
      break
    }
    case 'offer':
      // No cards have moved yet. Only the human can withdraw the pending offer.
      if(value==='reselect'){g.move=null;g.phase='play'}
      else play(g,value)
      break
    case 'pick': g.move.pick=value;g.phase='placed';break
    case 'placed':{
      const m=g.move
      m.draw=g.deck.pop()
      m.choices=same(g.field,m.draw)
      g.phase=m.choices.length===2 && month(m.draw)!==month(m.card)?'pickDraw':'revealed'
      break
    }
    case 'pickDraw':g.move.pickDraw=value;g.phase='revealed';break
    case 'revealed':resolve(g);break
    case 'cup':g.cup[p]=value==='double';decide(g);break
    case 'ask':
      if(value==='stop'){g.events.push('stop');end(g,p)}
      else{g.go[p]++;g.threshold[p]=points(g,p).total+1;g.events.push('go');next(g)}
      break
  }
  return g
}
// Only the acting player's cards and public information enter the strategy.
export function view(g){
  const p=g.turn
  return {phase:g.phase,hand:g.hands[p],field:g.field,mine:g.won[p],other:g.won[1-p],
    cup:g.cup[p],otherCup:g.cup[1-p],choices:options(g),go:g.go[p]}
}
export function choose(v,level=1,random=Math.random){
  const {phase,choices,hand,field,mine,other,cup,otherCup,go}=v
  const rand=a=>a[Math.floor(random()*a.length)]
  function best(a,rate){
    return a.map(c=>[c,rate(c)]).sort((a,b)=>b[1]-a[1])[0][0]
  }
  if(phase==='offer')return choices[0]==='bomb'||level>0?choices[0]:'plain'
  if(phase==='ask'){
    const threat=score(other,otherCup).total
    return hand.length>1 && go<2 && threat<5 && random()<(level===0?.28:.55)?'go':'stop'
  }
  if(phase==='cup')return score(mine,true).total>=score(mine,false).total?'double':'animal'
  function weight(c){
    let w=({광:5,열:2.5,띠:2,피:1,쌍:4})[kind(c)]
    for(const set of Object.values(sets))if(set.includes(c)){
      w+=set.filter(id=>mine.includes(id)).length*2
      if(level===2) w+=set.filter(id=>other.includes(id)).length
    }
    return w
  }
  if(phase==='play'){
    const hits=hand.filter(c=>c>=0 && same(field,c).length)
    if(level===0) return rand(hits.length?hits:hand)
    return best(hits.length?hits:hand,c=>{
      if(c<0)return 0
      const f=same(field,c)
      if(!f.length)return -weight(c)+random()
      const add=f.length===2?[best(f,weight)]:f
      const gain=score([...mine,c,...add],cup).total-score(mine,cup).total
      return weight(c)+add.reduce((n,id)=>n+weight(id),0)+gain*level*2+random()
    })
  }
  if(phase==='pick'||phase==='pickDraw')return level===0?rand(choices):best(choices,weight)
  return choices[0]
}
