// 课堂音符事件：界面只读 Web Audio 的播放进度，屏幕刷新不决定发声时间。
const noteNames=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B']
const drums={36:'底鼓',38:'军鼓',42:'踩镲',45:'低通鼓',48:'高通鼓'}
const eps=.00001
export function points(notes,end,includeBeats=true){
 const xs=[0,end,...notes.flatMap(n=>[n.start,n.start+n.dur])]
 if(includeBeats)for(let i=1;i<end;i++)xs.push(i)
 return xs.filter(t=>t>=0&&t<=end+eps).sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>eps).slice(0,-1)
}
export function moment(notes,t){
 const active=notes.filter(n=>n.start<=t+eps&&n.start+n.dur>t+eps)
 const attack=active.filter(n=>Math.abs(n.start-t)<eps)
 return {active,attack,kind:attack.length?'start':active.length?'hold':'rest'}
}
const pretty=n=>drums[n.pitch]&&n.track==='drum'?drums[n.pitch]:n.spelling||noteNames[n.pitch%12]+(Math.floor(n.pitch/12)-1)
function when(t){
 const q=t-Math.floor(t),base='第 '+(Math.floor(t)+1)+' 拍'
 if(q<eps)return base
 if(Math.abs(q-.5)<eps)return base+'后半'
 if(Math.abs(q-1/3)<eps)return base+'三连音第 2 下'
 if(Math.abs(q-2/3)<eps)return base+'三连音第 3 下'
 if(Math.abs(q-.25)<eps)return base+'的第 2 格'
 if(Math.abs(q-.75)<eps)return base+'的第 4 格'
 return base+'内'
}
export function prepare(panel,c){
 panel.eventLesson=c.code
 panel.coverScore=['B7','R10','T18','S11'].includes(c.code)
 panel.querySelector('[data-cover]')?.remove()
 const stepButton=panel.q('[data-one]')
 stepButton.disabled=panel.coverScore
 if(panel.coverScore){
  const toggle=document.createElement('button')
  toggle.type='button';toggle.dataset.cover='';toggle.textContent='看图核对'
  toggle.onclick=()=>{
   panel.coverScore=!panel.coverScore
   stepButton.disabled=panel.coverScore
   toggle.textContent=panel.coverScore?'看图核对':'再次隐藏'
   document.getElementById('scorecard').hidden=panel.coverScore
   panel.prevRead='';panel.draw(panel.time||0);panel.eventReadout(panel.running?panel.time:-1)
  }
  panel.querySelector('.ctlBox').append(toggle)
 }
 panel.eventEarly=['B1','R1','T2','B2','B3','L1'].includes(c.code)
 panel.eventReadout=(t,manual=false)=>{
  const state=panel.eventState
  if(!state||!panel.sharedPitch)return
  const {notes,times,end,label}=state
  let step=-1
  if(t>=0&&t<end-eps)step=times.findLastIndex(x=>x<=t+eps)
  const units=({T8:2,L11:2,T12:2,L9:2,R7:4,R8:4,T11:panel.alt?3:2,T42:2})[c.code]
  const slice=units&&step>=0?Math.floor(t*units+eps)/units:-1
  const token=[label,step,t>=end-eps,manual,slice].join('/')
  if(token===panel.prevRead)return
  panel.prevRead=token
  const el=panel.q('.lineInfo')
  if(!el)return
  if(panel.coverScore){el.dataset.event='covered';el.textContent='听写时隐藏音高和起音位置。';return}
  if(step<0){
   el.dataset.event=t>=end-eps?'end':'idle'
   el.textContent=t>=end-eps?label+' 已结束。可以切换版本，重听同一处。':['1.3','2.2','2.3'].includes(c.unit)?'':c.code==='I12'?'分别听两个声部，再点「合奏」比较。':panel.eventEarly?'点“逐步”听下一处变化。':'点“逐步”可检查起音、延续和留空。'
   return
  }
  const x=Math.max(times[step],slice),{active,attack,kind}=moment(notes,x)
  let desc='',start=panel.eventEarly?'':when(x)+' · '
  if(c.code==='T12')start=(x<1?'前一小节第四拍'+(x===.5?'后半':''):when(x-1))+' · '
  if(c.code==='T10')start=panel.alt?'第 '+(1+Math.floor(x/1.5))+' 大拍 · 第 '+(1+Math.round(x*2)%3)+' 个八分音符 · ':'第 '+(1+Math.floor(x))+' 拍 · '+(Number.isInteger(x)?'前半':'后半')+' · '
  if(['L6','R6','I10','R27','T41','T9'].includes(c.code))start='第 '+(1+Math.floor(x/4))+' 小节 · '+when(x%4)+' · '
  if(['R9','T3'].includes(c.code))start='第 '+(Math.floor(x/(panel.alt?3:2))+1)+' 小节 · 第 '+(1+x%(panel.alt?3:2))+' 拍 · '
  if(kind==='rest')desc=panel.eventEarly?'声音停了，等下一声。':'这里留空，心里继续数拍。'
  else if(kind==='hold')desc='上一声还在持续，没有重新按键。'
  else{
   const starts=[...new Set(notes.filter(n=>n.start<=x+eps).map(n=>+n.start.toFixed(5)))].length
   if(panel.eventEarly)start='第 '+starts+' 声 · '
   if(attack.length>1)desc=(attack.length<=3&&!panel.noTerms?attack.map(pretty).join('、'):attack.length+' 个音')+'一起响'
   else if(c.code==='B1'){
    const a=attack[0],base=notes[0]
    desc=starts===1?'记住开头的高低和轻重':(a.vel<base.vel?'更轻':a.vel>base.vel?'更响':'一样响')+'，'+(a.pitch===base.pitch?'一样高':a.pitch>base.pitch?'更高':'更低')
   }else if(c.code==='B2')desc=attack[0].pitch===72?'右边的 C，听起来更高':starts===1?'按下左边的 C':'再按一次同一个 C'
   else if(c.code==='B3')desc=({60:'C · Do',62:'D · Re',64:'E · Mi'})[attack[0].pitch]
   else if(c.code==='R2'&&attack[0].pitch===61)desc=panel.alt?'从 D 向左，按下 D♭':'从 C 向右，按下 C♯'
   else if(c.code==='R1')desc='声音开始，听它什么时候停'
   else if(c.code==='T2')desc='跟着'+(attack[0].instrument==='vocal'?'人声元音':attack[0].instrument==='flute'?'长笛':attack[0].instrument==='pluck'?'拨弦':'钢琴')+'哼'
   else if(['T3','R9','L8','R35','R13','T10','I9','T40'].includes(c.code)){
    desc=(attack[0].track==='drum'?pretty(attack[0])+' ':'')+(attack[0].vel>.8?'重一些':attack[0].vel<.4?'轻一些':'正常力度')
   }else desc=panel.noTerms?'按下一次':pretty(attack[0])+' 开始'
   if(active.length>attack.length)desc+='，另有 '+(active.length-attack.length)+' 声保持'
  }
  el.dataset.event=kind;el.dataset.point=String(step)
  el.textContent=label+' · '+start+desc
 }
 panel.eventLoad=()=>{
  if(!panel.sharedPitch)return
  const {notes,opts}=panel.pair[+panel.alt]
  panel.eventState={notes,end:opts.endBeat,times:points(notes,opts.endBeat,!panel.eventEarly),label:panel.alt?'B':'A'}
  panel.prevRead='';panel.eventReadout(-1)
 }
}
export function trace(ctx){
 const {root,c,engine,pair}=ctx
 const make=(host,tag,text='',cl='')=>{const el=document.createElement(tag);el.textContent=text;if(cl)el.className=cl;host.append(el);return el}
 const ids=['B4','R6','L8','L7','L9','R10','T11','L11','R42','P9','S32']
 if(!ids.includes(c.code))return
 const scene=['P9','S32'].includes(c.code)
 const area=make(root,'details')
 make(area,'summary',scene?'画面配乐 · 让声音对上动作':'跟拍练习 · 保持四拍')
 const guide=make(area,'p',scene?'画面持续 20 秒，门在第 12 秒打开。选一次提示音的位置，比较声音提前、同步和稍晚时的感觉。':'先听四下提示。第二轮开始时，跟着声音点四次“跟拍”。这里比较点击时间，不开启麦克风。','body')
 const line=make(area,'div','','row'),status=make(area,'p','准备好再开始。','hint')
 status.setAttribute('role','status')
 const btn=(s,f)=>{const b=make(line,'button',s);b.type='button';b.onclick=f;return b}
 const strip=make(area,'div','','exerciseKeys')
 let version=0,session=null,report=null
 const refs=Array.from({length:scene?1:4},(_,i)=>make(strip,'span',scene?'门还没开':String(i+1)))
 strip.style.cssText='display:flex;justify-content:center;align-items:center;gap:.6em;flex-wrap:wrap'
 for(const t of refs)t.style.cssText='padding:.25em .75em;border:1px solid currentColor;border-radius:.45em'
 const reset=()=>{version++;session=null;refs.forEach(t=>{t.style.background='';t.style.color=''});if(scene){refs[0].textContent='门还没开';sceneDraw(0)}}
 function sceneDraw(sec){
  if(!scene)return
  const panel=area.querySelector('[data-door]')
  if(panel){
   const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('#lessonPage music-diagram input')?.checked
   const pct=reduced?Number(sec>=12):Math.min(1,Math.max(0,(sec-12)/.45))
   panel.setAttribute('width',String(64*(1-pct)));panel.setAttribute('x',String(88+64*pct))
  }
 }
 const stop=()=>{if(session)status.textContent='已停止。';reset()}
 document.addEventListener('musicstop',stop)
 document.addEventListener('lessonready',function leave(){
  if(root.contains(area))return
  document.removeEventListener('musicstop',stop);document.removeEventListener('lessonready',leave)
 })
 const fresh=(pitch,start,dur,vel,track='melody')=>({pitch,start,dur,vel,track})
 async function run(notes,opts,progress,end){
  document.dispatchEvent(new Event('musicstop'))
  const v=version
  engine.setVolume(+document.getElementById('vol').value)
  try{
   const ctl=await engine.play(notes,{reverb:0,tailSeconds:.15,...opts},{onProgress:t=>{if(v===version&&t>=0)progress(t)},onEnd:()=>{if(v===version){session=null;end()}}})
   if(v===version)session=ctl?.session
  }catch{if(v===version)status.textContent='声音没有启动，请重新点播放。'}
 }
 if(scene){
  const pic=document.createElementNS('http://www.w3.org/2000/svg','svg')
  pic.setAttribute('viewBox','0 0 240 100');pic.style.cssText='width:100%;max-width:340px;display:block;margin:auto'
  pic.setAttribute('aria-label','门在第 12 秒开始打开，听提示音相对开门的位置。')
  pic.innerHTML='<rect width="240" height="100" rx="6" fill="#183f3f"/><path d="M0 85H240" stroke="#96bcaf"/><rect x="86" y="10" width="68" height="76" fill="#ffe19a"/><rect data-door="" x="88" y="11" width="64" height="75" fill="#4a837b"/>'
  area.insertBefore(pic,strip)
  for(const [label,sec] of [['提前半秒',11.5],['正好对齐',12],['晚半秒',12.5]])btn(label,()=>{
   const notes=Array.from({length:10},(_,i)=>fresh([48,53,55,48,45][i%5],4*i,3.75,.43,'bass'))
   notes.push(fresh(79,sec*2,.75,.96))
   status.textContent='每小节两秒。注意高音与开门的位置。'
   run(notes,{bpm:120,endBeat:40},beat=>{
    const t=beat/2;sceneDraw(t)
    refs[0].textContent=t.toFixed(1)+' 秒 · '+(t<12?'门还没开':'门已打开')+(t>=sec&&t<sec+.5?' · 高音响起':'')
   },()=>{status.textContent='门在 12 秒打开，提示音在 '+sec+' 秒进入。换一版，说说哪个位置最适合画面。'})
  })
 }else{
  const tempo=c.code==='L7'?120:c.code==='R42'?80:72
  const taps=[]
  btn('听四下，再跟四下',()=>{
   taps.length=0
   status.textContent='先听提示，等第二轮再点。'
   run(Array.from({length:8},(_,i)=>fresh(i%4?62:67,i,.22,i<4?.76:.42)),{bpm:tempo,endBeat:8},beat=>{
    if(beat>=8)return
    refs.forEach((t,i)=>{const on=i===Math.floor(beat)%4;t.style.background=on?'#ffce7b':'';t.style.color=on?'#172920':'';t.textContent=(beat<4?'听 ':'点 ')+(i+1)})
   },()=>{
    refs.forEach(t=>{t.style.background='';t.style.color=''})
    if(taps.length<4){status.textContent='记录了 '+taps.length+' 下。再试一次，从第二轮的第一声开始。';return}
    const beat=60/tempo
    const offsets=taps.map((s,i)=>s-(4+i)*beat)
    const avg=offsets.reduce((a,b)=>a+b,0)/4,delta=offsets[3]-offsets[0]
    const result=Math.abs(delta)>beat*.24?(delta<0?'后面越点越早。试着把间隔放宽一点。':'后面越点越晚。试着把间隔缩短一点。'):Math.abs(avg)>beat*.2?'间隔较稳，但整组偏'+(avg<0?'早':'晚')+'。先核对第一下，设备也可能有延迟。':'这轮四下大致能跟住。换一段音乐再试。'
    status.textContent=result+' 四次与提示拍相差（毫秒，负数为早） '+offsets.map(v=>Math.round(v*1000)).join('、')+'。只作练习参考。'
   })
  })
  btn('跟拍',()=>{
   if(!session){status.textContent='请先点“听四下，再跟四下”。';return}
   const sec=session.ctx.currentTime-session.musicStart
   if(sec<3.55*session.spb){status.textContent='这一轮只听，下一轮再拍。';return}
   if(taps.length>=4)return
   taps.push(sec);status.textContent='已点 '+taps.length+' / 4'
  })
 }
 btn('停止',()=>document.dispatchEvent(new Event('musicstop')))
}

