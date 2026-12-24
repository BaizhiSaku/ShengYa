import {byKey,parts,heading,groupFor,read,storeRoute,before,onward,nextLabel,go,menuFor,stateOf} from './课程导航.js'
import {stories} from './课堂旁白.js'
const routeDB=await read('curriculum')
let unit
import {mountTask,clearTask} from './随堂练习.js'
import {demoFor,demoView} from './示范.js'
import {due,start,repeat,assist,record,finish,status,clues,variation} from './learning.js'
let attempt,display=0
import {lessons,chapters} from './课程.js'
import {score} from './谱例.js'
import {createAudioEngine} from './engine/audio.js'
import {midiToName,midiToSolfege,midiToJianpuText} from './engine/music.js'
const $=id=>document.getElementById(id)
const practiceCSS=document.createElement('link')
practiceCSS.rel='stylesheet';practiceCSS.href='./随堂练习.css';document.head.append(practiceCSS)
const slot=document.createElement('div');slot.id='inlinePractice'
$('assignment').after(slot)
$('create').parentElement.classList.add('it-extra')
const api='/api/book'
let db=await (await fetch(api)).json()
db.entries??={}
let current,row,correct,heard=[],step=0,session=0,shown=false,queue=Promise.resolve(),option,active=-1
const player=createAudioEngine()
document.addEventListener('musicstop',stop)
const topicNames=['听清音高','安排时间','写出旋律','搭配和弦','完成工程','制作人声','组织段落','混合与交付']
const groupCulture=[0,1,2,3,5,6,4,7]
const panel=document.querySelector('music-diagram')
const teachingSound=createAudioEngine()
const descriptions=[
'首尾同高|末音更高','第三音按住|末音弹两次','逐个白键|跳过 Fa','半音|全音','相隔八度|挪一个白键','后四拍下行|后四拍上行',
'每分钟 120 拍|每分钟 60 拍','四拍一组|三拍重音','八次起音|四次起音','第二拍休止|第二拍延长','提前半拍|正拍进入','每拍两次闭镲|每拍一次闭镲',
'跳过 Fa|经过 Fa','回到高 Do|停在 Si','纯五度|大二度','只换尾音|改变全句','两种落点|相同落点','留一拍空白|按到结尾',
'三个音齐响|依次响起','中间音降低|两次都一样','从 F 开始|从 G 开始','第二次转位|保持原位','回到 C|停在 F','加入低音|拿掉低音',
'每分钟 72 拍|每分钟 120 拍','明亮音色|柔和钢琴','首尾同高|尾音升高','句尾变轻|力度不变','只剩伴奏|旋律与伴奏','尾音完整|尾音截短',
'只有旋律|加入鼓和低音','第三声最高|第四声最高','第一拍开始|晚一拍','四个短音|两个长音','句尾留白|连唱',
'同时进入|错开一拍','整句升高|只改一个音','后半更密|密度不变','两次低音|一次长音','分解伴奏|一起弹响','空半拍|直接衔接','后半升八度|保持原位',
'伴奏变轻|伴奏突出','从左到右|保持居中','力度接近|强弱分明','有混响|干声','截断|保留尾音','逐层加入|单层重复']
const themes=['pitch','time','roll','pitch','pitch','roll','time','meter','time','time','swing','meter','roll','five','pitch','roll','roll','breath','chord','chord','chord','chord','texture','layers','meter','volume','roll','volume','layers','time','layers','roll','roll','breath','breath','layers','pitch','meter','layers','texture','breath','layers','volume','layers','volume','time','time','layers']
const caption=['首尾怎样才算一样高？','比较起音次数','读出琴键位置','听音高距离','比较两个音区','听句尾方向','时值和速度','听重音分组','一拍能分几份','辨认空白','拍内的位置','辨别拍组','读出高低与时间','音阶的选音','比较跨度','找重复','听句尾','留出一拍','分解与齐奏','三和弦的性质','从根音搭和弦','转位改变了什么','听和弦的去向','分辨低音','声音经过哪里','音符怎样发声','时间与琴键','力度和量化','分轨试听','给尾音留位置','谁在发声','单声部的起音','传递一条旋律','字和音的对应','两个句子的空隙','人声与伴奏对齐','一起移动音高','拍速与密度','节奏怎样配合','伴奏层次','如何进入下一段','重复与变化','听清主唱','左右和远近','音色与强弱','空间与余音','完整检查尾音','安排全曲的顺序']
function reading(open){
 if(open)clearTask();else if(step===2&&!slot.children.length)mountTask(slot,current,row,save,$('vol'))
 stop();panel.stop()
 $('practice').hidden=open;$('reading').hidden=$('readFoot').hidden=!open
 $('estimate').textContent=open?'先读原理，再配合图解试听':'听辨 · 理解 · 实作'
 scrollTo(0,0)
}
$('startEar').onclick=()=>{attempt.read=true;save();reading(false)}
$('readAgain').onclick=()=>reading(true)
$('readPrev').onclick=()=>go(before(unit))
function orientation(id){
 const [use,depth,example,listen,refs]=window.textbook[id-1]
 $('mainIdea').textContent=caption[id-1];$('purpose').textContent=id===1?'学会听出旋律有没有回到起音。写歌时，你可以用它决定一句要停在哪里。':use;$('detailText').textContent=depth;$('lessonCase').textContent=example
 $('listenFor').textContent=listen;panel.querySelector('.lineInfo').hidden=true
 $('bookRefs').innerHTML=readingLinks(refs)
 const culture=id===24?3:groupCulture[Math.floor((id-1)/6)];$('cultureLink').href='文化.html#'+(culture+1)
 $('cultureLink').textContent='文化旁读 · '+['唱名从哪来','脚步与舞曲','五声调式','多声部的对话','布鲁斯与爵士','声音剪辑','虚拟歌手','多轨录音'][culture]+' →'
 if([19,20].includes(id))panel.set('chord',id===20)
 else panel.setPair(teachingSound,[score(current.a),score(current.b)],descriptions[id-1].split('|'),clues[id-1])
 $('readPrev').textContent='← 上一课'
 $('readBridge').textContent=current.ask
 $('startEar').textContent=step===2?'回到实作 →':step===1?'继续理解题 →':'进入听辨 →'
 const next=onward(unit)
 $('nextClue').textContent=step===0?'选对后，用自己的话想想为什么。':step===1?'答完后，到实际的琴键或工程里试一次。':next?(next.project?groupFor(unit).proof:unit.label===next.label?'下一课 · '+next.title:unit.goal):'整理作品。'
 $('next').textContent=step===0?'说出原因 →':step===1?'动手试试 →':nextLabel(unit)+' →'
}

