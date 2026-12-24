(()=>{
'use strict'
const $=id=>document.getElementById(id),link=window.pianoLink
const bed=$('bed'),board=$('board'),nav=$('overview'),pedal=$('pedal')
const names='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
const name=n=>names[n%12]+(Math.floor(n/12)-1)
const black=n=>[1,3,6,8,10].includes(n%12)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const valid=n=>Number.isInteger(n)&&n>=21&&n<=108
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on))
const keys=new Map(),whites=[],down=new Map(),held=new Map(),demos=new Set()
let spread=false
let state={},signature='',hide=false,showNames=false,start=0,count=14,manual=false,connected=false
let sustaining=false,pedalPointer=null,drag=null,timer
const fingers=new Map()
let free=false,twoRows=false,falling=false,range=null
const highlights=new Map()
const xAt=n=>falling&&range?range.pos.get(n):keys.get(n)?.x
const local=()=>free||falling
try{
 free=localStorage.getItem('sy-free')==='1'
 twoRows=localStorage.getItem('sy-double')==='1'
}catch{}
const double=()=>free&&twoRows
const masked=()=>local()||hide||state.hidden
for(let n=21;n<=108;n++){
 const sharp=black(n),x=whites.length+(sharp?0:.5)
 const key=document.createElement('button'),mini=document.createElement('i')
 key.type='button';key.className=sharp?'key black':'key'
 mini.className=sharp?'black':'white'
 key.dataset.midi=String(n);key.tabIndex=-1
 key.setAttribute('aria-label',name(n));pressed(key,false)
 const tag=document.createElement('small'),dot=document.createElement('b')
 tag.textContent=name(n);key.append(dot,tag)
 mini.style.left=(x-(sharp?.305:.5))*100/52+'%'
 board.append(key);$('mini').append(mini)
 keys.set(n,{key,mini,tag,x,sharp})
 if(!sharp)whites.push(n)
}
// Keep WebKit's automatic page recoloring off the instrument. DOM keys handle touch and accessibility.
const palette={study:'#c1b0ff',left:'#79bfff',right:'#ffa99b',demo:'#ffd084',mine:'#8ce0c5'}
const lower=document.createElement('canvas')
lower.id='pianoLower';lower.setAttribute('aria-hidden','true');bed.append(lower)
const faces=[$('pianoFace'),$('miniFace'),lower]
const split=whites.indexOf(60)
function rowSpec(low){
 if(!double())return {offset:start,length:count}
 return low?{offset:0,length:split}:{offset:split,length:52-split}
}
let drawPending=false,fullPaint=true
const dirty=new Set(),trail=new Map()
let trailFrame=0
function refreshTrail(){
 trailFrame=0
 const now=ctx?.currentTime||0
 for(const [n,entry] of trail){
  if(now>=entry.at&&!entry.lit){entry.lit=true;repaint(n)}
  if(now>=entry.at+.052||ctx?.state!=='running'){trail.delete(n);repaint(n)}
 }
 if(trail.size)trailFrame=requestAnimationFrame(refreshTrail)
}
function trailKey(n,at){
 if(!ctx||muted||!valid(n))return
 trail.set(n,{at,lit:false})
 if(!trailFrame)trailFrame=requestAnimationFrame(refreshTrail)
}
function repaint(n){
 if(valid(n))dirty.add(n)
 else fullPaint=true
 if(drawPending)return
 drawPending=requestAnimationFrame(flushLights)
}
function flushLights(){
 if(!drawPending)return
 cancelAnimationFrame(drawPending)
 drawPending=0
 for(const canvas of faces)render(canvas,canvas===faces[1])
 dirty.clear();fullPaint=false
}
function render(canvas,mini){
 const width=canvas.clientWidth,height=canvas.clientHeight
 if(!width||!height)return
 const ratio=Math.min(devicePixelRatio||1,2,4096/Math.max(width,height))
 const w=Math.round(width*ratio),h=Math.round(height*ratio)
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;fullPaint=true}
 const g=canvas.getContext('2d')
 if(!g)return
 g.setTransform(w/width,0,0,h/height,0,0)
 const {offset,length}=mini?{offset:0,length:52}:rowSpec(canvas===lower)
 const top=mini?4:0,H=height-2*top,unit=width/length
 let min=offset,max=offset+length
 // 触键只更新经过的局部区域和周边叠放的黑键。
 if(!fullPaint&&!mini){
  const xs=[...dirty].map(xAt).filter(x=>x>offset&&x<offset+length)
  if(!xs.length)return
  min=Math.min(...xs)-.65;max=Math.max(...xs)+.65
  g.save();g.beginPath();g.rect((min-offset)*unit,0,(max-min)*unit,height);g.clip()
 }
 g.clearRect(0,0,width,height)
 g.fillStyle='#11151b';g.fillRect(0,top,width,H)
 g.textAlign='center';g.textBaseline='middle'
 function box(x,y,b,d,r=0){
  g.beginPath()
  if(r&&g.roundRect)g.roundRect(x,y,b,d,r)
  else g.rect(x,y,b,d)
 }
 function gradient(x,y,stops){
  const grad=g.createLinearGradient(0,0,x,y)
  for(const [p,color] of stops)grad.addColorStop(p,color)
  return grad
 }
 const ivory=gradient(0,H,[[0,'#bcbec1'],[.06,'#fafafa'],[.25,'#ffffff'],[.87,'#ffffff'],[1,'#ededee']])
 for(const sharp of [false,true])for(const [n,k] of keys){
  if(k.sharp!==sharp||(!mini&&!visible(n)))continue
  const x=xAt(n)
  if(x==null||x<=offset||x>=offset+length||x<min-1.2||x>max+1.2)continue
  const center=(x-offset)*unit
  const kw=Math.max(.5,unit*(sharp?.61:1)-(mini?.65:1.35)),kh=H*(sharp?.61:1)
  const own=held.has(n),demo=demos.has(n)&&!masked(),lit=own?palette.mine:demo?palette.demo:highlights.has(n)?highlights.get(n):trail.get(n)?.lit?'#b2e3db':null
  const mark=masked()?null:palette[k.mark]
  g.save()
  g.translate(center-kw/2,top)
  if(mini){
   g.fillStyle=mark||lit||(sharp?'#151c26':'#aabace')
   g.fillRect(0,0,kw,kh)
   if(lit){g.fillStyle=lit;g.fillRect(0,kh-7,kw,7)}
   g.restore();continue
  }
  if(sharp){
   g.shadowColor='#0007';g.shadowOffsetY=4*ratio;g.shadowBlur=4*ratio
  }
  const edge=sharp?7:5,r=Math.min(5,kw*.18)
  box(0,0,kw,kh,[0,0,r,r])
  g.fillStyle=sharp?'#060607':'#b6b8ba';g.fill()
  g.shadowColor='transparent'
  box(0,0,kw,kh-edge,[0,0,r,r])
  g.fillStyle=lit||(sharp?gradient(kw,0,[[0,'#050506'],[.12,'#323336'],[.36,'#141416'],[.84,'#101113'],[1,'#030304']]):ivory)
  g.fill()
  if(sharp){g.strokeStyle='#ffffff37';g.lineWidth=1;g.stroke()}
  if(own&&demo){g.fillStyle=palette.demo;g.fillRect(0,kh-edge,kw,edge)}
  if(mark){
   const side=k.key.firstElementChild.textContent
   const size=Math.min(side?(sharp?11:14):9,kw*.39,kh*.095)
   const cy=kh*(sharp?.57:.755)
   g.beginPath();g.arc(kw/2,cy,size,0,Math.PI*2)
   g.fillStyle=mark;g.fill();g.lineWidth=1.5;g.strokeStyle=sharp||lit?'#fff':'#0002';g.stroke()
   if(side&&size>=6){g.fillStyle='#101929';g.font='bold '+Math.round(size*1.14)+'px sans-serif';g.fillText(side,kw/2,cy+.5)}
  }
  if(!k.tag.hidden){
   const labelWidth=double()?width/Math.max(split,52-split)*(sharp?.61:1)-1.35:kw
   const compact=sharp&&labelWidth<21
   const size=Math.min(sharp?14:18,labelWidth*(compact?.72:sharp?.46:.56),kh*.16)
   if(size>=8){
    g.fillStyle=sharp&&!lit?'#fff':'#172433'
    g.font='600 '+size+'px sans-serif'
    g.fillText(compact?names[n%12]:name(n),kw/2,kh-edge-Math.max(size*.85,kh*.075),kw-2)
   }
  }
  if(document.activeElement===k.key){g.strokeStyle='#3983cf';g.lineWidth=2;g.strokeRect(2,2,kw-4,kh-4)}
  g.restore()
 }
 if(falling&&range?.seam>0&&!mini){g.fillStyle='#08111e';g.fillRect(range.seam*unit-3,0,6,H)}
 if(!fullPaint&&!mini)g.restore()
 if(mini){
  const x=start*unit,len=count*unit
  g.fillStyle='#0a172944';g.fillRect(0,top,x,H);g.fillRect(x+len,top,width-x-len,H)
  g.strokeStyle='#fff';g.lineWidth=2;box(x+1,1,len-2,height-2,4);g.stroke()
  g.fillStyle='#fff'
  for(const edge of [x,x+len]){box(edge-2.5,height/2-9,5,18,2);g.fill()}
 }
}
for(const el of document.querySelectorAll('.legend span')){
 const dot=document.createElement('canvas');dot.width=dot.height=24
 const g=dot.getContext('2d');if(!g)continue
 g.fillStyle=palette[el.className];g.beginPath();g.arc(12,12,11,0,Math.PI*2);g.fill()
 dot.setAttribute('aria-hidden','true');el.prepend(dot);el.classList.add('swatch')
}
board.addEventListener('focusin',repaint);board.addEventListener('focusout',repaint)
for(const face of faces)new ResizeObserver(repaint).observe(face)
function paint(n){
 repaint(n)
 const k=keys.get(n);if(!k)return
 const own=held.has(n),demo=demos.has(n)&&!masked()
 for(const el of [k.key,k.mini]){
  el.classList.toggle('ownOn',own)
  el.classList.toggle('demoOn',demo)
 }
 pressed(k.key,own)
}
function markings(){
 const ask=masked(),left=new Set(ask?[]:state.left),right=new Set(ask?[]:state.right)
 const study=new Set(ask?[]:state.keys)
 let generic=false
 for(const [n,{key,mini,tag}] of keys){
  const which=left.has(n)?'left':right.has(n)?'right':study.has(n)?'study':''
  keys.get(n).mark=which
  if(which==='study')generic=true
  for(const el of [key,mini]){
   el.classList.remove('marked','left','right','study')
   if(which)el.classList.add('marked',which)
  }
  key.firstElementChild.textContent=which==='left'?'左':which==='right'?'右':''
  tag.hidden=!showNames&&n%12!==0
  key.setAttribute('aria-label',name(n)+({left:' 左手',right:' 右手',study:' 本课'}[which]||''))
  paint(n)
 }
 $('lessonMark').hidden=!generic;$('leftMark').hidden=!left.size;$('rightMark').hidden=!right.size
 $('demoMark').hidden=!!ask
 $('hints').disabled=!!state.hidden;pressed($('hints'),!ask)
 $('hints').textContent=state.hidden?'课堂盲练':hide?'显示提示':'隐藏提示'
 pressed($('names'),showNames)
}
function visible(n){
 const k=keys.get(n)
 if(falling&&range)return range.pos.has(n)
 return k&&(double()||k.x>start&&k.x<start+count)
}
function layout(){
 repaint()
 start=clamp(Math.round(start),0,52-count)
 board.style.width=falling||double()?'100%':5200/count+'%'
 board.style.left=falling||double()?'0%':-100*start/count+'%'
 const width=bed.clientWidth/count
 for(const [n,{key,x,sharp,tag}] of keys){
  const size=sharp?.61:1
  const {offset,length}=double()?rowSpec(n<60):{offset:0,length:falling?count:52}
  key.style.left=((xAt(n)??0)-offset-size/2)*100/length+'%';key.style.width=size*100/length+'%'
  key.style.top=double()&&n<60?'50%':'0%'
  key.style.height=(double()?50:100)*(sharp?.61:1)+'%'
  key.hidden=!visible(n)
  key.tabIndex=n===(falling?range?.white:whites)?.[start+Math.floor(count/2)]?0:-1
  tag.style.fontSize=Math.min(sharp?14:18,width*(sharp?.258:.43))+'px'
  key.firstElementChild.style.fontSize=Math.min(15,width*(sharp?.31:.41))+'px'
 }
 $('window').style.left=start*100/52+'%';$('window').style.width=count*100/52+'%'
 const row=falling&&range?range.white:whites
 const label=name(row[start])+' – '+name(row[start+count-1])
 $('range').textContent=falling&&range.seam>0?name(row[0])+'–'+name(row[range.seam-1])+' / '+name(row[range.seam])+'–'+name(row.at(-1)):double()?'A0 – C8':label
 const missed=[...keys.values()].some(k=>k.key.hidden&&k.key.classList.contains('marked'))
 $('fit').hidden=!missed||!spread
 $('range').hidden=!$('fit').hidden
 if(!timer&&!held.size&&!$('feedback').className&&!masked())$('feedback').textContent=missed&&spread?'横屏更适合双手弹奏':'拖动小键盘切换音区'
 nav.setAttribute('aria-valuenow',start);nav.setAttribute('aria-valuemax',52-count);nav.setAttribute('aria-valuetext',label)
 $('minus').disabled=count===52;$('plus').disabled=count<=minimum()
}
const minimum=()=>clamp(Math.floor(bed.clientWidth/100),4,9)
function autoRange(all=false){
 if(falling)return layout()
 if(free){start=0;count=52;manual=false;spread=false;layout();return}
 const a=masked()?[]:[...state.keys||[],...state.left||[],...state.right||[]].filter(valid).map(n=>keys.get(n).x)
 const center=keys.get(!masked()&&valid(state.focus)?state.focus:60).x
 const first=a.length?Math.min(...a):center,last=a.length?Math.max(...a):center
 const portrait=bed.clientWidth<630&&innerHeight>innerWidth
 const limit=all?52:portrait?8:clamp(Math.floor(bed.clientWidth/30),7,52)
 spread=portrait&&a.length>0
 const normal=portrait?8:clamp(Math.round(bed.clientWidth/58),7,22)
 count=clamp(Math.max(normal,Math.ceil(last-first+3)),minimum(),limit)
 start=(first+last-count)/2
 if(last-first+1>count){
  const nearest=a.reduce((best,x)=>Math.abs(x-center)<Math.abs(best-center)?x:best,a[0])
  start=clamp(nearest-count/2,first-1,last-count+1)
 }
 manual=false;layout()
}
function move(x){manual=true;start=x;layout()}
function zoom(amount){
 const middle=start+count/2
 count=clamp(count+amount,minimum(),52)
 move(middle-count/2)
}
$('minus').onclick=()=>zoom(Math.max(2,Math.round(count/4)))
$('plus').onclick=()=>zoom(-Math.max(2,Math.round(count/5)))
$('center').onclick=()=>autoRange()
$('fit').onclick=()=>{autoRange(true);notice('已显示本课全部琴键',true,2000)}
function pos(e){const r=nav.getBoundingClientRect();return 52*(e.clientX-r.left)/r.width}
nav.onpointerdown=e=>{
 if(drag||e.button!==0)return
 nav.setPointerCapture(e.pointerId)
 const x=pos(e),zone=Math.min(24*52/nav.clientWidth,count*.28)
 const edge=Math.abs(x-start)<zone?'left':Math.abs(x-start-count)<zone?'right':''
 drag={id:e.pointerId,dx:x>=start&&x<start+count?x-start:count/2,edge,x,start,count}
 if(!edge)move(x-drag.dx)
}
nav.onpointermove=e=>{
 if(drag?.id!==e.pointerId)return
 const x=pos(e),shift=Math.round(x-drag.x)
 if(!drag.edge)return move(x-drag.dx)
 const left=drag.edge==='left',end=drag.start+drag.count
 count=clamp(drag.count+(left?-shift:shift),minimum(),left?end:52-drag.start)
 move(left?end-count:drag.start)
}
nav.onpointerup=nav.onpointercancel=nav.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
nav.onkeydown=e=>{
 const steps={ArrowLeft:-1,ArrowRight:1,Home:-52,End:52,PageUp:7,PageDown:-7}
 if(Object.hasOwn(steps,e.key)){e.preventDefault();move(start+steps[e.key])}
}
function notice(text,ok,ms=0){
 clearTimeout(timer);timer=null
 const el=$('feedback');el.textContent=!$('fit').hidden&&String(text).startsWith('拖动')?'横屏更适合双手弹奏':text;el.className=ok===true?'good':ok===false?'retry':''
 el.hidden=false;$('playing').hidden=true
 if(ms)timer=setTimeout(()=>notice(falling?waterfall.restoreHint():free?freeTip():state.hidden?'本页盲练，课堂提示已关闭':hide?'提示已隐藏，自由弹奏':'拖动上方小键盘切换音区'),ms)
}
// 在触键前解码本机音库。音频不会经网络回传。
let grand=null,loadingGrand=true
async function prepareKeys(){
 loadingGrand=true
 try{
  const mod=await import('./grand.js')
  grand=mod.grandPiano
  window.grandPiano=grand
  await grand.ready()
 }catch{grand=null}
 loadingGrand=false
 audioLabel()
 if(ctx&&!muted&&!held.size&&!falling)notice(grand?.status==='ready'?'三角钢琴已就绪':grand?.status==='partial'?'已载入单层钢琴录音':'钢琴录音载入失败，点声音按钮重试',undefined,2400)
}
prepareKeys()
let ctx,master,muted=false
const voices=new Map()
function audioLabel(){
 const on=!muted&&ctx?.state==='running'
 pressed($('audio'),!!on)
 const label=muted?'已静音':on?(loadingGrand?'载入中':grand?.status==='ready'?'三角钢琴':grand?.status==='partial'?'钢琴':'重载音库'):'开启声音'
 $('audio').title=grand?.status==='ready'?'Salamander Grand Piano · Alexander Holm · CC BY 3.0':'本地钢琴音色'
 $('audio').setAttribute('aria-label',on?'关闭本机声音':'开启本机声音');$('audio').querySelector('span').textContent=label
}
function unlock(){
 if(muted)return
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
   master=ctx.createDynamicsCompressor()
   master.threshold.value=-13;master.knee.value=12;master.ratio.value=5
   master.connect(ctx.destination);ctx.onstatechange=audioLabel
  }
  if(ctx.state!=='running')ctx.resume().then(audioLabel).catch(()=>notice('请轻点「开启声音」重试',false,3500))
  audioLabel()
 }catch{notice('本机音频不可用，仍可连接电脑',false,3500)}
}
function release(id,fast=false){
 const v=voices.get(id);if(!v)return
 voices.delete(id)
 v.lift(ctx.currentTime,fast)
}
function quiet(){for(const id of [...voices.keys()])release(id,true)}
function sound(n,id,at=0,gain=1){
 if(!ctx||muted||ctx.state==='closed')return
 release(id,true)
 if(voices.size>=30)release(voices.keys().next().value,true)
 const played=grand?.strike(ctx,master,n,Math.max(at,ctx.currentTime),gain*1.12,gain<.91)
 if(played){
  voices.set(id,played)
  played.source.onended=()=>{if(voices.get(id)===played)voices.delete(id)}
  return
 }
 if(!held.size||voices.size===0)notice(loadingGrand?'钢琴录音载入中，稍后再按一次':'钢琴录音未加载。点声音按钮重试',false,2000)
}
$('audio').onclick=()=>{
 if(!loadingGrand&&(!grand||grand.status==='loading')){
  muted=false;unlock();prepareKeys();audioLabel();return
 }
 if(!muted&&ctx?.state==='running'){muted=true;quiet();waterfall.mute?.()}
 else{
  muted=false;unlock()
  notice(loadingGrand?'正在载入三角钢琴…':grand?.status==='ready'?'三角钢琴 · Yamaha C5':grand?.status==='partial'?'钢琴采样 · 单层':'钢琴录音未载入，请点击重试',undefined,2200)
 }
 audioLabel()
}
function showPlaying(){
 const el=$('playing')
 el.textContent=[...held.keys()].sort((a,b)=>a-b).map(name).join(' · ')
 el.hidden=!held.size;$('feedback').hidden=!!held.size
}
function note(id,n,at=0,refresh=true){
 const old=down.get(id)
 if(old===n)return
 if(old!==undefined){
  down.delete(id)
  if(held.get(old)>1)held.set(old,held.get(old)-1)
  else{
   held.delete(old);if(!local())link?.note(old,false)
   if(!sustaining)release(old)
   paint(old)
  }
 }
 if(valid(n)){
  down.set(id,n)
  if(!held.has(n)){sound(n,n,at);if(!local())link?.note(n,true)}
  held.set(n,(held.get(n)||0)+1);paint(n)
  if(falling)waterfall.strike(n)
 }
 if(refresh)showPlaying()
}
function pedalChange(on){
 if(on===sustaining)return
 sustaining=on;pressed(pedal,on);$('pedalText').textContent=on?'延音开':'延音关';if(!local())link?.pedal(on)
 if(!on)for(const id of voices.keys())if(typeof id==='number'&&!held.has(id))release(id)
}
pedal.onpointerdown=e=>{
 if(pedalPointer||e.button!==0)return
 e.preventDefault();pedal.setPointerCapture(e.pointerId)
 pedalPointer={id:e.pointerId,time:performance.now(),was:sustaining}
 pedalChange(true)
}
pedal.onpointerup=pedal.onpointercancel=pedal.onlostpointercapture=e=>{
 if(pedalPointer?.id!==e.pointerId)return
 const tap=e.type==='pointerup'&&performance.now()-pedalPointer.time<280
 pedalChange(tap&&!pedalPointer.was);pedalPointer=null
}
pedal.onclick=e=>{if(e.detail===0&&e.pointerType!=='touch'&&!pedalPointer)pedalChange(!sustaining)}
// 用与绘制相同的键宽、黑键高度还原整条手指轨迹，不依赖每个键都收到 move。
const sharps=new Map([...keys].filter(([,k])=>k.sharp).map(([n,k])=>[k.x,n]))
function point(e,r){
 const u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height
 if(u<0||u>=1||v<0||v>=1)return null
 const low=double()&&v>=.5
 const {offset,length}=rowSpec(low)
 return {x:offset+u*length,y:double()?v*2-(low?1:0):v,low,offset,end:offset+length}
}
function pitch(p){
 if(!p)return undefined
 const center=Math.round(p.x)
 const map=falling?range.sharp:sharps
 if(p.y<.61&&center>p.offset&&center<p.end&&Math.abs(center-p.x)<.305&&map.has(center))return map.get(center)
 return (falling?range.white:whites)[Math.floor(p.x)]
}
function traverse(a,b,emit){
 if(a&&b&&a.low===b.low){
  const dx=b.x-a.x,dy=b.y-a.y,cuts=[0,1]
  const add=u=>{if(u>0&&u<1)cuts.push(u)}
  if(dy)add((.61-a.y)/dy)
  if(dx)for(let k=Math.floor(Math.min(a.x,b.x));k<=Math.ceil(Math.max(a.x,b.x));k++){
   add((k-a.x)/dx)
   if((falling?range.sharp:sharps).has(k)){add((k-.305-a.x)/dx);add((k+.305-a.x)/dx)}
  }
  cuts.sort((x,y)=>x-y)
  for(let j=1;j<cuts.length;j++){
   const u=(cuts[j-1]+cuts[j])/2
   emit(pitch({...a,x:a.x+u*dx,y:a.y+u*dy}))
  }
 }
 emit(pitch(b))
}
function glide(e){
 const f=fingers.get(e.pointerId)
 if(!f)return
 let last=down.get(e.pointerId)
 const events=[],emit=n=>{if(n!==last){events.push(n);last=n}}
 function follow(m){
  const pt=point(m,f.rect)
  traverse(f.pt,pt,emit);f.pt=pt
 }
 for(const sample of e.getCoalescedEvents?.()||[])follow(sample)
 follow(e)
 if(!events.length)return
 // 同一帧里跨过多键时按音频时钟错开起音，避免同时响成和弦。
 const now=ctx?.currentTime||0
 let at=Math.max(now,f.next)
 const gap=Math.min(.012,Math.max(.0025,(e.timeStamp-f.stamp)/1000/events.length),Math.max(.0008,(now+.135-at)/events.length))
 for(const n of events){
  trailKey(n,at)
  note(e.pointerId,n,at,false)
  if(valid(n))at+=gap
 }
 showPlaying();f.next=at;f.stamp=e.timeStamp
}
bed.onpointerdown=e=>{
 if(e.button!==0)return
 e.preventDefault();unlock();bed.setPointerCapture(e.pointerId)
 const rect=$('pianoFace').getBoundingClientRect()
 if(double())rect.height*=2
 const pt=point(e,rect)
 fingers.set(e.pointerId,{pt,rect,next:(ctx?.currentTime||0)+.006,stamp:e.timeStamp})
 note(e.pointerId,pitch(pt))
}
bed.onpointermove=e=>{if(fingers.has(e.pointerId)&&bed.hasPointerCapture(e.pointerId))glide(e)}
bed.onpointerup=bed.onpointercancel=bed.onlostpointercapture=e=>{
 if(!fingers.has(e.pointerId))return
 if(e.type==='pointerup')glide(e)
 fingers.delete(e.pointerId);note(e.pointerId,undefined)
}
bed.oncontextmenu=e=>e.preventDefault()
board.onkeydown=e=>{
 const n=Number(e.target.dataset.midi)
 if(!valid(n))return
 if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat){unlock();note('kbd',n)}}
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  const next=clamp(n+(e.key==='ArrowLeft'?-1:1),21,108)
  if(falling&&!visible(next)){
   const dir=next>n?1:-1
   for(let p=next;valid(p);p+=dir)if(visible(p)){keys.get(p).key.focus({preventScroll:true});break}
   return
  }
  if(!visible(next))move(keys.get(next).x-count/2)
  keys.get(next).key.focus({preventScroll:true})
 }
}
window.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key))note('kbd',undefined)})
board.onclick=e=>{
 if(e.detail!==0||e.pointerType==='touch')return
 const n=Number(e.target.closest('.key')?.dataset.midi)
 if(valid(n)){unlock();const id=Symbol();note(id,n);setTimeout(()=>note(id,undefined),350)}
}
function clearDemo(){
 for(const n of [...demos]){demos.delete(n);paint(n)}
}
function reset(){
 if(trail.size){trail.clear();repaint()}
 for(const id of [...down.keys()])note(id,undefined)
 fingers.clear();pedalPointer=null;drag=null;pedalChange(false);clearDemo();quiet()
}
function demo(n,on){
 if(!valid(n)||masked())return
 if(on){
  if(!visible(n)&&!manual&&!held.size)moveDemo(n)
  demos.add(n)
 }else demos.delete(n)
 paint(n)
}
function moveDemo(n){
 const positions=[...demos,n].map(note=>keys.get(note).x)
 const lo=Math.min(...positions),hi=Math.max(...positions)
 if(demos.size)count=Math.max(count,Math.min(52,Math.ceil(hi-lo+2)))
 start=(lo+hi-count)/2
 layout()
}
$('names').onclick=()=>{showNames=!showNames;markings()}
$('hints').onclick=()=>{
 if(state.hidden)return
 hide=!hide;clearDemo();markings();link?.hide(hide);autoRange()
 notice(hide?'提示已隐藏，自由弹奏':'已显示本课提示',undefined,2500)
}
function receive(s){
 const sig=JSON.stringify(s)
 if(sig===signature)return
 signature=sig;state=s
 waterfall.course(s)
 if(local())return
 reset()
 $('title').textContent=s.title||'钢琴演奏台';$('page').textContent=s.page||'自由弹奏'
 markings();autoRange()
 notice(state.hidden?'本页盲练，课堂提示已关闭':hide?'提示已隐藏，自由弹奏':'拖动上方小键盘切换音区')
}
function status(text,on){
 connected=!!on
 $('status').textContent=text;$('status').classList.toggle('online',connected)
 if(local()){if(!connected){state={};signature=''}return}
 if(!connected){reset();state={};signature='';markings();autoRange();notice('拖动上方小键盘切换音区');$('title').textContent='钢琴演奏台';$('page').textContent=text||'未连接电脑，仍可在本机弹奏'}
}
window.addEventListener('blur',reset)
window.addEventListener('pagehide',reset)
document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()})
let lastWidth=0
const resize=()=>{
 const width=bed.clientWidth
 if(!width||width===lastWidth)return
 lastWidth=width;reset()
 if(manual){count=clamp(count,minimum(),52);layout()}else autoRange()
}
function freeTip(){return double()?'上排 C4 – C8 · 下排 A0 – B3':'拖动小键盘选音区，点归位看全 88 键'}
let previousNames
const waterfall=window.makeWaterfall({
 beginnerNames(enabled){
  if(enabled&&previousNames===undefined){previousNames=showNames;showNames=true;markings()}
  if(!enabled&&previousNames!==undefined){showNames=previousNames;previousNames=undefined;markings()}
 },
 keys,whites,name,unlock,sound,release,reset,notice,held,flushLights,
 audio:()=>({ctx,master,muted}),
 display(view){
  range=view;start=0;count=view.white.length;manual=true;spread=false;layout()
 },
 light(n,color){if(color)highlights.set(n,color);else highlights.delete(n);repaint(n)}
})
function mode(){
 document.body.classList.toggle('fallMode',falling)
 pressed($('fallMode'),falling)
 document.body.classList.toggle('freeMode',free)
 document.body.classList.toggle('doubleMode',double())
 pressed($('freeMode'),free);pressed($('doubleMode'),double())
 link?.hide(local()||hide)
 if(falling){markings();waterfall.enter(state);return}
 if(free){
  $('title').textContent='自由演奏'
  $('page').textContent=double()?'中央 C 在上排最左侧，下排是低音区':'88 键 · 不跟随课堂翻页，不计入练习'
  markings();autoRange();notice(freeTip())
 }else if(signature){
  signature='';receive(state)
 }else status($('status').textContent,connected)
}
function change(which){
 reset()
 if(falling){waterfall.exit();falling=false;range=null}
 if(which==='fall'){falling=true;free=false}
 else if(which==='free')free=true
 else if(which==='class')free=false
 else if(free)twoRows=!twoRows
 try{localStorage.setItem('sy-free',free?'1':'0');localStorage.setItem('sy-double',twoRows?'1':'0')}catch{}
 mode()
}
$('freeMode').onclick=e=>{
 const choice=e.target.closest('span')
 const toFree=choice?choice===$('freeMode').lastElementChild:!free
 if(falling||free!==toFree)change(toFree?'free':'class')
}
$('fallMode').onclick=()=>{if(!falling)change('fall')}
$('doubleMode').onclick=()=>change('double')
window.playLibraryScore=take=>{
 if(!Array.isArray(take?.rows)||!take.rows.length)return
 if(!falling)change('fall')
 waterfall.loadRows({name:take.label||'来自电脑的参考谱'},take.rows,take.bpm)
 notice('参考谱已载入 · 点跟弹或示范开始')
}
window.stopLibraryScore=()=>{waterfall.mute();reset()}
if(location.protocol==='shengya:'){
 const bindings={KeyA:0,KeyW:1,KeyS:2,KeyE:3,KeyD:4,KeyF:5,KeyT:6,KeyG:7,KeyY:8,KeyH:9,KeyU:10,KeyJ:11,KeyK:12,KeyO:13,KeyL:14,KeyP:15,Semicolon:16}
 let base=60
 function keyInput(e){
  if(!falling||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat)return
  if(e.type==='keydown'&&['KeyZ','KeyX'].includes(e.code)){
   base=Math.max(12,Math.min(108,base+(e.code==='KeyZ'?-12:12)))
   notice('A 键对应 '+name(base)+' · Z / X 切换八度');return
  }
  if(!(e.code in bindings))return
  e.preventDefault()
  const n=base+bindings[e.code]
  if(e.type==='keyup')note(e.code,undefined)
  else if(keys.has(n)){unlock();note(e.code,n)}
 }
 window.libraryKey=keyInput
 window.addEventListener('keydown',keyInput)
 window.addEventListener('keyup',keyInput)
}

mode();resize()
new ResizeObserver(resize).observe(bed)
if(link)link.start({status,state:receive,demo,clear:()=>{if(!local())reset()},feedback:(t,ok)=>{if(!local())notice(t,ok,3200)}})
else status('连接组件未加载',false)
})()
