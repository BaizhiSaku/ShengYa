import {prepareTone,sampleSource} from './engine/samples.js'
// 示范副本只存于当前挂载，不回写课件、练习和工程。
import {studio,voiceEditor} from './制作场景.js'
import {pageSpec} from './实例谱库.js'
import {mountKeys} from './教学键盘.js'
import {extraPractice} from './课堂实验.js'
const configs={
 tracks:'R30 P2 R31 L26 L29 R33 L43 L47 S13 L31 L33 V12 V13 V14 S23 L38 L39 R39b R40 L40 L41 L42 L44 L46 P3 P6 S22',
 notes:'I17 L37 L25 L27 L28 R32 R34 L30 P1 P4 P5 P7 P8 V01 V02 V03 L32 L35 L36 P12',
 lyrics:'L34 V04 V05 V06 V08',
 lab:'I16 X5 L45 R41 V07 V11 V09 V10'
}
const kindOf=code=>Object.keys(configs).find(k=>configs[k].split(' ').includes(code))
const pitch=p=>['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][p%12]+(Math.floor(p/12)-1)
const name=n=>n.track==='drum'?({36:'底鼓',38:'军鼓',42:'踩镲',48:'高通鼓',45:'低通鼓'})[n.pitch]:pitch(n.pitch)
const el=(host,tag,text='',cls='')=>{const b=document.createElement(tag);b.className=cls;b.textContent=text;host.append(b);return b}
const btn=(parent,text,onclick,cls='')=>{const b=el(parent,'button',text,cls);b.type='button';b.onclick=onclick;return b}
const row=host=>el(host,'div','','pdLine')
const stop=()=>document.dispatchEvent(new Event('musicstop'))
const fmt=t=>Number(t.toFixed(3))
const bound=(x,l,h)=>Math.min(h,Math.max(l,x))
const say=(node,value)=>{if(node.textContent!==value)node.textContent=value}
const contains=(n,t)=>n.start<=t+1e-6&&n.start+n.dur>t+1e-6
function knob(parent,label,min,max,step,value,unit,change){
 const l=el(parent,'label',label,'pdKnob')
 const input=el(l,'input'),out=el(l,'output',value+unit)
 Object.assign(input,{type:'range',min,max,step,value})
 input.setAttribute('aria-label',label)
 input.oninput=()=>{stop();out.value=input.value+unit;change(+input.value)}
 return input
}
const timbres={piano:'钢琴',keys:'电钢琴',bass:'贝斯',pad:'铺底',guitar:'吉他',lead:'主音',vocal:'歌声模拟',violin:'小提琴'}
function choose(parent,value,update){
 const s=el(parent,'select');s.setAttribute('aria-label','更换音色')
 for(const [k,label] of Object.entries(timbres))s.add(new Option(label,k))
 s.value=value;s.onchange=()=>{stop();update(s.value)}
 return s
}
function makeTracks(ctx){
 const {code,body,sample,play,feedback,alt,spec}=ctx
 const {notes,opts}=sample
 const tracks=new Map()
 const vocal=['V12','V13','V14','S23'].includes(code)
 for(const n of notes){
  const ns=notes.filter(m=>m.start===n.start&&m.track!=='drum')
  const high=n.pitch===Math.max(...ns.map(m=>m.pitch))
  let key=n.track==='drum'?'鼓组':n.pitch<60?'低音':high?'主线':'和声'
  if(vocal&&n.pitch>=60)key=ns.length===1||!high?'主唱':'伴唱'
  if(code==='L43')key=spec?(n.track==='chord'?'伴奏':'主线'):high?'主线':'伴奏'
  if(code==='L31')key=(spec?n.instrument==='vocal':alt)?'歌声':'伴奏'
  if(spec&&['R33','L29','L40'].includes(code))key=({drum:'鼓组',bass:'低音',chord:'和声'})[n.track]||'主线'
  if(code==='L38')key=name(n)||'鼓组'
  if(code==='L41'&&n.track!=='drum')key='主线'
  if(code==='L33')key=ns.length===1||!high?'主旋律':'额外音'
  if(code==='L44')key=spec?'电钢琴':high?'上声部':'下声部'
  if(!tracks.has(key))tracks.set(key,[])
  tracks.get(key).push(n)
 }
 const lanes=[]
 const run=()=>{
  if(ctx.bypass){stop();feedback('音源已断开');return}
  const events=[],params=structuredClone(opts)
  params.trackGain={};params.pan={};params.send={}
  const solo=lanes.some(l=>l.solo)
  for(const lane of lanes){
   if(lane.mute||solo&&!lane.solo)continue
   for(const n of lane.notes){
    const track=lane.track
    events.push({...n,track,vel:code==='L38'?Math.min(1,n.vel*lane.gain):n.vel,instrument:lane.instrument||n.instrument})
    params.trackGain[track]=code==='L38'?1:lane.gain
    params.pan[track]=mono?0:lane.pan
    params.send[track]=wet?1:0
   }
  }
  if(code==='L46'||code==='V14'){params.reverb=wet?.7:0;params.tailSeconds=wet?2:0}
  play(events,params)
 }
 let mono=false,wet=!!opts.reverb
 const line=row(body)
 btn(line,'▶ 听当前组合',run,'pdMain')
 if(code==='L44'){
  const swap=btn(line,'折叠到中央',()=>{mono=!mono;swap.textContent=mono?'恢复声像':'折叠到中央';run()})
 }else if(code==='L46'||code==='V14'){
  const b=btn(line,wet?'改听干声':'加入混响',()=>{wet=!wet;b.textContent=wet?'改听干声':'加入混响';run()})
 }else if(code==='L39'){
  btn(line,'低音对齐底鼓',()=>{for(const n of notes.filter(n=>n.track!=='drum')){n.start=Math.floor(n.start);n.dur=1}draw();run()})
 }else if(code==='L42'){
  btn(line,'叠加另一八度',()=>play([...notes,...notes.map(n=>({...n,pitch:n.pitch+(alt?-12:12),vel:n.vel*.5}))],opts))
 }else if(code==='L33'||code==='V12'){
  btn(line,'只听下方旋律',()=>play(notes.filter(n=>!notes.some(m=>m.start===n.start&&m.pitch<n.pitch)),opts))
 }
 const grid=el(body,'div','','pdTracks')
 for(const [label,ns] of tracks){
  const n=ns[0]
  const lane={notes:ns,label,mute:false,solo:false,gain:opts.trackGain?.[n.track]??1,pan:opts.pan?.[n.track]??0,track:n.track==='drum'?'drum':label==='低音'?'bass':['伴奏','下声部','和声','伴唱','额外音'].includes(label)?'chord':'melody'}
  lanes.push(lane)
  const bar=el(grid,'div','','pdLane')
  const nameBox=el(bar,'div','','pdTrackName')
  if(code==='L31')el(nameBox,'b',label==='歌声'?'歌声 · Part':'伴奏 · Audio')
  else if(code==='R33'){ 
   const field=el(nameBox,'input');field.value=label;field.maxLength=10;field.setAttribute('aria-label','轨道名称 '+label)
  }else el(nameBox,'b',label)
  for(const [type,word,short] of [['solo','独奏','S'],['mute','静音','M']]){
   const b=btn(nameBox,short,()=>{lane[type]=!lane[type];b.setAttribute('aria-pressed',String(lane[type]));reflect();run()})
   b.setAttribute('aria-pressed','false');b.title=label+' · '+word;b.setAttribute('aria-label',b.title)
  }
  lane.bar=bar
  const rail=el(bar,'div','','pdRail')
  const ruler=el(rail,'div','','pdRuler')
  ruler.setAttribute('aria-hidden','true')
  const beats=opts.endBeat
  const stride=Math.max(1,2**Math.ceil(Math.log2(beats/8)))
  for(let j=0;j<beats;j+=stride)el(ruler,'span',String(j+1)).style.left=100*j/beats+'%'
  rail.style.setProperty('--beat',100/beats+'%')
  lane.strip=el(rail,'div','','pdStrip')
  if(n.track!=='drum'&&['L26','P2','P6','R31','R33','S13','S23','L40'].includes(code))choose(bar,n.instrument,v=>{lane.instrument=v;run()})
  else if(code==='L44')knob(bar,'声像',-100,100,5,Math.round(lane.pan*100),'',v=>{lane.pan=v/100;mono=false;line.lastElementChild.textContent='折叠到中央'})
  else knob(bar,'增益',-36,6,1,Math.round(20*Math.log10(lane.gain)),' dB',v=>lane.gain=10**(v/20))
 }
 function reflect(original=false){
  const solo=lanes.some(l=>l.solo)
  for(const l of lanes){
   l.bar.classList.toggle('isMute',!original&&(l.mute||solo&&!l.solo))
   l.bar.classList.toggle('isSolo',!original&&l.solo&&!l.mute)
  }
 }
 function draw(){
  for(const lane of lanes){
   lane.strip.replaceChildren()
   const levels=[...new Set(lane.notes.map(n=>n.pitch))].sort((a,b)=>b-a)
   for(const n of lane.notes){
    const chip=el(lane.strip,'i')
    Object.assign(chip.style,{left:100*n.start/opts.endBeat+'%',width:100*n.dur/opts.endBeat+'%',top:4+levels.indexOf(n.pitch)*90/levels.length+'%',height:88/levels.length+'%'})
    chip.title=name(n)+' · 第 '+fmt(n.start+1)+' 拍'
   }
  }
 }
 draw()
 el(body,'small','S 独奏　M 静音　'+(code==='P2'?'MIDI 记录演奏指令，换音源不改音符。':code==='L44'?'负值偏左，正值偏右。':'亮起的片段正在发声。'))
 let previous=false
 return (t,original)=>{
  const live=t>=0&&t<opts.endBeat,reference=live&&original
  if(previous!==reference){reflect(reference);previous=reference}
  grid.classList.toggle('pdRunning',live)
  if(live)grid.style.setProperty('--head',100*t/opts.endBeat+'%')
  for(const lane of lanes){
   const audible=live&&!lane.bar.classList.contains('isMute')
   ;[...lane.strip.children].forEach((b,i)=>b.classList.toggle('pdNow',audible&&contains(lane.notes[i],t)))
  }
 }
}

function editor(ctx){
 const {body,sample,play,feedback,code,alt,kind,spec}=ctx
 const {notes,opts}=sample
 const editorPitch=p=>code==='L27'?pitch(p).replace('E♭','D♯'):pitch(p)
 const lyric=kind==='lyrics'
 let selected=code==='L35'||code==='L32'?3:code==='L28'||code==='L27'||code==='V08'?2:code==='R34'||code==='L30'?notes.length-1:0
 if(spec&&code==='L27')selected=1
 selected=Math.min(notes.length-1,selected)
 ctx.redraw=draw
 let snap=.5
 const bar=row(body)
 const run=()=>play(notes,opts)
 btn(bar,'▶ 听修改',run,'pdMain')
 const initial=notes.map(n=>({...n})),end=opts.endBeat
 const pianoGrid=code==='L27'||code==='L28'
 const host=pianoGrid?el(body,'div','','semiEditor'):body
 const rail=pianoGrid?el(host,'div','','semiRail'):null
 const grid=el(host,'div','','pdRoll')
 const fields=el(body,'div','','pdFields')
 const text=el(body,'small','')
 let words=code==='S23'?Array.from('风吹过来风吹过来'):code==='V06'&&(spec||alt)?(alt?['ら','あ']:['ら','ら']):((code==='V04'&&(!spec||alt))||(code==='V05'&&(alt||spec)))?['风','吹','过','来']:['そ','ら','い','ろ']
 words=notes.map((_,i)=>words[i]||'あ')
 // 仅对白名单内的讲解副本提示。目标来自本页明确给出的操作，不读取题库或评分结果。
 const targets=({
  'NL27-follow-5':{2:64},'NL27-transfer-8':{1:64},
  'NL32-follow-5':{3:60},'NL32-transfer-8':{0:60,1:62,2:64,3:60},
  'NR34-follow-5':{7:67},'NR34-transfer-8':{7:67},
  'NP8-transfer-8':{2:64},
  'NI17-follow-5':{1:76},'NI17-transfer-8':{1:64},
  'NL37-follow-5':{0:62,1:64,2:66,3:62},'NL37-transfer-8':{0:62,1:64,2:66,3:69}
 })[ctx.page?.id]
 const guided=targets&&!alt&&!lyric&&['follow','transfer'].includes(ctx.page.kind)
 let activeIndex=-1,ys
 const canGuide=i=>guided&&i>=0&&targets[i]!=null&&!!initial[i]&&!ctx.panel.coverScore&&!ctx.panel.querySelector('.unmarked')&&
  !!body.closest('#lessonPage[data-layout="read"][data-page-id="'+ctx.page.id+'"]')
 if(guided){
  const stage=body.closest('#lessonPage')
  const watch=new MutationObserver(()=>{
   if(activeIndex<0||canGuide(activeIndex))return
   activeIndex=-1
   grid.querySelector('.pitchGoal')?.remove()
   text.classList.remove('pitchDelta','pitchAligned')
   text.textContent=''
  })
  if(stage)watch.observe(stage,{attributes:true,attributeFilter:['data-layout','data-page-id']})
  const piano=ctx.panel.querySelector('.keyReveal')?.closest('.keyStudy')
  if(piano)watch.observe(piano,{attributes:true,attributeFilter:['class']})
  ctx.signal.addEventListener('abort',()=>watch.disconnect(),{once:true})
  text.setAttribute('role','status')
  text.setAttribute('aria-live','polite')
 }
 function activate(i){
  activeIndex=canGuide(i)?i:-1
 }
 function guide(i,ys){
  const before=grid.querySelector('.pitchGoal')
  if(!canGuide(i)||activeIndex!==i){
   if(text.classList.contains('pitchDelta'))say(text,editorPitch(notes[i].pitch)+' · 第 '+fmt(notes[i].start+1)+' 拍起')
   before?.remove();text.classList.remove('pitchDelta','pitchAligned')
   return
  }
  const cur=notes[i],goal=targets[i],orig=initial[i],delta=goal-cur.pitch
  const onTime=Math.abs(cur.start-orig.start)<.0001
  const nameNow=editorPitch(cur.pitch),dest=editorPitch(goal)
  const diff=delta?(delta>0?'↑ 上移 ':'↓ 下移 ')+Math.abs(delta)+' 个半音到 '+dest:'音高已到位'
  const beat=onTime?'第 '+fmt(orig.start+1)+' 拍起':'起点移回第 '+fmt(orig.start+1)+' 拍'
  say(text,nameNow+' · '+diff+' · '+beat)
  text.classList.add('pitchDelta')
  text.classList.toggle('pitchAligned',!delta&&onTime)
  if((!delta&&onTime)||!ys.includes(goal)){before?.remove();return}
  const mark=before||el(grid,'span',dest,'pitchGoal')
  mark.setAttribute('aria-hidden','true')
  Object.assign(mark.style,{top:'calc(23px + '+ys.indexOf(goal)+' * var(--row))',left:100*orig.start/opts.endBeat+'%',width:100*orig.dur/opts.endBeat+'%'})
 }
 const utterance=words.slice()
 const clone=()=>notes.map(n=>({...n}))
 if(lyric){
  const inputs=el(body,'div','','pdWords')
  const reset=()=>[...inputs.children].forEach((l,i)=>{l.lastChild.value=words[i];l.lastChild.removeAttribute('aria-invalid')})
  notes.forEach((n,i)=>{
   const l=el(inputs,'label',name(n)),f=el(l,'input')
   if(code==='L34'){
    const roman=el(l,'small',['so','ra','i','ro'][i],'kanaReading')
    l.insertBefore(roman,f)
   }
   f.setAttribute('aria-label','第 '+(i+1)+' 音歌词');f.value=words[i];f.maxLength=12;f.autocomplete='off'
   f.oninput=()=>{words[i]=f.value;selected=i;f.removeAttribute('aria-invalid');draw()}
   f.onfocus=()=>{selected=i;draw()}
  })
  btn(bar,'清空歌词',()=>{words=utterance.map(()=>'');reset();draw();inputs.querySelector('input').focus()})
  btn(bar,'核对字位',()=>{[...inputs.querySelectorAll('input')].forEach((f,j)=>f.setAttribute('aria-invalid',String(f.value.trim()!==utterance[j])));const i=words.findIndex((w,j)=>w.trim()!==utterance[j]);feedback(i<0?'字位与本例一致。':'第 '+(i+1)+' 音 · 例词为「'+utterance[i]+'」。')})
  if(code==='V06'&&(alt||spec))btn(bar,'切换第二字',()=>{words[1]=words[1]==='あ'?'ら':'あ';reset();draw()})
  text.textContent='逐音填词。播放只核对旋律与字位，不合成真实咬字。'
 }else{
  if(['L25','P1','V02','P12'].includes(code)){
   knob(bar,'速度',40,180,1,opts.bpm,' BPM',v=>{opts.bpm=v;draw()})
   btn(bar,'带节拍器',()=>play(notes,{...opts,metronome:true}))
  }
  if(['R32','L32','P8','P4','V03'].includes(code))btn(bar,'复制一遍',()=>{
   if(opts.endBeat>end)return feedback('已复制，选中后半段可单独修改。')
   stop();notes.push(...clone().map(n=>({...n,start:n.start+end})));opts.endBeat=end*2;selected=notes.length-1;draw()
  })
  if(code==='P4')btn(bar,'第二遍加鼓花',()=>{
   stop();const ending=clone().filter(n=>n.start<3)
   notes.splice(0,notes.length,...initial.map(n=>({...n})),...ending.map(n=>({...n,start:n.start+4})),...[48,45].map((pitch,i)=>({...initial[0],pitch,start:7+i*.5,dur:.5})))
   opts.endBeat=8;selected=notes.length-1;draw()
  })
  if(code==='P7')btn(bar,'删选中音',()=>{if(notes.length<2)return;stop();notes.splice(selected,1);selected=0;draw()})
  if(code==='P5')btn(bar,'整组缩短一拍',()=>{stop();for(const n of notes)n.dur=Math.max(.25,n.dur-1);draw()})
  if(code==='L36')btn(bar,'把首音移到第 1 拍',()=>{stop();const t=Math.min(...notes.map(n=>n.start));for(const n of notes)n.start-=t;draw()})

  if(code==='L28')btn(bar,'提前再量化',()=>{stop();const n=notes[selected];n.start=Number.isInteger(n.start)?Math.max(0,n.start-.125):Math.min(Math.round(n.start),opts.endBeat-n.dur);draw()})
  if(code==='R32')btn(bar,'只循环前四拍',()=>{const part=notes.filter(n=>n.start<4);play([...part,...part.map(n=>({...n,start:n.start+4}))],{...opts,endBeat:8})})
  if(code==='L27')btn(bar,'网格 1/8',e=>{snap=snap===.5?1:.5;e.currentTarget.textContent=snap===1?'网格 1/4':'网格 1/8';draw()})
 }
 function draw(keepControls=false){
  grid.replaceChildren();if(keepControls!==true)fields.replaceChildren()
  const n=notes[selected]
  ys=[...new Set(notes.map(n=>n.pitch))].sort((a,b)=>b-a)
  if(!pianoGrid&&canGuide(activeIndex)&&!ys.includes(targets[activeIndex])){
   ys.push(targets[activeIndex]);ys.sort((a,b)=>b-a)
  }
  if(pianoGrid){
   const low=Math.min(...ys,60),high=Math.max(...ys,64)
   ys=Array.from({length:high-low+1},(_,i)=>high-i)
   rail.replaceChildren()
   grid.style.setProperty('--parts',opts.endBeat/snap)
   ys.forEach((m,j)=>{
    const black=[1,3,6,8,10].includes(m%12)
    const keyName=code==='L27'&&m%12===3?'D♯'+(Math.floor(m/12)-1):pitch(m)
    const b=btn(rail,keyName,()=>play([{pitch:m,vel:.62,start:0,dur:.5,instrument:'piano',track:'melody'}],{...opts,endBeat:.5}),black?'sharpKey':'plainKey')
    b.title=keyName===pitch(m)?keyName:keyName+' = '+pitch(m);b.setAttribute('aria-label','试听 '+b.title)
    if(black){const shade=el(grid,'i','','sharpLine');shade.style.top='calc(23px + '+j+' * var(--row))'}
   })
  }
  grid.style.setProperty('--length',opts.endBeat)
  grid.style.setProperty('--levels',ys.length)
  for(let i=0;i<opts.endBeat;i++){
   const tick=el(grid,'small',String(i+1),'pdTick')
   tick.style.left=100*i/opts.endBeat+'%'
  }
  notes.forEach((note,i)=>{
   const label=(lyric?words[i]||'…':(code==='L27'?editorPitch(note.pitch):name(note)))
   const b=btn(grid,label,()=>{activate(i);selected=i;draw();grid.querySelector('.isSelected').focus({preventScroll:true})},'pdBlock')
   b.classList.toggle('isSelected',i===selected)
   b.title=(code==='L27'?editorPitch(note.pitch):name(note))+' · 第 '+fmt(note.start+1)+' 拍 · '+fmt(note.dur)+' 拍'
   b.setAttribute('aria-label',b.title+(lyric?' · '+label:''))
   const place=()=>Object.assign(b.style,{left:100*note.start/opts.endBeat+'%',width:100*note.dur/opts.endBeat+'%',top:'calc(23px + '+ys.indexOf(note.pitch)+' * var(--row))'})
   place()
   if(!lyric){
    b.onpointerdown=e=>{
     if(e.button!==0)return
     stop();activate(i);guide(i,ys)
     for(const cell of grid.querySelectorAll('.pdBlock'))cell.classList.toggle('isSelected',cell===b)
     const {x,width}=b.getBoundingClientRect(),edge=e.clientX-x>width*.75,at=note.start,d=note.dur
     if(pianoGrid&&!edge){
      const ghost=b.cloneNode(true)
      ghost.className='semiGhost';ghost.setAttribute('aria-hidden','true');ghost.tabIndex=-1
      grid.append(ghost)
     }
     b.setPointerCapture(e.pointerId)
     b.onpointermove=m=>{
      if(!b.hasPointerCapture(e.pointerId))return
      const delta=Math.round((m.clientX-e.clientX)*opts.endBeat/grid.clientWidth/snap)*snap
      if(pianoGrid&&!edge){
       const step=Math.floor((m.clientY-grid.getBoundingClientRect().top-24)/rail.children[0].getBoundingClientRect().height)
       note.pitch=ys[bound(step,0,ys.length-1)]
       delete note.spelling;b.textContent=editorPitch(note.pitch)
      }
      if(edge)note.dur=bound(d+delta,.25,opts.endBeat-at)
      else note.start=bound(at+delta,0,opts.endBeat-d)
      place()
      if(i===selected&&canGuide(i)){
       const slider=fields.querySelector('[aria-label="音高"]')
       if(slider){slider.value=note.pitch;slider.parentElement.querySelector('output').textContent=editorPitch(note.pitch)}
      }
      guide(i,ys)
     }
     b.onlostpointercapture=()=>{b.onpointermove=null;selected=i;draw()}
    }
   }
  })
  if(!lyric){
   if(keepControls===true){guide(selected,ys);return}
   const edit=(key,title,min,max,step,value,unit,convert=x=>x)=>{
    knob(fields,title,min,max,step,value,unit,v=>{
     if(key==='pitch'||key==='start')activate(selected)
     n[key]=convert(v)
     if(key==='pitch'){delete n.spelling;fields.querySelector('output').textContent=editorPitch(n.pitch)}
     text.textContent=name(n)+' · 第 '+fmt(n.start+1)+' 拍起 · 长 '+fmt(n.dur)+' 拍'
     if(key==='start')n.dur=Math.min(n.dur,opts.endBeat-n.start)
     const b=grid.querySelector('.isSelected')
     b.style.left=100*n.start/opts.endBeat+'%';b.style.width=100*n.dur/opts.endBeat+'%'
     b.textContent=code==='L27'?editorPitch(n.pitch):name(n)
     if(canGuide(activeIndex)&&key==='pitch'){
      if(!pianoGrid||!ys.includes(n.pitch)||!ys.includes(targets[selected])){draw(true);return}
      b.style.top='calc(23px + '+ys.indexOf(n.pitch)+' * var(--row))'
     }
     guide(selected,ys)
    }).onchange=()=>{draw();fields.querySelector('[aria-label="'+title+'"]')?.focus({preventScroll:true})}
   }
   if(n.track!=='drum'){edit('pitch','音高',48,84,1,n.pitch,'');fields.querySelector('output').textContent=editorPitch(n.pitch)}
   edit('start','起拍',1,opts.endBeat+.75,.125,n.start+1,'',v=>v-1)
   edit('dur','时长',.125,opts.endBeat-n.start,.125,n.dur,' 拍')
   if(!['L32','L35','V03','L36','V01','I17'].includes(code))edit('vel','力度',1,127,1,Math.round(n.vel*127),'',v=>v/127)
   text.textContent=name(n)+' · 第 '+fmt(n.start+1)+' 拍起 · 长 '+fmt(n.dur)+' 拍 · '+(opts.endBeat*60/opts.bpm).toFixed(2)+' 秒（全段）'
   guide(selected,ys)
  }else if(code==='V08')knob(fields,'音量强弱',1,100,1,Math.round(n.vel*100),'%',v=>n.vel=v/100)
 }
 draw()
 return t=>{
  const blocks=grid.querySelectorAll('.pdBlock')
  notes.forEach((n,i)=>blocks[i].classList.toggle('pdNow',contains(n,t)))
 }
}

function lab(ctx){
 const {code,body,panel,feedback,sample}=ctx
 if(code==='V11'){
  const line=row(body)
  const list=el(body,'div','','pdCompare')
  function show(ai){
   list.replaceChildren()
   for(const [label,value] of [['共有','Dynamics · 音量强弱，PIT · 弯音，PBS · 弯音灵敏度'],['片段',ai?'VOCALOID:AI · 需兼容的 AI 声库':'传统歌声片段 · 自选歌手'],['发音时序',ai?'Timing Tool':'Velocity · 辅音时长']]){
    const r=el(list,'div');el(r,'b',label);el(r,'span',value)
   }
   ;[...line.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(ai))))
  }
  btn(line,'自选歌手',()=>show(false));btn(line,'VOCALOID:AI',()=>show(true));show(ctx.alt)
  return ()=>{}
 }
 if(!['V09','V10'].includes(code)){
  extraPractice({root:body,c:{code:code==='I16'?'X5':code}})
  const d=body.querySelector('.microLab')
  if(d){
   d.querySelector('summary').hidden=true
   if(code==='I16')d.querySelector('p').textContent='先减小 A，再拉长 A。比较从按键到最响需要多久。'
   if(code==='V07')d.querySelector('p').textContent='同一个「さ」，向右调高 VEL 时辅音 s 变短。比例仅为示意。'
  }
  return ()=>{}
 }
 const length=ctx.spec&&code==='V10'?2:3
 const vib=code==='V10',label=vib?'末拍颤音':'弯音回到原音'
 const plot=el(body,'div','','pdCurve')
 const axis=el(body,'div','','pdAxis');body.insertBefore(axis,plot)
 const controls=row(body)
 let amount=vib?30:2
 const delta=t=>vib?(t<length-1?0:amount*Math.sin((t-length+1)*4*Math.PI)):-100*amount*Math.max(0,1-t*2)
 function curve(){
  axis.replaceChildren()
  axis.style.setProperty('--length',length)
  for(let beat=1;beat<=length;beat++)el(axis,'span','第 '+beat+' 拍'+(vib&&beat===length?' · 颤音':''))
  if(vib&&!amount)axis.lastChild.textContent='第 '+length+' 拍 · 直音'
  const points=Array.from({length:151},(_,i)=>(12+3*i)+','+(64-delta(i*length/150)*(vib?.44:.042)))
  plot.innerHTML='<svg role="img" aria-label="'+label+'" viewBox="0 -15 474 143" preserveAspectRatio="none"><path d="M12 64H462'+(length===2?'M237 8V119':'M162 8V119M312 8V119')+'" stroke="currentColor" opacity=".4" stroke-dasharray="4 4"/><polyline points="'+points.join(' ')+'" stroke="currentColor" fill="none" stroke-width="3"/><path class="pdCursor" d="M12 6V121" stroke="#d68023" stroke-width="3"/></svg>'
 }
 knob(controls,vib?'幅度':'弯音范围 PBS',0,vib?100:12,vib?5:1,amount,vib?' 音分':' 半音',v=>{amount=v;curve()})
 curve()
 btn(controls,'▶ 听直音',()=>ctx.synth(()=>0,'直音'))
 btn(controls,'▶ 听变化',()=>ctx.synth(delta,label),'pdMain')
 el(body,'small',vib?'一个音保持'+length+'拍，最后一拍上下起伏两次。':'弯音曲线保持不变，起点用满向下弯音范围，半拍后回到原音。')
 return t=>plot.querySelector('.pdCursor').setAttribute('transform','translate('+450/length*bound(t,0,length)+',0)')
}
const headings={R30:'旋律与编配',P2:'MIDI 与音源',L25:'工程速度',R31:'更换音色',L26:'导入后的 MIDI 轨',L27:'键盘编辑器',L28:'力度与起拍',R32:'循环范围',L29:'轨道试听',R33:'轨道命名',R34:'修改片段',L43:'电平平衡',L30:'尾音长度',L47:'分轨复检',S13:'配器缩样',
 I16:'合成器起音',X5:'ADSR 音量包络',L45:'均衡器和压缩器',R41:'音量自动化',L44:'声像对照',L46:'混响对照',P4:'独立音型',P5:'区域内的和弦',P6:'乐器路由',P7:'局部修改',P8:'复制与修改',
 L37:'整句移调',I17:'开放排列',V01:'编辑器与声库',V02:'预留小节',V03:'片段内音符',V04:'中文字位',V05:'歌词校对',V06:'连唱字位',V07:'辅音比例',V08:'歌声音量',V09:'弯音与范围',V10:'末拍颤音',V11:'歌声片段对照',V14:'导出前试听',L31:'歌声与伴奏',L32:'四音句',L33:'声部筛选',L34:'日语填词',L35:'换气空隙',L36:'回传起点'}
