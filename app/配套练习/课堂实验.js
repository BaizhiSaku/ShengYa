import {prepareTone,sampleSource} from './engine/samples.js'
import {ev} from './engine/music.js'
const el=(host,tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;host.append(e);return e}
function button(host,label,action){const b=el(host,'button',label);b.type='button';b.onclick=action;return b}
function experiment(root,title){
 const d=el(root,'details','','microLab');d.open=true;el(d,'summary',title)
 return d
}
const row=d=>el(d,'div','','row')
export function extraPractice(ctx){
 const {c,root,pair,play}=ctx
 if(['T10','R9','R35','T3','T38'].includes(c.code))pulse(ctx)
 if(c.code==='T34')degrees(ctx)
 if(['X5','R41','L45'].includes(c.code))mixLab(ctx)
 if(['V01','V07','V11','V09','V10'].includes(c.code))voice(ctx)
 if(['T17','R11','R14','R13'].includes(c.code))readBack(ctx)
 if(c.code==='R45'){
  const d=experiment(root,'前奏引用 · 先听乐器，再接主线')
  el(d,'p','钢琴或弦乐可以先提示主题。比较前奏保留两声和保留四声时，主线再进入的感觉。第二段用元音录音代唱。')
  const bar=row(d)
  for(const n of [2,4])button(bar,'▶ 引用'+n+'声',()=>play([...pair[0].notes.slice(0,n),...pair[1].notes.map(x=>({...x,start:x.start+4}))],{bpm:84,endBeat:8}))
 }
}
function pulse({c,root,play,pair}){
 const d=experiment(root,'重音分组 · 跟着两轮示范打拍子')
 const eighth=c.code==='T10',dance=c.code==='T38'
 const plans=c.code==='R35'?[[2,3],[3,2]]:dance?[[3,3],[2,2,2]]:[[2,2,2],[3,3]]
 el(d,'p',eighth?'六个八分音符用时相同。三四拍每两个踩一下，六八拍每三个踩一下。':'一组的开头拍手，其余位置用指尖轻点。每次听两轮。')
 const bar=row(d),preview=row(d),status=el(d,'p','','hint')
 const labels=plans.map((g,i)=>eighth?(i?'6/8 · 两大拍':'3/4 · 三拍'):g.join(' + '))
 
 function paint(i){
  preview.replaceChildren()
  Array.from(bar.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)))
  let at=0
  for(const size of plans[i]){
   const g=el(preview,'span','','pulseGroup')
   for(let k=0;k<size;k++){el(g,'span',String(++at),'lensCell'+(k===0?' accent':''))}
  }
  status.textContent='每轮拍手 '+plans[i].length+' 次。选另一版，比较分组。'
 }
 labels.forEach((name,i)=>button(bar,'▶ '+name,()=>{
  paint(i)
  const s=pair[i],n=s.opts.endBeat
  const cells=[...preview.querySelectorAll('.lensCell')]
  const clear=()=>cells.forEach(e=>e.classList.remove('sounding'))
  play([...s.notes,...s.notes.map(e=>({...e,start:e.start+n}))],{...s.opts,endBeat:n*2},{
   onProgress(t){if(t>=0&&t<2*n)cells.forEach((e,k)=>e.classList.toggle('sounding',k===Math.floor((t%n)*(eighth?2:1))))},
   onEnd(){clear()}
  })
 }))
 paint(0)
}
function degrees({root,play}){
 const d=experiment(root,'级数移调 · 一小节一个和弦')
 const line=row(d),keys=row(d),info=el(d,'p','','hint')
 const plans=[['I','IV','V','I'],['I','V','vi','IV']]
 const names={I:['C','G'],IV:['F','C'],V:['G','D'],vi:['Am','Em']}
 const triads={I:[60,64,67],IV:[65,69,72],V:[67,71,74],vi:[69,72,76]}
 let step=0
 const change=()=>{step=1-step;paint()}
 function paint(){
  keys.replaceChildren();info.textContent='分别试听 C 大调和 G 大调，比较同一级数的根音。每个和弦持续一小节。'
  for(const i of [0,1]){
   const ns=[]
   plans[step].forEach((deg,j)=>triads[deg].forEach(p=>ns.push(ev(p-i*5,j*4,3.8,.37))))
   button(keys,'▶ '+(i?'G':'C')+' 大调　'+plans[step].map(k=>names[k][i]).join(' → '),()=>play(ns,{endBeat:16,bpm:112}))
  }
  toggle.textContent=plans[step].join(' → ')+'　换一组'
 }
 const toggle=button(line,'',change);paint()
}
function voice({c,root}){
 const d=experiment(root,'VOCALOID 7 · '+(c.code==='V07'?'辅音与元音':'片段与控制参数'))
 if(c.code==='V07'){
  el(d,'p','用同一音高的「さ」做对照。拖动 VEL 看辅音 s 与元音 a 的比例如何改变。位置是示意，不代表声库实际毫秒数。')
  const bar=el(d,'div','','phoneBar'),s=el(bar,'span','s'),a=el(bar,'span','a')
  const l=el(d,'label','Velocity（VEL） '),slider=el(l,'input'),out=el(l,'output')
  slider.type='range';slider.min=0;slider.max=127;slider.value=64
  slider.oninput=()=>{s.style.width=(46-Number(slider.value)*.25)+'%';out.value=slider.value}
  slider.oninput()
  el(d,'p','传统歌声片段中，数值越大，辅音越短。声芽只演示比例，实际咬字请回编辑器核对。','hint')
 }else{
  const table=el(d,'dl','','paramList')
  for(const [name,desc] of [['两者都有','Dynamics（音量强弱）、Pitch Bend（弯音）、Pitch Bend Sensitivity（弯音灵敏度，PBS）'],['传统歌声片段','自选歌手 选这类片段。Velocity（VEL）控制辅音时长，不能直接按钢琴的力度理解。'],['VOCALOID:AI 片段','使用兼容 AI 的声库后才能用 Timing Tool 调整发音时序、Vibrato Tool 编辑颤声。']]){
   el(table,'dt',name);el(table,'dd',desc)
  }
 }
 const a=el(d,'a','对照 Yamaha 官方手册 · 第 39、50、74 页 ↗','textBtn')
 a.href='https://rsc-net.vocaloid.com/assets/pdf_files/cc/VOCALOID7_Reference_Manual_ENG.pdf#page=50';a.target='_blank';a.rel='noopener noreferrer'
}
function readBack({root,c,play}){
 const d=experiment(root,'换一句试试 · 读谱后核对')
 const [prompt,labels,index,why,notes]={
  T17:['在 1 = C 的简谱中，3 上方有一个点，怎样唱？',['比原来的 Mi 高八度','把 Mi 多唱一拍'],0,'上方的点改变音区，时值不变。',[[64,0,2],[76,2,2]]],
  R11:['四拍依次为两个八分音符、一拍休止、一个二分音符。哪种写法正确？',['1̲ 2̲　0　3　—','1̲ 2̲　3　0　3'],0,'0 占第二拍，3 从第三拍保持到结束。',[[60,0,.5],[62,.5,.5],[64,2,2]]],
  R13:['想让末音比开头更轻，用哪组力度标记？',['p → f','f → p'],1,'f 表示强，p 表示弱。',[[60,0,1,.95],[60,1,1,.7],[60,2,1,.5],[60,3,1,.25]]],
  R14:['共同部分为 1、2，第一结尾是 3，第二结尾是 5。第二遍走哪条路？',['1 2 3 5','1 2 5'],1,'第二遍跳过第一结尾，直接进入第二结尾。',[[60,0],[62,1],[64,2],[60,3],[62,4],[67,5]]]
 }[c.code]
 el(d,'p',prompt);const line=row(d),info=el(d,'p','先自己判断，再试听。','hint')
 labels.forEach((word,i)=>button(line,word,()=>{info.textContent=(i===index?'对了。':'再试一次。')+why}))
 button(line,'▶ 听例子',()=>play(notes.map(x=>ev(...x)),{bpm:90,endBeat:c.code==='R14'?6:4}))
}


