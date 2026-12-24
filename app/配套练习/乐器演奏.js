import {mountAccompaniment,pianoLesson} from './钢琴伴奏.js'
import {moment} from './课堂事件.js'

const families={
 guitar:'I3 R24 I4',bass:'R25 R26 I5',drums:'I7 I8 I9 I10 R27 L12',
 bow:'I6 I11 I12 R29',wind:'I13 I14 I15 R28',layers:'I18 L24 S12'
}
const hints={
 guitar:'点弦试听。沿琴弦上下划动可连续拨弦，圆点标出左手按弦的位置。',
 bass:'点音名拨弦，观察换音时手指移到哪一品。数字从琴枕开始数。',
 drums:'点鼓面或镲片试听。每格半拍，点格子听这一刻的组合。',
 bow:'点声部单听。弓的移动表示拉奏，金色标记提示当前发声位置。',
 wind:'点下方音符试听，比较每个音持续多久。空拍时气流停止。',
 layers:'点声部可以单听，点「合奏」恢复全部。每列一拍。'
}
const kit={36:'底鼓',38:'军鼓',42:'踩镲',48:'高通鼓',45:'低通鼓'}
const pitch=n=>n.track==='drum'?kit[n.pitch]:n.spelling||['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][n.pitch%12]+(Math.floor(n.pitch/12)-1)
const make=(root,tag,cls,txt='')=>{
 const el=document.createElement(tag);el.className=cls;el.textContent=txt
 if(tag==='button')el.type='button'
 root.append(el);return el
}
const txt=(x,y,t,cls='')=>`<text x="${x}" y="${y}" class="${cls}">${t}</text>`
const line=(x,y,u,v,w=2,stroke='currentColor')=>`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke-width="${w}" stroke="${stroke}" stroke-linecap="round"/>`
const slot=(id,label,body)=>`<g data-hit="${id}" role="button" tabindex="0" aria-label="${label}">${body}</g>`
const scene=(box,h,label,body)=>{
 box.innerHTML=`<svg viewBox="0 0 600 ${h}" class="syScene" role="group" aria-label="${label}">${body}</svg>`
 return box.firstElementChild
}
const button=(parent,label,run)=>{
 const b=make(parent,'button','syPlayPart',label);b.onclick=run;return b
}
const stop=()=>document.dispatchEvent(new Event('musicstop'))
const speed=panel=>Number(panel.q('select')?.value)||1
const asVersion=v=>[1,'B','b','1'].includes(v)?true:[0,'A','a','0'].includes(v)?false:null
function pageVersion(panel,page){
 const v=asVersion(page?.version)
 if(v!=null&&!!panel.alt!==v){stop();panel.q('[data-switch]').click()}
}
function targets(svg,fire,drag=false){
 const get=e=>e.target.closest('[data-hit]')?.dataset.hit
 svg.onclick=e=>{if(!drag||!e.detail){const id=get(e);if(id)fire(id)}}
 svg.onkeydown=e=>{
  const id=get(e)
  if(id&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();if(!e.repeat)fire(id)}
 }
 if(!drag)return
 let last
 svg.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary)return
  last=get(e)
  if(!last)return
  svg.setPointerCapture(e.pointerId);fire(last)
 }
 svg.onpointermove=e=>{
  if(!svg.hasPointerCapture(e.pointerId))return
  const node=document.elementFromPoint(e.clientX,e.clientY)
  if(!node||!svg.contains(node))return
  const id=node.closest('[data-hit]')?.dataset.hit
  if(id&&last&&id!==last){
   const order=[...svg.querySelectorAll('[data-hit]')].map(el=>el.dataset.hit)
   const i=order.indexOf(last),j=order.indexOf(id)
   for(let k=i+Math.sign(j-i);k!==j;k+=Math.sign(j-i))fire(order[k])
   fire(id);last=id
  }
 }
 svg.onlostpointercapture=()=>{last=null}
}
// 从低音弦向高音弦排列。标准定弦，品位按实际 MIDI 音高反算。
export function strings({code,box,tools,sample,alt,play,report,family}){
 const bass=family==='bass',sweep=code==='I3'
 const opens=bass?[28,33,38,43]:[40,45,50,55,59,64]
 const pos=bass?{41:1,48:2,52:3,53:3,55:3}:{48:1,55:2,60:3,64:4,67:5}
 const notes=sample.notes.filter(n=>n.track!=='drum')
 const first=bass?8:1,y=i=>46+i*(bass?47:35)
 const label=sweep?(alt?'↑ 上扫 · 高音先响':'↓ 下扫 · 低音先响'):code==='I4'?(alt?'时值示意 · 响半拍':'自然延音 · 响一拍'):bass?'四弦贝斯':'吉他 · 交替拨弦'
 let art='<rect x="54" y="26" width="389" height="215" rx="8" fill="#704532"/><rect x="443" y="26" width="140" height="215" rx="12" fill="#a46536"/><circle cx="505" cy="132" r="61" fill="#291d1b" stroke="#e3ae6b" stroke-width="5"/>'
 for(let i=0;i<6;i++)art+=line(62+62*i,27,62+62*i,239,i===0&&!bass?7:2,'#d2bd9d')+txt(93+i*62,17,first+i+' 品','fret')
 const map=new Map()
 opens.forEach((open,i)=>{
  const row=[...new Set(notes.filter(n=>pos[n.pitch]===i).map(n=>n.pitch))].sort((a,b)=>a-b)
  const string=opens.length-i,mid=y(i)
  art+=txt(27,mid+6,string+' 弦','fret')
  const base=line(59,mid,570,mid,5-i*.63,row.length?'#eee1c8':'#aa9078')
  if(!row.length){art+=base+txt(535,mid+5,'×','mute');return}
  art+=base
  row.forEach((p,k)=>{
   const n=notes.find(n=>n.pitch===p),fret=p-open,x=93+(fret-first)*62
   const l=string+' 弦 '+fret+' 品 · '+pitch(n)
   map.set(p,{n,l,mid,x})
   // 同一根弦上有多个品位时，每个命中区域只延伸到相邻品位的中点。
   const left=k===0?58:x-(p-row[k-1])*31,right=k===row.length-1?575:x+(row[k+1]-p)*31
   art+=slot(p,l,`<rect x="${left}" y="${mid-17}" width="${right-left}" height="34" fill="transparent"/><path d="M${x} ${mid}H${Math.min(570,right)}" class="vibrate" pointer-events="none"/><rect x="${x-24}" y="${mid-15}" width="48" height="30" rx="14" class="pressDot"/>`+txt(x,mid+6,pitch(n),'onDot'))
  })
 })
 art+='<g class="pick" visibility="hidden"><path d="M-12 -11 Q2 -18 13 -8 L2 12 Q-1 15 -12 -11" fill="#ffc765" stroke="#392308" stroke-width="2"/></g>'
 const svg=scene(box,250,label,art),pick=svg.querySelector('.pick')
 if(sweep){const z=make(box,'div','pluckLegend');make(z,'span','','左手 · 按住圆点所在品位');make(z,'span','','右手 · 在音孔处扫弦')}
 const fire=id=>{
  const item=map.get(+id)
  play([{...item.n,start:0}],item.n.dur,item.l,true)
 }
 targets(svg,fire,true)
 if(sweep){
  button(tools,'↓ 下扫',()=>playDirection(false))
  button(tools,'↑ 上扫',()=>playDirection(true))
  function playDirection(up){
   const ordered=[...notes].sort((a,b)=>up?b.pitch-a.pitch:a.pitch-b.pitch)
   play(ordered.map((n,i)=>({...n,start:notes[i].start,dur:notes[i].dur})),sample.opts.endBeat,up?'上扫 · 从高音弦开始':'下扫 · 从低音弦开始')
  }
 }else if(code==='R24'){
  button(tools,'拍弦',()=>play([{pitch:38,track:'drum',instrument:'guitarHit',start:0,dur:.5,vel:.52}],.5,'拍弦 · 吉他制弦声'))
 }else for(const [p,{n}] of map)button(tools,pitch(n),()=>fire(p))
 return {label,draw({active,t,all}){
  const now=active.at(-1),hit=map.get(now?.pitch)
  for(const el of svg.querySelectorAll('[data-hit]'))el.classList.toggle('isOn',active.some(n=>n.pitch===+el.dataset.hit))
  pick.setAttribute('visibility',hit?'visible':'hidden')
  if(hit){
   pick.setAttribute('transform','translate(504 '+hit.mid+')')
   report(hit.l+(sweep?' · '+(all[0].pitch>all.at(-1).pitch?'上扫':'下扫'):''))
  }else if(now)report('拍弦 · 吉他制弦声')
  else if(t>=0)report(code==='I4'?'短音 · 后半拍留空':'休止')
 }}
}

