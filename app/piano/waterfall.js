// 所有时间以原曲秒为单位。音符、触键与琴面共用同一份音区映射。
window.makeWaterfall=({keys,whites,name,display,light,unlock,sound,release,reset,notice,held,beginnerNames,audio,flushLights})=>{
 const $=s=>document.getElementById('fall'+s),canvas=$('Canvas'),song=$('Song'),play=$('Play'),style=$('Style'),hand=$('Hand'),speed=$('Speed'),seek=$('Seek'),info=$('Info')
 const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
 const title=(s)=>s.length>36?s.slice(0,35)+'…':s
 const songs=new Map()
 function add(id,label,rows){
  songs.set(id,rows)
  let opt=[...song.options].find(o=>o.value===id)
  if(!opt){opt=new Option(label,id);song.add(opt)}
  opt.textContent=title(label)
 }
 const line=(pitches,beat=.72)=>pitches.flatMap((p,i)=>[p].flat().map(n=>[n,i*beat,beat*.83,'right']))
 add('first','入门 · 四个音',line([60,62,64,60]))
 // 长版以录音开始为零点，精简只删落点，不改变剩余音的位置。
 const longMenu=document.createElement('optgroup'),longs=new Map()
 const density=$('Density'),original=$('Original')
 const clock=t=>Math.floor(Math.max(0,t)/60)+':'+String(Math.floor(Math.max(0,t))%60).padStart(2,'0')
 const soloBook=window.soloScores||{},solo=()=>soloBook[song.value]
 const duet=()=>style.value==='duet'
 const duetOption=style.querySelector('option[value="duet"]')
 let accompaniment=[],accIndex=0
 function soloMenu(label,ids){
  const group=document.createElement('optgroup');group.label=label
  for(const id of ids){
   const s=soloBook[id];if(!s)continue
   songs.set(id,s.rows)
   group.append(new Option(s.title+' · '+clock(s.seconds),id))
  }
  song.append(group)
 }
 soloMenu('钢琴入门 · 白键练习',['mary','joy','twinkle'])

 const soloBox=$('PianoGuide')
 const actions=[
  ['听双手','auto','both'],['只听右手','auto','right'],['只听左手','auto','left'],
  ['我弹右手','duet','right'],['我弹左手','duet','left'],['等我弹对','wait','right']
 ]
 for(const [label,mode,side] of actions){
  const b=document.createElement('button');b.textContent=label
  b.onclick=()=>{endRef();soloBox.close();style.value=mode;hand.value=side;rebuild();start()}
  $('PianoActions').append(b)
 }
 const listenRef=$('Reference')
 let refNode,requestRef
 function endRef(){
  requestRef?.abort();requestRef=null
  if(refNode){refNode.onended=null;refNode.stop();refNode.disconnect();refNode=null}
  listenRef.textContent='听原录音 · 12 秒'
 }
 soloBox.addEventListener('close',endRef)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)endRef()})
 listenRef.onclick=async()=>{
  if(requestRef||refNode)return endRef()
  if(!buf||bufId!=="local"){
   listenRef.textContent='请先选择配套音频';return
  }
  unlock()
  const {ctx,master,muted}=audio()
  if(!ctx||muted){listenRef.textContent='请先返回琴键，打开声音';return}
  const job=requestRef=new AbortController()
  listenRef.textContent='读取中 · 点此取消'
  try{
   const decoded=buf
   if(requestRef!==job||!soloBox.open)return
   const level=ctx.createGain();level.gain.value=.38;level.connect(master)
   refNode=ctx.createBufferSource();refNode.buffer=decoded;refNode.connect(level)
   refNode.onended=()=>endRef();refNode.start(0,0,Math.min(12,decoded.duration))
   listenRef.textContent='停止原录音'
  }catch{
   if(requestRef===job){endRef();listenRef.textContent='录音暂不可用，仍可听下方简编'}
  }
 }
 function soloGuide(){
  endRef()
  listenRef.hidden=!(buf&&bufId==="local"&&song.value==="user-duet")
  pause()
  const d=solo()
  $('PianoArtist').textContent=d.artist+' · 钢琴简编'
  $('PianoTitle').textContent=d.title
  $('PianoListen').textContent=d.lesson
  $('PianoTip').textContent=d.tip
  if(!soloBox.open)soloBox.showModal()
  soloBox.scrollTop=0
 }
 $('PianoClose').onclick=()=>soloBox.close()
 function explainPart(){
  const selected=hand.value==='right'?'右手':'左手'
  if(duet())return hand.value==='right'?'你弹橙色右手，声芽弹左手。漏音也继续。':'你弹蓝色左手，声芽弹右手。漏音也继续。'
  if(style.value==='auto')return hand.value==='both'?'先听两层。橙色是右手，蓝色是左手。':'现在只听'+selected+'。点「分练」可以换另一层。'
  if(style.value==='wait')return '色条碰到绿线时按亮键，弹对才继续。'
  if(style.value==='test')return '按音高和起音时机评分。'
  return '只听你弹的音，漏了也继续。'
 }
 longMenu.label='导入曲目 · 全曲畅弹'
 song.append(longMenu)
 const fullSong=()=>longs.get(song.value)
 const flow=()=>style.value==='flow'
 let backing=true,source=null,buf=null,bufId='',loading=null,anchor=0
 function stopAudio(){
  loading?.abort();loading=null
  if(source){source.stop();source.disconnect();source=null}
 }
 $('UserAudio').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  pause();const id=importId;unlock()
  try{
   if(f.size>128*1024**2)throw Error()
   const {ctx}=audio(),b=await ctx.decodeAudioData(await f.arrayBuffer())
   if(id!==importId)return
   buf=b;bufId='local';song.value='user-full';song.onchange();buf=b;bufId='local';backing=true;controls();notice('已配对本机音频，请核对起点与速度。')
  }catch{notice('请选择可播放且不超过 128 MB 的音频。',false)}
 }
 const eligible=()=>!!fullSong()&&flow()&&+speed.value===1
 const available=()=>!!(fullSong()&&buf&&bufId===fullSong().id)
 function controls(){
  const d=fullSong()
  original.hidden=!d
  original.disabled=!eligible()||!available()
  const on=backing&&eligible()&&available()
  original.textContent=on?'原曲开':'原曲关'
  original.setAttribute('aria-pressed',String(!!on))
  density.hidden=!d
  info.classList.toggle('timeCode',!!d)
 }
 async function begin(){
  if(loading){pause();return}
  if(finished)rewind(first)
  unlock()
  const d=fullSong(),{ctx,master,muted}=audio()
  controls()
  if(d&&eligible()&&backing&&available()&&ctx&&!muted){
   const ctl=loading=new AbortController()
   play.textContent='取消'
   const timeout=setTimeout(()=>ctl.abort(),12000)
   try{
    if(bufId!==d.id){
     notice('正在从已配对电脑读取原曲…')
     bufId='';buf=null
     const bytes=await window.pianoLink.reference(d.id,ctl.signal)
     const decoded=await ctx.decodeAudioData(bytes)
     if(loading!==ctl||ctl.signal.aborted)throw Error('cancel')
     if(Math.abs(decoded.duration-d.seconds)>.3)throw Error('version')
     buf=decoded;bufId=d.id
    }
    if(loading!==ctl)return
    const level=ctx.createGain();level.gain.value=.31;level.connect(master)
    source=ctx.createBufferSource();source.buffer=buf;source.connect(level)
    const from=time+sync.adjust()
    const when=ctx.currentTime+.025
    anchor=when-from
    source.start(Math.max(when,anchor),Math.max(0,from))
    notice('跟着原曲弹，漏了就接下一声')
   }catch{
    if(loading!==ctl)return
    stopAudio();backing=false;controls()
    notice('未能读取原曲，继续无伴奏畅弹')
   }finally{clearTimeout(timeout);if(loading===ctl)loading=null}
  }else if(duet())notice(explainPart())
  else if(flow())notice('只播放你按的音，漏了就接下一声')
  start()
 }
 original.onclick=()=>{
  const resume=running||loading
  pause()
  if(!available()){if(resume)start();notice('请先连接已配对的电脑，再开原曲。');return}
  backing=!backing;controls()
  if(resume)begin()
  else notice(backing?'原曲已开启，点开始播放':'已关闭原曲，只听你按下的键')
 }
 speed.onchange=()=>{
  if(!fullSong())return
  const resume=running||loading
  pause();controls()
  if(!eligible()&&flow())notice('慢放时关闭原曲，切回原速可恢复。')
  if(resume)begin()
 }
 density.onchange=()=>{
  const pos=time,again=running||loading
  rebuild()
  if(pos>0&&flow())locate(pos)
  if(again)begin()
 }
 function locate(pos){
  const ix=groups.findIndex(g=>g.t>=pos)
  rewind(ix<0?groups.length-1:ix)
  time=pos;show()
 }
 // 曲库短句只保存旋律，不传送用户原始音频。
 const basics={
  first:['先在键盘中间找到 C4（中央 Do）。它右边的两个白键依次是 D4、E4。试着用右手拇指、食指、中指弹这三个音，最后回到拇指。','先点「听示范」，记住 Do、Re、Mi、Do。播完点「跟弹」，橙条下端碰到绿线时按亮键，条尾过线时松手。弹错了会等你，找到正确的键就继续。'],
  star:['每次听到新的起音都重新按一下。开头两次 C4，再跳到 G4 弹两次。重复同一个音时，手指要先抬起来。','这一版只弹右手。先听每句最后一声停了多久，再跟着橙条弹。'],
  keys:['手指从 C4 开始往右，每一步都弹紧挨着的键，遇到黑键也要弹。走到 G4，再按原路回来。','♯ 表示把音升高半音。例如 C♯4 就是 C4 右边紧邻的黑键。'],
  hands:['左手蓝条是长低音，右手橙条是旋律。左手按住一个音时，右手接连弹四个音。','先听示范。选「右手」只练旋律，选「伴奏」后声芽会自动弹另一只手。键盘竖线表示省略了一段不用的音区。'],
  chord:['同一高度的几个色条要同时弹。第一组左手弹 C3，右手弹 E4 和 G4。','跟弹时可以先分次找到同一组的音，熟练后再一起按。想一次只弹一只手，就把「双手」改成「右手」或「左手」。'],
  leap:['先弹低音区的四个蓝色音符。听到停顿时松开手，下一句会移到高音区。','选双手时，琴键会在两句之间自动换区。先看新出现的 C6，再弹右手的橙色音符。']
 }
 const basic=()=>basics[song.value]
 const pack=new Map(),stage=$('Stage'),guide=$('Guide'),box=document.getElementById('phraseGuide')
 const el=k=>document.getElementById('phrase'+k)
 const current=()=>pack.get(song.value)
 const menu=document.createElement('optgroup')
 menu.label='导入曲目 · 分句练习'
 song.append(menu)
 const practiceSpeed=speed.lastElementChild
 let advance=false
 function phraseRows(d,k){
  const half=d.beats[0].length
  if(k>=2)return d.phrase.map(([n,t,dur])=>[n+(k===2?d.shift:0),t-d.phrase[0][1],dur,'right'])
  const rows=[]
  let time=0
  for(let j=0;j<2;j++){
   if(k!==2&&j!==k)continue
   for(const [i,b] of d.beats[j].entries()){
    const n=d.phrase[(j?half:0)+i][0]+d.shift
    rows.push([n,time,d.unit*b*.82,'right'])
    time+=d.unit*b
   }
   time+=d.unit*.55
  }
  return rows
 }
 function preparePhrase(){
  const d=current()
  beginnerNames(!!d||!!fullSong()||!!solo()||!!basic())
  stage.hidden=guide.hidden=!d;hand.hidden=!!d||!!fullSong()
  advance=false;guide.textContent=solo()?'分练':basic()?'怎么弹':'练法'
  if(solo()||basic())guide.hidden=false
  practiceSpeed.textContent=d&&+stage.value<2?'练习速':'原速'
  controls()
  const piece=fullSong()
  if(piece){
   hand.value='right'
   songs.set(song.value,piece.rows.filter(r=>density.value==='full'||r[3]).map(([p,t,d])=>[p,t,d,'right']))
  }
  if(d){songs.set(song.value,phraseRows(d,+stage.value));hand.value='right'}
 }
 function details(){
  const d=current(),k=+stage.value
  if(basic()){
   pause()
   el('Title').textContent=song.selectedOptions[0].textContent
   el('Source').textContent='跟弹入门'
   el('Nav').replaceChildren()
   el('Keys').replaceChildren()
   el('Tip').textContent=basic()[0]
   el('Help').textContent=basic()[1]
   if(song.value==='first')for(const label of ['C4 · Do','D4 · Re','E4 · Mi','C4 · Do']){
    const tag=document.createElement('span');tag.textContent=label;el('Keys').append(tag)
   }
   if(!box.open)box.showModal()
   box.scrollTop=0
   return
  }
  if(!d)return
  pause()
  el('Title').textContent=d.title+' · '+stage.selectedOptions[0].textContent
  el('Source').textContent='自选 MIDI / '+d.artist+'　原曲 '+d.where
  el('Tip').textContent=d.tips[k]
  el('Nav').replaceChildren()
  for(const o of stage.options){
   const b=document.createElement('button');b.textContent=o.textContent
   b.setAttribute('aria-pressed',String(o.selected))
   b.onclick=()=>{stage.value=o.value;stage.onchange();details()}
   el('Nav').append(b)
  }
  el('Keys').replaceChildren()
  for(const [i,n] of notes.entries()){
   if(k>=2&&i===d.beats[0].length)el('Keys').append(document.createElement('b'))
   const tag=document.createElement('span')
   tag.textContent=name(n.p);if(keys.get(n.p).sharp)tag.className='sharp'
   el('Keys').append(tag)
  }
  el('Help').textContent=k===3?'这是导入谱的开头，保留音高和时值。默认原速，需要时可手动慢放。':'从左向右读，重复的音要松开再按。点「听示范」，再点「跟弹」。橙色条碰到绿线时按亮键，条尾到线时松手。'+(d.shift?' 本步已移调，只用白键。':'')
  if(!box.open)box.showModal()
  box.scrollTop=0
 }
 for(const [k,v] of [['Listen','auto'],['Try','wait']])el(k).onclick=()=>{
  box.close();style.value=v;rebuild();start()
 }
 el('Close').onclick=()=>box.close()
 guide.onclick=()=>{
  if(solo())return soloGuide()
  if(advance){stage.value=String(+stage.value+1);stage.onchange()}
  details()
 }
 stage.onchange=()=>{
  style.value='wait';loop=false;$('Loop').setAttribute('aria-pressed','false')
  speed.value='1';rebuild()
 }
 add('star','小星星 · 右手',[...[60,60,67,67,69,69,67,0,65,65,64,64,62,62,60,0].flatMap((p,i)=>p?[[p,i*.58,[6,14].includes(i)?1.08:.5,'right']]:[])])
 add('keys','半音 · 黑键和白键',line([60,61,62,63,64,65,66,67,66,65,64,63,62,61,60],.56))
 const tune=[72,76,79,76,74,77,81,77,76,79,83,79,74,77,76,72]
 add('hands','双手 · 低音与旋律',[...line(tune,.6),...[36,38,40,43].map((p,i)=>[p,i*2.4,2.16,'left'])])
 add('chord','双手 · 和弦连接',[...line([[64,67],[65,69],[62,67],[64,67]],1.55),...[48,41,43,48].map((p,i)=>[p,i*1.55,1.26,'left'])])
 add('leap','换区 · 高低呼应',[...line([48,50,52,55],.6).map(([n,t,d])=>[n,t,d,'left']),...line([84,86,88,91],.6).map(([n,t,d,h])=>[n,t+4,d,h])])
 let active=false,running=false,finished=false,loop=false,groups=[],notes=[],zones=[],zone,view,time=-1.5,idx=0,frame=0,last=0,waiting=false,miss=0,hits=0,first=0
 let target=new Set(),activeSounds=new Map(),lit=new Map(),importId=0,worker
 const tint={left:'#79bfff',right:'#ffa97b'}
 const span=2.65
 const strip=window.rhythmView(canvas,keys,name,tint,span),sync=window.rhythmClock()
 let lastProgress=-Infinity,tempo=1
 let visibleFrom=0
 function normalize(rows){
  const good=rows.filter(([p,t,d])=>keys.has(p)&&Number.isFinite(t)&&Number.isFinite(d)&&d>0)
  if(!good.length)return []
  good.sort((a,b)=>a[1]-b[1]||a[0]-b[0])
  const start=fullSong()||solo()?0:good[0][1],poly=good.some((n,i)=>i&&n[1]-good[i-1][1]<.035&&n[0]!==good[i-1][0])
  return good.map(([p,t,d,h])=>({p,t:t-start,d:Math.max(.04,d),h:h||(poly&&p<60?'left':'right')}))
 }
 // 黑键两侧白键都保留。只折叠没有起音的完整间隔，不重排音高。
 function keyboard(list){
  const used=new Set()
  for(const n of list){
   const k=keys.get(n.p)
   used.add(Math.floor(k.x));if(k.sharp)used.add(k.x-1)
  }
  const a=[...used].sort((x,y)=>x-y)
  let cut=0,gap=0
  for(let i=1;i<a.length;i++)if(a[i]-a[i-1]-1>gap){gap=a[i]-a[i-1]-1;cut=i}
  const ranges=gap>=6&&a.at(-1)-a[0]>=12?[[a[0],a[cut-1]],[a[cut],a.at(-1)]]:[[a[0],a.at(-1)]]
  const min=ranges.length===1?8:5
  const white=[]
  for(const [i,r] of ranges.entries()){
   const floor=i?Math.floor((a[cut-1]+a[cut])/2)+1:0
   const ceiling=i===0&&ranges.length>1?Math.floor((a[cut-1]+a[cut])/2):51
   let lo=Math.max(floor,r[0]-1),hi=Math.min(ceiling,r[1]+1)
   while(hi-lo+1<min&&(lo>floor||hi<ceiling)){
    if(lo>floor&&(hi===ceiling||r[0]-lo<=hi-r[1]))lo--;else hi++
   }
   for(let j=lo;j<=hi;j++)white.push(whites[j])
  }
  const pos=new Map(),sharp=new Map()
  let seam=-1
  white.forEach((p,i)=>{
   pos.set(p,i+.5)
   if(!i)return
   if(p-white[i-1]===2){pos.set(p-1,i);sharp.set(i,p-1)}
   else if(p-white[i-1]>2)seam=i
  })
  return {white,pos,sharp,seam}
 }
 function divide(){
  const full=keyboard(notes),limit=clamp(Math.floor(canvas.clientWidth/38),12,25)
  zones=[]
  let from=0,end=0
  const push=i=>{zones.push({from,to:i,map:keyboard(groups.slice(from,i).flatMap(g=>g.ns)),switchAt:pending});from=i}
  let pending=-Infinity
  for(let i=0;i<groups.length;i++){
   const g=groups[i]
   if(i&&(g.t-end>=1.15&&full.white.length>limit||g.t-end>=1.35&&full.seam>0)){
    push(i);pending=end+.08
   }
   for(const n of g.ns)end=Math.max(end,n.t+n.d)
  }
  push(groups.length)
  zone=null
 }
 function applyZone(){
  if(zone&&zone.switchAt<=time&&(!zone.next||time<zone.next.switchAt))return
  zone=zones[0]
  for(const z of zones){if(z.switchAt>time)break;zone=z}
  zone.next=zones[zones.indexOf(zone)+1]
  view=zone.map;display(view)
 }
 function lights(next){
  for(const n of lit.keys())if(!next.has(n))light(n,null)
  for(const [n,color] of next)if(color!==lit.get(n))light(n,color)
  lit=next
  if(active)flushLights()
 }
 function silence(){
  for(const n of activeSounds.keys())release('fall'+n,true)
  activeSounds.clear();lights(new Map())
 }
 function pause(){
  const moving=running
  stopAudio();running=false;cancelAnimationFrame(frame);silence()
  if(moving&&active)draw()
  play.textContent=finished?'再来':'开始'
 }
 function rebuild(){
  pause();reset();preparePhrase()
  const all=normalize(songs.get(song.value)||[])
  if(!all.length)return
  for(const opt of hand.options)opt.disabled=opt.value!=='both'&&!all.some(n=>n.h===opt.value)
  const hasBoth=all.some(n=>n.h==='left')&&all.some(n=>n.h==='right')
  // 单声部练习和导入谱只显示确实存在的一只手。
  hand.disabled=!hasBoth
  if(!hasBoth)hand.value=all[0].h
  duetOption.hidden=duetOption.disabled=!hasBoth
  if(!hasBoth&&duet())style.value='wait'
  hand.querySelector('[value=both]').disabled=!hasBoth||duet()
  if(duet()&&hand.value==='both')hand.value='right'
  if(hand.selectedOptions[0]?.disabled)hand.value='both'
  accompaniment=duet()?all.filter(n=>n.h!==hand.value):[]
  for(const [i,node] of document.querySelectorAll('.fallHands span').entries()){
   const side=i?'right':'left',label=i?'右手':'左手'
   node.textContent=duet()?(side===hand.value?'你弹':'声芽弹')+label:label
   node.hidden=!duet()&&hand.value!=='both'&&hand.value!==side
  }
  notes=all.filter(n=>hand.value==='both'||n.h===hand.value)
  const offset=fullSong()||solo()||duet()?0:notes[0].t;groups=[]
  for(const n of notes){
   n.t-=offset
   let g=groups.at(-1)
   if(!g||n.t-g.t>.028){g={t:n.t,ns:[]};groups.push(g)}
   const old=g.ns.find(k=>k.p===n.p)
   if(old){old.d=Math.max(old.d,n.d);continue}
   n.t=g.t;g.ns.push(n)
  }
  notes=groups.flatMap(g=>g.ns)
  endTime=fullSong()?.seconds||solo()?.seconds||(duet()?all:notes).reduce((v,n)=>Math.max(v,n.t+n.d),0)
  divide();rewind(0)
 }
 function rewind(i){
  pause();reset();strip.invalidate()
  first=idx=visibleFrom=clamp(i,0,groups.length-1)
  time=(fullSong()||solo()||duet())&&!first?-.65:groups[idx].t-1.45
  accIndex=0
  if(first)time=Math.max(time,zones.find(z=>z.from<=idx&&z.to>idx).switchAt)
  hits=miss=0;waiting=finished=false;target.clear()
  for(const n of notes)n.hit=false
  play.textContent='开始'
  advance=false;guide.textContent=solo()?'分练':basic()?'怎么弹':'练法'
  if(basic()&&hand.disabled&&style.value==='wait')notice('先点「怎么弹」听示范，再跟着亮键弹。')
  else if(solo()||duet())notice(explainPart())
  else if(flow())notice(fullSong()?'畅弹 · '+fullSong().bpm+' BPM。漏弹也不停。':'按自己的节奏弹，音符会一直下落，不停等、不打分。')
  else if(current()&&style.value!=='test')notice('自选 MIDI · '+(+stage.value===3?'原调旋律':'分句慢练')+' · 先找 '+name(groups[first].ns[0].p)+'，点「练法」看步骤')
  else notice(style.value==='wait'?'音符碰线时弹对应的键，弹对后继续':style.value==='auto'?'听示范 · 长条越长，按键越久':'跟着音符弹奏，按音高和时机评分')
  show()
 }
 function start(){
  if(finished)rewind(first)
  unlock();sync.reset();last=performance.now();running=true;play.textContent='暂停';show();tick(last)
 }
 function finish(){
  finished=true;pause();show()
  if(loop){rewind(first);begin();return}
  if(duet()){notice('合奏结束。可以换手，或切到「示范」听双手。');return}
  if(flow()){notice('已弹到结尾 · 点「再来」重新开始');return}
  const total=notes.filter(n=>n.t>=groups[first].t).length
  if((current()||basic())&&style.value==='auto'){
   play.textContent='跟弹';notice('听完了，点「跟弹」自己试一遍。');return
  }
  if(song.value==='first'&&style.value==='wait'&&first===0){
   notice(miss?'完成四个音。点「再来」试着连起来弹。':'完成四个音！下一首可选「玛丽有只小羊羔」。',true)
   return
  }
  if(current()&&style.value==='wait'&&first===0&&+stage.value<3){
   advance=true;guide.textContent='下一步'
   notice(miss?'弹完了，错 '+miss+' 次。可点「再来」巩固。':'这一段全对！点「下一步」继续。',true);return
  }
  if(style.value==='test')notice('得分 '+Math.round(100*hits/(total+miss))+' · 命中 '+hits+'/'+total+' · 多弹 '+miss)
  else notice(style.value==='auto'?'示范结束，切换「跟弹」试试':'完成 '+(groups.length-first)+' 组 · 弹错 '+miss+' 次',true)
 }
 function tick(now){
  if(!running)return
  sync.track(now,!waiting)
  if(waiting){last=now;frame=requestAnimationFrame(tick);return}
  tempo=Number(speed.value)
  if(source)time=sync.position(audio().ctx,anchor)
  else time+=Math.max(0,now-last)/1000*tempo
  last=now
  if(style.value==='wait'&&!waiting&&idx<groups.length&&time>=groups[idx].t){
   time=groups[idx].t;waiting=true;target=new Set(groups[idx].ns.map(n=>n.p))
   notice(target.size===1?'弹 '+name([...target][0]):'一起弹 '+[...target].map(name).join(' · '))
  }
  if(style.value!=='wait')while(idx<groups.length&&groups[idx].t<=time)idx++
  if(idx===groups.length&&time>endTime+.32){finish();return}
  show()
  frame=requestAnimationFrame(tick)
 }
 let endTime=0
 function strike(p){
  if(!running||style.value==='auto'||flow()||duet())return
  if(style.value==='test'){
   const tolerance=.19*Number(speed.value)
   let best
   for(let i=Math.max(first,idx-16);i<groups.length&&groups[i].t<=time+tolerance;i++){
    if(Math.abs(groups[i].t-time)>tolerance)continue
    const n=groups[i].ns.find(n=>n.p===p&&!n.hit)
    if(n&&(!best||Math.abs(n.t-time)<Math.abs(best.t-time)))best=n
   }
   if(best){best.hit=true;hits++;strip.invalidate()}else miss++
   return
  }
  if(!waiting&&groups[idx]&&groups[idx].t-time<.16*Number(speed.value)){
   time=groups[idx].t;target=new Set(groups[idx].ns.map(n=>n.p));waiting=true
  }
  if(!waiting){notice('等音符碰到底线再弹');return}
  if(!target.has(p)){miss++;show();notice(name(p)+' · 再看亮起的键',false);return}
  target.delete(p);hits++;strip.invalidate()
  if(!target.size){idx++;waiting=false;last=performance.now();notice(idx===groups.length?'最后一组正确':'正确 · 继续',true)}
  else notice('还差 '+[...target].map(name).join(' · '))
  show()
 }
 function show(){
  if(!active||!groups.length)return
  applyZone()
  while(visibleFrom<groups.length&&groups[visibleFrom].ns.every(n=>n.t+n.d<=time))visibleFrom++
  if(running&&flow()&&visibleFrom===idx&&!lit.size&&!activeSounds.size){updatePosition();return}
  const next=new Map(),sounding=new Map()
  if(running&&duet()){
   while(accIndex<accompaniment.length&&accompaniment[accIndex].t+accompaniment[accIndex].d<=time)accIndex++
   for(let i=accIndex;i<accompaniment.length&&accompaniment[i].t<=time;i++){
    const n=accompaniment[i]
    if(n.t+n.d>time)sounding.set(n.p,n)
   }
  }
  if(running&&(flow()||duet())){
   for(let i=visibleFrom;i<idx;i++)for(const n of groups[i].ns){
    if(n.t+n.d>time)next.set(n.p,tint[n.h])
   }
  }
  if(running&&style.value==='auto'){
   for(let i=visibleFrom;i<idx;i++)for(const n of groups[i].ns){
    if(n.t+n.d>time){sounding.set(n.p,n);next.set(n.p,tint[n.h])}
   }
  }
  for(const [p,n] of activeSounds)if(sounding.get(p)!==n)release('fall'+p)
  for(const [p,n] of sounding)if(activeSounds.get(p)!==n)sound(p,'fall'+p,0,duet()?.65:n.h==='left'?.8:1)
  activeSounds=sounding
  if(waiting&&running)for(const n of groups[idx].ns)if(target.has(n.p))next.set(n.p,tint[n.h])
  lights(next)
  updatePosition()
 }
 function updatePosition(){
  const now=performance.now()
  if(!running||waiting||now-lastProgress>=90||!fullSong()){
   lastProgress=now
   const count=Math.min(groups.length,idx+(waiting?1:0))
   const label=fullSong()?clock(Math.min(time,endTime))+' / '+clock(endTime):count+' / '+groups.length
   if(info.textContent!==label)info.textContent=label
   if(!seeking){
    const val=finished?1000:Math.round(1000*clamp(time/endTime,0,1))
    if(+seek.value!==val)seek.value=val
   }
  }
  draw()
 }
 function draw(){
  if(!view)return
  const score=fullSong()||solo()
  strip.render({view,zone,groups,first,time,waiting,idx,target,style:style.value,
   beat:score?.bpm?60/score.bpm:0,offset:score?.beatOffset||0,adjust:source?sync.adjust():0,rate:running&&!waiting?tempo:0})
 }
 let seeking=false
 play.onclick=()=>{
  if(finished&&(current()||basic())&&style.value==='auto'){style.value='wait';rebuild()}
  running||loading?pause():begin()
 }
 $('Reset').onclick=()=>rewind(0)
 $('Loop').onclick=()=>{loop=!loop;$('Loop').setAttribute('aria-pressed',String(loop));notice(loop?'从第 '+(first+1)+' 组循环到结束，拖进度条可换起点':'循环已关闭')}
 seek.oninput=()=>{
  seeking=true
  const t=Number(seek.value)*endTime/1000
  if(flow()||duet()){locate(t);return}
  let i=groups.findIndex(g=>g.t>=t-.001)
  rewind(i<0?groups.length-1:i)
 }
 seek.onchange=()=>{seeking=false;show()}
 song.onchange=()=>{
  if(solo()){
   style.value='auto';speed.value='1'
   loop=false;$('Loop').setAttribute('aria-pressed','false')
  }else if(fullSong()){
   style.value='flow';speed.value='1';density.value='easy'
   loop=false;$('Loop').setAttribute('aria-pressed','false')
  }else{
   stage.value='0';style.value='wait';speed.value='1'
   loop=false;$('Loop').setAttribute('aria-pressed','false')
  }
  hand.value='both';rebuild()
  if(current())details()
  if(solo())soloGuide()
 }
 style.onchange=hand.onchange=rebuild
 function loadRows(f,rows,tempoBpm){
    const ordered=rows.slice().sort((a,b)=>a[1]-b[1]||b[0]-a[0])
    const mono=ordered.filter((r,i)=>!i||r[1]-ordered[i-1][1]>.035)
    const melody=new Set(mono);const seconds=ordered.reduce((v,r)=>Math.max(v,r[1]+r[2]),0)
    longMenu.replaceChildren(new Option(f.name+' · 全曲','user-full'))
    longs.set('user-full',{id:'local',seconds,bpm:tempoBpm,rows:ordered.map(r=>[...r.slice(0,3),melody.has(r)])})
    menu.replaceChildren();pack.delete('user-phrase')
    const phrase=mono.slice(0,16)
    if(phrase.length>=2){
     const split=Math.ceil(phrase.length/2)
     const beats=phrase.map((r,i)=>Math.max(.12,(phrase[i+1]?.[1]??r[1]+r[2])-r[1]))
     pack.set('user-phrase',{title:f.name,artist:'本机文件',where:'开头 '+phrase.length+' 个起音',shift:0,unit:1,phrase,beats:[beats.slice(0,split),beats.slice(split)],tips:['先练前半句','再练后半句','连接两部分','按原时值练习']})
     menu.append(new Option(f.name+' · 分句','user-phrase'))
    }
    soloBook['user-duet']={title:f.name,artist:'导入谱',rows:ordered,seconds,bpm:tempoBpm,lesson:'在原谱上分手练习，左右手按轨道或音区估计。',tip:'先单手，再试双手。单声部谱只显示可用的声部。'}
    add('user-duet','分练 · '+f.name,ordered)
    const paired=$('UserAudio')
    buf=null;bufId='';paired.value='';paired.parentElement.hidden=false;paired.parentElement.style.display=''

    add('file',f.name,rows);song.value='file';song.onchange()
    notice('已导入 · 左右手为估计，可分手练习')
 }
 $('Import').onchange=async e=>{
  const f=e.target.files[0];e.target.value=''
  if(!f)return
  pause();const id=++importId
  worker?.terminate()
  if(f.size>4*1024*1024)return notice('请选 4 MB 以内的 MIDI 文件。',false)
  notice('正在读谱…')
  try{
   const midiBuffer=await f.arrayBuffer()
   if(id!==importId||!active)return
   const w=worker=new Worker(location.protocol==='shengya:'?'./midi-worker.js':'/midi-worker.js')
   const timer=setTimeout(()=>done({error:'读取超时，请尝试较短的 MIDI。'}),10000)
   function done({error,rows,tempoBpm}){
    clearTimeout(timer);w.terminate()
    if(id!==importId||!active)return
    if(error)return notice(error,false)
    loadRows(f,rows,tempoBpm)
   }
   w.onmessage=e=>done(e.data);w.onerror=()=>done({error:'导入失败，请检查文件格式。'})
   w.postMessage(midiBuffer,[midiBuffer])
  }catch{notice('无法打开这个文件，请重新选择。',false)}
 }
 function course(s){
  if(active)controls()
  const live=[...song.options].find(o=>o.value==='lesson')
  if(s?.score?.length&&!s.hidden&&normalize(s.score).length){
   add('lesson','本课 · '+s.title+' '+s.page,s.score)
   if(active&&song.value==='lesson')rebuild()
  }else if(live){
   const was=song.value==='lesson'
   live.remove();songs.delete('lesson')
   if(was){song.value='first';if(active)song.onchange()}
  }
 }
 new ResizeObserver(()=>{strip.resize();if(active&&groups.length){divide();show()}}).observe(canvas)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)pause()})
 window.addEventListener('pagehide',()=>{if(active)pause()})
 function restoreHint(){
  if(waiting&&target.size)return target.size===1?'弹 '+name([...target][0]):'一起弹 '+[...target].map(name).join(' · ')
  if(basic()&&hand.disabled&&style.value==='wait'&&!running)return '先点「怎么弹」听示范，再跟着亮键弹。'
  if(style.value==='auto'&&!solo())return '听示范，留意最先亮起的键。'
  return explainPart()
 }
 return {loadRows,course,strike,restoreHint,mute(){if(running||loading)pause()},enter(s){active=true;course(s);rebuild()},exit(){endRef();active=false;strip.clear();$('Adjust').hidden=true;$('Tune').setAttribute('aria-expanded','false');beginnerNames(false);pause();buf=null;bufId='';importId++;worker?.terminate()},redraw:draw}
}