const hints={
 tracks:'S 独奏，M 静音。修改只用于试听，底部 A、B 仍播放原示范。',
 notes:'选一个音，拖动音块改变起点，拖右端改长短，也可用下方滑杆。',
 lyrics:'在音符下逐字输入，按 Tab 换到下一格。人声元音只示范音高与时值。',
 lab:'先听原示范，再改一项比较。切换版本或还原会重置本次调整。'
}
export function mountProduction(panel,graphic,c){
 const code=c.code,kind=kindOf(code)
 if(!kind||panel.coverScore||!panel.pair)return null
 const original=panel.pair,labels=panel.labels,expl=panel.expl
 let page,spec,scope
 const keys=code==='L37'?mountKeys(panel,graphic,c):null
 const base=panel.teachFrame
 const top=panel.q('.figBox .animTop')||graphic.parentElement
 const originalHint=top.querySelector('small'),wasHidden=originalHint?.hidden
 if(originalHint)originalHint.hidden=true
 const root=el(graphic,'section','','pdStudio')
 root.dataset.topic=code
 const head=el(root,'div','','pdHead')
 el(head,'strong',headings[code]||(kind==='tracks'?'分轨试听':'音符编辑'))
 const message=el(head,'span','示范副本')
 const feedback=v=>say(message,v)
 btn(head,'还原',()=>{stop();build()})
 const body=el(root,'div','','pdBody')
 const toggle=el(top,'span','','psMode')
 const modes=panel.q('.syModes')
 let openedVersion,source,frame,open=true,token=0,osc,raf,own=false
 function show(value){
  open=value;graphic.classList.toggle('pdOpen',open);root.hidden=!open
  toggle.textContent=spec?.title||''
 }
 function halt(){
  token++;cancelAnimationFrame(raf)
  if(osc){try{osc.stop()}catch{}osc.disconnect();osc=null}
  own=false;frame?.(-1,false)
  if(message.dataset.playing){delete message.dataset.playing;feedback('示范副本')}
 }
 function start(){
  stop();own=true;message.dataset.playing='1'
  panel.engine.setVolume(Number(document.querySelector('#vol')?.value??.25))
  return token
 }
 async function play(notes,opts){
  const serial=start()
  if(!notes.length){halt();feedback('没有可听轨道');return}
  feedback('正在试听')
  try{
   await panel.engine.play(notes.map(n=>({...n})).sort((a,b)=>a.start-b.start),{...opts,speed:+panel.q('select').value},{
    onProgress:t=>{if(serial===token&&t>=0)frame?.(t,false)},
    onEnd:()=>{if(serial===token)halt()}
   })
  }catch{if(serial===token){halt();feedback('请检查音频输出')}}
 }
 async function synth(offset,label){
  const serial=start()
  try{
   const context=await panel.engine.ensure()
   await prepareTone('vocal')
   if(serial!==token)return
   const gain=context.createGain(),at=context.currentTime+.04,beat=60/source.opts.bpm/(+panel.q('select').value||1)
   const take=sampleSource(context,'vocal',source.notes[0].pitch)
   const o=osc=take.source
   const len=spec&&code==='V10'?2:3
   const values=Float32Array.from({length:301},(_,i)=>offset(i*len/300))
   o.detune.setValueCurveAtTime(values,at,len*beat)
   gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.84,at+.02)
   gain.gain.setValueAtTime(.84,at+len*beat-.06);gain.gain.linearRampToValueAtTime(0,at+len*beat)
   o.connect(gain).connect(panel.engine.master)
   o.onended=()=>{gain.disconnect();if(serial===token)halt()}
   feedback(label);o.start(at,take.offset);o.stop(at+len*beat)
   const tick=()=>{if(serial!==token)return;frame((context.currentTime-at)/beat,false);raf=requestAnimationFrame(tick)}
   tick()
  }catch{if(serial===token){halt();feedback('请检查音频输出')}}
 }
 function build(){
  halt()
  openedVersion=+panel.alt;source=panel.pair[openedVersion]
  body.replaceChildren();feedback('示范副本')
  scope?.abort();scope=new AbortController()
  const context={code,unit:c.unit,kind,panel,body,page,spec,signal:scope.signal,reset:build,sample:structuredClone(source),alt:!!panel.alt,play,feedback,synth}
  if(code==='V01')frame=voiceEditor(context)
  else if(code==='S23'&&spec){studio(context);frame=editor({...context,kind:'lyrics'})}
  else{
   studio(context)
   frame=(kind==='tracks'?makeTracks:kind==='lab'?lab:editor)(context)
  }
 }
 function render(t,active){
  base?.(t,active)
  if(openedVersion!==+panel.alt||source!==panel.pair[+panel.alt])build()
  if(!own&&open)frame?.(active?t:-1,true)
 }
 render.lesson=code
 panel.teachFrame=render
 function onTransport(e){
  if(!e.target.closest('[data-play],[data-re],[data-one]'))return
  if(own)stop()
 }
 panel.addEventListener('click',onTransport,true)
 document.addEventListener('musicstop',halt)
 function dispose(){
  if(own)panel.engine.stopAll()
  if(kind==='lab'&&body.querySelector('.microLab'))stop()
  halt();panel.removeEventListener('click',onTransport,true)
  document.removeEventListener('musicstop',halt)
  if(panel.teachFrame===render)delete panel.teachFrame
  scope?.abort();keys?.();root.remove();toggle.remove();modes?.classList.remove('psSingle')
  if(spec&&panel.pair===current){panel.pair=original;panel.labels=labels;panel.expl=expl}
  if(originalHint)originalHint.hidden=wasHidden
  graphic.classList.remove('pdOpen')
 }
 dispose.family=kind
 dispose.hint=hints[kind]
 let current
 dispose.setPage=p=>{
  stop()
  page=p;spec=p?pageSpec(c,p):null
  const v=spec?.versions
  modes?.classList.toggle('psSingle',v?.length===1)
  current=v?[v[0],v[1]||v[0]]:original
  panel.pair=current;panel.labels=v?current.map(s=>s.name):labels;panel.expl=spec?.title||expl
  panel.alt=p?.version==='B'
  source=null
  panel.usePair()
  if(!source)build()
  root.dataset.kind=p?.kind||'intro'
  show(true)
  dispose.hint=code==='V01'?'这是教学模拟，声库列表不代表本机安装情况。':code==='L37'?'先在琴上找音，再把整句移调。':hints[kind]
 }
 dispose.setPage(c.page)
 return dispose
}
