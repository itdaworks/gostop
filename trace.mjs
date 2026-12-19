// Trace closed ink contours and fit piecewise cubic curves in design units.
export function trace(data,id) {
  const w=400,h=624, stride=w+1
  const palette=['#090709','#fff','#e51b23','#ffca13','#095a9a','#008794','#ff9881']
  const hasBlue=[8,16,17,18,19,21,32,33,37,40,41,42,43,44].includes(id)
  const hasGold=[0,1,2,3,4,5,6,7,12,16,17,18,19,20,21,22,24,29,32,33,34,35,36,37,38,39,40,44,45].includes(id)
  const redLimit=[1,5,9,32,40,45,47].includes(id)?108:137
  const sakura=id>=8&&id<=11
  function ink(r,g,b) {
    const peak=Math.max(r,g,b),low=Math.min(r,g,b)
    if(sakura&&r>158&&r-g>30&&g>r*.407&&b>r*.31&&g<188)return 6
    if(peak-low<peak*.32+14)return .3*r+.55*g+.15*b>128?1:0
    if(r>g&&r>b){
      if(r<(sakura&&id!==9?148:redLimit))return 0
      if(hasGold&&g>r*.55&&g>b*1.4)return r+g>225?3:0
      if(sakura&&g>r*.41&&b>r*.32)return r+g>283?6:0
      return 2
    }
    if(id===4&&g>76)return 5
    if(hasBlue&&b>61&&b>r*1.4)return 4
    return g>132?1:0
  }
  const labels=new Uint8Array(w*h)
  for(let y=13;y<h-13;y++)for(let x=13;x<w-13;x++){
    const i=y*w+x,k=i*4
    labels[i]=ink(data[k],data[k+1],data[k+2])
  }
  const edges=palette.map(()=>new Map())
  function add(map,a,b){
    const old=map.get(a)
    map.set(a,old===undefined?b:[old,b])
  }
  for(let y=12;y<h-12;y++)for(let x=12;x<w-12;x++){
    const i=y*w+x,c=labels[i]
    if(!c)continue
    const q=y*stride+x, map=edges[c]
    if(c!==labels[i-w])add(map,q,q+1)
    if(c!==labels[i+1])add(map,q+1,q+stride+1)
    if(c!==labels[i+w])add(map,q+stride+1,q+stride)
    if(c!==labels[i-1])add(map,q+stride,q)
  }
  const xy=p=>Math.round(p[0])+' '+Math.round(p[1])
  function curve(points) {
    const n=points.length
    const pts=points.map((v,i)=>{
      let x=0,y=0
      for(let j=-3;j<=3;j++){
        const p=points[(i+j+n)%n], weight=4-Math.abs(j)
        x+=p[0]*weight;y+=p[1]*weight
      }
      return [x/16,y/16]
    })
    pts.push(pts[0])
    const dist=[0]
    for(let i=1;i<=n;i++)dist[i]=dist[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1])
    function tangent(a,b) {
      const s=Math.sign(b-a), k=a+s*Math.min(6,Math.floor(Math.abs(b-a)/3))
      const dx=pts[k][0]-pts[a][0],dy=pts[k][1]-pts[a][1],d=Math.hypot(dx,dy)||1
      return [dx/d,dy/d]
    }
    function fit(a,b){
      const len=dist[b]-dist[a], A=pts[a], B=pts[b]
      if(len<5||b-a<5)return 'L'+xy(B)
      const u=tangent(a,b),v=tangent(b,a)
      let aa=0,ab=0,bb=0,ax=0,bx=0,lineError=0
      for(let i=a+1;i<b;i++){
        const t=(dist[i]-dist[a])/len,s=1-t,f=3*s*s*t,g=3*s*t*t
        const dx=pts[i][0]-(s*s*s+f)*A[0]-(t*t*t+g)*B[0]
        const dy=pts[i][1]-(s*s*s+f)*A[1]-(t*t*t+g)*B[1]
        aa+=f*f;bb+=g*g;ab+=f*g*(u[0]*v[0]+u[1]*v[1])
        ax+=f*(u[0]*dx+u[1]*dy);bx+=g*(v[0]*dx+v[1]*dy)
        lineError=Math.max(lineError,(pts[i][0]-s*A[0]-t*B[0])**2+(pts[i][1]-s*A[1]-t*B[1])**2)
      }
      if(lineError<1.15)return 'L'+xy(B)
      const det=aa*bb-ab*ab
      const arm=d=>d>0&&d<len*.9?d:len/3
      const k=arm((ax*bb-bx*ab)/det),l=arm((bx*aa-ax*ab)/det)
      const P=[A[0]+k*u[0],A[1]+k*u[1]],Q=[B[0]+l*v[0],B[1]+l*v[1]]
      let err=0,split=0
      for(let i=a+1;i<b;i++){
        const t=(dist[i]-dist[a])/len,s=1-t
        const diff=d=>pts[i][d]-(s*s*s*A[d]+3*t*s*s*P[d]+3*s*t*t*Q[d]+t*t*t*B[d])
        const e=diff(0)**2+diff(1)**2
        if(e>err){err=e;split=i}
      }
      if(err>1.6){
        if(split-a<(b-a)*.1||b-split<(b-a)*.1)split=(a+b)>>1
        return fit(a,split)+fit(split,b)
      }
      return 'C'+xy(P)+' '+xy(Q)+' '+xy(B)
    }
    return 'M'+xy(pts[0])+fit(0,n>>1)+fit(n>>1,n)+'Z'
  }
  // Brush strokes of the five light seals, aligned with the original art.
  const seal={0:[305,546],8:[108,521],28:[104,522],40:[253,496],44:[106,94]}[id]
  const stamp=seal?'<g transform="translate('+seal.join(' ')+')"><circle r="64" fill="#e51b23"/><path fill="white" d="M-6-43Q7-48 5-35L1-14L-6-11L-6-34L-10-40ZM-31-26Q-9-23-16-12Q-21-8-26-17ZM11-19Q26-32 27-40Q39-38 31-31Q20-21 11-19ZM-35 3Q-23 4 12-13Q23-17 24-10Q24-7 14-6L-25 11Q-32 13-35 3ZM-14 6Q-6-4-3 3Q2 12-26 29L-46 37Q-26 24-14 6ZM4-4Q14-4 11 4Q3 28 13 28Q35 29 39 16L45 30Q48 38 22 38Q-6 38 0 15Z"/></g>':''
  const parts=[]
  for(let c=1;c<palette.length;c++){
    const map=edges[c]
    let path=''
    for(const start of map.keys()){
      let p=start,area=0
      const contour=[]
      do {
        const v=map.get(p)
        const q=Array.isArray(v)?v[0]:v
        if(Array.isArray(v))map.set(p,v[1])
        else map.delete(p)
        const x=p%stride,y=Math.floor(p/stride)
        contour.push([x,y])
        area+=x*Math.floor(q/stride)-y*(q%stride)
        p=q
      }while(p!==start)
      if(Math.abs(area)>=26)path+=curve(contour)
    }
    if(path)parts.push('<path fill="'+palette[c]+'" d="'+path+'"/>')
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 624" preserveAspectRatio="none">\n'+
    '<rect width="400" height="624" rx="22" fill="'+palette[2]+'"/>\n'+
    '<rect x="13" y="13" width="374" height="598" rx="24" fill="'+palette[0]+'"/>\n'+
    '<clipPath id="inset"><rect x="18" y="18" width="364" height="588" rx="19"/></clipPath>\n'+
    '<g clip-path="url(#inset)" fill-rule="evenodd">\n'+parts.join('\n')+stamp+'\n</g>\n</svg>\n'
}