// 各鼓面可单独敲击。播放时仅在起音处落槌，延音不重复触发。
function drums({code,box,tools,sample,play,report}){
 const pads=[[48,253,52,57,30],[45,395,65,69,37],[42,86,83,77,16],[36,319,160,83,70],[38,142,167,77,32]]
 let art=line(86,70,86,224,5,'#92a5b3')+line(143,180,143,232,5,'#92a5b3')+line(399,87,428,226,5,'#92a5b3')+line(306,75,306,167,7,'#92a5b3')
 for(const [p,x,y,w,h] of pads){
  const cym=p===42,kick=p===36
  let body=''
  if(!kick&&!cym)body+=`<path d="M${x-w} ${y}v30a${w} ${h} 0 0 0 ${w*2} 0v-30" fill="#844735" stroke="#cebda7" stroke-width="3"/>`
  if(cym)body+=`<ellipse cx="${x}" cy="${y+10}" rx="${w}" ry="${h}" fill="#bc8236" stroke="#f8d68e" stroke-width="3"/>`
  body+=`<ellipse class="skin" cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${cym?'#f1d395':kick?'#a5c4d9':'#e8ddcc'}" stroke="#697985" stroke-width="5"/>`+txt(x,y+6,kit[p],'onDot')
  body+=line(x+w*.65,y-5,x+w*.65+28,y-36,6,'#eda04b').replace('<line','<line class="beater"')
  art+=slot(p,kit[p],body)
 }
 const svg=scene(box,245,'点鼓面和踩镲演奏，每格半拍',art)
 svg.setAttribute('viewBox','0 0 482 245')
 targets(svg,id=>{
  const n=sample.notes.find(n=>n.pitch===+id)||{pitch:+id,track:'drum',instrument:'drum',vel:.75}
  play([{...n,start:0,dur:.5}],.5,kit[id],true)
 })
 const cells=make(tools,'div','syCells')
 const end=sample.opts.endBeat
 const order=[42,38,36,48,45].filter(p=>sample.notes.some(n=>n.pitch===p))
 const showGrid=code==='L12'||(order.length>1&&end<=4)
 const lanes=showGrid?[42,38,36].filter(p=>code==='L12'||order.includes(p)):[]
 if(showGrid){
  cells.classList.add('kitGrid')
  const legend=make(cells,'div','kitLegend')
  make(legend,'small','','拍位')
  for(const p of lanes){
   const b=button(legend,kit[p],()=>play(sample.notes.filter(n=>n.pitch===p),end,'单听'+kit[p]))
   b.disabled=!order.includes(p)
   b.setAttribute('aria-label','单听'+kit[p])
  }
 }
 cells.style.setProperty('--beats',end*2)
 for(let i=0;i<end*2;i++){
  const t=i/2,notes=moment(sample.notes,t).attack
  const name=notes.map(n=>kit[n.pitch]+(n.vel>.86?'重':n.vel<.35?'轻':'')).join('、')||'空'
  const b=button(cells,i%2?'和':String(1+Math.floor(t)%4),()=>play(notes.map(n=>({...n,start:0,dur:.5})),.5,name))
  b.setAttribute('aria-label','第 '+(1+Math.floor(t))+' 拍'+(i%2?'后半':'')+' · '+name)
  b.title=b.getAttribute('aria-label')
  b.dataset.cueStart=t
  if(showGrid){
   const heading=b.textContent
   b.replaceChildren();make(b,'small','kitCount',heading)
   for(const p of lanes){
    const dot=make(b,'i','kitDot')
    dot.dataset.active=String(notes.some(n=>n.pitch===p))
    dot.setAttribute('aria-hidden','true')
   }
  }else make(b,'small','',notes.map(n=>kit[n.pitch]+(n.vel>.86?'重':n.vel<.35?'轻':'')).join('、')||'–')
 }
 let doubled=false
 button(tools,'听两轮',()=>{
  if(code==='L12'&&end===4&&!doubled){
   doubled=true
   cells.style.setProperty('--beats',16)
   for(const b of [...cells.querySelectorAll(':scope > button')]){
    const copy=b.cloneNode(true)
    copy.dataset.cueStart=String(+b.dataset.cueStart+end)
    copy.onclick=b.onclick;copy.classList.remove('cueSpot','syNow')
    copy.title='第二小节 · '+b.title
    copy.setAttribute('aria-label',copy.title)
    cells.append(copy)
   }
  }
  play([...sample.notes,...sample.notes.map(n=>({...n,start:n.start+end}))],end*2,'连续两轮')
 })
 return {label:code==='L12'?'底鼓、军鼓与踩镲':code==='I9'?'踩镲 · 听轻重':'架子鼓 · 点鼓面试听',draw({active,t,manual}){
  const hit=active.filter(n=>t-n.start<Math.min(.35,n.dur))
  for(const pad of svg.querySelectorAll('[data-hit]'))pad.classList.toggle('isOn',hit.some(n=>n.pitch===+pad.dataset.hit))
  const idx=manual||t<0?-1:Math.floor((t%(doubled?end*2:end))*2)
  for(const b of cells.querySelectorAll(':scope > button'))b.classList.toggle('syNow',+b.dataset.cueStart*2===idx)
  if(t>=0&&!manual)report('第 '+(Math.floor(t)%4+1)+' 拍'+(t%1>=.5?'后半':'')+' · '+(active.filter(n=>n.start===Math.floor(t*2)/2).map(pitch).join('、')||'空'))
 }}
}
function groups(code,sample){
 const {notes}=sample
 const list=[]
 for(const n of notes){
  const chord=notes.filter(o=>o.start===n.start)
  const low=n.pitch<60,top=n.pitch===Math.max(...chord.map(o=>o.pitch))
  const i=low?2:top?0:1
  ;(list[i]??=[]).push(n)
 }
 return list.map((row,i)=>({row,label:(code==='I12'?['中提琴','','大提琴']:code==='R29'?['旋律','','长音']:['旋律','和声','低音'])[i]})).filter(Boolean)
}
function bow({box,tools,sample,code,alt,play,report}){
 const rows=['I12','R29'].includes(code)?groups(code,sample):[{row:sample.notes,label:code==='I6'?'低音提琴':'小提琴'}]
 const pluck=code==='I6'&&!alt
 let art=''
 rows.forEach(({row,label},i)=>{
  const y=75+i*136
  // 俯视琴桥，弓横过琴弦。按起音重置弓位，保持音不中断。
  art+=slot(i,label,`<g transform="translate(0 ${y})">
    <path d="M20 -8 Q-1 -61 67 -55 Q94 -51 103 -25 Q144 -5 158 -45 C232 -94 290 -25 258 0 C290 25 232 94 158 45 Q144 5 103 25 Q94 51 67 55 Q-1 61 20 8Z" fill="#ae592e" stroke="#f2c186" stroke-width="3"/>
    <path d="M44 -16 L196 -23 V23 L44 16Z" fill="#432720"/>
    <path d="M212 -24V24" stroke="#ffe4a3" stroke-width="7"/>
    ${[-12,-4,4,12].map(d=>line(18,d,256,d,1.6,'#f5ddbd')).join('')}
    <g class="bowMove">${pluck?'<path d="M184 -51 Q201 -53 206 -44 L195 -7 Q188 2 181 -12Z" fill="#ffd174"/>':line(180,-53,193,53,6,'#f2bc81')+line(188,-53,201,53,3,'#fff5cb')}</g>
    <circle class="bowPulse" cx="189" cy="0" r="10" fill="#ffd16a"/>
    ${txt(424,-12,label,'instName')}${txt(424,21,'','nowPitch')}
    </g>`)
  button(tools,'听'+label,()=>play(row,sample.opts.endBeat,label))
 })
 if(rows.length>1)button(tools,'▶ 合奏',()=>play(sample.notes,sample.opts.endBeat,'合奏'))
 const svg=scene(box,rows.length*136+12,'点琴身单听各声部',art)
 if(code==='I12'){
  for(const [i,{row,label}] of rows.entries()){
   const g=svg.querySelector('[data-hit="'+i+'"]>g')
   g.setAttribute('transform',i?'translate(204 20) rotate(90) scale(.91)':'translate(12 108) rotate(-12) scale(.49)')
   g.querySelector('.instName').remove();g.querySelector('.nowPitch').remove()
   if(i)g.insertAdjacentHTML('beforeend',line(264,0,286,0,6,'#bdc9cf'))
   const y=67+i*137
   const trace=row.map(n=>line(323+n.start*84,y+37-(n.pitch-row[0].pitch)*7,323+(n.start+n.dur)*84-6,y+37-(n.pitch-row[0].pitch)*7,9,'currentColor')).join('')
   g.parentElement.insertAdjacentHTML('beforeend',txt(352,y-22,label,'instName')+txt(495,y-26,'','nowPitch')+trace)
  }
 }
 // 单一声部也保留下一音提示。
 if(rows.length===1){
  const ns=rows[0].row
  for(const n of ns)button(tools,pitch(n),()=>play([{...n,start:0}],n.dur,pitch(n)))
 }
 targets(svg,id=>{const {row,label}=rows[+id];play(row,sample.opts.endBeat,label)})
 return {label:pluck?'拨奏 · 听声音衰减':code==='I11'?(alt?'短奏 · 留出间隔':'连奏 · 音与音相接'):code==='I6'?'拉奏 · 保持两拍':'弦乐 · 分声部听',draw({t,active,reduced}){
  rows.forEach(({row},i)=>{
   const g=svg.querySelector('[data-hit="'+i+'"]')
   const n=active.find(n=>row.some(e=>e.pitch===n.pitch))
   const k=n?row.findIndex(e=>e.start===n.start&&e.pitch===n.pitch):0
   const f=n?Math.min(1,(t-n.start)/n.dur):0
   const delta=!n||reduced?0:pluck?-22*Math.min(1,f*5):((code==='I11'&&!alt?(t/sample.opts.endBeat):k%2?1-f:f)-.5)*46
   g.querySelector('.bowMove').setAttribute('transform','translate(0 '+delta+')')
   g.classList.toggle('isOn',!!n&&(!pluck||f<.18))
   g.querySelector('.nowPitch').textContent=n?pitch(n):t>=0?'休止':row.map(pitch).join('  ')
  })
  if(t>=0)report(active.map(pitch).join(' + ')||'收弓 · 留空')
 }}
}

