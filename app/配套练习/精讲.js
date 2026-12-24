import {beginner,starter} from './起步跟练.js'
const beforeNames=()=>['L3','L4'].includes(item.key)||beginner(item.key)&&!['L7','L8','T7','L9','L10'].includes(item.key)
import {decode} from './课堂音色.js'
import {createAudioEngine} from './engine/audio.js'
import {writeSMF} from './engine/midi.js'
import {ev,NOTE_NAMES} from './engine/music.js'
import {guide} from './精讲教案.js'
import {staff,example} from './精讲谱例.js'
import {workshop} from './精讲实作.js'

import {revise} from './精讲修订.js'
import {examples} from './精讲素材.js'
const engine=createAudioEngine()
let stage=null,item,data,pair,progress,q=0,serial=0,volume=.32
const $=id=>stage?.querySelector('#deep-'+id)
const make=(parent,tag,text='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n}
const button=(p,t,fn,cls='')=>{const b=make(p,'button',t,cls);b.onclick=()=>fn(b);return b}
const section=p=>make(p,'article')
const row=p=>make(p,'div','','controls')
function info(p,h,t){const n=make(p,'div','','callout');make(n,'b',h);make(n,'p',t);return n}
const name=n=>NOTE_NAMES[n%12]+(Math.floor(n/12)-1)
const prefix='sy.deep.1.1.v1:'
function stop(){serial++;engine.stopAll();clearLight()}
function clearLight(){if(!stage)return;stage.querySelectorAll('.lit,.now').forEach(n=>n.classList.remove('lit','now'));$('cursor')?.setAttribute('visibility','hidden')}
async function play(sample,track=true,end=()=>{}){
 document.dispatchEvent(new Event("musicstop"))
 stop();const token=serial;engine.setVolume(Number(document.querySelector('#vol,#volume')?.value??volume))
 try{
 await engine.play(sample.notes,{reverb:0,...sample.opts,tailSeconds:.18},{
 onProgress:beat=>{
 if(token!==serial||!track)return
 for(const b of stage.querySelectorAll('[data-key]'))b.classList.toggle('lit',sample.notes.some(n=>n.pitch===+b.dataset.key&&n.start<=beat&&n.start+n.dur>beat))
 const line=$('cursor')
 if(line){line.setAttribute('visibility','visible');line.setAttribute('transform','translate('+(54+beat*505/sample.opts.endBeat)+',0)')}
 for(const node of stage.querySelectorAll('[data-begin]')){
 const on=beat>=Number(node.dataset.begin)&&beat<Number(node.dataset.end)
 node.classList.toggle(node.closest('#cells')?'now':'lit',on)
 }
 },onEnd:()=>{if(token===serial){clearLight();end()}}
 })
 }catch(e){if(!by('deep-state'))return;by('deep-state').hidden=false;by('deep-state').textContent='播放失败，请再次点击试听。'+e.message}
}
window.addEventListener('pagehide',stop)
document.addEventListener('musicstop',stop)
function diagram(p,sample){
 const box=make(p,'div');box.id='deep-figure'
 const {notes,opts}=sample, pitches=notes.map(n=>n.pitch)
 const hi=Math.max(...pitches),lo=Math.min(...pitches),span=Math.max(7,hi-lo)
 const y=n=>105+((hi+lo)/2-n)*126/span,x=t=>54+505*t/opts.endBeat
 let svg='<svg viewBox="0 0 580 225" role="img" aria-label="横向是时间，纵向是音高，色块长度是时值"><g font-size="14" fill="#cae8dc">'
 for(let i=0;i<opts.endBeat;i++){
 svg+='<path stroke="#4d7169" stroke-dasharray="3 4" d="M'+x(i)+' 20V186"/><text x="'+(x(i)+3)+'" y="208">'+(i+1)+'</text>'
 }
 if(!beforeNames())svg+='<text x="11" y="208">拍</text>'
 if(!beforeNames())for(const k of new Set(pitches))svg+='<text x="9" y="'+(y(k)+5)+'">'+(notes.some(n=>n.pitch===k&&n.track==='drum')?({36:'底鼓',38:'军鼓',42:'踩镲',45:'通鼓',48:'通鼓'})[k]||'鼓':name(k))+'</text>'
 for(const n of notes){
 const w=Math.max(3,505*n.dur/opts.endBeat-3)
 const h=Math.max(4,Math.min(21,116/span))
 svg+='<rect data-begin="'+n.start+'" data-end="'+(n.start+n.dur)+'" x="'+x(n.start)+'" y="'+(y(n.pitch)-h/2)+'" rx="3" width="'+w+'" height="'+h+'" fill="'+(n.vel>.83?'#ffda9d':n.vel<.4?'#6ba9bf':'#8fdbc1')+'"/>'
 }
 box.innerHTML=svg+'</g><path id="deep-cursor" stroke="white" stroke-width="2" d="M0 14V190" visibility="hidden"/></svg>'
}
function sources(p){
 const refs=[
 ['音色与声音的区别','https://uen.pressbooks.pub/musc1010hagen/chapter/the-dimensions-of-sound/'],
 ['音高与记谱','https://www.open.edu/openlearn/history-the-arts/introduction-music-theory-2-pitch-and-notation/content-section-0'],
 ['音名和八度编号','https://musictheory.pugetsound.edu/mt21c/OctaveRegisters.html'],
 ['时值和休止符','https://musictheory.pugetsound.edu/mt21c/DurationalSymbols.html'],
 ['节拍与速度','https://learningmusic.ableton.com/make-beats/beat-and-tempo.html']
 ]
 const ref=({T2:0,T4:0,T5:0,L1:1,L2:3,L3:2,L4:2,L5:2,L7:4,L8:4,T7:3,L9:3,L10:3,B1:1,B2:2,B3:2,B4:4})[item.key]
 const d=make(p,'details');make(d,'summary','延伸学习与参考资料')
 if(ref!==undefined){const a=make(make(d,'div'),'a','本课参考 · '+refs[ref][0]);a.href=refs[ref][1];a.target='_blank';a.rel='noopener noreferrer'}
 for(const [t,url] of [['Open Music Theory · 五线谱与谱号','https://viva.pressbooks.pub/openmusictheory/chapter/notation-of-notes-clefs-and-ledger-lines/'],['musictheory.net · 音程与和弦','https://www.musictheory.net/lessons'],['Ableton Learning Music · 编写节奏和旋律','https://learningmusic.ableton.com/'],['teoría · 练耳与读谱','https://www.teoria.com/en/exercises/']]){
 const a=make(make(d,'div'),'a',t);a.href=url;a.target='_blank';a.rel='noopener noreferrer'
 }
}
function randomTest(){return {pass:Array(5).fill(false),miss:Array(5).fill(0),target:Math.floor(Math.random()*2),order:Array.from({length:4},()=>Math.floor(Math.random()*2))}}

// 所有内容在原生讲解、练习中按阅读顺序挂载。独立保存旧精讲进度。
function attach(host,tag,kind){
 const box=make(host,tag,'','studyPart '+kind)
 box.dataset.lesson=item.key
 return box
}
let exercise,lab,summary
const by=id=>document.getElementById(id)
function updateCounters(){
 const n=progress.pass.filter(Boolean).length
 for(const mark of document.querySelectorAll('.studyCount'))mark.textContent='答对 '+n+' / 5'
}
function status(){
 updateCounters()
 const m=lab?.querySelector('.copyMark')
 if(m)m.textContent=progress.copy?(guide[item.key].external?'已完成预演':'已完成复刻'):''
}
function save(){
 try{localStorage.setItem(prefix+(item.key==='T1'?'T1.tags':item.key),JSON.stringify(progress))}
 catch{const m=by('deep-state');if(m){m.hidden=false;m.textContent='声芽未能保存，请先保留本课笔记。'}}
 status()
}
function playPart(scope,sample,track=true,end=()=>{}){
 stop()
 stage=scope
 return play(sample,track,end)
}
function renderQuestions(){
 stop()
 exercise.replaceChildren()
 const top=make(exercise,'div','','studyHeader')
 make(top,'h3',item.key==='T1'?'再试几题（选做）':'随堂自测')
 make(top,'span','','studyCount')
 const nums=row(exercise)
 progress.pass.forEach((ok,i)=>{
  const b=button(nums,(ok?'✓ ':'')+(i+1),()=>{q=i;renderQuestions()},i===q?'sel':'')
  b.setAttribute('aria-label','第 '+(i+1)+' 题'+(ok?'，已答对':''))
  if(i===q)b.setAttribute('aria-current','step')
 })
 const last=guide[item.key].last
 const ear=q===4&&!last&&item.key!=='T1'
 const order=q===4?progress.target:progress.order[q]
 const [prompt,yes,no,reason]=ear?['听完 A、B 和 X，选出和 X 一样的声音。','版本 '+('AB'[order]),'版本 '+('AB'[1-order]),guide[item.key].listen]:
 q===4&&last?last:q===4?['游戏宣传片需要一首电子舞曲。哪一组标签正确？','用途是游戏宣传片配乐，风格是电子舞曲','用途是电子舞曲，风格是游戏宣传片','宣传片交代使用场合，电子舞曲交代音乐风格。']:data[q+5].split('~')
 make(exercise,'p',/[？。！?]$/.test(prompt)?prompt:prompt+'？','studyPrompt')
 const audio=row(exercise),options=make(exercise,'div','','choices')
 const msg=make(exercise,'p','','studyFeedback');msg.setAttribute('role','status')
 const controls=row(exercise)
 if(ear){
  const heard=new Set()
  ;[pair[0],pair[1],pair[progress.target]].forEach((s,i)=>{
   button(audio,'▶ '+('ABX'[i]),b=>playPart(exercise,s,false,()=>{
    heard.add(i);b.textContent='✓ '+('ABX'[i])
    if(heard.size===3&&!options.querySelector('.good')){
     for(const opt of options.children)opt.disabled=false
     msg.textContent='现在选出和 X 一样的版本。'
    }
   }))
  })
  button(audio,'停止',stop)
  msg.textContent='先完整听完三个声音，想再听一次就点同一个按钮。'
 }else audio.remove()
 function passed(){
  for(const b of options.children){b.disabled=true;b.classList.remove('bad');if(b.dataset.ok==='1')b.classList.add('good')}
  msg.textContent='答对了。'+reason
  controls.replaceChildren()
  if(q<4||progress.pass.includes(false)){
   button(controls,q===4?'继续未完成的题':'下一题',()=>{q=q===4?progress.pass.indexOf(false):q+1;renderQuestions()},'primary')
  }else{
   make(controls,'span',lab?'五题已完成。接下来动手试一试。':'五题已完成。')
   if(lab)button(controls,guide[item.key].external?'定位到试听与实机任务':'定位到复刻练习',()=>{
    if(lab.closest('[hidden],.offPage')&&item.legacy){by('next')?.click()}
    requestAnimationFrame(()=>{if(lab.getClientRects().length)lab.scrollIntoView({block:'start'});else msg.textContent='请先完成上面的原课问题，再按原课箭头进入实作。'})
   })
  }
 }
 for(let i=0;i<2;i++){
  const correct=i===order
  const b=button(options,correct?yes:no,btn=>{
   stop()
   if(correct){progress.pass[q]=true;passed()}
   else{progress.miss[q]++;btn.classList.add('bad');msg.textContent=ear?'请再听一次 A、B 和 X，找出和 X 相同的一版。':'再看题目中的条件，试试另一种判断。'}
   save()
  })
  b.dataset.ok=correct?'1':'0';b.disabled=ear
 }

 if(progress.pass.every(Boolean))button(controls,'重练五题',()=>{if(confirm('重置这五题的作答记录？笔记和草稿仍会保留。')){Object.assign(progress,randomTest());q=0;save();renderQuestions()}})
 status()
}
function teach(host,prep){
 const intro=attach(host,'div','studyExplain')
 const legacy=!!item.legacy
 if(prep)by('theory').textContent=data[1]
 else if(!legacy&&!item.project)by('body').textContent=data[1]
 if(legacy){
  by('detailText').textContent=data[1]
  by('lessonCase').textContent=data[2]
 }
 if(item.legacy===34)by('intro').textContent='音节是一个能单独念出的发音。先说“你、好”，再把两个音节分到两个音符上。'
 
 if(item.project)make(intro,'p',data[1],'deepText')
 const c=attach(summary||host,'div','studyExample');const refs=summary?.querySelector(':scope > .source,:scope > .summaryLinks');if(refs)refs.before(c)
 if(item.project){make(c,'p',data[2],'deepText')}
 make(c,'p',data[3],'deepText')
 const plan=guide[item.key]
 make(c,'p',(plan.external?'工程练习　':'跟着做　')+plan.practice,'deepText')
 if(plan.files){
  const p=make(c,'p','配套练习 / 编曲素材　','deepText')
  for(const t of plan.files){
   const a=make(p,'a',t+'　')
   a.href=new URL('./编曲素材/'+encodeURIComponent(t)+'.mid',import.meta.url).href
   a.download=t+'.mid'
  }
 }
 if(item.unit==='1.1'&&!item.project&&!beforeNames()){
  // 以下编号定位原谱例库中的示范，与当前课序分开。
  const related={L7:2,L15:9,T27:9,L19:3,L23:3,L16:6,L17:6,T43:6,T48:6}[item.key]
  const song=related===undefined?{title:'本课',pair,tip:guide[item.key].content[4]}:example(related)
  const line=row(c)
  make(line,'b',song.title+' · 教学片段')
  const score=make(c,'div','','staff')
  const listen=(s,i)=>{
   score.replaceChildren()
   if(guide[item.key].oldIndex>=17&&item.key!=='T17'&&window.ABCJS)staff(score,s,item.key==='T15'?'bass':'treble')
   playPart(c,s,false)
  }
  song.pair.forEach((s,i)=>button(line,'▶ '+s.name,()=>listen(s,i)))
  button(line,'停止',stop);make(c,'p',song.tip,'deepText')
 }else if(item.project){
  const line=row(c)
  pair.forEach((s,i)=>button(line,'▶ '+s.name,()=>playPart(c,s,false)))
  button(line,'停止',stop)
 }
 const books=host.querySelector('.source')||summary?.querySelector('.source')
 if(books){const more=attach(books,'div','studySources');sources(more)}
}
export function mount(c){
 stop()
 document.querySelectorAll('.studyPart').forEach(node=>node.remove())
 stage=lab=exercise=null
 if(!c||!guide[c.key])return
 item=c;data=guide[item.key].content;pair=examples(item)
 try{progress=JSON.parse(localStorage.getItem(prefix+(item.key==='T1'?'T1.tags':item.key)))}catch{progress=null}
 if(!progress&&item.key==='T1')try{const old=JSON.parse(localStorage.getItem(prefix+'T1'));if(old?.note)progress={...randomTest(),note:old.note}}catch{}
 progress??=randomTest()
 const plan=guide[item.key]
 if(!progress.arrangement1){
  progress.arrangement1={pass:[...progress.pass],miss:[...progress.miss],copy:progress.copy}
  for(const i of plan.revised){progress.pass[i]=false;progress.miss[i]=0}
  if(plan.reseed)progress.copy=false
 }
 q=Math.max(0,progress.pass.indexOf(false))
 const prep=c.key.startsWith('B'),project=c.project
 const host=document.querySelector(project?'#mission .banner':prep?'#lesson .theory':c.legacy?'#reading .theory':'#lessonPage .theory')
 if(!host)return
 const anchor=host.querySelector(project?'p':prep?'#why':c.legacy?'#purpose':'#mainGoal')
 if(anchor)anchor.textContent=data[0]
 summary=project?host:document.querySelector(prep?'#lesson .summary':c.legacy?'#reading .summary':'#lessonPage .summary')
 const blocks=project?[...document.querySelectorAll('#mission .missionBlock')]:[]
 const questionHost=project?blocks[0]:prep?document.querySelector('#lesson .workbox'):c.legacy?by('inlinePractice').parentElement:by('quiz')
 const taskHost=project?blocks[1]:prep?questionHost:c.legacy?by('inlinePractice').parentElement:by('tools').parentElement
 teach(host,prep)
 exercise=attach(questionHost,'section','syDeep studyQuiz')
 if(!project&&!prep&&!c.legacy)exercise.hidden=!by('choices').querySelector('.chosen')
 if(c.key!=='T1')lab=attach(taskHost,'section','syDeep studyLab')
 if(c.legacy&&lab)by('inlinePractice').after(exercise,lab)
 const recap=attach(taskHost,'div','studyEnd')
 if(guide[item.key].external)make(recap,'p','实机自查　'+guide[item.key].practice,'deepText')
 make(recap,'p','完成标准　'+guide[c.key].check,'deepText')
 const label=make(recap,'label','我的课堂笔记（选填）')
 const note=make(label,'textarea');note.placeholder=c.key==='T1'?'用一句话写下用途和风格。':'写下这次判断的依据或还想弄懂的地方。'
 note.value=progress.note||'';note.maxLength=4000
 note.oninput=()=>{progress.note=note.value;save()}
 make(recap,'small','笔记和复刻进度保存在这台电脑上。').id='deep-state'
 if(!progress.note&&!prep&&!project){label.hidden=true;by('deep-state').hidden=true}
 renderQuestions()
 if(!lab)return
 stage=lab
 const top=make(lab,'div','','studyHeader')
 make(top,'h3',guide[item.key].external?'听觉预演（选做）':'动手复刻');make(top,'span','','copyMark')
 const grid=make(lab,'div','','grid')
 const ui={make,row,section,button,info,play:(...args)=>playPart(lab,...args),stop,save,name,diagram,writeSMF,ev,decode}
 if(beginner(item.key))starter(grid,item,progress,pair,ui)
 else if(guide[item.key].seed)workshop(grid,item,progress,ui)
 else revise(grid,item,progress,pair,ui)
 status()
}
window.addEventListener('hashchange',stop)


document.addEventListener('sy-answer',e=>{if(e.detail===true&&exercise?.parentNode===by('quiz'))exercise.hidden=false})
