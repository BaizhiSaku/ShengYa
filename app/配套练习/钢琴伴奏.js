import {pianoGroup,pianoKey} from './电脑琴键.js'
import {layout} from './教学键盘.js'

const lessons={
 I1:['左手不动，右手移高八度','先分别听两只手。按蓝色的 C3，再按绿色的两个键。点「右手升八度」，观察哪只手换了位置。','右手升八度','右手降八度'],
 R19:['同一个和弦，按几次？','先把 C、E、G 合起来弹。看四拍里哪些拍子需要重新按键，哪些只要让声音继续。','改成每拍重弹','改成保持四拍'],
 R20:['弹出相同的先后顺序','跟着下方拍格，从低音弹到高音，再回到中间音。换成 F 和弦，手的方向会变吗？','移到 F 和弦','回到 C 和弦'],
 R21:['让低音和右手轮流出现','先按拍格弹 A。换到 B，第一、三拍用左手，第二、四拍用右手的两个音回应。','换成左右手交替','回到分解和弦'],
 R22:['第三拍该松开哪个音？','先听正常换和弦，再让 E4 延续到第三拍。留意 E4 和 F4 相邻时的声音。这里用音符延长模拟踏板残响。','让 E4 留到下一个和弦','松开旧音再换和弦'],
 R23:['把共同音留在原位','看第二个和弦的 C5。把它降到 C4，比较两组和弦之间手要移动多远。','将 C5 降到 C4','将 C4 升回 C5'],
 I2:['给哼唱留出空拍','先在第一、三拍哼唱。让电钢琴换到第二、四拍，跟着拍格在没有琴声时唱。','移到第二、四拍','移回第一、三拍']
}
const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']
const name=p=>names[p%12]+(Math.floor(p/12)-1)
const make=(parent,tag,cls,text='')=>{
 const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el)
 if(tag==='button')el.type='button'
 return el
}
const stop=()=>document.dispatchEvent(new Event('musicstop'))
export const pianoLesson=c=>Object.hasOwn(lessons,c.code)
export function pianoInstructions(c){return lessons[c.code]}
function piano({root,c,pair,engine,panel,r,save}){
 const code=c.code, hands=code==='I1',practice=!panel,split=hands||code==='R21'
 const [,,toB,toA]=lessons[code]
 const low=split?48:60,high=hands?79:72
 const tone=code==='I2'?'keys':'piano'
 const shell=make(root,'section',practice?'pianoLab keyPractice':'pianoLab keyStudy')
 shell.dataset.instrument=code
 const header=make(shell,'div','hands')
 const info=make(header,'strong','')
 const change=make(header,'button','changeHands')
 const frame=make(shell,'div',practice?'practiceBed':'pianoCase')
 const keys=make(frame,'div','keyBed')
 keys.setAttribute('role','group');keys.setAttribute('aria-label','钢琴键盘，可点按或用电脑键盘演奏')
 const byPitch=new Map(),sequence=make(shell,'div','pianoSteps')
 const bottom=make(shell,'div','pianoBottom')
 const status=make(bottom,'span','pianoResult')
 status.setAttribute('role','status')
 const reset=make(bottom,'button','startOver','重新弹')
 let alt=false,group=0,steps=[],picked=[],timer,playing=false,activeBeat=-1
 let solo=''
 const sample=()=>pair[Number(alt)]
 const visiblePart=list=>!solo?list:list.filter(p=>hand(p)===solo)
 const hand=p=>split&&p<60?'left':'right'
 // 一种可选指法。拇指为 1，小指为 5。延音继续响，不重复触键。
 const palms=make(shell,'div','syPalms')
 shell.insertBefore(palms,frame)
 const fingers=new Map(),tips=new Map()
 for(const side of (split?['left','right']:['right'])){
  const part=make(palms,'div','syPalm '+side)
  const palm=make(part,'div','syHandShape')
  palm.setAttribute('aria-hidden','true')
  for(const f of (side==='left'?[5,4,3,2,1]:[1,2,3,4,5])){
   const digit=make(palm,'i','syDigit',String(f))
   digit.style.setProperty('--len',[0,25,39,45,40,31][f]+'px')
   digit.dataset.finger=f
   fingers.set(side+f,digit)
  }
  part.label=make(part,'span','')
  part.dataset.side=side
 }
 make(palms,'small','','指法示例 · 拇指是 1，小指是 5')
 function fingering(p,at){
  if(hand(p)==='left')return 5
  if((hands||code==='R21'&&alt)&&p!==60)return p%12===4?1:3
  if(code==='R20'&&alt)return ({65:1,69:3,72:5})[p]
  if(code==='R23'&&!alt&&at>=2)return ({65:1,69:3,72:5})[p]
  return ({60:1,64:3,65:3,67:5,69:5,72:5})[p]
 }
 function pose(list,at,pressed,held=[]){
  const id=[list.join(),at>=2,pressed,held.join(),alt].join('|')
  if(palms.dataset.pose===id)return
  palms.dataset.pose=id
  for(const f of fingers.values()){f.classList.remove('syPress','syAim')}
  for(const tip of tips.values())tip.hidden=true
  for(const part of palms.querySelectorAll('.syPalm')){
   const side=part.dataset.side,which=side==='left'?'左手':'右手'
   const partNotes=list.filter(p=>hand(p)===side&&!held.includes(p))
   const labels=[]
   for(const p of partNotes){
    const finger=fingering(p,at)
    if(!finger)continue
    fingers.get(side+finger)?.classList.add(pressed?'syPress':'syAim')
    const tip=tips.get(p)
    if(tip){tip.textContent=finger;tip.hidden=false}
    labels.push(name(p))
   }
   part.label.textContent=which+' · '+(labels.join(' ')||'休息')+(side==='right'&&held.length?' · 踏板延音 '+held.map(name).join(' '):'')
  }
 }
 function mark(target){
  target=visiblePart(target)
  pose(visiblePart(steps[group]?.notes||steps[0]?.notes||[]),steps[group]?.at||0,false)
  for(const [p,key] of byPitch){
   key.dataset.hand=target.includes(p)?hand(p):''
   key.classList.toggle('chosenKey',picked.includes(p))
  }
 }
 function glow(list,t=steps[group]?.at||0,live=false){
  if(live||list.length)pose(list,t,true,code==='R22'&&alt&&t>=2?[64]:[])
  else pose(visiblePart(steps[group]?.notes||steps[0]?.notes||[]),steps[group]?.at||0,false)
  for(const [p,key] of byPitch)key.classList.toggle('keyHit',list.includes(p))
 }
 function beatAt(t){
  const i=Math.floor(t)
  if(i===activeBeat)return
  activeBeat=i
  ;[...sequence.children].forEach((el,j)=>el.classList.toggle('currentBeat',i===j))
 }
 function paint(t,active){
  if(!active){playing=false;glow([]);beatAt(-1);return}
  playing=true
  glow((solo?panel.pair[+alt]:sample()).notes.filter(n=>t>=n.start-1e-6&&t<n.start+n.dur-1e-6).map(n=>n.pitch),t,true)
  beatAt(t)
 }
 function setVolume(){engine.setVolume(+document.getElementById('vol').value)}
 function sound(list,at=steps[group]?.at||0){
  stop();clearTimeout(timer);setVolume()
  glow(list,at)
  const dur=hands&&list.length===3?sample().opts.endBeat*60/(sample().opts.bpm*(+panel?.q('select')?.value||1)):.8
  timer=setTimeout(()=>{if(!playing)glow([])},dur*1000)
  if(!list.length||shell.mobilePlaying)return
  engine.playChord(list,{dur,vel:.64/Math.sqrt(list.length),instrument:tone,timbre:tone,reverb:0}).catch(()=>status.textContent='请检查音频输出后重试。')
 }
 function replay(){
  stop();setVolume();clearTimeout(timer)
  if(panel){panel.run();return}
  const s=sample()
  engine.play(s.notes,s.opts,{onProgress:t=>paint(t,true),onEnd:()=>paint(0,false)}).catch(()=>status.textContent='请检查音频输出后重试。')
 }
 function guide(){
  const step=steps[group]
  if(!step)return
  const todo=step.notes.filter(p=>!picked.includes(p))
  mark(step.notes)
  if(free()){status.textContent=solo==='left'?'左手按住 C3，数满两拍。':solo==='right'?'右手同时弹 '+visiblePart(steps[0].notes).map(name).join('、')+'，听双音。':'自由试音 · 点琴键或按键顶的电脑键';return}
  if(hands){
   status.textContent=picked.length?'还要弹 '+todo.map(name).join('、'):'先弹左手 C3，再弹右手 '+step.notes.slice(1).map(name).join('、')
  }else status.textContent='第 '+(step.at+1)+' 拍 · '+(todo.length>1?'依次选齐 ':'弹 ')+todo.map(name).join('、')
 }
 function restart(){
  stop();clearTimeout(timer);group=0;picked=[];paint(0,false);guide()
 }
 function free(){return hands&&panel&&shell.dataset.pageKind&&shell.dataset.pageKind!=='follow'}
 function press(p){
  if(free()){
   sound([p]);status.textContent='刚弹了 '+name(p)+' · 可自由试音'
   return
  }
  if(group===steps.length)restart()
  const step=steps[group]
  if(!step||!step.notes.includes(p)||picked.includes(p)){
   sound([p])
   const next=step?.notes.filter(n=>!picked.includes(n))||[]
   status.textContent='刚弹了 '+name(p)+'。'+(picked.includes(p)?'这个音已有了。':'')+'请找 '+next.map(name).join('、')
   return
  }
  picked.push(p)
  if(picked.length<step.notes.length){guide();sound([p]);return}
  group++;picked=[]
  if(group<steps.length){guide();sound(step.notes,step.at);return}
  mark(sample().notes.map(n=>n.pitch))
  if(practice){r.pianoPass??={};r.pianoPass[alt?'B':'A']=true;save()}
  status.textContent=hands?'合奏完成 · 左手 C3，右手 '+step.notes.slice(1).map(name).join('、')+'。':'音高和顺序正确。按示范节奏回放。'
  if(steps.length>1&&!shell.mobilePlaying)replay();else sound(step.notes,step.at)
 }
 for(let p=low;p<=high;p++){
  const label=name(p),b=make(keys,'button','')
  b.tabIndex=p===60?0:-1;b.dataset.pitch=p;b.setAttribute('aria-label',label)
  if(!names[p%12].includes('♯')){make(b,'span','keyName',label);const tip=make(b,'span','syFingertip');tip.hidden=true;tip.setAttribute('aria-hidden','true');tips.set(p,tip)}
  pianoKey(b,p);byPitch.set(p,b);b.onclick=()=>{shell.mobilePlaying=b.mobilePlaying;try{press(p)}finally{shell.mobilePlaying=false}}
 }
 pianoGroup(keys);layout(keys,low,high)
 keys.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault();e.stopPropagation()
  const p=+e.target.dataset.pitch
  byPitch.get(e.key==='Home'?low:e.key==='End'?high:p+(e.key==='ArrowLeft'?-1:1))?.focus()
 }
 keys.onfocusin=e=>{for(const b of byPitch.values())b.tabIndex=b===e.target?0:-1}
 function version(isB){
  alt=isB;shell.dataset.version=alt?'B':'A'
  const {notes,opts}=sample()
  const pitches=notes.map(n=>n.pitch)
  change.textContent=alt?toA:toB
  info.textContent=hands?'左手 C3　＋　右手 '+pitches.slice(1).map(name).join('、'):(alt?'B':'A')+' 版 · '+(tone==='keys'?'电钢琴':'钢琴')
  sequence.replaceChildren();steps=[];group=0;picked=[];clearTimeout(timer)
  for(let i=0;i<opts.endBeat;i++){
   const starts=notes.filter(n=>n.start===i).map(n=>n.pitch)
   const held=notes.filter(n=>n.start<i&&n.start+n.dur>i).map(n=>n.pitch)
   if(starts.length)steps.push({at:i,notes:starts})
   if(!hands){
    const cell=make(sequence,'div','pianoBeat')
    make(cell,'small','', '第 '+(i+1)+' 拍')
    make(cell,'b','',starts.map(name).join(' ')||(held.length?'保持':'留空'))
    if(held.length&&starts.length)make(cell,'small','',name(held[0])+' 延续')
   }
  }
  if(solo){
   info.textContent=(solo==='left'?'左手独奏 · ':'右手双音 · ')+visiblePart(pitches).map(name).join('、')
  }
  if(hands){
   for(const [label,part] of [['左手',pitches.slice(0,1)],['右手',pitches.slice(1)],['双手',pitches]]){
    const b=make(sequence,'button','hearHand','▶ '+label)
    b.setAttribute('aria-pressed',String((solo==='left'&&label==='左手')||(solo==='right'&&label==='右手')))
    b.onclick=()=>{
    stop();setVolume();clearTimeout(timer)
    const {notes,opts}=sample()
    const ns=notes.filter(n=>part.includes(n.pitch))
    const speed=Number(panel?.q('select')?.value)||1
    const version=shell.dataset.version
    const original=panel?.keyFrame
    const valid=()=>shell.isConnected&&shell.dataset.version===version&&panel?.keyFrame===original
    status.textContent=label+' · '+part.map(name).join('、')+' · 两拍'
    engine.play(ns,{...opts,speed},{
     onProgress:t=>{if(valid()&&t>=0)glow(ns.filter(n=>n.start<=t&&n.start+n.dur>t).map(n=>n.pitch),t,true)},
     onEnd:()=>{if(valid())glow([])}
    }).catch(()=>status.textContent='请检查音频输出后重试。')
   }
   }
  }
  paint(0,false);guide()
  if(practice&&r.pianoPass?.[alt?'B':'A'])status.textContent='这版已经弹对。再弹一次，或换另一版。'
 }
 change.onclick=()=>{
  if(panel)panel.q('[data-switch]').click()
  else version(!alt)
  replay()
 }
 reset.onclick=restart
 if(panel){
  const svg=panel.q('svg')
  svg.style.display='none'
  panel.keyVersion=()=>version(panel.alt)
  panel.keyFrame=paint;panel.keyFrame.lesson=code
  version(panel.alt)
  const dispose=()=>{clearTimeout(timer);if(solo&&panel.eventLesson===code)panel.pair=pair;delete panel.keyFrame;delete panel.keyVersion;svg.style.removeProperty('display');shell.remove()}
  dispose.setPage=page=>{
   shell.dataset.pageKind=page?.kind||''
   if(hands){
    solo=page?.id==='NI1-demo-3'?'left':page?.id==='NI1-demo-4'?'right':''
    shell.dataset.solo=solo
    if(solo||panel.pair!==pair){
     panel.pair=solo?pair.map(s=>({...s,notes:s.notes.filter(n=>hand(n.pitch)===solo)})):pair
     panel.usePair()
    }
    change.hidden=!!solo
    group=0;picked=[];clearTimeout(timer);paint(0,false);guide()
   }
  }
  return dispose
 }
 version(false)
 const halt=()=>paint(0,false)
 document.addEventListener('musicstop',halt)
 document.addEventListener('lessonready',function leave(){
  if(shell.isConnected)return
  clearTimeout(timer);document.removeEventListener('musicstop',halt);document.removeEventListener('lessonready',leave)
 })
}
export function mountAccompaniment(panel,graphic,c){
 if(pianoLesson(c))return piano({panel,root:graphic,c,pair:panel.pair,engine:panel.engine})
}
export function practiceAccompaniment(context){return piano(context)}


