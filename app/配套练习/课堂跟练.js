// 讲解专用。只读示范，所有临时选择在卸载时销毁。
import {drawWaves} from './波形示范.js'
import {mountTapping} from './跟拍操作.js'
import {mountLens} from './随课图.js'
import {moment,points} from './课堂事件.js'
import {staff} from './精讲谱例.js'
import {practiceModel} from './项目实作.js'
const groups={
 keys:'B2 B3 L3 L4 R2 L5 R3 R4 L15 T25 T26 T27 R15 L14 T19 R16 L21 L20 T28 T29 T22 R37 R38',
 hidden:'B7 R10 T18 S11',blind:'WA09',
 rhythm:'B4 L2 T7 L6 L8 R6 L9 R7 R8 L10 R9 T3 T8 T9 T10 T11 T12 L11 R35 T38 T39 T40 T41 T42',
 score:'T13 T14 T15 T16 R12 R13 R14 L13 T17 R11',
 harmony:'T21 L19 R17 R18 L23 T4 R36 T30 L22 T31 T32 T33 R39 T34 T35 T36 S21',
 observe:'T1 T5 T6 T37 T45 X1',
 sound:'B1 R1 T2 L7',phrase:'L1 B5 B6 R5 T20 L16 L17 T43 T44 L18 T48 T23 T24 T46 T47 X2 X3 X4'
}
const actions={
 keys:'点琴键或按键顶的电脑按键，听完一版再换另一版。',
 hidden:'先听两版，独立记下判断。想好后再点「看图核对」。',
 rhythm:'点「开始跟拍」，预备拍结束后用空格键或按钮敲击。延续或休止时不用敲。',
 score:'看谱下的格子，点「逐步」顺着演奏次序听。点任一格可回听。',
 harmony:'先点「低音」，再点「高音」，最后「合听」，比较上下两条线。',
 phrase:'点格子单听，再比较「前半句」和「后半句」。',
 observe:'用底部播放键，记下一处具体变化，再点「记录观察」保存到本次跟练。',
 sound:'选中一个音，试着只改一个条件。用底部播放键比较，点「还原」复原。',
 blind:'分别听两段，先判断哪里不同，再点「揭示版本」。',
 project:'在「本课片段」听短例。另点「项目分轨」，选段落和小节，点轨名独奏，再「合听」。'
}
export function guidedAction(c){
 if(!['1.1','2.1','3.1','3.2','3.3'].includes(c?.unit))return null
 const family=Object.keys(groups).find(k=>groups[k].split(' ').includes(c.code))||(c.unit.startsWith('3.')?'project':'phrase')
 const action=({
  B1:'试「末音变轻」，还原后试「末音升高」。比较哪一次只变了音量。',
  R1:'分别点「短」「中」「长」，听同一声持续多久。',
  L7:'用 60 和 120 BPM 播放同一句，核对走完四拍需要几秒。',
  T2:'分别点「钢琴」和「人声元音」，听相同的四个音。',
  X2:'点「持续元音」和「换音高」比较。元音录音只示范音高，不能按歌词咬字。'
 })[c.code]||actions[family]
 return {family,action}
}
const make=(parent,tag,cls,text='')=>{const b=document.createElement(tag);b.className=cls;b.textContent=text;parent.append(b);return b}
const btn=(parent,text,click,cls='')=>{const b=make(parent,'button',cls,text);b.type='button';b.onclick=click;return b}
const row=p=>make(p,'div','gdRow')
const secs=(x,bpm)=>+(60*x/bpm).toFixed(2)
const eps=1e-5
const noteName=n=>n.track==='drum'?({36:'底鼓',38:'军鼓',42:'踩镲',48:'高通鼓',45:'低通鼓'})[n.pitch]:n.spelling||['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][n.pitch%12]+(Math.floor(n.pitch/12)-1)
const brief=x=>Math.abs(x-1/3)<.0001?'⅓':Math.abs(x-2/3)<.0001?'⅔':String(+x.toFixed(2))
const say=(n,s)=>{if(n.textContent!==s)n.textContent=s}
const stop=()=>document.dispatchEvent(new Event('musicstop'))
function select(p,label,choices,current,change){
 const s=make(p,'select','')
 s.setAttribute('aria-label',label)
 choices.forEach((v,i)=>s.add(new Option(v,i)))
 s.value=current;s.onchange=()=>{stop();change(+s.value)}
 return s
}
function splitVoice(notes,high){
 const byBeat=new Map()
 for(const n of notes){
  const old=byBeat.get(n.start)
  if(!old||(high?n.pitch>old.pitch:n.pitch<old.pitch))byBeat.set(n.start,n)
 }
 if(notes.some(n=>notes.some(m=>n.start<m.start&&n.start+n.dur>m.start+eps))){
  const selected=new Set()
  for(const t of byBeat.keys()){
   const sounding=moment(notes,t).active.sort((a,b)=>a.pitch-b.pitch)
   if(sounding.length)selected.add(high?sounding.at(-1):sounding[0])
  }
  return [...selected]
 }
 if(byBeat.size===notes.length){
  const pitches=notes.map(n=>n.pitch)
  return notes.filter(n=>n.pitch===(high?Math.max(...pitches):Math.min(...pitches)))
 }
 return [...byBeat.values()]
}
function project({body,c,run,report,controls,heading}){
 const scene=c.unit==='3.2',song=c.unit==='3.3'
 let variant=0,solo='',index=0,next=0
 const {versions:demos,labels:versionLabels,focus}=practiceModel(c)
 const segs=demos[0].ranges
 let segment=focus
 const source=()=>demos[variant]
 const {bpm}=source()
 const line=row(body)
 make(line,'strong','','出发 · '+bpm+' BPM')
 if(demos.length>1)select(line,scene?'场景':'版本',versionLabels,variant,i=>{variant=i;draw(true)})
 select(line,'段落',segs.map(s=>s.section+' · '+(s.from+1)+'–'+(s.from+s.bars)+' 小节'),segment,i=>{segment=i;draw()})
 const labels={melody:'主线',chord:'和弦',bass:'贝斯',drum:'鼓'}
 const grid=make(body,'div','gdProject')
 const info=make(body,'small','')
 let cells=[]
 const opts={bpm,reverb:0}
 function start(at=0,one=false){
  const start=segs[segment].from*4+at,end=one?start+1:(segs[segment].from+segs[segment].bars)*4
  const notes=source().notes.filter(n=>(!solo||n.track===solo)&&n.start<end&&n.start+n.dur>start).map(n=>({...n,start:Math.max(n.start,start)-start,dur:Math.min(end,n.start+n.dur)-Math.max(start,n.start)}))
  next=one?(at+1)%(segs[segment].bars*4):at
  run(notes,{...opts,endBeat:end-start},at,one)
 }
 function draw(keepSolo=false){
  grid.replaceChildren();cells=[];if(!keepSolo)index=0;next=index
  const seg=segs[segment],begin=seg.from*4
  if(!keepSolo||!source().notes.some(n=>n.track===solo&&n.start+n.dur>begin&&n.start<begin+seg.bars*4))solo=c.code==='WC09'?'melody':''
  grid.style.setProperty('--bars',seg.bars)
  make(grid,'small','','小节')
  if(c.code==='WC09')grid.classList.add('vocalExport')
  if(c.code==='WC09')info.textContent='主线 → 单轨 MIDI → 歌声轨。导出在练习页。'
  for(let j=0;j<seg.bars;j++){
   const b=btn(grid,String(seg.from+j+1),()=>{stop();index=next=j*4;frame(index);report('从第 '+(seg.from+j+1)+' 小节开始')},'gdBar')
   b.title='第 '+(seg.from+j+1)+' 小节 · '+secs(begin+j*4,bpm)+' 秒'
  }
  for(const [id,name] of Object.entries(labels)){
   const notes=source().notes.filter(n=>n.track===id&&n.start+n.dur>begin&&n.start<begin+seg.bars*4)
   const b=btn(grid,name,()=>{solo=id;setSolo();start(index)},'gdTrack')
   b.dataset.track=id;b.disabled=!notes.length;b.title=b.disabled?'此段休止':'单听'+name
   const levels=[...new Set(notes.map(n=>n.pitch))].sort((a,b)=>b-a)
   for(let j=0;j<seg.bars;j++){
    const bar=make(grid,'div','gdPart')
    bar.dataset.track=id
    const hits=notes.filter(n=>n.start<(seg.from+j+1)*4&&n.start+n.dur>(seg.from+j)*4)
    for(let beat=0;beat<4;beat++){
     const at=begin+j*4+beat
     const strip=make(bar,'i','')
     const active=hits.filter(n=>n.start<at+1&&n.start+n.dur>at)
     for(const n of active){
      const start=Math.max(at,n.start),end=Math.min(at+1,n.start+n.dur)
      const dot=make(strip,'span','gdNote')
      Object.assign(dot.style,{left:100*(start-at)+'%',width:100*(end-start)+'%',top:(levels.length===1?40:78*levels.indexOf(n.pitch)/(levels.length-1))+'%'})
     }
     strip.title=name+' · 第 '+(beat+1)+' 拍 · '+(active.map(noteName).join('、')||'休止')
     cells.push([strip,j*4+beat])
    }
   }
  }
  setSolo()
  if(c.code!=='WC09')info.textContent=scene?'画面时间 · '+secs(begin,bpm)+' 至 '+secs(begin+seg.bars*4,bpm)+' 秒（全片 16 秒）':'选小节编号定位，点轨名独奏。灰色轨名表示这一段休止。'
  frame(index)
 }
 function setSolo(){
  for(const b of grid.querySelectorAll('[data-track]')){
   b.classList.toggle('gdQuiet',!!solo&&b.dataset.track!==solo)
   if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',String(b.dataset.track===solo))
  }
 }
 function frame(t){
  const pos=Math.floor(t+eps),bar=Math.floor(pos/4)
  for(const [cell,at] of cells)cell.classList.toggle('gdLit',pos===at&&!cell.parentElement.classList.contains('gdQuiet'))
  ;[...grid.querySelectorAll('.gdBar')].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===bar)))
  if(t>=0&&t<segs[segment].bars*4)report((labels[solo]||'合奏')+' · 第 '+(segs[segment].from+bar+1)+' 小节 · '+(1+pos%4)+' 拍')
 }
 draw()
 btn(line,'合听',()=>{solo='';setSolo();start(index)})
 return {frame,play:()=>start(index),step:()=>start(next,true),get size(){return segs[segment].bars-Math.floor(index/4)}}
}


