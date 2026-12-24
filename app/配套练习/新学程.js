import {instrumentTry} from './乐器小句练习.js'
import {scoreProject} from './结课工程.js'
import {hostPractice} from './软件衔接.js'
import {lessonQuestions,samplePair} from './复习题库.js'
import {guide} from './实作指导.js'
import {earChallenge,challengeKeys} from './听后动手.js'
import {chapters} from './逐页教案.js'
import {pianoLesson,practiceAccompaniment} from './钢琴伴奏.js'
import {pianoGroup,pianoKey} from './电脑琴键.js'
import {projectStudy} from './项目实作.js'
import {stylePractice,layout as arrangeKeys} from './教学键盘.js'
import {extraPractice} from './课堂实验.js'
import {prepare,trace} from './课堂事件.js'
import {labs} from './课堂扩展.js'
import {catalog,units} from './新课数据.js'
import {ev,NOTE_NAMES} from './engine/music.js'
import {writeSMF} from './engine/midi.js'
import {staff} from './精讲谱例.js'
export {units,catalog}
export const parts=[
 {name:'音乐基础与编曲入门',goal:'先用耳朵和琴键写四个音，再到 Cubase 把它做成十六小节。'},
 {name:'进阶编曲与虚拟歌声',goal:'从调式、伴奏和音色入手，用 VOCALOID 7 完成自选歌手的两句试唱。'},
 {name:'听析、命题与原创',goal:'独立复原参考段落，为画面配乐，提交可复查的原创工程。'}
]
export const byKey=Object.fromEntries(catalog.map((c,i)=>[c.key,Object.assign(c,{idx:i})]))
for(const [p,part] of parts.entries())part.items=catalog.filter(c=>c.p===p)
for(const u of units){u.items=catalog.filter(c=>c.unit===u.id);u.items.forEach((c,j)=>c.j=j)}
export const onward=t=>catalog[t.idx+1],stateOf=(c,db)=>db.entries[c.key]||{}
const $=k=>document.getElementById(k)
function add(p,tag,text,cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;p.append(n);return n}
function button(p,t,fn,cl=''){const n=add(p,'button',t,cl);n.type='button';n.onclick=fn;return n}
function link(p,t,url,cl=''){const n=add(p,'a',t,url.startsWith('https')?'textBtn':cl);n.href=url;return n}
function asset(p,t,f){const a=link(p,t,new URL(f,import.meta.url).href,'btn');a.download=f.split('/').pop()}
function menu(c,u,db){
 const host=$('nav');host.replaceChildren()
 link(host,'← '+u.name,'学程.html#unit'+u.id,'toPlan')
 for(const [name,keys] of [...u.blocks,['作品与验收',[u.key]]]){
 const d=add(host,'details','');d.open=keys.includes(c.key);add(d,'summary',name)
 for(const k of keys){const t=byKey[k],r=stateOf(t,db)
 const a=link(d,(r.task?'✓ ':'')+(t.j+1)+' '+t.title,t.url,'unitLink'+(t===c?' sel':''))
 if(t===c)a.setAttribute('aria-current','page')
 }}
 link(host,'查看全部九节','学程.html','toPlan')
}
const name=p=>NOTE_NAMES[p%12]+(Math.floor(p/12)-1)
function exercise(c,r,save,pair,engine,db){
 const root=$('tools');root.replaceChildren()
 engine.setTimbre('piano') // 无独立乐器标注的琴键与课内回放使用同一架钢琴
 const written=p=>pair.flatMap(s=>s.notes).find(n=>n.track!=='drum'&&n.pitch===p)?.spelling||name(p)
 const msg=$('check'),say=s=>msg.textContent=s
 const play=async(notes,opts={},hooks={})=>{
  document.dispatchEvent(new Event('musicstop'));engine.setVolume(+$('vol').value)
  try{await engine.play(notes,{bpm:84,reverb:0,...opts},hooks)}catch{say("请先停止上一段，再点一次试听。")}
 }
 const row=()=>add(root,'div','','row')
 const sing=c.unit==='2.3'
 add(root,'p',c.task,'body')
 instrumentTry({root,c,pair,engine,r,save})
 guide(c,root,pair,{play,r,save})
 const hasRoad=['1.3','2.3'].includes(c.unit)||c.unit.startsWith('3.')
 if(hasRoad)hostPractice({root,c,pair,play,r,save})
 scoreProject({root,c,r,save,play})
 if(pianoLesson(c))practiceAccompaniment({root,c,r,save,pair,engine})
 if(c.code==='L25'||c.code==='V01'){
  const audio=c.code==='L25'
  const help=add(root,'details','')
  add(help,'summary',audio?'没有声音？按现象排查':'没有听到自选歌手？按现象排查')
  const choices=add(help,'div','','row')
  const result=add(help,'p','请选择你在软件里遇到的情况。','hint')
  result.setAttribute('role','status')
  const steps=audio?[
   ['只有节拍器不响','先播放已有声音的轨道。保持播放，打开节拍器，检查节拍器设置里是否开启播放时点击声。能听到后关一次再开一次。'],
   ['全部无声','先确认耳机可用，再看 Studio Setup 的音频驱动和 Audio Connections 的 Outputs。播放时若总线电平在动，优先检查它连接的输出端口。'],
   ['只有一轨不响','检查这条轨道是否静音、其他轨是否独奏，再检查该轨输出。若用 MIDI 音符，确认已连接能发声的乐器。']
  ]:[
   ['找不到要用的声音','根据自己的音源选择匹配的轨道、版本和语言。没有对应音源时，可以先在课内用元音练习。'],
   ['声音不符合预期','在歌声轨上检查当前音源和语言。只在练习副本里切换，保留原工程。'],
   ['已有歌手但没声','先确认片段里有音符且没有静音，从音符之前播放。如果伴奏也没有声音，再检查音频输出。']
  ]
  for(const [title,body] of steps)button(choices,title,e=>{
   for(const b of choices.children)b.setAttribute('aria-pressed',String(b===e.currentTarget))
   result.textContent=body
  })
  add(help,'p','还没解决时，在笔记里记下软件版本和卡住的步骤。可以先学下一课，稍后从目录回来。','body')
  if(audio)link(help,'另做旧版独立练习（素材与速度不同）','软件跟练.html#25-1','btn').target='_blank'
 }
 if(/^L(2[6-9]|30)$/.test(c.code)){
 const d=add(root,'details','')
 add(d,'summary','本课操作与排错')
 for(const step of c.task.split('。').filter(Boolean))add(d,'p',step+'。','body')
 add(d,'p',c.tip,'hint')
 link(d,'另做旧版独立练习（素材与速度不同）','软件跟练.html#'+c.code.slice(1)+'-1','btn').target='_blank'
 }
 if(c.files.length||sing){
 const bar=row()
 if(sing)add(bar,'p','使用自备的 80 BPM 伴奏，开头留一小节。用课内导出功能保存自己的旋律。','hint')

 const pairFiles=c.files.some(t=>t.startsWith(c.code+' A '))
 if(pairFiles){
  const direct=add(root,'div','','row')
  add(direct,'strong','课堂原句')
  for(const v of ['A','B'])asset(direct,'下载 '+v+' 版 MIDI','课堂对照/'+c.code+'-'+v+'.mid')
  root.insertBefore(direct,bar)
  const info=add(root,'p','下方是扩展谱例，可能包含重复、引子或改用钢琴提示拍位。要与课堂逐声核对，请用上方的原句。MIDI 只保留演奏指令，导入后需要选择音源。','hint')
  root.insertBefore(info,bar)
 }
 for(const t of c.files)asset(bar,(pairFiles?'扩展 · ':'')+t,(t.startsWith('01 第一次')?'':'编曲素材/')+t+'.mid')
 if(c.code==='P2')asset(bar,'第一次四拍 WAV','01 第一次四拍.wav')
 }
 extraPractice({root,c,r,save,pair,play})
  labs({root,c,r,save,pair,play,db})
 trace({root,c,engine,pair})
 if(c.idx<3){
  const test=row()
   add(test,'strong','单独试听','singleSample')
   root.querySelector(':scope > details')?.before(test)
  earChallenge(c,root,play)
  const actions=c.code==='B1'?[['轻声',64,.28,1,'sineLesson'],['响些',64,.68,1,'sineLesson'],['轻而高',67,.28,1,'sineLesson']]:c.code==='R1'?[['短声',60,.68,.5],['长声',60,.68,2]]:[['钢琴',60,.6,1,'piano'],['人声元音',60,.6,1,'vocal']]
  for(const [label,p,v,d,t] of actions)button(test,label,()=>{play([ev(p,0,d,v,'melody',{instrument:t||'piano'})]);say('刚才试听了“'+label+'”。试着闭眼模仿一次。')})
 }else if(c.idx<units[0].items.length||c.code==='L27'||c.code==='L32'){
  const early=c.idx<byKey.NL3.idx,showGroup=c.idx>=byKey.NL5.idx
  const simple=c.code==='B2',keys=add(root,'div','','exerciseKeys')
  const label=p=>simple?'':early?({60:'C · Do',62:'D · Re',64:'E · Mi'}[p]||''):showGroup?written(p):NOTE_NAMES[p%12]
  const low=showGroup?48:60,high=simple?76:early?64:showGroup?84:72

  const history=add(root,'p','','hint');r.played??=[]
  let resetTask
  const redraw=()=>{resetTask?.();return history.textContent=r.played.length?'刚弹过　'+r.played.map(p=>p===-1?'延长':p===0?'休止':label(p)||'C').join('　'):'从左往右，琴键的声音越来越高。'}
  for(let p=low;p<=high;p++){
   const black=[1,3,6,8,10].includes(p%12)
   if(!simple&&early&&black)continue
   const b=button(keys,(black&&['L3','L4'].includes(c.code)?'■':label(p))|| (black?'■':'□'),()=>{
    if(!b.mobilePlaying)play([ev(p,0,.65)])
     if(simple&&p%12!==0){say('再看两个黑键，试试它们左侧紧挨的白键。');return}
    if(r.played.length>=32)return say("已经记满八小节。先回听一遍，需要的话可以重新弹。");r.played.push(p);redraw();save()
    say(simple?(new Set(r.played).size>1?"两组 C 都找到了。再从右边弹回左边，听听声音高低的变化。":"这就是 C。再找另一组试试。"):"先听一遍自己刚弹的顺序，再和示范对比。")
   },black?'dark':'')
   pianoKey(b,p)
   b.setAttribute('aria-label',label(p)||('第 '+(p-low+1)+' 键'))
  }
  pianoGroup(keys);stylePractice(keys,c,low,high)
  // 三个八度分别排成完整的黑白键。保留原按键对象、音名、快捷键和触控事件。
  if(low===48&&high===84&&keys.children.length===37&&!keys.classList.contains('ivories')){
   const list=Array.from(keys.children)
   keys.classList.add('keyPractice','octaveRows')
   for(const base of [48,60,72]){
    const end=base===72?84:base+11
    const row=add(keys,'div','','octaveRow')
    for(let pitch=base;pitch<=end;pitch++){
     const key=list[pitch-low]
     key.dataset.pitch=pitch
     row.append(key)
    }
    arrangeKeys(row,base,end)
   }
  }
  redraw()
  const line=row()
  button(line,'▶ 听刚弹的音',()=>{
   const events=[]
   for(const [i,p] of r.played.entries()){
    if(p>0)events.push(ev(p,i,1))
    if(p===-1&&events.length)events.at(-1).dur++
   }
   if(!events.length)return say('先按一个琴键。')
   play(events,{bpm:c.unit==='2.3'?80:84,endBeat:r.played.length})
  })
  if(c.idx>=byKey.NB4.idx)button(line,'延长',()=>{
   if(!r.played.at(-1))return say('先按一个音，再点延长。')
   if(r.played.length>=32)return say('已经记满八小节。')
   r.played.push(-1);redraw();save();say("刚才那个音多保持了一拍，回放听听效果。")
  })
  if(c.idx>=byKey.NL10.idx)button(line,'休止',()=>{if(r.played.length<32){r.played.push(0);redraw();save()}})
  button(line,'退一声',()=>{r.played.pop();redraw();save()})
  button(line,'重新弹',()=>{r.played=[];redraw();save()})
  resetTask=challengeKeys(c,root,r,play,save,label,redraw)
 }
 if(!pianoLesson(c)&&!c.code.startsWith('W')&&c.idx>=byKey.NL13.idx&&c.unit!=='2.3'&&!c.projectTask&&!['T1','T4','T6','P9','P10','P11','P13','P14','P1','P2','X6','L25','R30','R31','R50'].includes(c.code)){
  const model=pair[0]
  const edit=add(root,'details','')
  add(edit,'summary','动手改写 A · 试听自己的版本')
  const data=r.edits??={},canPitch=c.idx>=byKey.NL5.idx
  const build=()=>model.notes.map((n,i)=>({...n,...data[i]})).filter(n=>!n.muted)
  const order=add(edit,'div','','exerciseKeys'),tab=add(edit,'div','','row'),hint=add(edit,'p','','hint')
  let i=0
  function paint(){
   const n={...model.notes[i],...data[i]}
   const step=c.code==='T11'?1/3:c.code==='T39'?1/6:.25
   Array.from(order.children).forEach((b,x)=>b.classList.toggle('picked',x===i))
   hint.textContent='第 '+(i+1)+' 个音　'+(n.track==='drum'?({36:'底鼓',38:'军鼓',42:'踩镲',48:'高通鼓',45:'低通鼓'}[n.pitch]||'鼓'):written(n.pitch))+'　从第 '+Number((n.start+1).toFixed(3))+' 拍开始，持续 '+Number(n.dur.toFixed(3))+' 拍'+(n.muted?' · 已静音':'')
   tab.replaceChildren()
   function change(k,v){data[i]={...data[i],[k]:v};save();paint()}
   if(c.idx>=byKey.NL7.idx){button(tab,'慢些',()=>{r.bpm=Math.max(40,(r.bpm||model.opts.bpm)-10);save();say('草稿速度 '+r.bpm+' BPM')});button(tab,'快些',()=>{r.bpm=Math.min(200,(r.bpm||model.opts.bpm)+10);save();say('草稿速度 '+r.bpm+' BPM')})}
   if(canPitch&&n.track!=='drum')for(const d of [-1,1])button(tab,d>0?'升半音':'降半音',()=>change('pitch',Math.min(96,Math.max(24,n.pitch+d))))
   for(const d of [-step,step])button(tab,(d>0?'加':'减')+(step===.25?' 1/4 拍':step===1/6?' 1/6 拍':' 1/3 拍'),()=>change('dur',Math.min(8,Math.max(.125,n.dur+d))))
   for(const d of [-step,step])button(tab,(d>0?'晚':'早')+(step===.25?' 1/4 拍':step===1/6?' 1/6 拍':' 1/3 拍'),()=>change('start',Math.max(0,Math.min(32,n.start+d))))
   button(tab,'轻',()=>change('vel',.24));button(tab,'重',()=>change('vel',.93))
   button(tab,n.muted?'恢复':'静音',()=>change('muted',!n.muted))
   button(tab,'还原这个音',()=>{delete data[i];paint();save()})
  }
  model.notes.forEach((n,j)=>button(order,String(j+1),()=>{i=j;paint()}))
  paint()
  const controls=add(edit,'div','','row')
  button(controls,'▶ 我的版本',()=>{const ns=build();if(!ns.length)return say('所有音都静音了，先恢复一个音。');play(ns,{...model.opts,bpm:r.bpm||model.opts.bpm,endBeat:Math.max(model.opts.endBeat,...ns.map(n=>n.start+n.dur))})})
  if(c.idx>=byKey.NP2.idx)button(controls,'导出练习 MIDI',()=>{
   const ns=build();if(!ns.length)return say('先恢复一个音。')
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([writeSMF(ns,{...model.opts,bpm:r.bpm||model.opts.bpm})],{type:'audio/midi'}));a.download=c.title+'.mid';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  })
 }
 if(!hasRoad)hostPractice({root,c,pair,play,r,save})
 say(c.projectTask?"作品需要你自己复听和核对，答题成绩会单独保存。":sing?'声芽用人声元音录音示范旋律。具体歌词和自选歌手的发音请在 V7 核对。':'')
}
export function teachNew(c,db,save,engine){
 const u=units[c.p*3+c.g],r=db.entries[c.key]??={}
 r.firstVisit??=Date.now();db.arrangementAt=c.key
 const next=onward(c),last=catalog[c.idx-1]
 const text=(id,t)=>$(id).textContent=t
 
 text('tag',u.name+'　/　'+c.label+'　/　'+(c.j+1)+' / '+u.items.length)
 text('title',c.title);text('mainGoal',c.skill+'。');text('body',c.body)
 let lesson=document.getElementById('workedExample')
 if(!lesson){lesson=add($('body').parentElement,'p','','body deepText');lesson.id='workedExample'}
 lesson.hidden=false;lesson.textContent=c.example
 text('storyLabel',c.projectTask?'交付要求':'练习提示');text('story',c.projectTask?u.proof:c.tip)
 $('refs').replaceChildren()
 const oldHistory=document.getElementById('musicHistory');if(oldHistory)oldHistory.remove()
 if(c.history){const b=add($('story').parentElement,'div','');b.id='musicHistory';add(b,'b','音乐制作史');add(b,'p',c.history,'body deepText');$('story').after(b)}
 for(const [label,url,task] of c.video||[]){
  const p=add($('refs'),'div',''),a=link(p,label,url);a.target='_blank';a.rel='noopener noreferrer'
  add(p,'p',task,'body')
 }
 for(const [s,url] of c.refs){const a=link(add($('refs'),'div',''),s,url);a.target='_blank';a.rel='noopener noreferrer'}
 $('dictionary').hidden=true;$('scorecard').replaceChildren()
 const pair=samplePair(c)
 const panel=document.querySelector('#lessonPage music-diagram')
 prepare(panel,c);$('scorecard').hidden=panel.coverScore;panel.sharedPitch=true;panel.noTerms=c.idx<byKey.NL5.idx;panel.noSpeed=c.idx<byKey.NL7.idx
 panel.setPair(engine,pair,['A','B'],"先听一遍 A，再切到 B 播放对照。")
 panel.querySelector('.lineInfo').hidden=false
 $('workLabel').hidden=true
 const needsScreen=!c.test.audio[0]
 text('cue',(needsScreen?"结合上面的说明作答，试听声音只做示意。":"先播放 A 听一遍，再切到 B 播放对照。")+c.question+'？')
 $('audioNote').hidden=false
 text('audioNote',c.code.startsWith('W')?(c.code.startsWith('WC')?'这里先用乐器比较音符和力度，实际歌声请在声库中试听。':'从左往右看每次起音，切换 A、B 对比同一位置。'):panel.coverScore?'先记下自己的答案，再看图找出不同的位置。':c.code==='B1'?"先听第二声是轻了还是响了，再轻声哼两声，判断音高有没有变化。":c.unit==='2.3'?"这里用元音录音或乐器对照旋律。歌词、辅音和声库参数请在 VOCALOID 里试听。":c.idx<byKey.NL7.idx?"从左往右听：方块位置越高，声音越高。方块越宽，声音持续越久。":(pair.some(s=>s.notes.some(n=>n.track==='drum'))?"不同的鼓按行排列，横向表示时间。每一行的上下位置只用来区分不同的鼓件。":"先听 A，再听 B。每次只比较题目中提到的一处变化。"))
 if(c.idx>=byKey.NT13.idx&&c.idx<=byKey.NS11.idx&&window.ABCJS){
 for(const [i,s] of pair.entries()){
    add($('scorecard'),'strong',s.name)
    const div=add($('scorecard'),'div','','staff')
    const printed={
     T3:['!accent!C4 C4 | !accent!C4 C4 | !accent!C4 C4','!accent!C4 C4 C4 | !accent!C4 C4 C4'],
     R13:['!f!C4 !>(!C4 C4 !>)! !p!C4','!p!C4 !<(!C4 C4 !<)! !f!C4'],
     R14:['|: C4 D4 E4 :|','|: C4 D4 |[1 E4 :|[2 C4 |]'],
     R12:['(C4 D4) E8','C4-C4 E8'],T16:['^F4 F4 F4','^F4 F4 =F4'],T15:['F,4 G,4 A,4 B,4 | C4','G4 F4 E4 D4 | C4']}
    const clef=c.code==='T15'&&!i?'bass':'treble'
    if(printed[c.code])window.ABCJS.renderAbc(div,'X:1\n'+(c.code==='T3'?'M:'+(i?'3/4':'2/4')+'\n':'')+'L:1/16\nK:C clef='+clef+'\n'+printed[c.code][i]+(c.code==='R14'?'':' |]'),{responsive:'resize',staffwidth:360})
    else staff(div,s,clef)
  }
 }
 if(c.code==='R13'){
  const key=add($('scorecard'),'small','＜ 渐强（cresc.）　＞ 渐弱（dim.）　p 弱　f 强')
  key.style.gridColumn='1 / -1'
 }
 menu(c,u,db);$('toggle').onclick=()=>$('lessonPage').classList.toggle('expanded')
 for(const id of ['tools','check','retry'])$(id).hidden=false
 $('retry').open=false;text('repair',c.tip+' '+c.body)
 text('task',c.projectTask?'提交与复查':c.unit==='2.3'?'在 VOCALOID 7 中跟练':'动手练习')
 exercise(c,r,save,pair,engine,db)
 // 题目试听仅播放素材，和讲解播放器、动手区的状态各自独立。
 const main=c.test
 const moreListening={B7:'只听两句的第二和第三声，把最早不一样的位置记下来。',I1:'先把 A 和 B 的最低音哼住，再对照上面两声的位置。',L27:'手指沿时间轴数到第三声，只比这一声的高度。',T41:'把两轮各数四拍，尤其留意每轮最后一下。'}
 const qs=lessonQuestions(c)
 const prior=qs.length-1
 r.answers??=[];r.sides??=[]
 if(!r.transferV1){r.priorPassed=!!r.passed;r.priorAnswers=r.answers.slice();r.transferV1=true;r.answers.length=Math.min(prior,r.answers.length);if(c.changed)r.answers[0]=false;if(c.reviewChanged)r.answers[1]=false;r.passed=false}
 while(r.sides.length<qs.length)r.sides.push(Math.random()<.5?0:1)
 if(!r.wordingV2){r.wordingV2=true;if(c.rev2Main||c.rev2Review){r.beforeWording=r.answers.slice();if(c.rev2Main)r.answers[0]=false;if(c.rev2Review)r.answers[1]=false;r.passed=qs.every((_,i)=>r.answers[i])}}
 const tools=$('tools'),quiz=$('quiz'),feedback=$('feedback')
 $('practiceGate')?.remove()
 quiz.querySelector('.skipLesson')?.remove()
 const compare=add(tools,'div','','row compareVersions')
 const practice=$('task').closest('.homework')
 const guard=add(practice,'div','','practiceGate')
 guard.id='practiceGate';$('task').after(guard)
 const note=add(guard,'p','建议先独立答题，实作步骤可能提示答案。','body')
 const reveal=button(guard,'展开实作与提示',()=>{
  stop()
  showWork(!practice.classList.contains('workShown'))
 })
 reveal.setAttribute('aria-controls','tools check retry')
 function showWork(open){
  practice.classList.toggle('workShown',open)
  reveal.setAttribute('aria-expanded',String(open))
  reveal.setAttribute('aria-label',open?'收起实作与提示':'展开实作与提示')
  reveal.replaceChildren()
  const label=add(reveal,'span','','gateLabel')
  add(label,'strong',$('task').textContent||'动手练习')
  if(!open)add(label,'small',r.passed?'展开后可试听示范，完成本课任务。':'建议先独立答题，里面可能有提示。')
  add(reveal,'span',open?'收起  −':'展开  ＋','gateAction')
  note.hidden=open
  document.dispatchEvent(new Event('sy-flow'))
  if(!open){
   $('retry').open=false
   for(const d of tools.querySelectorAll('details[data-solution]'))d.open=false
  }
 }
 const stop=()=>document.dispatchEvent(new Event('musicstop'))
 const again=add(tools,'div','','row workListen')
 tools.firstElementChild.after(again)
 if(pianoLesson(c))button(again,'▶ 听当前版本',()=>playSample(pair[tools.querySelector('.pianoLab').dataset.version==='B'?1:0]))
 else for(const [i,s] of pair.entries())button(again,c.code==='V10'&&i?'▶ B 反例 · 重复起音':'▶ 练习示范 '+('AB'[i]),()=>playSample(s))
 button(again,'停止',stop).classList.add('workStop')
 if(c.code.startsWith('W'))projectStudy({root:tools,c,r,save,play:async(notes,opts,hooks)=>{stop();engine.setVolume(+vol.value);try{await engine.play(notes,opts,hooks)}catch{ check.textContent='播放未启动，请停止后重试。' }}})
 function playSample(s){
  stop();engine.setVolume(+$('vol').value)
  engine.play(s.notes,{bpm:84,reverb:0,...s.opts}).catch(()=>{if(again.isConnected)$('check').textContent='试听没有启动，请再点一次。'})
 }
// 一道题只维护一个当前动作。底栏在不同窗口宽度下读取相同的答题状态。
 const syncFlow=()=>document.dispatchEvent(new Event('sy-flow'))
 const skipped=add(quiz,'div','','skipLesson')
 const skip=button(skipped,next?'先学下一课，稍后再做':'先看作品记录',()=>{$('next').click()},'skipLink')
 const sampleRow=tools.querySelector('.singleSample')?.closest('.row')
 const challenge=tools.querySelector(':scope > .syTry[data-challenge]')
 if(sampleRow&&challenge)sampleRow.after(challenge)
 // 保留原控件及其事件，主练习与辅助例子只分组一次。
 const parts=[...tools.children].filter(e=>e!==compare)
 const work=add(tools,'div','','workMain'),more=add(tools,'aside','','workMore')
 more.setAttribute('aria-label','辅助练习与资料')
 for(const e of parts){
  const extra=e===challenge||e.matches('details:not(.instrumentTry,.scoreProject)')
  ;(extra?more:work).append(e)
 }
 if(!more.children.length)more.remove()
 const finishBox=add(tools,'div','','taskCheck')
 const mark=button(finishBox,'',()=>{
  r.task=!r.task
  refreshTask()
  menu(c,u,db);save()
  document.dispatchEvent(new Event('sy-task-state'))
 })
 const message=add(finishBox,'small','')
 function refreshTask(){
  const count=quiz.querySelector('.practiceCount')
  if(count)count.textContent=qs.length+' / '+qs.length+' 题已通过'+(r.task?' · 实作已自评':'')
  const saved=quiz.querySelector('.passedNote')
  if(saved)saved.textContent=r.task?'本课实作已自评。':'接下来完成动手练习。'
  mark.textContent=r.task?'撤销自评':'标记实作完成'
  mark.setAttribute('aria-pressed',String(!!r.task))
  message.textContent=r.task?(r.passed?'答题和实作均已完成，可以继续。':'实作已记录，还可以返回答题。'):'回听自己的结果，再确认是否达到本课要求。'
  syncFlow()
 }
 function focusWork(){
  if(!practice.classList.contains('workShown'))showWork(true)
  const overview=quiz.classList.contains('passedOverview')
  document.dispatchEvent(new CustomEvent('sy-flow-tab',{detail:'do'}))
  requestAnimationFrame(()=>{if(!tools.isConnected)return;if(overview&&quiz.offsetWidth)$('lessonPage').scrollTop=0;else reveal.scrollIntoView({block:'start'});reveal.focus({preventScroll:true})})
 }
 function selfCheck(){
  mark.scrollIntoView({block:'center'})
  mark.focus({preventScroll:true})
 }
 let currentAction=null
 const flow=layout=>{
  if(!['practice','ask','do'].includes(layout))return null
  if(layout==='do'||layout==='practice'&&practice.classList.contains('workShown')){
   if(!practice.classList.contains('workShown'))return ['展开实作',focusWork]
   if(!r.task)return ['去核对实作',selfCheck]
   if(!r.passed)return ['返回答题',()=>{showWork(false);document.dispatchEvent(new CustomEvent('sy-flow-tab',{detail:'ask'}));quiz.scrollIntoView({block:'start'})}]
   return null
  }
  return currentAction?.()
 }
 refreshTask()
 let q=qs.findIndex((_,j)=>!r.answers[j]);if(q<0)q=0

 const renderMode=()=>{
  const mark=quiz.querySelector('.tryMark')
  if(mark)mark.textContent=quiz.dataset.quizLabel
 }
 function ask(){
  if(quiz.classList.contains('passedOverview')||feedback.querySelector('.redoQuiz'))$('lessonPage').scrollTop=0
  quiz.classList.remove('passedOverview')
  skipped.hidden=false
  stop()
  showWork(false)
  const current=q,[t,y,n,why]=qs[q]
  const letters=(y==='A'&&n==='B')||(y==='B'&&n==='A')
  const side=letters?Number(y==='B'):r.sides[q]
  const versions=main.audio[q]||''
  const focus=q===0?main.focus:(main.more?.[q]||(versions&&moreListening[c.code]))
  const isApply=q===qs.length-1
  const mode=versions?'听辨与理解':c.projectTask?'作品验收':'知识应用'
  quiz.dataset.quizLabel=mode
  renderMode()
  const prefix=isApply&&!versions?'换个例子　':''
  text('question','');add($('question'),'span',(q+1)+' / '+qs.length,'bayIndex');$('question').append(' '+prefix+t)
  const choices=$('choices')
  choices.replaceChildren()
  compare.replaceChildren()
  compare.hidden=!versions
  const samples=[]
  const state=add(compare,'small','','quizSoundState')
  state.setAttribute('role','status')
  const usable=()=>current===q&&state.isConnected
  let generation=0,answered=false,manual=false
  const heard=new Set()
  const missing=()=>manual?'':[...versions].filter(v=>!heard.has(v)).join('')
  const workReady=()=>r.passed&&answered&&isApply
  currentAction=()=>{
   if(answered&&!isApply)return ['下一题',advance]
   if(workReady())return r.task?null:['展开实作',focusWork]
   if(answered&&isApply)return ['继续答题',()=>{q=qs.findIndex((_,i)=>!r.answers[i]);ask()}]
   const need=missing()
   if(need)return [need==='AB'?'连听 A、B':'听 '+need,()=>{const i='AB'.indexOf(need[0]);listen(i,samples[versions.indexOf(need[0])],false,need==='AB')}]
   return ['去作答',()=>{choices.firstElementChild.focus({preventScroll:true});choices.scrollIntoView({block:'center'})}]
  }
  function advance(){q=isApply?0:q+1;ask();quiz.scrollTop=0;$('lessonPage').scrollTop=0}
  function seeFeedback(){
   requestAnimationFrame(()=>{
    if(!usable()||!feedback.getClientRects().length)return
    const stage=$('lessonPage'),rect=feedback.getBoundingClientRect(),edge=stage.getBoundingClientRect()
    if(rect.bottom>edge.bottom-8)stage.scrollTop+=Math.min(rect.top-edge.top-8,rect.bottom-edge.bottom+8)
   })
  }
  function report(correct){
   feedback.className=correct?'hint ok':'hint'
   feedback.replaceChildren()
   if(correct){
    add(feedback,'span','答对了。'+why)
    const passed=qs.filter((_,i)=>r.answers[i]).length
    add(feedback,'small',passed+' / '+qs.length+' 题已答对',isApply&&r.passed?'practiceCount':'')
    if(isApply&&r.passed)skipped.hidden=true
    if(isApply&&r.passed)button(feedback,'重新答题',()=>{q=0;ask()},'redoQuiz')
   }else{
    add(feedback,'span',focus||'想好题目中要保留的条件，结合本课原理再选一次。')
    if(versions==='AB')button(feedback,'连听 A、B',()=>listen(0,samples[0],true,true))
    else if(versions)button(feedback,'再听 '+versions,()=>listen('AB'.indexOf(versions),samples[0],true))
    const study=chapters(c).find(p=>p.kind==='explain')
    if(study)button(feedback,'回看原理',e=>{
     const b=e.currentTarget,reading=add(feedback,'p',study.body,'quizPrinciple')
     b.textContent='收起原理';b.setAttribute('aria-expanded','true')
     b.onclick=()=>{reading.hidden=!reading.hidden;b.textContent=reading.hidden?'回看原理':'收起原理';b.setAttribute('aria-expanded',String(!reading.hidden))}
    })
    button(feedback,'查看本题解析',e=>{
     const b=e.currentTarget
     const p=document.createElement('p');p.textContent='参考答案：'+y+'。'+why;b.replaceWith(p)
    })
   }
  }
  function ready(){
   feedback.className='hint'
   feedback.textContent=manual?'已切到文字作答。':versions&&!missing()?'已听完，请选择。可以重听。':versions==='AB'?'听完两版再选。可以反复播放。':versions?'听完 '+versions+' 再选。可以反复播放。':'按题目给出的条件作答。'
  }
  function clearMarks(){
   for(const b of choices.children){b.classList.remove('chosen','mistake');b.setAttribute('aria-pressed','false');b.disabled=false}
   ready()
  }
  function listen(i,b,keep=false,chain=false){
   showWork(false)
   if(!keep)clearMarks()
   stop()
   if(answered&&!keep)report(true)
   const s=pair[i],v='AB'[i],id=++generation
   const end=()=>{
    if(!usable()||generation!==id)return
    state.textContent=''
    for(const x of samples)x.removeAttribute('aria-current')
   }
   document.addEventListener('musicstop',end,{once:true})
   state.textContent='正在播放 '+v
   b.setAttribute('aria-current','true')
   engine.setVolume(+$('vol').value)
   const done=info=>{
    document.removeEventListener('musicstop',end);end()
    if(info?.reason==='ended'&&generation===id&&usable()){
     heard.add(v);b.classList.add('heard')
     state.textContent=missing()?'再听 '+missing():'已听完'
     if(!answered&&!choices.querySelector('.mistake'))ready()
     syncFlow()
    }
    if(!chain||info?.reason!=='ended'||generation!==id||!usable())return
    // 两版之间留白。停止、切题或翻页都取消排队的下一版。
    const cancel=()=>{clearTimeout(timer);if(id===generation)state.textContent=''}
    const timer=setTimeout(()=>{
     document.removeEventListener('musicstop',cancel)
     if(usable()&&generation===id&&compare.getClientRects().length)listen(1,samples[1],true)
    },350)
    state.textContent='准备播放 B'
    document.addEventListener('musicstop',cancel,{once:true})
   }
   engine.play(s.notes,{bpm:84,reverb:0,...s.opts},{onEnd:done}).catch(()=>{
    done()
    if(usable()&&generation===id)state.textContent='试听未启动，请再试一次。'
   })
  }
  for(const v of versions){
   const b=button(compare,'▶ 听 '+v,()=>listen('AB'.indexOf(v),b))
   samples.push(b)
  }
  if(!versions)state.remove()
  if(versions)button(compare,'停止',()=>{generation++;stop();state.textContent='';for(const b of samples)b.removeAttribute('aria-current')}).classList.add('quizStop')
  for(let j=0;j<2;j++){
   const b=button(choices,letters?'我选 '+(side===j?y:n):side===j?y:n,()=>{
    if(missing()){
     feedback.replaceChildren()
     add(feedback,'span','先听完 '+[...missing()].join(' 和 ')+' 再选。暂时不方便听音，也可以先做文字判断。')
     button(feedback,'只按文字作答',()=>{manual=true;ready();syncFlow();$('lessonPage').scrollTop=0})
     seeFeedback()
     return
    }
    stop()

    clearMarks()
    b.setAttribute('aria-pressed','true')
    r.attempt=true
    const correct=j===side
    if(!answered)document.dispatchEvent(new CustomEvent('sy-review-answer',{detail:{id:c.key+'.'+q,ok:correct}}))
    answered=correct
    if(!correct){r.misses=(r.misses||0)+1;b.className='mistake'}
    else{r.answers[q]=true;r.passed=qs.every((_,i)=>r.answers[i]);b.className='chosen'}
    report(correct)
    seeFeedback()
    if(correct&&isApply&&r.passed&&$('lessonPage').dataset.layout==='practice')showWork(true)
    refreshTask()
    save();menu(c,u,db)
   })
   b.dataset.answer=side===j?'yes':'no'
   b.setAttribute('aria-pressed','false')
  }
  ready()
  syncFlow()
 }
 ask()
 if(r.passed){
  quiz.classList.add('passedOverview')
  skipped.hidden=true
  text('question',qs.length+' / '+qs.length+' 题已通过')
  compare.hidden=true
  $('choices').replaceChildren()
  feedback.replaceChildren()
  add(feedback,'span',r.task?'本课实作已自评。':'接下来完成动手练习。','passedNote')
  button(feedback,'重新答题',()=>{q=0;ask()},'redoQuiz')
  currentAction=()=>r.task?null:['展开实作',focusWork]
 }
 $('lessonPage').courseRecord={title:c.title,row:r,save,flow,focusWork,refresh:()=>{menu(c,u,db);refreshTask()},prompt:c.projectTask?'记录作品位置、复听结果和一次修订。':'记录听到的变化、练习心得或卡住的位置。'}
 $('prev').toggleAttribute('data-no-previous',!last)
 $('prev').href=last?.url||'学程.html#unit1.1';text('prev',last?'← 上一课':'← 课程目录')
 text('stage',next?'下节预告 · '+next.title:'九节作品复盘');text('bridge',next?.skill||u.proof)
 $('next').href=next?.url||'学程.html#end';text('next',next?'下一课 →':'查看作品 →')
 save()
}
