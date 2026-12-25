import {act,deal,points,options,view,choose,month,names,cardName,sets} from './game.mjs'
import {faces} from './cards.mjs'
import {enable,say,quiet,hit,beginRound,finishDeal,dismissPrompt} from './audio.mjs'

const table=document.querySelector('#table'),panel=document.querySelector('#panel')
const key='woorijip-match-v1'
const defaults={rate:100,balance:10000000,wins:0,losses:0,draws:0,level:0,speed:1.35,confirm:true,sound:true,voice:true}
let data,storageOK=true
try{data=JSON.parse(localStorage.getItem(key))}catch{storageOK=false}
// Keep the existing save format. Do not deal until the user starts a round.
data={...defaults,game:null,...data}
const money=n=>n.toLocaleString('ko-KR')+'원'
let game=data.game,selected=null,timer,message='',screen='',offline=false
let atHome=true
const appVersion=document.querySelector('meta[name="matgo-version"]')?.content
const portable=!!window.localVoices
let registration,updateNote='',newVersion=false,reloading=false
let checking=false,lastCheck=0
function updateStatus(note=updateNote){
  updateNote=note
  const status=panel.querySelector('#update-status')
  if(!status)return
  const saved=storageOK?'자동 저장 중':'저장 공간을 확인하세요'
  status.textContent=[saved,offline?'오프라인 준비 완료':'',note].filter(Boolean).join(' · ')
}
function applyAtHome(){
  if(!atHome||panel.open||document.hidden||!storageOK||reloading)return
  if(newVersion){
    reloading=true
    location.reload()
  }else if(registration?.waiting){
    registration.waiting.postMessage('APPLY_AT_HOME')
  }
}
async function checkVersion(force=false){
  applyAtHome()
  if(!registration||reloading||checking||registration.installing||registration.waiting)return
  if(!force&&Date.now()-lastCheck<60000)return
  if(!navigator.onLine)return updateStatus('인터넷 연결 시 업데이트를 확인해요')
  checking=true
  lastCheck=Date.now()
  try{
    await registration.update()
    if(!registration.installing&&!registration.waiting&&!newVersion)updateStatus('')
  }catch{updateStatus('나중에 업데이트를 다시 확인해요')}
  finally{checking=false}
}
function observeWorker(worker){
  if(!worker)return
  function changed(){
    if(worker.state==='installing')updateStatus(offline?'새 버전을 받고 있어요':'오프라인 사용을 준비하고 있어요')
    if(worker.state==='installed'&&registration.active){
      updateStatus('시작 화면에서 자동으로 업데이트돼요')
      applyAtHome()
    }
    if(worker.state==='redundant'&&registration.active!==worker&&!newVersion)
      updateStatus('나중에 업데이트를 다시 확인해요')
    if(worker.state==='activated'||worker.state==='redundant')worker.removeEventListener('statechange',changed)
  }
  worker.addEventListener('statechange',changed)
  changed()
}
async function startUpdates(){
  if(portable){offline=true;return}
  if(!('serviceWorker' in navigator)||location.protocol==='file:')return
  const sw=navigator.serviceWorker
  function readVersion(){
    if(!sw.controller)return
    offline=true
    updateStatus('')
    sw.controller.postMessage('VERSION')
  }
  sw.addEventListener('message',event=>{
    if(event.source!==sw.controller||event.data?.type!=='ACTIVE_VERSION')return
    newVersion=event.data.release!==appVersion
    if(newVersion){
      updateStatus('시작 화면에서 자동으로 업데이트돼요')
      applyAtHome()
    }
  })
  sw.addEventListener('controllerchange',readVersion)
  try{
    registration=await sw.register('./sw.js',{updateViaCache:'none'})
    registration.addEventListener('updatefound',()=>observeWorker(registration.installing))
    readVersion()
    observeWorker(registration.installing||registration.waiting)
    if(registration.active)checkVersion(true)
    window.addEventListener('online',()=>checkVersion(true))
    window.addEventListener('pageshow',event=>{if(event.persisted)checkVersion(true)})
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkVersion(true)})
    setInterval(()=>{if(!document.hidden)checkVersion()},30*60*1000)
  }catch{updateStatus('인터넷 연결을 확인한 뒤 다시 열어 주세요')}
}
const handIcons={
  pause:'M8 5V19M16 5V19',
  audio:'M11 4L5 9H2V15H5L11 20ZM15 9Q18 12 15 15M18 5Q25 12 18 19',
  muted:'M11 4L5 9H2V15H5L11 20ZM16 9L22 15M16 15L22 9'
}
function cloth(){
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  c.width=c.height=450
  const buf=ctx.createImageData(450,450)
  for(let p=0;p<buf.data.length;p+=4){
    const n=Math.random()*144+52
    buf.data.set([n,n,n,255],p)
  }
  ctx.putImageData(buf,0,0)
  for(let i=0;i<37500;i++){
    const x=Math.random()*450,y=Math.random()*450
    ctx.strokeStyle=Math.random()<.5?'#ffffff3c':'#0000003c'
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.random()*5-2,y-Math.random()*4);ctx.stroke()
  }
  document.documentElement.style.setProperty('--nap','url('+c.toDataURL()+')')
}
function save(){
  try{localStorage.setItem(key,JSON.stringify(data));storageOK=true}catch{storageOK=false}
}
function settle(){
  const result=game.result
  if(!result || result.paid)return
  const sign=result.winner===null?0:result.winner===0?1:-1
  result.rate=data.rate;result.amount=result.total*data.rate*sign
  data.balance+=result.amount
  data[sign===0?'draws':sign>0?'wins':'losses']++
  result.paid=true
}
const tool=(id,icon,title)=>`<button class="tool" data-action="${id}" aria-label="${title}"><svg viewBox="0 0 24 24"><path d="${handIcons[icon]}" ${icon==='pause'?'style="stroke-width:4"':''}/></svg></button>`
function card(id,action='',style='',cls=''){
  const tag=action?'button':'span'
  return `<${tag} ${action?'data-action="'+action+'"':''} class="card ${cls} ${id<0?'dummy':''}" data-card="${id}" style="${style}" aria-label="${cardName(id)}">${id<0?'<b>패<br>뒤집기</b>':'<img class="face" alt="" draggable="false" src="'+faces[id]+'">'}</${tag}>`
}
const back='<span class="back"></span>'
const canContinue=()=>!!game && game.phase!=='end'
const menuIcons={
  new:'M5 12h14M12 5v14',
  resume:'M7 4L20 12 7 20Z',
  settings:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  exit:'M12 2v10M6.5 5.8a8.7 8.7 0 1 0 11 0'
}
const icon=id=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="${id==='resume'?'currentColor':'none'}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${menuIcons[id]}"/></svg>`
function home(){
  clearSteal()
  clearTimeout(timer)
  quiet()
  panel.close()
  atHome=true
  selected=null;message='';screen=''
  table.classList.add('home')
  const ongoing=canContinue()
  const detail=ongoing?'나 '+points(game,0).total+'점　상대 '+points(game,1).total+'점':'저장된 판이 없어요'
  table.innerHTML=`<div class="frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <section class="brand">
      <div class="fan" aria-hidden="true">${card(8)}${card(28)}${card(0)}</div>
      <h1>우리집 <span>맞고</span></h1>
      <div class="record">${data.wins}승　${data.losses}패　${data.draws}무</div>
    </section>
    <nav class="start" aria-label="시작 메뉴">
      <button data-action="start" class="launch ${ongoing?'':'gold'}">${icon('new')}<span>새 게임</span></button>
      <button data-action="continue" class="launch ${ongoing?'gold':''}" ${ongoing?'':'disabled'} aria-label="이어하기" aria-describedby="saved-info">
        ${icon('resume')}<span>이어하기<small id="saved-info">${detail}</small></span>
      </button>
      <div class="minor">
        <button data-action="settings">${icon('settings')}설정</button>
        <button data-action="exit">${icon('exit')}종료</button>
      </div>
    </nav>${storageOK?'':'<p class="storage-error" role="alert">저장 공간이 부족하거나 차단되어 앱을 닫으면 기록이 사라질 수 있어요.</p>'}`
  checkVersion()
}
function playRound(){
  atHome=false
  table.classList.remove('home')
  close()
}
function requestNew(){
  if(!canContinue())return nextGame(!!game?.result)
  show('새 판을 시작할까요?','<p>지금 치던 판은 정산하지 않고 끝나요. 새로 시작하면 이전 판을 이어서 칠 수 없어요.</p>'+
    actions(btn('back','취소'),btn('new','새 판 시작','warn')),'reset')
}
function exitApp(){
  quiet();save()
  if(!storageOK && canContinue()){
    show('저장하지 못했어요','<p>지금 닫으면 치던 판이 사라질 수 있어요. 저장 공간을 확인해 주세요.</p>'+actions(btn('close','돌아가기','primary')),'storage')
    return
  }
  // Browsers may ignore window.close(). Leave usable instructions in that case.
  const standalone=matchMedia('(display-mode: standalone)').matches
  const guide=standalone?'태블릿의 최근 앱 화면에서 우리집 맞고를 위로 밀어 닫아 주세요.':'브라우저에서 이 탭을 닫아 주세요.'
  show('이제 닫으셔도 돼요','<p>'+guide+'</p>'+actions(btn('close','시작 화면으로','primary')),'exitGuide')
  window.close()
}
const who=p=>p?'상대':'나'
function player(p){
  const go=game.go[p]
  return `<button class="player" data-action="rack${p}" aria-label="${who(p)} 점수 보기"><b>${who(p)}</b><strong>${points(game,p).total}점</strong>${go?'<em>'+go+'고</em>':''}</button>`
}
const types={광:'광',열:'열끗',띠:'띠',피:'피'}
function rack(p){
  const {groups,pi}=points(game,p)
  const label=(p?'상대가':'내가')+' 먹은 패'
  const text=Object.entries(types).map(([k,t])=>t+' '+(k==='피'?pi:groups[k].length)).join(', ')
  const piles=Object.entries(types).map(([k,t])=>{
    const ids=groups[k],isPi=k==='피',count=isPi?pi:ids.length
    // Five physical junk cards per row. Double junk changes the total only.
    const cols=isPi?5:Math.max(1,ids.length)
    const rows=Math.max(1,Math.ceil(ids.length/cols))
    // CSS spreads the cards over the width of the pile (--step), so they overlap only as much as needed.
    const gaps=Math.max(1,cols-1)
    const drop=Math.min(1.25,2.1/Math.max(1,rows-1))
    const pile=ids.map((id,i)=>card(id,'','left:calc(var(--step) * '+(i%cols)+');top:'+Math.floor(i/cols)*drop+'em')).join('')
    const x=ids.length?(ids.length-1)%cols:0
    const y=(rows-1)*drop
    return `<span class="counter"><span class="category">${t}</span><span class="pile" style="--drop:${y}em;--last:${x};--gaps:${gaps}">${pile||'<span class="empty"></span>'}${count?'<b class="count"><span>'+count+'</span></b>':''}</span></span>`
  }).join('')
  return `<button class="rack" data-action="rack${p}" aria-label="${label}, ${text}. 자세히 보기">${piles}</button>`
}
function field(){
  const stacks=[]
  function put(c,chosen){
    if(c<0 || c===undefined)return
    const list=stacks.find(s=>chosen===undefined?month(s[0])===month(c):s.includes(chosen))
    if(list)list.push(c)
    else stacks.push([c])
  }
  for(const c of game.field)put(c)
  // Keep both alternatives visible, especially when choosing a ribbon or a plain card.
  for(let i=stacks.length-1;i>=0 && stacks.length<10;i--){
    if(stacks[i].length===2)stacks.splice(i+1,0,[stacks[i].pop()])
  }
  if(['placed','revealed','pick','pickDraw'].includes(game.phase)){
    const m=game.move
    for(const c of m.bomb||[m.card])put(c,m.pick)
    put(m.draw,m.pickDraw)
  }
  const n=stacks.length,cols=n<=3?n||1:Math.ceil(n/2),rows=n>3?2:1
  return `<div class="field" style="--cols:${cols};--rows:${rows};--cap:${Math.min(14,62/cols)}em">`+
    stacks.map((ids,i)=>'<div class="stack">'+ids.map((c,j)=>{
      const marked=selected!==null && selected>=0 && month(c)===month(selected)
      const offset=(j-(ids.length-1)/2)*(ids.length>2?10:22)
      return card(c,'','--rot:'+(((i*5+1)%9-4)*.85+j*2)+'deg;--offset:'+offset+'%',marked?'mark':'')
    }).join('')+'</div>').join('')+'</div>'
}
function hint(){
  if(message)return message
  if(game.phase==='end')return '정산으로 돌아가기'
  if(game.turn===1)return '상대 차례입니다'
  if(game.phase==='placed')return '패를 뒤집습니다'
  if(game.phase==='revealed')return '패를 확인하세요'
  if(selected!==null)return selected<0?'다시 누르면 뒤집습니다':'한 번 더 누르면 냅니다'
  return '낼 패를 누르세요'
}
function draw(){
  table.innerHTML=`<header><div class="identity">${player(1)}<div class="backs" aria-label="상대 손패 ${game.hands[1].length}장">${back.repeat(game.hands[1].length)}</div></div>${rack(1)}<div class="tools">${tool('mute',data.voice||data.sound?'audio':'muted',data.voice||data.sound?'소리 끄기':'소리 켜기')}<button class="tool pause" data-action="menu" aria-label="일시정지 메뉴"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${handIcons.pause}" style="stroke-width:4"/></svg>메뉴</button></div></header>
    <section class="board"><div class="playarea"><div class="deck">${game.deck.length?back:''}<small>${game.deck.length}장</small></div>${field()}</div></section>
    <div class="strip"><div class="identity">${player(0)}<button data-action="menu" class="cash" aria-label="가상 게임머니 ${money(data.balance)}"><span class="coin">₩</span>${money(data.balance)}</button></div>${rack(0)}${game.phase==='end'&&!message?'<button class="hint event" data-action="result">정산으로 돌아가기</button>':'<div class="hint '+(message?'event':'')+'" role="status">'+hint()+'</div>'}</div>
    <div class="hand">${game.hands[0].map((c,i)=>card(c,'hand'+i,'',selected===c?'mark selected':'')).join('')}</div>`
}
function positions(){
  const items=new Map()
  for(const el of table.querySelectorAll('[data-card],.deck,.backs')){
    const id=el.dataset.card??el.className
    items.set(String(id),el.getBoundingClientRect())
  }
  return items
}
function animate(before,phase,wasPlayer){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
  for(const el of table.querySelectorAll('[data-card]')){
    const id=el.dataset.card, bounds=el.getBoundingClientRect()
    let old=before.get(id)
    if(!old && id==game.move?.draw && phase==='placed')old=before.get('deck')
    if(!old && !wasPlayer && el.closest('.field'))old=before.get('backs')
    if(!old || id<0 || !bounds.width)continue
    const dx=old.x+old.width/2-bounds.x-bounds.width/2,dy=old.y+old.height/2-bounds.y-bounds.height/2
    if(Math.abs(dx)+Math.abs(dy)<6)continue
    const flip=phase==='placed'&&id==game.move?.draw
    const anim=el.animate([{translate:dx+'px '+dy+'px',scale:String(Math.min(3,old.height/bounds.height)),rotate:flip?'y 170deg':'0deg'},{translate:'0 0',scale:'1',rotate:'0deg'}],{duration:Math.min(405,310*data.speed),easing:'ease-out'})
    el.style.zIndex=10
    anim.onfinish=()=>el.style.zIndex=''
  }
}
// Show which junk card changed hands: from the loser's pile, to the middle, to the winner's pile.
const STEAL_TIME=2200
let stealTimer,stealView
function clearSteal(){
  clearTimeout(stealTimer)
  stealView?.remove();stealView=null
}
function showSteal(before,ids,loser){
  clearSteal()
  const time=STEAL_TIME*data.speed
  const view=stealView=document.createElement('div')
  view.className='steal'
  view.setAttribute('role','status')
  const what=ids.some(c=>c===32)?'국진':'피'
  view.innerHTML='<p>'+(loser===0?'내 '+what+' '+ids.length+'장을 <b>뺏겼어요</b>':'상대 '+what+' '+ids.length+'장을 <b>가져와요</b>')+'</p><div>'+ids.map(c=>card(c)).join('')+'</div>'
  document.body.append(view)
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    for(const el of view.querySelectorAll('[data-card]')){
      const id=el.dataset.card
      const real=table.querySelector('.rack [data-card="'+id+'"]')
      const mid=el.getBoundingClientRect()
      const at=r=>r&&r.height?{translate:(r.x+r.width/2-mid.x-mid.width/2)+'px '+(r.y+r.height/2-mid.y-mid.height/2)+'px',scale:String(r.height/mid.height)}:{translate:'0 0',scale:'1'}
      const still={translate:'0 0',scale:'1'}
      el.animate([at(before.get(id)),{...still,offset:.2},{...still,offset:.76},at(real?.getBoundingClientRect())],{duration:time,easing:'ease-in-out',fill:'forwards'})
      // The card travelling over the table stands in for the one in the pile until it lands.
      real?.animate([{opacity:0},{opacity:0}],{duration:time})
    }
  }
  stealTimer=setTimeout(clearSteal,time)
}
function show(title,html,mode,closable=false){
  clearTimeout(timer);clearSteal()
  screen=mode
  panel.dataset.screen=mode
  panel.innerHTML='<section class="panel"><div class="head"><h2 id="title">'+title+'</h2>'+(closable?'<button class="close" aria-label="닫기" data-action="close">×</button>':'')+'</div>'+html+'</section>'
  if(mode==='choice')panel.querySelector('.panel').insertAdjacentHTML('beforeend','<button class="choice-menu" data-action="menu">일시정지 메뉴</button>')
  panel.setAttribute('aria-labelledby','title')
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
}
const btn=(a,t,c='')=>`<button class="btn ${c}" data-action="${a}">${t}</button>`
const row=(a,b)=>'<div class="summary"><span>'+a+'</span><strong>'+b+'</strong></div>'
const actions=(...buttons)=>'<div class="actions">'+buttons.join('')+'</div>'
const resume=()=>btn('close','계속 치기','primary')
function close(){
  quiet()
  if(atHome)return home()
  panel.close();screen='';message='';draw();schedule()
}
function rackModal(p){
  const {groups,pi,parts,total}=points(game,p)
  const scoreText=Object.entries(parts).map(([k,v])=>names[k]+' '+v+'점').join(' · ')
  show((p?'상대':'내')+' 점수  '+total+'점','<p>'+(scoreText||'아직 점수가 없어요.')+'</p>'+
    Object.entries(types).map(([k,t])=>row(t,(k==='피'?pi:groups[k].length)+'장')+'<div class="collect">'+groups[k].map(c=>card(c)).join('')+'</div>').join('')+
    actions(resume()),'rack',true)
}
function menu(){
  quiet()
  show('잠시 쉬기','<div class="pause-list">'+resume()+btn('reset','새 판 시작')+btn('settings','설정')+
    btn('home','게임 종료','warn')+'</div><p class="pause-note">게임을 종료하면 지금 판을 저장하고 시작 화면으로 돌아가요.</p>','pause',true)
}
function settings(){
  const toggle=(id,label)=>`<div class="settings-row">${label}<button class="switch" role="switch" aria-checked="${data[id]}" data-action="toggle-${id}">${data[id]?'켜짐':'꺼짐'}</button></div>`
  const select=(id,label,values)=>`<label class="settings-row">${label}<select data-key="${id}">${values.map(([value,t])=>'<option value="'+value+'" '+(data[id]===value?'selected':'')+'>'+t+'</option>').join('')}</select></label>`
  show('설정',
    '<p>'+data.wins+'승 '+data.losses+'패 '+data.draws+'무　·　가상 '+money(data.balance)+'</p>'+
    select('level','상대 실력',[[0,'쉬움'],[1,'보통'],[2,'어려움']])+
    select('speed','진행 속도',[[1.35,'천천히'],[1,'보통'],[.6,'빠르게']])+
    select('rate','한 점당 금액',[[100,'100원'],[500,'500원'],[1000,'1,000원']])+
    toggle('confirm','두 번 눌러 패 내기')+toggle('sound','화투 소리')+toggle('voice','은지 음성')+
    '<p class="tiny">'+(portable?'파일':'앱')+' 버전 '+appVersion+'<br><span role="status" id="update-status"></span><br>음성·화투 소리 제공　elevenlabs.io</p>'+
    (data.balance<=0?actions(btn('refill','가상 1,000만 원 받기')):'')+
    actions(btn('help','도움말'),btn('back','완료','primary')),'settings',true)
  updateStatus()
}
function help(){
  show('이렇게 치세요',
    '<p>아래에서 낼 패를 누르세요. 두 번 누르기가 켜져 있으면 같은 패를 한 번 더 누르면 됩니다. 다른 패를 누르면 선택이 바뀝니다.</p>'+
    '<br><p>같은 월이 두 장이면 가져갈 패를 고르세요. 위쪽에는 상대가 먹은 패, 손패 바로 위에는 내가 먹은 패가 모여요. 모은 패를 누르면 크게 볼 수 있어요. 쌍피는 피 두 장으로 셉니다.</p>'+
    '<br><p>7점부터 고 또는 스톱을 고릅니다. 고를 한 뒤에는 점수가 올라야 다시 선택합니다. 1고와 2고는 각 1점씩 더하고, 3고부터는 고를 할 때마다 두 배입니다.</p>'+
    '<br><p>피박은 1~7피, 광박은 상대가 광이 없을 때 적용합니다. 고박, 멍따, 흔들기, 폭탄, 나가리 다음 판은 각각 두 배입니다. 마지막 차례에는 피를 뺏지 않습니다.</p>'+
    '<br><p>폭탄을 쓰면 빈 차례에 ‘패 뒤집기’를 선택할 수 있어요. 처음부터 한 곳에 같은 월 네 장이 나오면 새로 섞습니다. 게임머니는 현금 가치가 없습니다.</p>'+
    actions(btn('settings','돌아가기','primary')),'help',true)
}
// Read the settled round only. Use its original stake and bonus even on repeat visits.
function scoreDetails(){
  const r=game.result
  const categories={광:['triple','rise','four','five'],열:['animal','godori'],띠:['band','red','grass','blue'],피:['pi']}
  function side(p){
    const {groups,parts,pi,total}=points(game,p)
    const won=r.winner===p
    const rows=Object.entries(types).map(([k,t])=>{
      const ids=groups[k]
      const count=k==='피'&&pi!==ids.length?ids.length+'장 · '+pi+'피':ids.length+'장'
      const awards=categories[k].filter(id=>parts[id]).map(id=>names[id]+' '+parts[id]+'점')
      return `<div class="score-group">
        <div class="score-label"><strong>${t}</strong> ${count}</div>
        <div class="score-cards" style="--n:${ids.length||1}">${ids.map(id=>card(id)).join('')}</div>
        <div class="score-awards">${awards.join('<br>')||'0점'}</div>
      </div>`
    }).join('')
    return `<section class="score-side${won?' winner':''}">
      <h3><span>${p?'상대 패':'내 패'}${won?' <b>승</b>':''}</span>기본 ${total}점</h3>${rows}
    </section>`
  }
  let formula='<div>나가리 · 이번 판은 정산하지 않아요.<br>다음 판에 2배가 적용돼요.</div><strong>게임머니 변동 0원</strong>'
  if(r.winner!==null){
    const multiplier=r.factors.reduce((n,[,v])=>n*v,1)
    const factors=r.factors.map(([label,v])=>label+' ×'+v).join(' · ')
    const base=(r.winner?'상대':'내')+' 기본 '+r.base+'점'+(r.bonus?' + 고 추가 '+r.bonus+'점':'')
    formula=`<div>${base}<br>${factors||'추가 배수 없음'}</div>
      <div><strong>${r.base+r.bonus}점 × ${multiplier}배 = ${r.total}점</strong><br>점당 ${money(r.rate??data.rate)} · 내 게임머니 ${r.amount>0?'+':''}${money(r.amount)}</div>`
  }
  show('점수 자세히 보기','<div class="score-math">'+formula+'</div><div class="score-sides">'+side(0)+side(1)+'</div>','details')
  panel.querySelector('.head').insertAdjacentHTML('beforeend',btn('back','결과로 돌아가기','primary'))
  panel.querySelector('[data-action="back"]').focus({preventScroll:true})
}
// For the go/stop choice: the other player's score, and the cards behind each of my points.
function scoreSoFar(){
  const mine=points(game,0),other=points(game,1)
  const groupOf={pi:'피',animal:'열',band:'띠'}
  const rows=Object.entries(mine.parts).map(([key,value])=>{
    const ids=sets[key]??mine.groups[groupOf[key]??'광']
    // Double junk counts as two, so junk is given as its value rather than as a number of cards.
    const count=key==='pi'?mine.pi+'피':groupOf[key]?ids.length+'장':''
    return `<div class="score-group">
      <div class="score-label"><strong>${names[key]}</strong>${count&&' '+count}</div>
      <div class="score-cards" style="--n:${ids.length}">${ids.map(id=>card(id)).join('')}</div>
      <div class="score-awards">${value}점</div>
    </div>`
  }).join('')
  const theirs=Object.entries(other.parts).map(([key,value])=>names[key]+' '+value+'점').join(' · ')
  return `<div class="rival"><span>상대 점수${game.go[1]?' <em>'+game.go[1]+'고</em>':''}<small>${theirs||'아직 난 점수가 없어요'}</small></span><strong>${other.total}점</strong></div>
    <section class="score-side"><h3><span>내 점수</span>${mine.total}점</h3>${rows}</section>`
}
function promptChoice(){
  const phase=game.phase
  if(phase==='end'){
    const r=game.result
    const title=r.winner===null?'나가리':r.winner===0?'이겼습니다!':'상대가 이겼어요'
    let detail=r.winner===null?'<p>다음 판은 두 배로 계산합니다.</p>':
      row('기본 점수',r.base+'점')+(r.bonus?row('고 추가 점수','+'+r.bonus+'점'):'')+
      r.factors.map(([k,v])=>row(k,'× '+v)).join('')+
      '<p class="emph">'+r.total+'점 × '+money(r.rate??data.rate)+'　'+(r.amount>0?'+':'')+money(r.amount)+'</p>'
    show(title,detail+row('남은 게임머니',money(data.balance))+'<p class="tiny">'+data.wins+'승 '+data.losses+'패 '+data.draws+'무 · 가상 금액</p>'+
      actions(btn('details','점수 자세히 보기','details-btn'),btn('review','마지막 판 보기'),btn('home','시작 화면'),btn('again','한 판 더','primary')),'end')
  }else if(phase==='ask'){
    show('지금 '+points(game,0).total+'점입니다',scoreSoFar()+actions(btn('go',(game.go[0]+1)+'고 · 계속','primary'),btn('stop','스톱 · 끝내기','warn')),'choice')
  }else if(phase==='cup'){
    show('국진을 어떻게 쓸까요?','<div class="cup-card">'+card(32)+'<p>9월 국화 · 국진</p></div>'+actions(btn('animal','열끗'),btn('double','쌍피','primary')),'choice')
  }else if(phase==='offer'){
    const action=game.move.offer
    show(action==='shake'?'흔드시겠어요?':'폭탄을 쓰시겠어요?',
      '<p>'+(action==='shake'?'흔들고':'폭탄을 쓰고')+' 이기면 두 배입니다.</p>'+
      actions(btn('plain','한 장만 내기'),btn(action,names[action],'primary'),btn('reselect','다른 패 선택')),'choice',true)
  }else if(phase==='pick'||phase==='pickDraw'){
    show('가져갈 패를 누르세요','<p>'+(phase==='pick'?'낸 패':'뒤집은 패')+'와 같은 월이 두 장 있어요.</p><div class="options">'+options(game).map(c=>'<button data-action="pick'+c+'">'+card(c)+cardName(c).split(' ').at(-1)+'</button>').join('')+'</div>','choice')
  }
}
function schedule(delay=0){
  clearTimeout(timer)
  if(atHome||panel.open||document.hidden)return
  const phase=game.phase
  const auto=phase==='placed'||phase==='revealed'
  const wait=auto?(phase==='placed'?540:780):game.turn&&phase!=='end'?960:0
  function proceed(){
    if(atHome||panel.open||document.hidden)return
    if(message){message='';draw()}
    if(phase==='end'){
      if(data.voice)say(game.result.winner===null?'draw':game.result.winner===0?'win':'lose')
      promptChoice()
    }else if(auto)step('advance')
    else if(game.turn===1)step(choose(view(game),data.level))
    else if(phase!=='play'){
      if(data.voice && (phase==='ask'||phase==='cup'))say(phase==='ask'?'ask':'guk')
      promptChoice()
    }
  }
  if(delay||wait)timer=setTimeout(proceed,Math.max(delay,wait)*data.speed)
  else proceed()
}
function step(action){
  if(!options(game).includes(action))return
  clearTimeout(timer);clearSteal()
  const phase=game.phase,wasPlayer=game.turn===0
  finishDeal()
  const held=game.won[game.turn]
  const heldBefore=held.length
  // Cards only ever leave the other player's pile when junk is taken from them.
  const loser=1-game.turn,loserHad=[...game.won[loser]]
  const before=positions()
  selected=null;message=''
  act(game,action)
  const stolen=loserHad.filter(c=>!game.won[loser].includes(c))
  settle();save()
  if(data.sound){
    const landing=Math.round(Math.min(405,310*data.speed)*.7)
    if(phase==='placed')hit('flip',Math.max(0,landing-115))
    else if(phase==='offer'&&action==='bomb')hit('bombfx')
    else if((phase==='play'&&action>=0&&game.phase!=='offer')||(phase==='offer'&&action!=='reselect'))hit('slap',landing)
    else if(phase==='revealed'&&held.length>heldBefore)
      hit(game.events.includes('sweep')?'sweepfx':'pair')
    else if(phase==='pick'||phase==='pickDraw')hit('tap')
  }
  if(game.events.length){
    message=game.events.map(e=>e==='go'?game.go[wasPlayer?0:1]+'고!':names[e]+'!').join(' · ')
    if(message.length>13)message=game.events.slice(0,2).map(e=>names[e]+'!').join(' ')
    const cue=game.events.find(e=>e!=='take')
    if(cue&&data.voice){
      const key=cue==='go'&&game.go[wasPlayer?0:1]===3?'threego':cue
      const lead=cue==='bomb'?540:game.events.includes('sweep')?460:phase==='revealed'?175:0
      say(key,data.sound?lead:0)
    }
  }
  draw();animate(before,phase,wasPlayer)
  if(stolen.length)showSteal(before,stolen,loser)
  schedule(stolen.length?STEAL_TIME:message?1220:game.phase==='end'?800:phase==='revealed' && game.phase!=='play'?480:0)
}
function nextGame(again){
  quiet()
  const winner=game?.result?.winner
  if(data.balance<=0)data.balance=10000000
  data.game=game=deal(again?(winner??game.first):0,again && winner===null)
  save();selected=null;playRound()
  beginRound(data.sound,data.voice)
}
table.addEventListener('click',e=>{
  const action=e.target.closest('button')?.dataset.action
  if(!action)return
  enable()
  if(atHome){
    if(action==='start')return requestNew()
    if(action==='continue'&&canContinue())return playRound()
    if(action==='settings')return settings()
    if(action==='exit')return show('앱을 종료할까요?','<p>'+(canContinue()?'다음에 이어하기로 지금 판을 계속 칠 수 있어요.':'다음에 또 한 판 즐겨 보세요.')+'</p>'+actions(btn('close','취소'),btn('quit','종료','warn')),'exit')
    return
  }
  if(game.phase==='end' && (action==='menu'||action==='result'))return promptChoice()
  if(action==='mute'){
    if(data.sound||data.voice){data.unmute=[data.sound,data.voice];data.sound=false;data.voice=false;quiet()}
    else{[data.sound,data.voice]=data.unmute||[true,true];if(data.sound)hit('tap')}
    save();draw()
  }else if(action==='menu'){quiet();menu()}
  else if(action.startsWith('rack'))rackModal(+action.slice(-1))
  else if(action.startsWith('hand') && game.phase==='play' && !game.turn){
    const c=game.hands[0][+action.slice(4)]
    if(!data.confirm||selected===c)step(c)
    else{
      finishDeal()
      clearTimeout(timer);message='';selected=c
      if(data.sound)hit('tap')
      draw()
    }
  }
})
panel.addEventListener('change',e=>{
  const prop=e.target.dataset.key
  if(prop){data[prop]=Number(e.target.value);save()}
})
function submitChoice(choice){
  if(!options(game).includes(choice))return
  panel.close();screen='';dismissPrompt();step(choice)
}
function backFromPanel(){
  if(screen==='choice')return game.phase==='offer'?submitChoice('reselect'):menu()
  if(screen==='details'){
    promptChoice()
    panel.querySelector('[data-action="details"]').focus()
    return
  }
  if(screen==='help')return settings()
  if(['settings','reset'].includes(screen)&&!atHome)return menu()
  close()
}
panel.addEventListener('cancel',e=>{
  e.preventDefault()
  if(screen!=='end')backFromPanel()
})
panel.addEventListener('click',e=>{
  const a=e.target.closest('button')?.dataset.action
  if(!a)return
  enable()
  if(a==='close'||a==='back')return backFromPanel()
  if(a==='home'){save();return home()}
  if(a==='quit')return exitApp()
  if(a==='settings')return settings()
  if(a==='menu')return menu()
  if(a==='help')return help()
  if(a==='again'||a==='new')return nextGame(a==='again')
  if(a==='details'&&screen==='end')return scoreDetails()
  if(a==='review'){
    quiet();panel.close();screen='';message='';draw()
    return
  }
  if(a==='reset')return requestNew()
  if(a==='refill'){data.balance=10000000;save();return settings()}
  if(a.startsWith('toggle-')){
    const prop=a.slice(7)
    data[prop]=!data[prop];save()
    if(prop==='confirm')selected=null
    if(prop==='voice'||prop==='sound')quiet()
    if(prop==='voice'&&data.voice)say('godori')
    if(prop==='sound'&&data.sound)hit('slap')
    settings();return
  }
  if(screen==='choice')submitChoice(a.startsWith('pick')?Number(a.slice(4)):a)
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){clearTimeout(timer);quiet();if(!atHome)save()}
  else if(!panel.open)schedule()
})
cloth();save();home()
startUpdates()