function sequence(ctx){
 const {c,body,controls,run,report,family,panel}=ctx
 const sample=structuredClone(ctx.preview||panel.pair[+panel.alt]),{notes,opts}=sample
 const rhythm=family==='rhythm',score=family==='score'
 let next=0,tapping,waves,pickLine=-1
 let cells=[]
 const hits=[...new Set(notes.map(n=>n.start))].sort((a,b)=>a-b)
 const extra=['T8','L11','T12','L9','T42'].includes(c.code)?2:['R7','R8'].includes(c.code)?4:1
 const times=[...new Set([...points(notes,opts.endBeat,rhythm),...Array.from({length:rhythm&&extra>1?Math.round(opts.endBeat*extra):0},(_,i)=>i/extra)])].sort((a,b)=>a-b)
 const endAt=i=>times[i+1]??opts.endBeat
 if(c.code==='B1'&&notes.length===2){notes[1].vel=notes[0].vel;notes[1].pitch=notes[0].pitch;notes[1].spelling=notes[0].spelling}
 const initial=structuredClone(sample)
 if(score){
  const view=make(body,'div','gdStaff')
  const old=document.querySelectorAll('#scorecard .staff')[+panel.alt]
  if(['T17','R11'].includes(c.code)){
   const lens=ctx.graphic.querySelector('.courseLens')
   if(lens){
    const copy=lens.cloneNode(true);copy.querySelectorAll('.sounding').forEach(e=>e.classList.remove('sounding'));view.append(copy)
   }
  }else if(old?.querySelector('svg')){
   const clone=old.querySelector('svg').cloneNode(true)
   clone.removeAttribute('id');clone.removeAttribute('width');clone.removeAttribute('height')
   clone.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'))
   clone.removeAttribute('style');view.append(clone)
  }else staff(view,sample,c.code==='T15'&&!panel.alt?'bass':'treble')
  if(c.code==='T13'){
   const explorer=make(view,'div','lineExplorer')
   const pitches=[64,65,67,69,71,72,74,76,77]
   for(const [i,pitch] of pitches.entries()){
    const name='第 '+(1+Math.floor(i/2))+(i%2?' 间':' 线')
    const b=btn(explorer,name,()=>{
     for(const el of explorer.children)el.setAttribute('aria-pressed',String(el===b))
     ctx.report(name)
     run([{start:0,pitch,vel:.6,dur:.65,instrument:'piano',track:'melody'}],{bpm:84,endBeat:.65},0,true);pickLine=i
    },i%2?'spacePick':'linePick')
    b.dataset.staffTone=pitch;b.style.gridRow=9-i
    for(const n of notes.filter(n=>n.pitch===pitch)){
     const head=document.createElement('i')
     head.className='staffHead';head.setAttribute('aria-hidden','true')
     head.style.left=20+60*(n.start+n.dur/2)/opts.endBeat+'%'
     b.append(head)
    }
   }
   view.replaceChildren(explorer)
  }
  const svg=view.querySelector('svg')
  if(svg){
   svg.removeAttribute('style');view.replaceChildren(svg)
   requestAnimationFrame(()=>{
    if(!svg.isConnected)return
    const b=svg.getBBox()
    if(b.width>0&&b.height>0)svg.setAttribute('viewBox',[b.x-7,b.y-6,b.width+14,b.height+12].join(' '))
   })
  }
 }
 const beginner=['B1','R1','T2'].includes(c.code)
 function soundLabel(i){
  const m=moment(notes,times[i])
  if(m.kind==='rest')return '安静'
  if(m.kind==='hold')return '继续响'
  return '第'+('一二三四'[hits.indexOf(times[i])]||String(i+1))+'声'
 }
 const grid=make(body,'div','gdSteps')
 const explanation=make(body,'small','gdExplain')
 const mode=row(body)
 function display(){
  cells=[];grid.replaceChildren()
  if(c.code==='B1'){
   for(const n of notes)n.instrument='sineLesson'
   waves=drawWaves(grid,notes,i=>single(i))
   return
  }
  grid.style.setProperty('--columns',Math.min(8,times.length))
  for(const [i,t] of times.entries()){
   const {active,attack,kind}=moment(notes,t)
   const names=active.map(noteName).join(' ')
   const b=btn(grid,'',()=>{single(i)},'gdStep');b.dataset.at=t
   if(beginner){
    b.title=soundLabel(i)
    b.setAttribute('aria-label',b.title)
    make(b,'strong','',b.title)
    cells.push(b)
    continue
   }
   const number=c.code==='T12'?((Math.floor(t)+3)%4)+1:c.code==='T10'&&panel.alt?1+Math.floor(t/1.5):1+Math.floor(t)
   make(b,'small','',rhythm?c.code==='T10'&&panel.alt?number+' · '+(i%3+1):Number.isInteger(t)?String(number):Math.abs(t%1-.5)<eps?'和':'·':String(i+1))
   let value=kind==='rest'?'空':kind==='hold'?'延':rhythm?(attack.some(n=>n.vel>.85)?'重击':'起音'):names
   if(notes.length>0&&names.length>10&&!rhythm)value=kind==='hold'?'延':active.length+' 音'
   if(rhythm){
    const size=({T10:panel.alt?3:2,R9:panel.alt?3:2,T3:panel.alt?3:2,L8:4,T38:panel.alt?2:3,R6:4})[c.code]
    if(size&&i%size===0||c.code==='R35'&&(i===0||i===(panel.alt?3:2)))b.classList.add('gdAccent')
    if(c.code==='T9'&&t===4)b.classList.add('gdAcross')
    if(attack[0]?.track==='drum')value=names
    if(c.code==='T42'&&kind==='start')value='拍手'
    if(c.code==='T3'&&kind==='start')value=panel.alt?['一','二','三'][i%3]:i%2?'右脚':'左脚'
   }
   if(c.code==='T13')value=({64:'一线',65:'一间',67:'二线',69:'二间',71:'三线'})[active[0]?.pitch]||value
   make(b,'strong','',value)
   if(rhythm){
    b.dataset.beatRole=kind
    if(value==='延')b.querySelector('strong').textContent='延'
    if(value==='空')b.querySelector('strong').textContent='空'
    const length=kind==='rest'?brief(endAt(i)-t)+' 拍':kind==='hold'?'':brief(attack[0].dur)+' 拍'
    make(b,'small','gdHold',length);if(value==='起音'||value==='重击')b.querySelector('strong').textContent=value==='重击'?'重敲':'敲'
   }
   b.title=(names||'休止')+' · '+brief(endAt(i)-t)+' 拍'
   b.setAttribute('aria-label','第 '+(i+1)+' 格，'+value+'，'+b.title)
   cells.push(b)
  }
 }
 display()
 function section(start,end,one=false,source=notes,extra={}){
  const selected=source.filter(n=>n.start>=start-eps&&n.start<end-eps)
   .map(n=>({...n,start:Math.max(0,n.start-start),dur:Math.min(n.dur,end-n.start)}))
  run(selected,{...opts,...extra,endBeat:end-start},start,one)
 }
 function frame(t){
  waves?.(t);tapping?.tick(t)
  const i=t<0?-1:times.findLastIndex(x=>x<=t+eps)
  cells.forEach((b,k)=>b.classList.toggle('gdPlaying',i===k))
  if(t<0)return
  const at=times[i],detail=moment(notes,at)
  const value=detail.kind==='rest'?'休止':(detail.kind==='hold'?'延续 · ':'')+detail.active.map(noteName).join(' + ')
  if(c.code==='T13'){
   const pos=pickLine>=0?pickLine:[64,65,67,69,71,72,74,76,77].indexOf(detail.active[0]?.pitch)
   if(pos>=0)for(const [j,b] of [...body.querySelectorAll('.lineExplorer button')].entries())b.setAttribute('aria-pressed',String(pos===j))
   if(pos>=0)return report('第 '+(1+Math.floor(pos/2))+(pos%2?' 间':' 线'))
  }
  if(at!=null&&beginner){report(soundLabel(i));return}
  if(at!=null)report(rhythm?(detail.kind==='hold'?'保持 · 不再敲':detail.kind==='rest'?'休止 · 心里数':detail.attack.map(noteName).join(' + ')+' · '+brief(detail.attack[0].dur)+' 拍'):value+' · '+brief(endAt(i)-at)+' 拍')
 }
 function single(i){
  next=(i+1)%times.length
  const entry=moment(notes,times[i])
  if(rhythm&&entry.kind==='hold'){
   const from=Math.min(...entry.active.map(n=>n.start))
   section(from,endAt(i))
   explanation.textContent='从起音回听到这一格。延续时保持，不再敲。'
   return
  }
  section(times[i],endAt(i),true)
 }
 if(rhythm){
  if(c.code==='T7'){
   const measure=make(body,'div','lengthStudy')
   grid.before(measure)
   const divisions=[[1,'全音符'],[2,'二分音符'],[4,'四分音符'],[8,'八分音符']]
   for(const [num,label] of divisions){
    const duration=4/num
    const b=btn(measure,'',()=>{
     for(const n of measure.children)n.setAttribute('aria-pressed',String(n===b))
     ctx.changeLength(Array.from({length:num},(_,i)=>({...notes[0],start:i*duration,dur:duration})),opts,label)
    },'lengthRow')
    b.setAttribute('aria-label',label+'，四拍内按 '+num+' 次')
    make(b,'span','',label)
    const bars=make(b,'span','lengthBars')
    for(let i=0;i<num;i++)make(bars,'i','')
    b.setAttribute('aria-pressed',String(num===notes.length))
   }
  }
  mode.classList.add('gdTapTools')
  controls.classList.add('gdPlayback')
  explanation.textContent='只在起音时敲一下，延续和休止时不敲。'
  if(c.code==='T10'&&panel.alt)explanation.textContent='两大拍，每拍分成三份。格子上方分别标出大拍和拍内位置。'
  tapping=mountTapping({host:mode,explanation,cells,times,notes,endBeat:opts.endBeat,paused:ctx.paused,start:()=>section(0,opts.endBeat,false,notes,{countIn:4})})
 }else if(family==='harmony'){
  const byTime=hits.length<notes.length
  explanation.textContent=byTime?'每一格代表一组音。分别听同一时刻最低和最高的音。':'这里的音依次弹出。单听低音或高音，其他位置保留空拍。'
  for(const [label,high] of [['低音',false],['高音',true]]){
   btn(mode,label,()=>section(0,opts.endBeat,false,splitVoice(notes,high)))
  }
  btn(mode,'合听',()=>section(0,opts.endBeat))
 }else if(family==='observe'){
  const field=make(mode,'input','gdObservation');field.placeholder='写下听到的变化';field.maxLength=120;field.setAttribute('aria-label','我的观察')
  btn(mode,'记录观察',()=>{explanation.textContent=field.value.trim()?'本次观察 · '+field.value.trim():'先写一句自己的判断。'})
  explanation.textContent='只在本页保留。要长期保存，请使用笔记。'
 }else if(family==='sound'){
  const source=notes.at(-1)
  if(c.code==='T2'){
   for(const [label,tone] of [['钢琴','piano'],['人声元音','vocal']])btn(mode,label,()=>{notes.forEach(n=>n.instrument=tone);section(0,opts.endBeat)})
  }else if(c.code==='L7'){
   for(const bpm of [60,90,120])btn(mode,bpm+' BPM',()=>{opts.bpm=bpm;explanation.textContent='同样四拍，用时 '+secs(opts.endBeat,bpm)+' 秒。';section(0,opts.endBeat)})
  }else if(c.code==='B1'){
   function demo(high){
    Object.assign(source,initial.notes.at(-1))
    source.pitch=notes[0].pitch+(high?3:0)
    source.vel=high?notes[0].vel:.28
    delete source.spelling
    display()
    explanation.textContent=high?'音高升高，振幅不变。':'振幅变小，周期不变。'
    section(0,opts.endBeat)
   }
   btn(mode,'末音变轻',()=>demo(false))
   btn(mode,'末音升高',()=>demo(true))
  }else{
   for(const [label,dur] of [['短',.5],['中',1],['长',2]])btn(mode,label,()=>{
    const n=notes[0];run([{...n,start:0,dur}],{...opts,endBeat:dur},0,true)
    explanation.textContent='正在比较同一声的长短 · '+label
   })
  }
  btn(mode,'还原',()=>{explanation.textContent='下方按钮试听变化，原版保留在示范中。';Object.assign(opts,initial.opts);notes.forEach((n,i)=>Object.assign(n,initial.notes[i]));display();section(0,opts.endBeat)})
  explanation.textContent='下方按钮试听变化，原版保留在示范中。'
 }else if(score){
  explanation.textContent=c.code==='R14'?'按实际演奏顺序展开，回到开头后再检查第二次结尾。':c.code==='R12'?'延音线连接同音时，持续的声音只按一次。':'从左到右对照谱面，点下方任意一格试听。'
 }else if(c.code==='X2'){
  for(const [v,title] of ['持续元音','换音高'].entries()){
   btn(mode,title,()=>{stop();if(+panel.alt!==v)panel.q('[data-switch]').click();ctx.playCurrent()})
  }
  explanation.textContent='用同一个元音哼唱两版，听一个长音与四个音高的区别。'
 }else if(family==='phrase'){
  if(hits.length>1){
   const middle=hits[Math.ceil(hits.length/2)]
   btn(mode,'前半句',()=>section(0,middle))
   btn(mode,'后半句',()=>section(middle,opts.endBeat))
   explanation.textContent='按起音次序分两段试听，再连起来听。'
  }else{
   btn(mode,'拆开听',()=>run(notes.map((n,i)=>({...n,start:i,dur:1})),{...opts,endBeat:notes.length},0,true))
   explanation.textContent='把同时响的音依次弹出，再听合在一起的声音。'
  }
 }else explanation.textContent='每格是本课短例中的一次变化。切换到项目分轨可听另一份完整示例。'
 return {frame,play:()=>section(0,opts.endBeat),step:()=>single(next),end:done=>{waves?.(-1);pickLine=-1;tapping?.end(done);cells.forEach(b=>b.classList.remove('gdPlaying'))}}
}

