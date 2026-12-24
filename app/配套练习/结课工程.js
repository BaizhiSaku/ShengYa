// 结课页的试听、局部修改和文件以同一份谱为准。每课独立存草稿，保留既有作曲纸。
import {projects,makeScore,segment,fourBars,midiFile,cutFilm} from './结课谱.js'
import {renderWav} from './engine/audio.js'
import {midiToName} from './engine/music.js'

const node=(p,t,s='',cls='')=>{
 const n=document.createElement(t)
 n.className=cls;n.textContent=s;p.append(n);return n
}
const row=p=>node(p,'div','','row')
function btn(p,name,run,cl=''){
 const b=node(p,'button',name,cl)
 b.type='button';b.onclick=run;return b
}
function menu(p,title,items,id,change,cl=''){
 const l=node(p,'label',title+' ')
 const input=node(l,'select','',cl)
 for(const [value,name] of items)input.add(new Option(name,value))
 input.value=String(id)
 if(input.selectedIndex<0)input.selectedIndex=0
 input.onchange=()=>change(input.value)
 return input
}
const stop=()=>document.dispatchEvent(new Event('musicstop'))
const clock=v=>Number(v.toFixed(3))+' 秒'
const names={melody:'旋律',bass:'低音',chord:'和弦',drum:'鼓组',vocal:'主唱',keys:'提示',other:'后半主奏'}
const labels={
 S13:'第 9 小节起的主奏另放一轨。按轨名 ReplyFlute 或 ReplyClarinet 选长笛或单簧管，别把后半段移到开头。',
 S22:'主旋律位置相同。改编版若换了木吉他，在 Chords 轨上选 Acoustic Guitar。两个 MIDI 应导入各自的副本，再对齐第 1 拍。',
 S23:'把主唱 MIDI 交给歌声轨。伴奏 WAV 放在音频轨。两者都从第 1 小节开始，主唱文件已留出 3 秒。伴奏 MIDI 供另做配器，和伴奏 WAV 二选一。',
 S32:'将两版都从画面第 0 秒开始播放。WAV 截止到 20 秒。MIDI 最后一拍留白，第 11 小节起点是右边界。'
}
function takeFile(bytes,filename,audio){
 const link=document.createElement('a')
 const url=URL.createObjectURL(new Blob([bytes],{type:audio?'audio/wav':'audio/midi'}))
 link.href=url;link.download=filename;link.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function scoreProject({root,c,r,save,play}){
 const code=c.code,model=projects[code]
 if(!model)return
 const stored=r.scoreExercise||{}
 const conf={...stored,edits:{...stored.edits}}
 let version=stored.version===1?1:0,range=0,seed=null,serial=0,ready=false,busy=false
 const d=node(root,'details','','scoreProject')
 d.dataset.centerPanel='true'
 node(d,'summary',model.name)
 const box=node(d,'div','','scoreBody'),work=node(box,'div','','scoreWork'),files=node(box,'div','','scoreOut')
 files.hidden=true
 const header=row(work)
 menu(header,'版本',model.versions.map((s,i)=>[i,s]),version,v=>{version=Number(v);refresh()},'scoreVersion')
 menu(header,'选段',model.ranges.map(([a,b,name],i)=>[i,name+' · '+(a===b?a:a+'–'+b)+' 小节']),range,v=>{range=Number(v);refresh(false)},'scoreRange')
 node(work,'p',model.direction,'body')
 const transport=row(work),options=row(work),edit=row(work),actions=row(work)
 const proof=node(work,'p',model.proof,'hint')
 proof.hidden=true
 const status=node(box,'p','正在准备练习谱。','hint scoreStatus')
 status.setAttribute('role','status')
 const song=()=>makeScore(code,version,conf,seed)
 const speak=s=>{status.textContent=s}
 const resetTime=()=>{if(!files.hidden||!ready)return
  const [a,b]=model.ranges[range]
  speak(model.bpm+' BPM · 4/4 · '+clock(240*(a-1)/model.bpm)+' 至 '+clock(240*b/model.bpm)+'。只试听选段，导出保留全曲。')
 }
 function activePart(part){
  for(const el of transport.querySelectorAll('[data-part]'))el.setAttribute('aria-pressed',String(el.dataset.part===part))
  if(!part)status.setAttribute('aria-live','polite')
 }
 function silence(){++serial;activePart(null);stop()}
 function persist(){
  r.scoreExercise={...conf,version,edits:{...conf.edits}}
  save()
 }
 async function listen(part='all',custom){
  if(!ready||busy)return
  silence()
  const id=serial
  const clip=segment(song(),range,part)
  if(custom){clip.notes=[{...custom,start:0}];clip.opts.endBeat=custom.dur}
  if(!clip.notes.length)return speak('这个选段没有该声部，换一个选段再听。')
  let last=-1
  const title=custom?'单音':part==='all'?'合奏':part==='backing'?'伴奏':names[part]
  if(!custom)activePart(part)
  speak('正在准备'+title+'。')
  try{
   await play(clip.notes,clip.opts,{
    onProgress:t=>{
     if(serial!==id||!d.open||t<0||custom)return
     const beat=Math.floor(t)+clip.begin
     if(last===beat||beat>=clip.end)return
     last=beat
     // 只在拍位变化时刷新，避免频繁改动阅读面板尺寸。
     status.setAttribute('aria-live','off')
     status.textContent=title+' · 第 '+(1+Math.floor(beat/4))+' 小节，第 '+(beat%4+1)+' 拍 · '+clock(60*beat/model.bpm)+(code==='S32'&&beat===24?' · 开门':'')
    },
    onEnd:()=>{if(serial===id&&d.open){activePart(null);speak(title+'已结束。可以切换版本，比较同一个位置。')}},
    onError:()=>{if(serial===id){activePart(null);speak('录音未载入，请检查后重试。')}}
   })
  }catch{if(serial===id){activePart(null);speak('没有启动试听，请重试。')}}
 }
 const leadPart=code==='S23'?'vocal':'melody'
 btn(transport,'▶ 听合奏',()=>listen(),'scorePlay')
 btn(transport,code==='S23'?'只听主唱':'只听旋律',()=>listen(leadPart))
 if(code==='S23')btn(transport,'只听伴奏',()=>listen('backing'))
 else{
  btn(transport,'只听鼓',()=>listen('drum'))
  btn(transport,'只听低音',()=>listen('bass'))
  btn(transport,'只听和弦',()=>listen('chord'))
 }
 btn(transport,'停止',()=>{silence();speak('已停止。')},'scoreStop')
 if(code==='S13')menu(options,'后八小节主奏',[['flute','长笛'],['clarinet','单簧管']],conf.wind||'flute',v=>{conf.wind=v;refresh()})
 if(code==='S22'||code==='S23'){
  for(const [id,name] of (code==='S22'?[['guitar','换木吉他'],['short','和弦改短'],['fill','加鼓花']]:[['count','第一小节加四声提示']])){
   const label=node(options,'label',''),field=node(label,'input')
   field.type='checkbox';field.checked=conf[id]!==false;label.append(' '+name)
   field.onchange=()=>{conf[id]=field.checked;refresh()}
  }
 }
 if(code==='S32')menu(options,'开门强调',[['sync','对齐画面'],['light','轻一些'],['early','提前半拍']],conf.cue||'sync',v=>{conf.cue=v;refresh()},'scoreCue')
 const tracks=code==='S23'?['all','vocal','backing']:['all','melody','drum','bass','chord']
 tracks.forEach((name,i)=>{transport.children[i].dataset.part=name})
 activePart(null)
 function refresh(changed=true){
  if(!ready)return
  silence();proof.hidden=true;check.setAttribute('aria-expanded','false')
  options.hidden=!version&&['S13','S22'].includes(code)
  if(changed)persist()
  edit.replaceChildren()
  if(code==='S32'){
   const target=conf.cue==='early'?'通鼓现在落在 11.75 秒，比画面早 0.25 秒。切回「对齐画面」再导出。':'通鼓和门同时在 12 秒出现。'
   speak(target+' 当前选段从 '+clock(240*(model.ranges[range][0]-1)/model.bpm)+' 开始。')
   return
  }
  const {notes,begin}=segment(song(),range,leadPart)
  if(notes.length){
   const choices=notes.map((n,i)=>{
    const beat=n.start+begin
    return [i,'第 '+(1+Math.floor(beat/4))+' 小节 · 拍 '+(1+beat%4)+' · '+midiToName(n.pitch)]
   })
   const saved=notes.findIndex(n=>n.start+begin===conf.cursor)
   const ix=menu(edit,'试改一个音',choices,Math.max(0,saved),v=>{
    conf.cursor=notes[Number(v)].start+begin
    listen(leadPart,notes[Number(v)])
   },'scorePosition')
   function move(delta){
    const n=notes[Number(ix.value)],at=n.start+begin
    conf.cursor=at
    if(!delta)delete conf.edits[at]
    else conf.edits[at]=Math.max(code==='S23'?55:48,Math.min(code==='S23'?76:84,n.pitch+delta))
    refresh()
    const next=segment(song(),range,leadPart).notes.find(v=>v.start+begin===at)
    if(next)listen(leadPart,next)
   }
   btn(edit,'降半音',()=>move(-1));btn(edit,'升半音',()=>move(1));btn(edit,'还原该音',()=>move(0))
  }
  resetTime()
  if(Object.keys(conf.edits).length)speak(status.textContent+' 改音同步到两版，以便只比较其他条件。')
 }
 const check=btn(actions,'做完再核对',()=>{proof.hidden=!proof.hidden;check.setAttribute('aria-expanded',String(!proof.hidden))})
 check.setAttribute('aria-expanded','false')
 const open=btn(actions,'导出完整工程素材',()=>{if(ready&&!busy)showFiles()},'scoreFiles')
 function switchTo(next){
  work.hidden=next;files.hidden=!next
  const scroller=box.closest('.syReadingText')
  if(scroller)scroller.scrollTop=0
 }
 function showFiles(){
  silence()
  files.replaceChildren()
  const back=btn(row(files),'← 返回编辑',()=>{if(!busy){switchTo(false);open.focus({preventScroll:true});resetTime()}},'scoreBack')
  const current=song()
  node(files,'strong',model.versions[version]+' · '+model.bpm+' BPM · 谱面 '+clock(model.bars*240/model.bpm)+(code==='S32'?'':'，WAV 另留 1 秒尾响'))
  const note=code==='S13'&&!version?'对照版四条轨，旋律全程在 Melody。切到改写版后，第 9 小节会换到另一条乐器轨。':
   code==='S22'&&!version?'参考版使用长和弦。改编时再比较音色、节奏和第 8 小节的鼓花。':
   code==='S22'&&conf.guitar===false?'这版仍用电钢琴弹和弦。两版都从第 1 小节导入，再听和弦节奏和鼓花。':
   code==='S32'&&conf.cue==='early'?'这是反例。通鼓在 11.75 秒进入，门在 12 秒才打开。切回对齐版再交付。':labels[code]
  node(files,'p',note,'body')
  const all=row(files),stems=row(files)
  function exportButton(parent,label,part,audio,cl){
   btn(parent,label,async()=>{
    if(busy)return
    const key=typeof part==='function'?part():part
    const data=segment(current,0,key)
    const id=++serial
    busy=true
    const buttons=[...files.querySelectorAll('button,select')]
    buttons.forEach(b=>b.disabled=true)
    speak('正在生成 '+label+'…')
    try{
     let bytes
     if(audio){
      const result=await renderWav(data.notes,data.opts)
      bytes=code==='S32'?cutFilm(result.bytes):result.bytes
     }else bytes=midiFile(current,key)
     if(id!==serial||!d.isConnected||!d.open||files.hidden)return
     const f=code+'-'+model.name+'-'+(version?'B':'A')+'-'+model.bpm+'bpm-'+(key==='all'?'合奏':key==='backing'?'伴奏':names[key])+(audio?'.wav':'.mid')
     takeFile(bytes,f,audio)
     speak('已生成 '+f+(key==='vocal'?'。歌声轨保留开头三秒空白。':'。'))
    }catch(err){if(id===serial)speak('导出失败。'+err.message)}
    finally{busy=false;buttons.forEach(b=>b.disabled=false)}
   },cl)
  }
  if(code==='S23'){
   exportButton(all,'主唱 MIDI','vocal',false,'scoreVoice')
   exportButton(all,'伴奏 MIDI','backing',false,'scoreBackingMidi')
   exportButton(all,'伴奏 WAV','backing',true,'scoreBackingWav')
  }else exportButton(all,'分轨 MIDI','all',false,'scoreMidi')
  exportButton(all,code==='S23'?'元音参考 WAV':'合奏 WAV','all',true,'scoreWav')
  const parts=[...new Set(current.notes.map(n=>n.track==='other'?'melody':n.track))]
  const which=menu(stems,'单独导出',parts.map(k=>[k,names[k]]),parts[0],()=>{})
  exportButton(stems,'单轨 WAV',()=>which.value,true,'scoreStem')
  if(code==='S32'&&conf.cue==='early')speak('当前是提前半拍的反例，导出会保留这处偏移。')
  else speak('整曲从第 1 小节开始，不受刚才试听的选段限制。')
  switchTo(true);back.focus({preventScroll:true})
 }
 d.addEventListener('toggle',async()=>{
  if(!d.open){silence();return}
  if(ready){switchTo(false);refresh(false);return}
  if(code==='S13'||code==='S22'){
   try{seed=await fourBars()}catch(err){speak(err.message);return}
  }
  if(!d.open||!d.isConnected)return
  ready=true
  refresh(false)
 })
}