let revision=0,ack=0;
window.addEventListener('pagehide',()=>{if(revision>ack)navigator.sendBeacon(api,new Blob([JSON.stringify(db)],{type:'application/json'}))})
function save(){const rev=++revision;
 const body=JSON.stringify(db);$('save').textContent='保存中'
 queue=queue.then(async()=>{if(rev!==revision)return;if(!(await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body})).ok)throw Error()
 ack=rev;$('save').textContent=rev===revision?'已保存':'保存中'}).catch(e=>{console.error(e.message);$('save').textContent='保存失败，请重试'})
}
function menu(){
 const stage=groupFor(unit),rows=stage.items.map(t=>stateOf(t,routeDB,db))
 const count=rows.filter(x=>x.task).length
 $('summary').textContent='本节已实作 '+count+' / '+stage.items.length
 document.querySelector('progress').max=stage.items.length
 document.querySelector('progress').value=count
 $('partTitle').textContent=stage.name
 menuFor(unit,routeDB,db,$('chapters'))
 let area=document.querySelector('aside'),sel=area.querySelector('.sel')
 if(sel){area.scrollTop+=sel.getBoundingClientRect().top-area.getBoundingClientRect().top-area.clientHeight*.45}
}
function msg(text,ok=false){$('result').textContent=text;$('result').className='hint'+(ok?' ok':'')}
function stop(){
 session++;player.stopAll();document.querySelectorAll('#prelude .lit,#prelude .playing').forEach(n=>n.classList.remove('lit','playing'));active=-1;for(const k of ['a','b'])$(k).classList.remove('playing')
}
function example(j){const k=j===correct?0:1;return variation(current.id,attempt.variant,k,score(k?current.b:current.a),score)}
function followDemo(container,t){
 let active
 for(const note of container.querySelectorAll('.demoArea b')){
   const on=t>=+note.dataset.from&&t<+note.dataset.to
   if(on&&!note.classList.contains('lit'))active=note
   note.classList.toggle('lit',on)
 }
 if(active&&container.scrollWidth>container.clientWidth){
   const x=active.offsetLeft
   if(x<container.scrollLeft||x+active.offsetWidth>container.scrollLeft+container.clientWidth)container.scrollLeft=Math.max(0,x-12)
 }
}
function svg(j,detail){
 $('score').scrollLeft=0
 let {notes,opts}=example(j),end=opts.endBeat,width=690,h=178
 // Reserve a row for each sounding pitch. Bass and kick can share a MIDI number.
 const rowKey=n=>(n.track==='drum'?'drum':'note')+n.pitch
 const rows=[...new Set([...notes].sort((a,b)=>Number(a.track==='drum')-Number(b.track==='drum')||b.pitch-a.pitch).map(rowKey))]
 const rowH=Math.max(26,Math.min(45,130/rows.length))
 if(detail)h=Math.max(h,rows.length*rowH+44)
 const tick=650/end
 let html=''
 const legend={melody:'#1d7357',chord:'#784797',bass:'#92491e',drum:'#1f6085',vocal:'#923568'}
 for(let k=0;k<end;k++)html+='<path stroke="#b9d2c1" stroke-width="'+(k%4?1:2.8)+'" d="M'+(20+k*tick)+' 15v'+(h-48)+'"/><text x="'+(25+k*tick)+'" y="'+(h-10)+'" font-size="15" fill="#3b6052">'+(k%4+1)+'</text>'
 if(detail){
  for(const n of notes){
    const x=21+n.start*tick,y=12+(h-42-rows.length*rowH)/2+rows.indexOf(rowKey(n))*rowH+(rowH-22)/2
     const w=Math.max(6,n.dur*tick-4)
    const name=n.track==='drum'?({36:'咚',38:'啪',42:'沙'}[n.pitch]||'鼓'):n.lyrics||((current.id<=2)?midiToSolfege(n.pitch):midiToName(n.pitch,current.id===20))+(current.id===44?(n.track==='other'?' 右':opts.pan?' 左':' 中'):'')
     const fill=legend[n.track]||legend.melody
     const labelWidth=n.track==='drum'?22:Math.max(30,name.length*9+9)
     const short=w<labelWidth
     html+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="22" fill="'+fill+'" rx="4"><title>'+name+'</title></rect>'
     if(!short)html+='<text x="'+(x+5)+'" y="'+(y+16)+'" font-size="14" fill="white">'+name+'</text>'
     else if(n.track==='drum'||w+labelWidth+3<tick)html+='<text x="'+(x+w+3)+'" y="'+(y+16)+'" font-size="14" fill="#163e36">'+name+'</text>'
     if(n.track!=='drum'&&w>32)html+='<rect x="'+x+'" y="'+(y+20)+'" width="'+(w*n.vel)+'" height="3" fill="#f9bf62" rx="1"/>'
  }
 }else{
  html+='<text x="345" y="76" font-size="23" fill="#214939" text-anchor="middle">'+(current.id===1?'记住第 1 声，等第 4 声':'先听声音，再看音符图')+'</text><text x="345" y="108" font-size="16" fill="#42695c" text-anchor="middle">'+(current.id===1?'数字表示先后顺序，不表示音高':'下方数字是拍位，音符在看图跟练时显示')+'</text>'
 }
 $('score').innerHTML='<svg viewBox="0 0 '+width+' '+h+'" role="img" aria-label="拍线和音符示意">'+html+'</svg><div class="beat"></div>'
 if(detail&&current.id===13){
 let g='';for(let k=0;k<5;k++)g+='<path d="M40 '+(15+12*k)+'H640" stroke="#8aa899"/>'
 g+='<text x="48" y="66" font-size="54" font-family="Segoe UI Symbol, serif">𝄞</text>'
 notes.forEach((n,i)=>{let x=145+130*i,degree=[60,62,64,65,67].indexOf(n.pitch),y=75-degree*6
 g+=(degree===0?'<path d="M'+(x-17)+' 75h34" stroke="#294c40"/>':'')+'<ellipse cx="'+x+'" cy="'+y+'" rx="9" ry="6" fill="#195a49"/><path d="M'+(x+8)+' '+y+'v-35" stroke="#195a49" stroke-width="2"/><text x="'+x+'" y="105" text-anchor="middle" font-size="17">'+(degree+1)+' · '+midiToSolfege(n.pitch)+' · '+midiToName(n.pitch)+'</text>'})
 $('score').insertAdjacentHTML('beforeend','<svg viewBox="0 0 690 116" aria-label="高音谱表和简谱唱名对照">'+g+'</svg>')
 }
 const label={26:opts.timbre==='band'?'明亮的拨弦音':'柔和的钢琴音',43:opts.trackGain?.chord<1?'伴奏较轻':'伴奏较重',46:opts.reverb>0?'有反射尾音':'没有额外反射'}[current.id]
 $('caption').textContent=detail?('图 '+(j?'B':'A')+'　'+opts.bpm+' 拍/分 · '+(label|| (notes.some(n=>n.track==='vocal')?'元音录音示意，不含歌词演唱':'横向读时间，纵向看高低'))):'数字表示第几拍。听辨时先隐藏音高，点「看图跟练」可以看到音符。'
}
function updateStatus(){
 $('stageTitle').textContent=['1 / 3　练习'+current.topic,'2 / 3　说出原因','3 / 3　动手试试'][step]
 $('progressText').textContent=step===2?(attempt.independent?'独立答对':'已跟练'):(attempt.guided?'有提示 · 跟练':'独立尝试')
 $('a').textContent=(heard[0]?'✓ ':'▶ ')+'听 A'
 $('b').textContent=(heard[1]?'✓ ':'▶ ')+'听 B'
 const ready=heard.every(Boolean)||(shown&&attempt.seen?.every(Boolean))
 $('guessA').disabled=$('guessB').disabled=!ready||!!attempt.earDone
 $('diagram').hidden=!shown
 $('help').textContent=shown?'收起音符图':'看图跟练'
 const records=[...(row.history||[])]
 if(!attempt.finished)records.push(attempt)
 $('log').replaceChildren(...records.reverse().map(a=>{
 const el=document.createElement('p')
 const first=v=>v===undefined?'未答':v?'答对':'答错'
 el.textContent=new Date(a.start).toLocaleString('zh-CN')+'　'+(a.abandoned?'中途重练':a.independent?'独立通过':a.finished?'跟练完成':'进行中')+'　听辨首答'+first(a.firstEar)+' · 理解首答'+first(a.firstIdea)+' · 错误 '+a.miss+' 次 · 提示 '+a.hints+' 次'
 return el
 }))
 if(row.legacy){const note=document.createElement('p');note.textContent='旧版答题和笔记已保留。可以新做一次独立练习。';$('log').append(note)}
}
function heardOne(j){
 if(heard[j])return
 heard[j]=true;attempt.heard=[...heard];updateStatus();save()
 if(step===0&&!attempt.earDone)msg(heard.every(Boolean)?'两段都听完了。'+current.ask:'这一版听完了，再听 '+(j?'A':'B')+'。')
}
async function play(j,pair=false){
 stop();const ticket=session;active=display=j
 const {notes,opts}=example(j)
 svg(j,shown);$(j?'b':'a').classList.add('playing')
 if(shown)see(j)
 const looping=!pair&&$('loop').checked
 if(!+$('vol').value){msg('音量为零。调大后重新播放，或者使用看图跟练。');stop();return}
 try{
 await player.play(notes,{...opts,speed:$('slow').checked?.7:1,loop:looping},{
 onProgress:(t,meta)=>{
 if(ticket!==session)return
 const scoreBox=$('score'),bar=scoreBox.querySelector('.beat')
 if(bar){
   const end=Math.min(1,Math.max(0,t/opts.endBeat))*scoreBox.scrollWidth
   bar.style.width=end+'px'
   if(scoreBox.scrollWidth>scoreBox.clientWidth&&(end<scoreBox.scrollLeft||end>scoreBox.scrollLeft+scoreBox.clientWidth-16))scoreBox.scrollLeft=Math.max(0,end-32)
 }
 if(!attempt.finished&&+$('vol').value>0&&!document.hidden&&!meta.counting&&(meta.iteration>0||t>=opts.endBeat))heardOne(j)
 },
 onEnd:({reason})=>{if(ticket!==session||reason==='stopped')return
 $(j?'b':'a').classList.remove('playing')
 if(!attempt.finished&&+$('vol').value>0&&!document.hidden)heardOne(j)
 if(pair&&j===0)play(1,true)}
 })
 if(+$('vol').value===0)msg('音量为零。可以调大后重听，也可以选择看图跟练。')
 }catch{msg('音频没有启动。可点「看图跟练」，分别看 A 和 B 图。')}
}
function see(j){
 display=j;shown=true
 if(!attempt.finished){attempt.seen??=[false,false];if(!attempt.seen[j])assist(row,'看图');attempt.seen[j]=true;save()}
 svg(j,true);updateStatus()
 for(const k of [0,1])$('show'+(k?'B':'A')).classList.toggle('selected',k===j)
 if(!attempt.earDone)msg(attempt.seen?.every(Boolean)?'两图都看过了。'+current.ask:'再看另一张图，找出变化的位置。')
}
function focusExample(){
 stop();const j=correct
 assist(row,'分段示范');save();updateStatus()
 let {notes,opts}=example(j)
 const id=current.id
 let focus=notes,detail='逐个听，跟着高亮的音符走。',targetBpm=Math.min(78,opts.bpm)
 if([1,17,27].includes(id)){
 focus=[notes[id===17?3:0],notes.at(-1)].map((n,k)=>({...n,start:k,dur:1}))
 detail=id===17?'只听两句的结尾，第 4 声和第 8 声。第二句有没有回到 Do？':'只听开头和结尾。手在空中比一比两声有没有回到同一高度。'
 }else if([2,18,28,30,35,41,47].includes(id)){
 const from=[35,41].includes(id)?2:Math.max(0,Math.floor(opts.endBeat)-3)
 focus=notes.filter(n=>n.start>=from&&n.start<from+3).map(n=>({...n,start:n.start-from}))
 detail='从变化前一拍开始听，留意声音保持到什么时候。'
 }else if([20,21,22].includes(id)){
 focus=[...notes].sort((a,b)=>a.start-b.start||a.pitch-b.pitch).map((n,k)=>({...n,start:k,dur:.9,track:'melody'}))
 detail='把和弦拆开，从低到高各听一次。最下面的音是每组第一声。'
 }else if([12,38].includes(id)){
 focus=notes.filter(n=>n.pitch===42)
 detail='暂时拿掉其他鼓，只听细碎的踩镲。'
 }else if([24,39].includes(id)){
 focus=notes.filter(n=>n.track==='bass')
 detail='只听最下方的贝斯。它在什么时候重新响起？'
 }else if([7,25].includes(id)){targetBpm=opts.bpm;detail='照这个速度拍手，记住它的间距。'}
 const d={notes:focus,end:id===18?3:Math.max(...focus.map(n=>n.start+n.dur)),bpm:targetBpm}
 $('breakdown').hidden=false;$('explainFocus').textContent=detail
 demoView($('focusDiagram'),d,id)
 const ticket=session
 player.play(focus,{...opts,bpm:targetBpm,endBeat:d.end,loop:false},{
 onProgress:t=>{if(session===ticket)followDemo($('focusDiagram'),t)}
 }).catch(()=>msg('可以先看图，逐个读出音符的位置。'))
}
$('focusExample').onclick=focusExample
function renderStage(){
 $('breakdown').hidden=true;$('focusExample').hidden=step!==0; $('listen').hidden=step!==0;$('think').hidden=step!==1;$('apply').hidden=step!==2
 $('next').textContent=step===2?('下一课 →'):'下一步 →'
 $('next').disabled=step!==2
 if(step===0){
 svg(display,shown)
 if(attempt.earDone){$('next').disabled=false;msg('刚才你听出 '+(correct?'B':'A')+' 段'+current.match+'。下一步试着说出原因。',true)}
 else if(attempt.miss)msg('可以重听两版，或主动打开图示跟练。')
 else if(heard.every(Boolean))msg('已听完 A、B。'+current.ask)
 else msg('先听 A，再听 B。每段听到结尾，按钮会出现勾。'+current.cue)
 }
 if(step===1){
 $('question').textContent=current.question
 $('options').replaceChildren(...[0,1].map(j=>{
 const b=document.createElement('button');b.textContent=j===option?current.right:current.wrong
 b.onclick=()=>{
 record(row,'idea',j,j===option);document.dispatchEvent(new CustomEvent('sy-answer',{detail:j===option}))
 if(j!==option){save();menu();updateStatus();msg('这次没有选对。再对照题干，想想刚才听到的变化。');return}
 finish(row);step=2;renderStage();save();menu();$('result').scrollIntoView({block:'start'})
 };return b}))
 msg(attempt.firstIdea===false?'再试一次。先回想刚才听见的变化。':'刚才听到的区别是，'+(correct?'B':'A')+' 段'+current.match+'。想想这对你写歌有什么用。',true)}
 if(step===2){
 $('assignment').textContent=current.assignment.replace(/第 (2[5-9]|3[0-6]) 课/g,'第 $1 号操作卡').replace('在创作室试听两组和弦。把第二组切回原位，再切成第一转位。说出最低音发生了什么变化，点「检查本课任务」。','在下面切换原位与第一转位，再点「只比最低音」。说出哪个音移到了低处。')
 $('memo').value=row.memo||'';$('taskDone').checked=!!row.task
 const link=current.id===1?'从零开始.html#step5':current.link||(current.id>=25&&current.id<=36?'软件跟练.html#'+current.id+'-1':'')
 $('related').hidden=!link;$('related').href=link||'#';$('related').textContent=link.startsWith('软件')?'打开操作卡 →':'打开对应练习 →'
 $('create').href='创作室.html#'+current.id
 $('create').textContent='打开完整创作室 ↗'
 $('related').hidden=!link||current.id===1
 $('related').textContent=link.startsWith('软件')?'单独打开操作卡 ↗':'更多同类练习 ↗'
 if(!$('practice').hidden)mountTask(slot,current,row,save,$('vol'))
 $('reviewWhen').textContent=due(row)?'先动手，再试一次独立听辨。':row.due?'下次复习 '+new Date(row.due).toLocaleDateString('zh-CN'):''
 msg((attempt.independent?'独立答对了。':'这次完成了跟练。')+current.why,true)
 }
 updateStatus();orientation(current.id)
}
function guess(j){
 if($('guessA').disabled||step!==0||attempt.earDone)return
 stop();display=j;record(row,'ear',j,j===correct);document.dispatchEvent(new CustomEvent('sy-answer',{detail:j===correct}))
 if(j!==correct){
 msg('请重听 A、B 再判断。需要提示时可以打开看图跟练。')
 $('next').disabled=true
 }else{
 attempt.earDone=true
 msg('选对了。'+(j?'B':'A')+' 段'+current.match+'。接下来，用同一个方法想一道小题。',true);$('next').disabled=false
 }
 save();updateStatus();menu()
}
function preview(which){
 stop();const ticket=session,d=demoFor(current.id,which)
 const b=$(which?'preB':'preA')
 demoView($('prePicture'),d,current.id);b.classList.add('playing')
 player.play(d.notes,{bpm:d.bpm,endBeat:d.end,reverb:0,timbre:'piano',chordTimbre:'piano',speed:$('slow').checked?.7:1},{
 onProgress:t=>{if(session===ticket)followDemo($('prePicture'),t)},
 onEnd:()=>{if(session===ticket)b.classList.remove('playing')}
 }).catch(()=>msg('请检查输出设备，或先看图练习。'))
}
$('preA').onclick=()=>preview(0);$('preB').onclick=()=>preview(1)
function visit(id,force=false){
 clearTask()
 stop();if(!Number.isInteger(id)||id<1||id>48)id=1
 unit=byKey['L'+id];storeRoute(routeDB,unit.key);current=lessons[id-1];row=db.entries[id]??={};db.at=id
 history.replaceState(null,'','#'+id)
 attempt=force?repeat(row):row.attempt?.finished?row.attempt:start(row)
 correct=attempt.order;option=attempt.option;heard=[...attempt.heard];display=0
 $('tag').dataset.legacy=id;$('tag').dataset.next=nextLabel(unit);$('tag').textContent=heading(unit)
 $('contextBox').hidden=id>24;$('contextNote').textContent=stories[id-1]||''
 $('create').hidden=unit.unit==='1.1'
 $('title').textContent=current.title;$('intro').textContent=current.explain;$('task').textContent=current.ask
 $('estimate').textContent=id%6?'听一听 · 想一想 · 做一次':'单元作品'
 $('prev').disabled=!before(unit);$('extra').open=false;$('record').open=false;$('reason').textContent=clues[id-1]+' '+current.why;$('reply').textContent='';$('ask').value=''
 $('reference').hidden=id!==21
 const sample=demoFor(id,0)
 $('prelude').hidden=!sample;$('prePicture').replaceChildren()
 if(sample){$('preText').textContent=id===1?'示范只有三声。先点「回到原处」，听第一声和第三声同高；再听「停在高处」。下面的正式题每段有四声，要比较第 1 和第 4 声。':sample.text;$('preA').textContent='▶ '+sample.name;$('preB').textContent='▶ '+demoFor(id,1).name}
 shown=false;step=attempt.stage
 renderStage();orientation(id);reading(!force&&!attempt.read&&!attempt.finished);menu();save();scrollTo(0,0)
 document.dispatchEvent(new CustomEvent('lessonready',{detail:{item:unit,section:groupFor(unit).name}}))
}
$('guessA').onclick=()=>guess(0);$('guessB').onclick=()=>guess(1);$('a').onclick=()=>play(0);$('b').onclick=()=>play(1);$('stop').onclick=stop
$('reference').onclick=()=>{stop();player.playOne(65,{timbre:'piano',dur:1});msg('记住这一声 F。比较 A、B 里最低的音，哪一版从这里开始？')}
$('help').onclick=()=>{if(!shown)see(display);else{shown=false;svg(display,false);updateStatus()}}
$('showA').onclick=()=>{stop();see(0)};$('showB').onclick=()=>{stop();see(1)}
$('prev').onclick=()=>go(before(unit))
$('next').onclick=()=>{stop();if(step===2){go(onward(unit));return}
 if(step===0&&attempt.earDone){step=attempt.stage=1;renderStage();save();scrollTo(0,0)}}