function blind({body,panel,run,report}){
 const order=Math.random()<.5?[0,1]:[1,0]
 const heard=new Set()
 const line=row(body)
 let next=0
 const explain=make(body,'small','','听两段的第三拍。想好不同之处再揭示。')
 function listen(i){
  const {notes,opts}=panel.pair[order[i]]
  next=1-i
  run(notes,opts,0,false,()=>{heard.add(i);show.disabled=heard.size<2})
  report('片段 '+(i+1))
 }
 for(let i=0;i<2;i++)btn(line,'片段 '+(i+1),()=>listen(i))
 const show=btn(line,'揭示版本',()=>{explain.textContent='片段 1 为 '+('AB'[order[0]])+'，片段 2 为 '+('AB'[order[1]])+'。返回示范后逐步核对低音。'})
 show.disabled=true
 let step=0
 return {frame(){},play:()=>listen(next),step:()=>{
  const s=panel.pair[order[0]]
  run(s.notes.filter(n=>n.start===step).map(n=>({...n,start:0})),{...s.opts,endBeat:1},0,true)
  report('片段 1 · 第 '+(step+1)+' 拍')
  step=(step+1)%s.opts.endBeat
 }}
}
export function mountGuided(panel,graphic,c){
 const info=guidedAction(c)
 if(!info||['keys','hidden'].includes(info.family)||panel.coverScore||!panel.pair)return null
 const {family}=info
 const caption=document.createElement('span')
 const disposeLens=mountLens(panel,graphic,c,caption)
 const base=panel.teachFrame
 const top=panel.q('.figBox .animTop')||graphic.parentElement
 const old=top.querySelector('small'),hidden=old?.hidden
 if(old)old.hidden=true
 const root=make(graphic,'section','gdStudio')
 root.dataset.family=family;root.dataset.topic=c.code
 const toggle=btn(top,'打开跟练',()=>{stop();show(!opened)},'gdToggle')
 const head=row(root)
 const status=make(head,'span','gdStatus')
 const report=v=>say(status,v)
 const body=make(root,'div','gdBody')
 const controls=row(root)
 let component,source,opened=false,asProject=false,serial=0,controller,playing=false,paused=false
 let main,step
 const footer=panel.q('.syTransport')
 const haltButton=btn(footer,'停止',()=>{stop();component?.frame(-1);report('已停止')},'gdStop')
 function refresh(){
  haltButton.hidden=!opened
  panel.guideAudio=opened?{playing,paused,label:asProject?'听选段':root.dataset.division?'听分拍':family==='blind'?'盲听':'听 '+(panel.alt?'B':'A')+' 版'}:null
  panel.classList.toggle('gdSingle',opened&&(asProject||family==='blind'))
  panel.refreshTransport?.()
 }
 const left=family==='project'?btn(head,'本课片段',()=>{stop();asProject=false;build()}):null
 const right=family==='project'?btn(head,'项目分轨',()=>{stop();asProject=true;build()}):null
 if(!left)head.prepend(make(head,'strong','',({rhythm:'跟着敲',score:'对照谱面',blind:'盲听对比',sound:'声音实验',harmony:'分开听',phrase:'分句试听',observe:'听歌记录'})[family]))
 else head.append(status)
 function finish(done=false){
  serial++;controller=null;playing=false;paused=false
  if(main)main.textContent='▶ 播放'
  component?.end?.(done);refresh()
 }
 function cancel(){
  if(playing)panel.engine.stopAll()
  finish()
 }
 async function run(notes,opts,offset=0,one=false,after){
  stop()
  const own=++serial
  playing=true
  main.textContent='Ⅱ 暂停';refresh()
  panel.engine.setVolume(+document.getElementById('vol').value)
  try{
   const ctrl=await panel.engine.play(notes,{...opts,speed:+panel.q('select').value},{
    onProgress:t=>{
     if(serial!==own)return
     if(t<0){report('预备 · '+Math.max(1,Math.ceil(-t)));component.frame(t);return}
     if(t<opts.endBeat)component.frame(offset+(one?0:t))
    },
    onEnd:()=>{
     if(serial!==own)return
     finish(true);after?.()
    }
   })
   if(serial!==own){ctrl?.stop();return}
   controller=ctrl
   if(paused)await controller?.pause()
  }catch{if(own===serial){finish();report('请检查音频输出')}}
 }
 function build(preview){
  cancel()
  source=panel.pair[+panel.alt]
  root.dataset.division=preview?String(preview.notes.length):''
  body.replaceChildren();controls.replaceChildren()
  left?.setAttribute('aria-pressed',String(!asProject))
  right?.setAttribute('aria-pressed',String(asProject))
  report(family==='blind'?'隐藏版本':(panel.alt?'B':'A')+' 版')
  main=btn(controls,'▶ 播放',()=>{
   if(!playing)return component.play()
   paused=!paused;main.textContent=paused?'▶ 继续':'Ⅱ 暂停'
   if(paused)controller?.pause();else controller?.resume();refresh()
  },'gdMain')
  step=btn(controls,'逐步',()=>component.step())
  controls.classList.add('gdInternal')
  component=(asProject?project:family==='blind'?blind:sequence)({body,controls,c,panel,graphic,report,family,run,preview,changeLength:(notes,opts,label)=>{stop();build({notes,opts});report(label+' · 四拍');component.play()},playCurrent:()=>component.play(),paused:()=>paused});refresh()
 }
 function show(on){
  if(on&&(!component||source!==panel.pair[+panel.alt]))build()
  opened=on;root.hidden=!on;graphic.classList.toggle('gdOpen',on)
  toggle.textContent=on?'返回示范':'打开跟练'
  toggle.setAttribute('aria-expanded',String(on));refresh()
 }
 function frame(t,active){
  base?.(t,active)
  if(opened&&source!==panel.pair[+panel.alt])build()
  if(opened&&active&&['score','rhythm'].includes(family))component?.frame(t)
 }
 frame.lesson=c.code;panel.teachFrame=frame
 function transport(e){
  if(!opened)return
  const b=e.target.closest('[data-play],[data-re],[data-one]')
  if(!b)return
  if(panel.running||panel.paused)return
  e.preventDefault();e.stopImmediatePropagation()
  if(b.hasAttribute('data-re')){stop();component.play()}
  else if(b.hasAttribute('data-one'))component.step()
  else main.click()
 }
 panel.addEventListener('click',transport,true)
 document.addEventListener('musicstop',cancel)
 function dispose(){
  cancel();document.removeEventListener('musicstop',cancel)
  panel.removeEventListener('click',transport,true)
  if(panel.teachFrame===frame)delete panel.teachFrame
  disposeLens?.();root.remove();toggle.remove();graphic.classList.remove('gdOpen')
  if(old)old.hidden=hidden
  haltButton.remove();delete panel.guideAudio;panel.classList.remove('gdSingle');panel.refreshTransport?.()
 }
 dispose.family=family
 dispose.setPage=p=>{
  cancel()
  if(p?.version==='A'||p?.version==='B'){
   if(!!panel.alt!==(p.version==='B')){stop();panel.q('[data-switch]').click()}
  }
  asProject=family==='project'&&(p?.openProject??(p?.kind==='case'||/分轨|副歌第|章节|项目起句|选过渡|桥段|第 ?17|第 ?5 小节|第 ?41|第 ?8 小节/.test([p?.body,p?.action].join(' '))))
  component=null
  body.replaceChildren();controls.replaceChildren()
  show(!!p&&(['score','rhythm','project','blind','observe'].includes(family)||c.code==='L7'||['follow','experiment','transfer'].includes(p.kind)))
  dispose.hint=opened?info.action:(caption.textContent||'点「打开跟练」可以动手试一遍。')
 }
 dispose.setPage(c.page)
 return dispose
}