// 独立的音色实验使用同一段本地持续音录音，响应课堂统一停止和换课。
let context,playing
function halt(){
 if(!playing)return
 const old=playing;playing=null
 for(const src of old.sources){try{src.stop()}catch{}}
 old.reset?.();old.master.disconnect();old.status.textContent='已停止。'
}
document.addEventListener('musicstop',halt)
window.addEventListener('pagehide',halt)
function mixLab({root,c}){
 const env=c.code==='X5',auto=c.code==='R41'
 const d=experiment(root,env?'音量包络 · 按住再松开':auto?'轨道音量自动化 · 四个控制点':'EQ 与压缩器 · 同一段信号')
 el(d,'p',env?'按键后先到峰值，再回落到保持电平。松键时进入释放阶段。S 是电平，其余三项是时间。':auto?'保持发声不变，只改整轨增益。控制点间的斜线表示渐变，水平线表示保持。':'同一组四声，第三声故意弹重。均衡器削弱高频，压缩器收住强音；处理后整段可能更响。先把音量调到相近，再比较第三声和其余三声的差距。')
 const plot=el(d,'div','','paramGraph'),sliders=el(d,'div','','paramControls'),line=row(d),status=el(d,'p','先听原声，再改一项。','hint')
 const values={}
 function control(id,name,min,max,step,val,unit){
  const label=el(sliders,'label',name+' '),out=el(label,'output'),input=el(label,'input')
  Object.assign(input,{type:'range',min,max,step,value:val});input.dataset.param=id
  input.dataset.baseline=val
  const update=()=>{values[id]=Number(input.value);out.value=input.value+' '+unit}
  input.oninput=()=>{halt();update();draw()};update()
 }
 if(env){
  control('attack','A 起音',.02,.8,.02,.1,'秒');control('decay','D 衰减',.04,.6,.02,.22,'秒')
  control('sustain','S 保持电平',5,100,5,55,'%');control('release','R 释放',.05,1.5,.05,.5,'秒')
 }else if(auto)control('level','中段音量',-24,0,1,-9,'dB')
 else{control('eq','高架均衡 · 1.5 kHz',-24,0,1,-15,'dB');control('threshold','压缩阈值',-42,-6,1,-18,'dB')}
 function draw(variant=''){
  const v=variant==='原声'&&auto?{...values,level:0}:values,flat=variant==='整段降低'||variant==='原声'
  if(!env&&!auto){plot.textContent='对照信号　轻　轻　强　轻　／　压缩比 6∶1';return}
  const x=t=>20+t*(env?115:95)
  const pts=env?[[0,0],[v.attack,1],[v.attack+v.decay,v.sustain/100],[2,v.sustain/100],[2+v.release,0]]:[[0,1],[.65,1],[1,1+v.level/24],[3,1+v.level/24],[3.35,1],[4,1]]
  if(auto&&flat)for(const pt of pts)pt[1]=1+v.level/24
  const points=pts.map(([t,l])=>[x(t),107-l*84])
  const text=(x,y,s,anchor='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" fill="currentColor" font-size="14">'+s+'</text>'
  const axis=env?['A','D','按住期间','R']:flat?['','','全段保持','','']:['保持','降低','保持','恢复','保持']
  const tags=axis.map((name,i)=>{
   const a=points[i][0],b=points[i+1][0],y=env&&i%2?155:135
   return '<path d="M'+a+' 115H'+b+'M'+a+' 111v8M'+b+' 111v8" stroke="currentColor"/>'+text((a+b)/2,y,name)
  }).join('')
  const height=points[2][1],sx=(points[2][0]+250)/2
  const sustain=env?'<path d="M'+sx+' '+height+'V107" stroke="currentColor" stroke-width="2"/><circle cx="'+sx+'" cy="'+height+'" r="3.5" fill="currentColor"/>'+text(sx,Math.max(18,height-7),'S '+v.sustain+'%')+'<circle class="holdCursor" cx="20" cy="107" r="5" fill="#efac39" visibility="hidden"/>':''
  const flags=env?text(points[1][0],16,'峰值')+text(246,16,'松键','end')+text(points[4][0],100,'结束','start')+'<path d="M250 5V110" stroke="currentColor" stroke-dasharray="4 4"/>':text(25,16,'0 dB','start')+text(210,points[2][1]-7,v.level+' dB')
  plot.innerHTML='<svg role="img" viewBox="0 0 465 164" aria-label="'+(env?'按键至峰值、衰减、保持，第二秒松键，释放至静音':(flat?'全段电平相同':'音量自动化，中间两秒降低'))+'"><path d="M20 107H425M20 65H425M20 23H425" stroke="currentColor" opacity=".2"/><polyline fill="none" stroke="currentColor" stroke-width="3" points="'+points.map(p=>p.join(',')).join(' ')+'"/>'+points.slice(1,auto?-1:undefined).map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="currentColor"/>').join('')+tags+flags+sustain+'</svg>'
 }
 draw()
 async function start(mode){
  if(auto)draw(mode)
  document.dispatchEvent(new Event('musicstop'))
  let session
  try{
   context??=new AudioContext()
   const ctx=context,master=ctx.createGain(),level=ctx.createGain(),v={...values}
   session=playing={sources:[],master,status}
   const timbre=env||auto?'organ':'brass'
   await Promise.all([ctx.resume(),prepareTone(timbre)])
   if(playing!==session)return
   const now=ctx.currentTime+.04,volume=Number(document.getElementById('vol').value)
   master.gain.value=volume*((env||auto) ? .8 : .55);master.connect(ctx.destination)
   // 四声比较时，每次截取同一声部、同一起点，避免录音自身起伏影响判断。
   if(mode==='EQ'){
    const filter=ctx.createBiquadFilter();filter.type='highshelf';filter.frequency.value=1500;filter.gain.value=v.eq
    level.connect(filter).connect(master)
   }else if(mode==='压缩'){
    const comp=ctx.createDynamicsCompressor();comp.threshold.value=v.threshold;comp.ratio.value=6;comp.knee.value=3;comp.attack.value=.005;comp.release.value=.12
    level.connect(comp).connect(master)
   }else level.connect(master)
   const gain=level.gain
   gain.setValueAtTime(0,now)
   const ramp=(val,t)=>gain.linearRampToValueAtTime(val,now+t)
   let duration=2
   if(env){
    const a=mode==='原声'?{attack:.1,decay:.22,sustain:55,release:.5}:v
    ramp(1,a.attack);ramp(a.sustain/100,a.attack+a.decay);ramp(a.sustain/100,2);duration=2+a.release;ramp(0,duration)
   }else if(auto){
    const depth=mode==='原声'?1:10**(v.level/20),outer=mode==='整段降低'?depth:1
    ramp(.5*outer,.01);ramp(.5*outer,.65);gain.exponentialRampToValueAtTime(.5*depth,now+1);ramp(.5*depth,3);gain.exponentialRampToValueAtTime(.5*outer,now+3.35);ramp(.5*outer,3.98);ramp(0,4);duration=4
   }else for(let i=0;i<4;i++){const t=i*.5,peak=i===2?.85:.15;gain.setValueAtTime(0,now+t);ramp(peak,t+.012);ramp(peak,t+.32);ramp(0,t+.42)}
   status.textContent='正在听：'+mode
   const copies=auto||env?1:4
   for(let i=0;i<copies;i++){
    const {source,offset}=sampleSource(ctx,timbre,57)
    session.sources.push(source)
    source.connect(level)
    if(i===copies-1)source.onended=()=>{if(playing===session){playing=null;master.disconnect();status.textContent=mode+' 已结束。可以切换对照。'}}
    source.start(now+i*.5,offset+.24)
    source.stop(now+(copies===1?duration+.02:i*.5+.48))
   }
  }catch{halt();status.textContent='无法启动音色实验，请检查音频设备。'}
 }
 if(auto)d.previewFlat=()=>start('整段降低')
 for(const name of env?['原声','我的包络']:auto?['原声','应用自动化']:['原声','EQ','压缩'])button(line,'▶ '+name,()=>start(name))
 if(env){
  const hold=button(line,'按住发声',()=>{})
  hold.className='holdNote';hold.setAttribute('aria-pressed','false')
  let session
  const reset=()=>{
   hold.setAttribute('aria-pressed','false');hold.textContent='按住发声'
   plot.querySelector('.holdCursor')?.setAttribute('visibility','hidden')
  }
  const press=async()=>{
   if(hold.getAttribute('aria-pressed')==='true')return
   document.dispatchEvent(new Event('musicstop'))
   try{
    const ctx=context??=new AudioContext(),v={...values},master=ctx.createGain()
    const loading=session=playing={sources:[],master,status,reset,waiting:true}
    hold.setAttribute('aria-pressed','true')
    await Promise.all([ctx.resume(),prepareTone('organ')])
    if(playing!==loading||!hold.isConnected)return
    const now=ctx.currentTime,amp=ctx.createGain()
    const {source:osc,offset}=sampleSource(ctx,'organ',57)
    const mine=session=playing={sources:[osc],master,status,reset,ctx,v,amp,now,osc}
    hold.setAttribute('aria-pressed','true');hold.textContent='松开收音'
    osc.connect(amp).connect(master);master.connect(ctx.destination)
    master.gain.value=Number(document.getElementById('vol').value)*.8
    amp.gain.setValueAtTime(0,now);amp.gain.linearRampToValueAtTime(1,now+v.attack)
    amp.gain.linearRampToValueAtTime(v.sustain/100,now+v.attack+v.decay)
    osc.start(now,offset+.24)
    osc.onended=()=>{if(playing===mine){playing=null;master.disconnect();reset();status.textContent='释放结束。'}}
    const dot=plot.querySelector('.holdCursor')
    const animate=()=>{
     if(playing!==mine||!hold.isConnected){if(playing===mine)halt();return}
     const t=ctx.currentTime-now,down=mine.releaseAt===undefined
     const phase=t<v.attack?'A · 起音':t<v.attack+v.decay?'D · 衰减':'S · 保持 '+v.sustain+'%'
     const label=down?phase:'R · 释放'
     if(status.textContent!==label)status.textContent=label
     if(dot&&!document.documentElement.hasAttribute('data-low-motion')){
      dot.setAttribute('visibility','visible')
      dot.setAttribute('cx',20+115*(down?Math.min(2,t):2+ctx.currentTime-mine.releaseAt))
      dot.setAttribute('cy',107-84*amp.gain.value)
     }
     if(t>15&&down)release()
     requestAnimationFrame(animate)
    }
    requestAnimationFrame(animate);await ctx.resume()
   }catch{halt();reset();status.textContent='请检查音频设备。'}
  }
  const release=()=>{
   if(!session||playing!==session||session.releaseAt!==undefined)return
   if(session.waiting){halt();return}
   const {ctx,v,osc,amp}=session,now=ctx.currentTime
   session.releaseAt=now;hold.setAttribute('aria-pressed','false');hold.textContent='按住发声'
   amp.gain.cancelAndHoldAtTime(now);amp.gain.linearRampToValueAtTime(0,now+v.release)
   osc.stop(now+v.release+.02)
  }
  hold.onpointerdown=e=>{if(e.isPrimary&&e.button===0){hold.setPointerCapture(e.pointerId);press()}}
  hold.onpointerup=hold.onpointercancel=hold.onlostpointercapture=hold.onblur=release
  hold.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)press()}}
  hold.onkeyup=e=>{if([' ','Enter'].includes(e.key))release()}
 }
 button(line,'停止实验',halt)
 d.addEventListener('toggle',()=>{if(!d.open&&playing?.status===status)halt()})
}