function wind({code,box,tools,sample,alt,play,report}){
 const flute=code==='I13',brass=code==='I15',clar=code==='R28'||code==='I14'&&!alt
 const label=flute?'长笛':brass?(alt?'圆号声部':'小号声部'):clar?'单簧管':'双簧管'
 const metal='#e9bb68',silver='#d0dee2'
 let art=''
 if(brass){
  art='<g fill="none" stroke="#edc375" stroke-width="11"><path d="M70 47H375a26 26 0 0 1 0 52H190a18 18 0 0 1 0 -36H440"/><path d="M418 64 Q487 63 531 21V113Q487 72 418 72Z" fill="#c39346"/></g>'
  if(alt)art='<g fill="none" stroke="#edc375" stroke-width="10"><path d="M75 23H268a52 52 0 1 1 -52 52a38 38 0 1 1 39 38Q183 113 183 77Q183 39 333 57L420 61"/><path d="M395 57Q490 61 524 15L533 117Q476 75 395 68Z" fill="#c39346"/></g>'
  else for(const x of [230,265,300])art+=line(x,29,x,103,17,metal)+line(x-9,24,x+9,24,5,metal)
 }else{
  art=flute?line(60,70,545,70,27,silver)+'<ellipse cx="105" cy="68" rx="14" ry="9" fill="#253e4d"/>':
   `<path d="M64 68 L132 54 H469 Q512 ${clar?54:52} 548 ${clar?27:42} V${clar?111:95} Q508 84 469 84 H132Z" fill="#19202c" stroke="#9ba8b7" stroke-width="3"/>`+line(56,69,121,69,clar?12:6,clar?'#303e4d':'#efc97e')
  for(const x of [150,280,460])art+=line(x,51,x,87,6,'#9ca9b8')
  for(const x of [181,213,245,334,366,398])art+=`<circle cx="${x}" cy="70" r="10" stroke="#788c9c" stroke-width="3" fill="#d7e6e9"/>`
 }
 const end=sample.opts.endBeat,starts=[...new Set(sample.notes.map(n=>n.start))]
 art+=line(50,151,550,151,6,'#658790')+'<path class="breath" d="M50 151H550" stroke="#ffbe5b" stroke-width="8" stroke-linecap="round" />'
 art+=txt(300,197,'','airLabel')
 const svg=scene(box,214,label+' · 气息与时值',slot('all','听完整示范',art))
 targets(svg,()=>play(sample.notes,end,label))
 const cells=make(tools,'div','syAir')
 for(const at of starts){
  const ns=sample.notes.filter(n=>n.start===at),dur=ns[0].dur
  const b=button(cells,ns.map(n=>flute&&n.pitch===64?'E4 · Mi':pitch(n)).join(' + '),()=>play(ns.map(n=>({...n,start:0})),dur,ns.map(pitch).join(' + '),true))
  b.style.flexGrow=dur;b.dataset.at=at
  const gap=(starts.find(x=>x>at)??end)-at-dur
  if(gap>0)make(cells,'span','airRest',flute?'吸气':'休止').style.flexGrow=gap
 }
 return {label:label+(brass?' · 合奏':code==='R28'?' · 实际发声':' · 气息'),draw({active,t,reduced,manual}){
  const sounding=active.length>0
  const text=sounding?'吹奏 · '+active.map(pitch).join(' + '):t<0?(flute&&alt?'第二拍后半换气':'点乐器听完整示范'):flute?'换气 · 留出半拍':'休止'
  svg.querySelector('.breath').setAttribute('stroke-dasharray',(sounding?(reduced?500:Math.max(1,500*Math.min(1,(t-active[0].start)/active[0].dur))):0)+' 520')
  svg.querySelector('.airLabel').textContent=text
  for(const b of cells.children)b.classList.toggle('syNow',sounding?active.some(n=>manual?b.textContent.includes(pitch(n)):n.start===+b.dataset.at):t>=0&&b.tagName==='SPAN')
  if(t>=0)report(code==='R28'?'实音 '+active.map(pitch).join(' '):text)
 }}
}
function layers({code,box,tools,sample,play,report}){
 const parts=groups(code,sample),end=sample.opts.endBeat
 const lines=parts.map(({row,label})=>{
  const el=make(box,'div','syLayer')
  el.style.setProperty('--beats',end)
  button(el,'▶ '+label,()=>play(row,end,'单听'+label))
  for(let t=0;t<end;t++){
   const live=moment(row,t).active
   const b=button(el,live.map(pitch).join(' ')||'—',()=>play(live.map(n=>({...n,start:0})),1,label+' · '+live.map(pitch).join(' '),true))
   b.disabled=!live.length
   b.setAttribute('aria-label',label+'第 '+(t+1)+' 拍 '+(live.map(pitch).join(' ')||'休止'))
  }
  return {row,el,label}
 })
 button(tools,'▶ 合奏',()=>play(sample.notes,end,'合奏'))
 for(const {label,row} of parts)button(tools,'去掉'+label,()=>play(sample.notes.filter(n=>!row.includes(n)),end,'去掉'+label)).disabled=parts.length<2
 return {label:code==='I18'?'听声部何时进入':'分声部试听 · 每列一拍',draw({t,active,manual}){
  const labels=[]
  for(const {row,el,label} of lines){
   const live=active.filter(n=>row.some(m=>n.pitch===m.pitch&&(manual||n.start===m.start)))
   if(live.length)labels.push(label)
   for(let i=1;i<el.children.length;i++)el.children[i].classList.toggle('syNow',!!live.length&&(manual?live.some(n=>el.children[i].textContent.includes(pitch(n))):Math.floor(t)===i-1))
  }
  if(t>=0)report(labels.join(' + ')||'休止')
 }}
}
const views={guitar:strings,bass:strings,drums,bow,wind,layers}
export function mountInstrument(panel,graphic,c){
 const code=c.code
 if(pianoLesson(c)){
  const dispose=mountAccompaniment(panel,graphic,c)
  dispose.family='piano'
  dispose.hint='手指从拇指到小指编号 1 至 5。按琴键上的电脑键位弹奏。'
  const setPianoPage=dispose.setPage
  dispose.setPage=page=>{pageVersion(panel,page);setPianoPage(page)}
  dispose.setPage(c.page)
  return dispose
 }
 const family=Object.keys(families).find(k=>families[k].split(' ').includes(code))
 if(!family)return null
 const original=panel.q('svg'),oldDisplay=original.style.display
 original.style.display='none'
 const root=make(graphic,'section','keyStudy syEnsemble')
 root.dataset.family=family;root.dataset.instrument=code
 const head=make(root,'div','syPartHead')
 const title=make(head,'strong','')
 const status=make(head,'span','')
 const box=make(root,'div','syInstrument')
 const tools=make(root,'div','syPlayTools')
 const report=s=>{if(status.textContent!==s)status.textContent=s}
 const idle=()=>report((panel.alt?'B':'A')+' 版')
 let ui,sample,epoch=0,timer,solo=false
 const reset=()=>{epoch++;clearTimeout(timer);solo=false}
 const paint=(t,active,reduced=false,all=sample.notes,manual=false)=>{
  if(!ui)return
  const list=active?moment(all,t).active:[]
  ui.draw({t:active?t:-1,active:list,all,manual,reduced:reduced||panel.q('input').checked})
  if(!active)idle()
 }
 const halt=()=>{reset();paint(0,false)}
 async function play(notes,end,text,tap=false){
  if(!tap||!solo)stop()
  reset()
  const own=epoch,engine=panel.engine
  engine.setVolume(Number(document.getElementById('vol')?.value??.25))
  report(text)
  try{
   if(tap&&notes.length){
    solo=true
    const ms=Math.max(80,60000*end/(sample.opts.bpm*speed(panel)))
    paint(0,true,false,notes,true);report(text)
    timer=setTimeout(()=>{if(epoch===own)halt()},ms)
    await Promise.all(notes.map(n=>engine.playOne(n.pitch,{...n,dur:ms/1000,reverb:0})))
    return
   }
   if(!notes.length){report('空拍 · 不发声');return}
   await engine.play(notes,{...sample.opts,endBeat:end,speed:speed(panel)},{
    onProgress:t=>{if(own===epoch&&t>=0)paint(t,true,false,notes)},
    onEnd:()=>{if(own===epoch)halt()}
   })
  }catch{if(own===epoch){halt();report('请检查音频输出后重试。')}}
 }
 function version(){
  reset();box.replaceChildren();tools.replaceChildren()
  sample=panel.pair[+panel.alt]
  ui=views[family]({box,tools,code,family,alt:panel.alt,sample,play,report})
  title.textContent=ui.label
  paint(0,false)
 }
 panel.keyVersion=version
 panel.keyFrame=(t,active,reduced)=>paint(t,active,reduced)
 panel.keyFrame.lesson=code
 document.addEventListener('musicstop',halt)
 function dispose(){
  reset();document.removeEventListener('musicstop',halt)
  if(panel.keyVersion===version){delete panel.keyFrame;delete panel.keyVersion;original.style.display=oldDisplay}
  root.remove()
 }
 dispose.family=family;dispose.hint=hints[family]
 dispose.setPage=page=>{
  root.dataset.pageKind=page?.kind||'intro'
  pageVersion(panel,page)
  if(sample!==panel.pair[+panel.alt])version()
 }
 dispose.setPage(c.page)
 return dispose
}