$('vol').oninput=()=>{teachingSound.setVolume(+$('vol').value);player.setVolume(+$('vol').value);if(+$('vol').value===0){stop();panel.stop()}}
$('memo').oninput=()=>{row.memo=$('memo').value;save()}
$('taskDone').onchange=()=>{row.task=$('taskDone').checked;save();menu()}
$('compare').onclick=()=>play(0,true);$('again').onclick=$('redo').onclick=()=>visit(current.id,true)
$('extra').ontoggle=()=>{if($('extra').open&&!attempt.finished){assist(row,'讲解');save();updateStatus()}}
$('rev').onclick=()=>{const pending=Object.entries(db.entries).filter(([id,r])=>due(r)&&byKey['L'+id]?.unit===unit.unit).sort((a,b)=>(a[1].due||0)-(b[1].due||0))
 if(pending.length)visit(+pending[0][0],true);else msg('今天没有到期的题。点「我还没听懂」可以主动重练。')}
$('askButton').onclick=async()=>{if(!$('ask').value.trim()){ $('reply').textContent=current.why;return }
 const id=current.id;$('askButton').disabled=true
 try{const d=await(await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:$('ask').value,context:{title:current.title,task:current.exercise,passed:!!row.passed}})})).json()
 if(current.id===id)$('reply').textContent=d.answer||(d.error+' '+current.why)}catch{$('reply').textContent=current.why}finally{$('askButton').disabled=false}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();document.dispatchEvent(new Event('musicstop'))}})
window.addEventListener('hashchange',()=>{const n=Number(location.hash.slice(1));if(n&&n!==current?.id)visit(n)})
if(!location.hash)location.replace('学程.html#part1');else visit(+location.hash.slice(1)||1)
