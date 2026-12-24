import {pianoGroup,pianoKey} from './电脑琴键.js'
import {bindRecording,libraryLevel} from './曲库音量.js'
import {createAudioEngine,renderWav} from './engine/audio.js'
import {ev,sequence,midiToName,midiToSolfege,chordBlockEvents,chordArpEvents,eventsEnd} from './engine/music.js'
import {score,line} from './谱例.js'
import {writeSMF} from './engine/midi.js'

const audio=createAudioEngine()
const keys=[60,62,64,65,67,69,71,72]
const octave=n=>n===72?'高 Do':midiToSolfege(n)
const sourceIds=new Set([6,7,18,24,27,33,34,35,42,48])
const keyboardIds=new Set([1,3,4,5,13,14,15,16,17,32])
const beatIds=new Set([2,8,9,10,11,12,25,38,41])
const chordIds=new Set([19,20,21,22,23,40])
const dom=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n}
const add=(parent,el)=>{parent.append(el);return el}
const action=(p,text,fn,cls='')=>{const b=add(p,dom('button',cls,text));b.type='button';b.onclick=fn;return b}
let dispose=()=>{}
export function clearTask(){dispose();dispose=()=>{}}
export function mountTask(root,lesson,row,save,volume){
 clearTask()
 const id=lesson.id,life=new AbortController(),handles=[],state=row.workpad??={}
 let version=0,dead=false,native=null
 const box=add(root,dom('div','inline-task'));box.setAttribute('role','group');box.setAttribute('aria-label','第 '+id+' 课随堂练习')
 box.dataset.lesson=String(id)
 const head=add(box,dom('div','it-head'))
 const title=add(head,dom('h3','','随堂练习'))
 const hint=add(head,dom('small','','保存在本课'))
 const body=add(box,dom('div','it-body'))
 const result=add(box,dom('div','it-status'));result.setAttribute('role','status')
 const info=(t,w=false)=>{result.textContent=t;result.classList.toggle('warn',w)}
 const lineOf=(p=body)=>add(p,dom('div','it-controls'))
 const note=t=>add(body,dom('p','it-label',t))
 const remember=()=>{if(!dead)save()}
 const glow=(selector,fn)=>box.querySelectorAll(selector).forEach(n=>n.classList.toggle('sounding',fn(n)))
 function stop(){version++;audio.stopAll();glow('.sounding',()=>false);if(native)native.pause()}
 function start(){document.dispatchEvent(new Event('musicstop'));stop();audio.setVolume(+volume.value);return version}
 function sound(n){
 start()
 audio.playOne(n,{timbre:'piano',dur:.55}).catch(()=>info('请检查音频输出后再试。',true))
 glow('[data-key]',b=>+b.dataset.key===n);const v=version
 setTimeout(()=>{if(!dead&&v===version)glow('[data-key]',()=>false)},400)
 }
 async function play(notes,opts={},progress,after){
 if(!notes.length){info('先放一个音，再听自己的版本。',true);return}
 const v=start()
 if(+volume.value===0){info('当前音量为零。可以调高一点再听。',true);return}
 try{
 await audio.play(notes,{bpm:80,timbre:'piano',reverb:0,...opts},{
 onProgress:t=>{if(v!==version||t<0)return
 glow('[data-key]',b=>notes.some(n=>n.pitch===+b.dataset.key&&t>=n.start&&t<n.start+n.dur))
 if(progress)progress(t)
 },onEnd:()=>{if(version===v){glow('.sounding',()=>false);after?.()}}
 })
 }catch{info('声音暂时没能播放。请确认耳机或扬声器连接后再试。',true)}
 }
 function grid(size){const g=add(body,dom('div','it-grid'+(size>6?' long':'')));g.style.setProperty('--cols',size);return g}
 function sliders(){
 const wrap=add(body,dom('div','it-sliders'))
 return (text,min,max,value,fn,suffix='')=>{
 const label=add(wrap,dom('label','',text)),input=add(label,dom('input')),out=add(label,dom('output'))
 Object.assign(input,{type:'range',min,max,value});out.textContent=value+suffix
 input.oninput=()=>{stop();out.textContent=input.value+suffix;fn(+input.value)}
 return input}
 }
 function choices(labels,kind,initial,fn){
 const controls=lineOf(),buttons=[]
 state[kind]??=initial
 function mark(){buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state[kind])))}
 labels.forEach((label,i)=>buttons.push(action(controls,label,()=>{state[kind]=i;mark();remember();fn(i)})))
 mark();return controls
 }
 function keyboard(){
 const spec={
 1:[[60,62,64,60],'首尾音高','先弹 Do、Re、Mi、Do。每按一次填一格。'],
 3:[keys,'按顺序找白键','先从左边的 Do 弹到右边的高 Do。'],
 4:[[60,61,60,62],'一小步和两小步','先弹 C、C♯，再弹 C、D。C♯ 是 C 右边第一个黑键。'],
 5:[[60,72],'两个 Do','先点最左边的 C，再点最右边的 C。'],
 13:[[60,62,64,67],'把数字弹出来','按 1、2、3、5 填四个音。'],
 14:[keys,'唱完七级音','弹 Do、Re、Mi、Fa、Sol、La、Si、高 Do。'],
 15:[[60,67],'从 Do 跳到 Sol','先弹 Do，再直接弹 Sol。'],
 16:[[60,62,64,60,62,67],'把动机重复一次','前三格弹 Do、Re、Mi，后三格弹 Do、Re、Sol。'],
 17:[[60,64,67,62,60,64,67,60],'问与答','前四格弹 1、3、5、2，后四格弹 1、3、5、1。'],
 32:[[64,67,69,67],'模拟独唱旋律','弹 Mi、Sol、La、Sol。这里用单音示意音高。']
 }[id]
 const [target,name,guide]=spec
 title.textContent=name
 const a=state.notes??=Array(target.length).fill(null)
 state.cursor??=0
 const slots=grid(a.length),piano=add(body,dom('div','it-piano')),history=[]
 
 const toneLabel=n=>id===4?midiToName(n).replace(/\d$/,''):octave(n)
 const show=()=>{
 Array.from(slots.children).forEach((b,k)=>{
 b.replaceChildren(dom('small','','第 '+(k+1)+' 声'),dom('b','',a[k]===null?'·':toneLabel(a[k])))
 b.className=(k===state.cursor?'selected ':'')+(a[k]!==null?'filled ':'')+([1,13].includes(id)&&[0,3].includes(k)?'emph':'')
 b.setAttribute('aria-pressed',String(k===state.cursor))
 })
 for(const b of piano.children){
 const n=+b.dataset.key,j=keys.indexOf(n)
 b.textContent=state.hide?'':j<0?(id===4?midiToName(n).slice(0,-1):''):octave(n)
 if(j>=0&&!state.hide)b.append(dom('small','',id===13||id===17?String(j+1):midiToName(n).slice(0,-1)))
 }
 }
 const report=()=>{
 const k=a.findIndex((n,k)=>n!==target[k])
 if(k<0){state.got=true;info(({1:'第 1 和第 4 格都是 Do，首尾同高。现在点第 4 格，换成 Re，再听一遍。',3:'七个白键加高 Do 都对了。点「隐藏音名」，自己找 Re、Mi、Fa。',4:'C 到 C♯ 相差一个半音，C 到 D 相差两个半音。再找 E 和 F，它们中间没有黑键。',5:'两个 Do 相隔十二个半音。再试「整句升八度」。',13:'最后从 Mi 跳到 Sol。把第 4 格改成 Fa，听跳跃变成级进。',15:'你弹出了纯五度。听下面原曲前两声，它们的起点更高。',17:'第 4 声停在 Re，第 8 声落在 Do。比较两句的结尾。'})[id]||'这一句对了！回放时跟着唱一次，再关掉音名试试。');return}
 if(id===1&&a.every(n=>n!==null)&&a.slice(0,3).every((n,k)=>n===target[k])&&a[3]===62){info('最后一声 Re 比开头 Do 高一个白键。点「听原句」再听自己的版本，比较最后一拍。');return}
 if(id===13&&a.join()==='60,62,64,65'){info('第三声到第四声只走一个白键。现在四个音逐级上行。');return}
 if(a[k]===null){info('下一步填第 '+(k+1)+' 格。'+(state.hide?'试着凭记忆找音。':'找 '+toneLabel(target[k])+'。'));return}
 const dist=Math.abs(a[k]-target[k])
 info('第 '+(k+1)+' 格弹了 '+toneLabel(a[k])+'，往'+(a[k]>target[k]?'左':'右')+'找 '+toneLabel(target[k])+'。'+(id===4?'相隔 '+dist+' 个半音。':'只改这一格，其他格会保留。'),true)
 }
 function put(n){
 const j=state.cursor
 if(state.hide&&state.got&&id===3){
 const expected=[62,64,65];const index=state.hiddenStep||0
 sound(n);if(n===expected[index]){state.hiddenStep=(index+1)%3;info(index===2?'你自己找到了 Re、Mi、Fa！':'对了，接着弹 '+octave(expected[index+1])+'。')}else info('这次弹的是 '+octave(n)+'，再找 '+octave(expected[index])+'。',true)
 remember();return}
 history.push([a.slice(),j]);a[j]=n;sound(n)
 const k=a.findIndex((x,k)=>x!==target[k]);state.cursor=k<0?a.length-1:k
 show();report();remember()
 }
 target.forEach((_,k)=>action(slots,'',()=>{stop();state.cursor=k;show();if(a[k]!=null)sound(a[k]);info('已选第 '+(k+1)+' 格。按一个琴键替换它。');remember()}))
 ;[...keys,61,63,66,68,70].forEach(n=>{
 const j=keys.indexOf(n),black=j<0,x=black?keys.filter(k=>k<n).length:j
 const b=action(piano,'',()=>put(n),black?'black':'')
 pianoKey(b,n);b.dataset.key=n;b.style.left=(x*12.5-(black?3.7:0))+'%';b.style.width=black?'7.4%':'12.5%';b.setAttribute('aria-label',midiToName(n)+' '+octave(n))
 })
 pianoGroup(piano)
 note('点上方格子可单独替换。电脑键盘 A S D F G H J K 对应八个白键，W E T Y U 对应黑键。')
 const bar=lineOf()
 const listen=ns=>play(ns.flatMap((p,k)=>p==null?[]:[ev(p,k,1,.74,id===32?'vocal':'melody')]),{endBeat:ns.length,bpm:78},t=>Array.from(slots.children).forEach((b,k)=>b.classList.toggle('sounding',k===Math.floor(t))))
 action(bar,'▶ 听我的版本',()=>listen(a),'main')
 action(bar,'听原句',()=>listen(target))
 if(id===1)action(bar,'只听首尾',()=>{
 if(a[0]==null||a.at(-1)==null)return info('请先填第 1 格和第 4 格。')
 const same=a[0]===a.at(-1);info('先听第 1 声，再听第 4 声。'+(same?'两次按的是同一个键。':'第二次按的是另一个键。'))
 play(sequence([a[0],a.at(-1)]),{bpm:70},t=>Array.from(slots.children).forEach((b,k)=>b.classList.toggle('sounding',k===(t<1?0:3))))
 })
 if(id===5)action(bar,'整句升八度',()=>play(sequence([60,62,64,72,74,76])))
 action(bar,'撤销',()=>{stop();if(!history.length)return info('这次还没有可撤销的修改。');let [copy,j]=history.pop();a.splice(0,a.length,...copy);state.cursor=j;show();report();remember()})
 action(bar,'重新填',()=>{stop();history.push([a.slice(),state.cursor]);a.fill(null);state.cursor=0;state.hiddenStep=0;state.got=false;show();info(guide);remember()})
 const hide=action(bar,state.hide?'显示音名':'隐藏音名',()=>{state.hide=!state.hide;state.hiddenStep=0;hide.textContent=state.hide?'显示音名':'隐藏音名';show();info(state.hide&&id===3&&state.got?'不看标签，依次弹 Re、Mi、Fa。':guide);remember()})
 show();if(a.some(n=>n!==null))report();else info(guide)
 }

 function rhythm(){
 const drum=[12,38].includes(id),two=drum||[8,25,41].includes(id),beats=two?8:4
 state.bpm??=id===25?96:80
 const masks={8:'10000000',9:'10101010',10:'10101010'}
 const target={8:'10001000',9:'11111111',10:'10001010'}
 const preset=id===12?['0000000000000000','0000000000000000','0000000000000000']:['1000100010001000','0010001000100010','1010101010101010']
 const pattern=state.pattern??=(drum?preset:[masks[id]||'']).map(x=>Array.from(x,Number))
 const rowNames=drum?['底鼓 · 咚','军鼓 · 啪','闭镲 · 沙']:['拍位']
 title.textContent=drum?'两小节鼓格':id===25?'节拍器':'拍子与时值'
 
 function data(original=false){
 if(drum)return pattern.flatMap((row,j)=>row.flatMap((on,k)=>on?[ev([36,38,42][j],k/2,.14,[.92,.72,.5][j],'drum')]:[]))
 if(id===25||id===8)return Array.from({length:8},(_,i)=>{const loud=id===25?i%4===0:!!pattern[0][i];return ev(loud?79:72,i,.2,loud?.88:.35)})
 if(target[id])return (original?Array.from(masks[id],Number):pattern[0]).flatMap((on,k)=>on?[ev([60,60,62,62,64,64,60,60][k],k/2,id===9?.46:.95)]:[])
 return score(original?lesson.b:state.edit?lesson.a:lesson.b).notes
 }
 const playGrid=(original=false)=>{const ns=data(original);play(ns,{bpm:state.bpm,endBeat:beats,loop:!!state.loop},t=>{
 if(drum&&t>=0&&t<8&&Math.floor(t/4)!==drumPage&&innerWidth<1000)chooseBar(Math.floor(t/4))
 glow('[data-clock]',b=>+b.dataset.clock===Math.floor(t*(id===8?1:2)))
 glow('[data-pulse]',b=>+b.dataset.pulse===Math.floor(t))
 })}
 const track=grid(beats)
 for(let j=0;j<beats;j++){const b=action(track,String(j%4+1),()=>sound(j%4?72:79));b.dataset.pulse=j;b.setAttribute('aria-label','第 '+(j+1)+' 拍，试听') }
 const bpm=sliders()('每分钟拍数',50,144,state.bpm,v=>{state.bpm=v;info(id===25&&v===72?'现在是 72 BPM。按播放，试着按这个拍速均匀数完八拍。':'速度已改为 '+v+' BPM，点播放试听。');remember()},' BPM')
 function inspect(){
 if(drum){
 const desired=['1000100010001000','0010001000100010',id===12?'0000000011111111':'1010101011111111']
 for(let j=0;j<3;j++)for(let k=0;k<16;k++)if(pattern[j][k]!==+desired[j][k])return info('第 '+(k<8?1:2)+' 小节，'+rowNames[j]+'这一行第 '+(k%8+1)+' 格'+(pattern[j][k]?'先关掉。':'再点亮。')+'每两个小格合起来是一拍。',true)
 return info('两小节的底鼓和军鼓相同，差别只在闭镲。播放一遍，听第 5 拍开始的变化。')
 }
 const expected=target[id]
 if(!expected)return
 const k=pattern[0].findIndex((v,j)=>v!==+expected[j])
 if(k>=0)return info('再看第 '+(k+1)+' 格：'+(pattern[0][k]?'点一下把它关掉。':'点一下把它打开。'),true)
 info(({8:'重音在第 1 和第 5 下。四拍以后，从一重新数起。',9:'现在每拍两声，一共八声。速度没变，密度增加了。',10:'第二拍留空了。第三拍仍然在第 5 个半拍格开始。'})[id])
 }
 if(drum||target[id]){
 note(id===8?'点下方的格子选择重音，没选的格子仍会轻轻响。':'点亮的格子会发声。数字是正拍，「和」是两拍中间。')
 let drumPage=0
 const drumNav=drum?add(body,dom('div','barChoices')):null
 const draw=add(body,dom('div',drum?'drumBars':''))
 const chooseBar=part=>{
   drumPage=part
   Array.from(draw.children).forEach((el,i)=>el.classList.toggle('restBar',Math.floor(i/7)!==part))
   Array.from(drumNav.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===part)))
 }
 if(drum)for(let j=0;j<2;j++)action(drumNav,'第 '+(j+1)+' 小节',()=>chooseBar(j))
 function paint(){
 draw.replaceChildren()
 for(let part=0;part<(drum?2:1);part++){
 if(drum)add(draw,dom('b','','第 '+(part+1)+' 小节'))
 pattern.forEach((row,j)=>{
 if(drum)add(draw,dom('small','',rowNames[j]))
 const g=add(draw,dom('div','it-grid'));g.style.setProperty('--cols',8)
 for(let k=0;k<8;k++){
 const ix=k+part*8,txt=id===8?String(k+1):k%2===0?String(1+k/2):'和'
 const b=action(g,'',()=>{stop();row[ix]=1-row[ix];update();remember()
 audio.setVolume(+volume.value);if(row[ix])audio.playOne(drum?[36,38,42][j]:72,drum?{instrument:'drum'}:{dur:.24})
 info('已改第 '+(part+1)+' 小节的第 '+(k+1)+' 格。可以回放，或点「核对格子」。')})
 b.dataset.clock=ix;b.dataset.lane=j
 function update(){b.replaceChildren(dom('small','',txt),dom('span','',id===8?row[ix]?'重':'轻':row[ix]?'●':'·'));b.className=row[ix]?'filled':'';b.setAttribute('aria-pressed',String(!!row[ix]))}
 update()
 }
 })
 }
 }
 paint();if(drum)chooseBar(drumPage);const tools=lineOf()
 if(drum)action(tools,'先铺底鼓与军鼓',()=>{stop();pattern[0]=Array.from('1000100010001000',Number);pattern[1]=Array.from('0010001000100010',Number);paint();if(drum)chooseBar(drumPage);remember();info('现在只改闭镲这一行，比较前后两节。')})
 action(tools,'核对格子',inspect)
 action(tools,'恢复初始',()=>{stop();const initial=drum?preset:[masks[id]];initial.forEach((v,j)=>pattern[j]=Array.from(v,Number));paint();if(drum)chooseBar(drumPage);remember()})
 }else if(id!==25){
 const names={2:['四次按键','第三音按两拍'],11:['第三拍进入','提前半拍'],41:['直接进入','留半拍']}[id]
 const explain=()=>info(id===2?(state.edit?'第三拍按住，数完第四拍再松手。':'每次看到拍位亮起，都重新按一下。'):state.edit?lesson.match+'。':lesson.mismatch+'。')
 choices(names,'edit',0,()=>{explain();playGrid()})
 explain()
 }
 const controls=lineOf()
 action(controls,'▶ 播放',()=>playGrid(),'main')
 if(target[id]&&id!==8)action(controls,'听原版',()=>playGrid(true))
 if(id===25)for(const v of [72,120])action(controls,v+' BPM',()=>{bpm.value=v;bpm.oninput();playGrid()})
 action(controls,'停止',stop)
 const l=add(controls,dom('label')),loop=add(l,dom('input'));loop.type='checkbox';loop.checked=!!state.loop;loop.onchange=()=>{state.loop=loop.checked;remember();playGrid()};l.append(' 循环')
 if(!result.textContent)info(drum?'先搭好两节的咚和啪，再动最下面一行。':id===25?'先调到 72，数两遍一二三四。':lesson.cue)
 }
 function chords(){
 title.textContent='和弦实验'
 const chord=(name,inv=0)=>chordBlockEvents(name,0,3,{octave:4,inversion:inv,instrument:'piano'})
 const variants={
 19:['一起按下','依次按下'],20:['C 大三和弦','Cm 小三和弦'],21:['F · F A C','G · G B D','Am · A C E'],22:['原位 · C E G','第一转位 · E G C'],23:['最后回 C','最后换成 F'],40:['和弦同时响','分解和弦']
 }[id]
 function material(k){
 if(id===19)return k?sequence([60,64,67]):chord('C')
 if(id===20)return chord(k?'Cm':'C')
 if(id===21)return chord(['F','G','Am'][k])
 if(id===22)return chord('C',k)
 if(id===23)return ['C','F','G',k?'F':'C'].flatMap((c,i)=>chordBlockEvents(c,4*i,4,{instrument:'piano'}))
 return score(k?'arpBack':'solidBack').notes
 }
 const g=grid(id===23?4:3)
 function update(k,sing=true){
 let notes=material(k)
 g.replaceChildren()
 const group=id===23?['C','F','G',k?'F':'C']:id===40?[48,52,55]:notes.map(n=>n.pitch)
 group.forEach((n,i)=>{
 let b=action(g,'',()=>typeof n==='string'?play(chord(n)):sound(n))
 b.append(dom('small','',id===23?'第 '+(i+1)+' 小节':['低音','中间音','高音'][i]),dom('strong','',typeof n==='string'?n:midiToName(n,id===20)))
 if(typeof n==='number'){pianoGroup(g);pianoKey(b,n)}
 b.dataset.chord=i
 })
 info((id===22?k?'现在最下面是 E，组成和弦的还是 C、E、G。':'先记住最低音 C，再切到第一转位。':id===20?'只动中间音，对照 E 与 E♭。':id===21?'点上面任一格可以单独听这个音。':id===23?'前面三小节保持不变，比较第四小节。':id===40?'听低处的三个音如何给同一旋律伴奏。':'听这三个键是一起按下还是轮流按下。'))
 if(sing)play(notes,{bpm:100,chordTimbre:'piano'},t=>glow('[data-chord]',b=>id===23?Math.floor(t/4)===+b.dataset.chord:notes.some(e=>e.pitch===group[+b.dataset.chord]&&t>=e.start&&t<e.start+e.dur)))
 }
 choices(variants,'mode',0,k=>update(k))
 const controls=lineOf()
 action(controls,'▶ 听当前版本',()=>update(state.mode),'main')
 if(id===21)action(controls,'单听 F',()=>sound(65))
 if(id===22)action(controls,'只比最低音',()=>play(sequence([60,64])))
 if(id===20)action(controls,'只比中间音',()=>play(sequence([64,63])))
 action(controls,'停止',stop)
 update(state.mode,false)
 }

 function mixer(){
 const variants={
 26:['柔和钢琴','明亮音色'],28:['原来的力度','调后两声'],29:['合奏','静音旋律','只听贝斯'],30:['尾音完整','边界过早'],31:['旋律示意','加上伴奏'],36:['晚一拍','移到第一拍'],37:['原句','全部升两半音','只升最后一声'],39:['贝斯按四拍','拆成两次两拍'],43:['原版','调整伴奏'],44:['偏左','居中','偏右'],45:['原版','调两个弱音'],46:['干声','调整混响'],47:['边界过早','尾音完整']
 }[id]
 title.textContent=({26:'换音色',28:'钢琴力度',29:'轨道开关',30:'导出终点',31:'人声与伴奏',36:'音轨起点',37:'移调整句',39:'鼓和贝斯',43:'伴奏推子',44:'声像位置',45:'强弱差',46:'混响返回',47:'末音核对'})[id]
 let g=grid(id===39?4:id===37?3:4)
 const build=k=>{
 const base=score('1231')
 let picked={26:['soft','bright'],29:['full','minusLead','minusLead'],30:['tail','cut'],31:['sing','singFull'],36:['offset','together'],39:['bassLong','bassPulse'],43:['crowd','crowd'],45:['contrast','contrast'],46:['dry','room'],47:['cut','tail']}[id]
 const d=picked?score(picked[k]):base
 if(id===29&&k===2)d.notes=d.notes.filter(n=>n.track==='bass')
 if(id===37)d.notes=sequence([[60,62,64],[62,64,66],[60,62,66]][k])
 if(id===37)d.opts.endBeat=3
 if(id===28&&k)d.notes.forEach((n,i)=>{if(i>=2)n.vel=state['v'+i]/100})
 if(id===43&&k)d.opts.trackGain.chord=state.gain/100
 if(id===44)d.opts.pan={melody:[-.9,0,.9][k]}
 if(id===45&&k)d.notes.forEach((n,i)=>{if(i%2)n.vel=state.weak/100})
 if(id===46&&k)d.opts.reverb=state.room/100
 return d
 }
 function draw(k,listen=true){
 const {notes,opts}=build(k)
 const lead=notes.filter(n=>n.track==='melody'||n.track==='vocal')
 const list=({29:[['旋律','低音','鼓','合奏'],['静音','低音','鼓','伴奏'],['静音','低音','静音','独奏']][k],
 31:k?['示意音','低音','鼓','合奏']:['示意音','静音','静音','独唱'],
 36:k?['同时开始','第 2 拍','第 3 拍','第 4 拍']:['伴奏先响','旋律进入','第 3 拍','第 4 拍'],
 39:k?['低音起','保持','低音起','保持']:['低音起','保持','保持','保持'],
 44:Array(4).fill(['左','中','右'][k]),
 46:k?['声音','尾音','声音','尾音']:['声音','空','声音','空']
 })[id]||lead.map(n=>[28,45].includes(id)?Math.round(n.vel*100)+'%':id===30||id===47?+n.dur.toFixed(2)+' 拍':midiToName(n.pitch))
 g.replaceChildren(...list.map((text,j)=>{let a=dom('div','it-read');a.append(dom('small','',id===29||id===31?['主线','低音','鼓组','状态'][j]:[36,39,46].includes(id)?'第 '+(j+1)+' 拍':'第 '+(j+1)+' 声'),dom('strong','',text));a.dataset.part=j;return a}))
 const tips={28:'先点「原来的力度」，再拉动下面两条力度条，试听你的修改。',43:'把和弦推子调低，听主旋律是否更清楚。',44:'用耳机试左、中、右。三次使用同一条旋律。',45:'把较轻的第 2、4 声慢慢调高，直到和重音接近。',46:'先听干声，再调节混响量。每次松开滑块后点播放。'}
 info(tips[id]||lesson.cue)
 if(listen)play(notes,opts,t=>glow('[data-part]',b=>[29,31].includes(id)?+b.dataset.part===3||list[+b.dataset.part]!=='静音':(id===30||id===47?Math.min(3,Math.floor(t)):Math.floor(t))===+b.dataset.part))
 }
 const bar=choices(variants,'mode',0,k=>draw(k))
 const control=sliders()
 const adjust=(label,key,initial,max=100)=>{
 state[key]??=initial
 control(label,1,max,state[key],v=>{state[key]=v;state.mode=1;Array.from(bar.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===1)));draw(1,false);remember()},'%')
 }
 if(id===28){adjust('第 3 声','v2',50,80);adjust('第 4 声','v3',20,80)}
 if(id===43)adjust('伴奏增益','gain',55,160)
 if(id===45){
 adjust('第 2、4 声','weak',42,95)
 const compare=lineOf()
 for(const [name,fx] of [['原声',{}],['EQ · 提亮高频',{air:true}],['压缩 · 控制强弱',{compress:true}]]){
 action(compare,name,()=>{const clip=score('contrast');play(clip.notes,{...clip.opts,timbre:'band',fx});info(name+'。同一组音，注意音色明暗与音量变化。')})
 }
 }
 if(id===46)adjust('混响量','room',55)
 const ctrl=lineOf()
 action(ctrl,'▶ 播放当前版本',()=>draw(state.mode),'main');action(ctrl,'停止',stop)
 if(id===37)action(ctrl,'导出当前 MIDI',()=>exportFile(build(state.mode),'mid'))
 if([30,47].includes(id)){
 note('用缩短末音来模拟边界过早的听感。下方可导出当前示范并直接复听。')
 action(ctrl,'导出当前 WAV',()=>exportFile(build(state.mode),'wav'))
 }
 draw(state.mode,false)
 }
 let clipURL
 async function exportFile(d,ext){
 try{
 const bytes=ext==='mid'?writeSMF(d.notes,d.opts):(await renderWav(d.notes,{...d.opts,sampleRate:32000})).bytes
 let str='';for(let i=0;i<bytes.length;i+=12000)str+=String.fromCharCode(...bytes.subarray(i,i+12000))
 const answer=await(await fetch('/api/export',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'第'+id+'课练习.'+ext,data:btoa(str)})})).json()
 if(dead)return
 if(!answer.path)throw Error()
 info('已保存到 '+answer.path)
 if(ext==='wav'){
 if(!native)native=add(body,dom('audio'))
 if(clipURL)URL.revokeObjectURL(clipURL)
 clipURL=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}))
 native.src=clipURL;native.controls=true;native.volume=+volume.value;native.onplay=()=>audio.stopAll()
 }
 }catch{info('导出未完成，请检查本地服务和存储空间。',true)}
 }
 function frame(page,label,where){
 const f=add(where,dom('iframe'));f.title=label
 f.addEventListener('load',()=>{
 if(dead)return
 const d=f.contentDocument;if(!d)return
 const st=d.createElement('style');st.textContent='body{margin:0;overflow:hidden}body>header,main>header,main#studio>.hint,main#studio .studioNav,main#studio>.row:has(#guide),main#studio>.supplement:last-of-type,main#studio>div.between>h1,main#studio #labTask #directions,main#studio .routeBack,main#studio .stepMeter{display:none!important}main,main#studio{width:100%!important;max-width:100%!important;margin:0!important;padding:8px!important;min-height:0!important}#studio section,article{margin:8px 0!important;padding:12px!important}html[data-room="创作室"] #studio section:first-of-type>.between:first-child{margin-top:0!important}#studio section:first-of-type>.between{margin-top:0!important}#studio #shelf{max-width:230px}#studio #roll button{height:25px}#studio #board{max-height:360px;overflow:auto}#studio #board #roll{min-width:450px}#studio #bars{scrollbar-width:thin}#studio button{font-size:14px}#studio #tags input{font-size:13px}main a{overflow-wrap:anywhere}'
 if(id<=24)st.textContent+='#studio details:has(#mix),#studio details:has(#tags),#studio details:has(#export),#studio #tone,#studio #count,#studio .row:has(#guide){display:none!important}'
 d.head.append(st)
 for(const a of d.querySelectorAll('a'))a.target='_blank'
 const vol=d.getElementById('volume')
 if(vol){const sync=()=>{vol.value=volume.value;vol.dispatchEvent(new Event('input'))};sync();volume.addEventListener('input',sync,{signal:life.signal})}
 if(d.getElementById('studio')){
    const studio=d.getElementById('studio')
    const mode=d.createElement('button')
    mode.type='button'
    const syncLayout=expanded=>{
      studio.classList.toggle('lessonEdit',!expanded)
      mode.setAttribute('aria-expanded',String(expanded))
      mode.textContent=expanded?'收起更多编辑':'更多编辑与作品'
    }
    syncLayout(false)
    mode.onclick=()=>syncLayout(studio.classList.contains('lessonEdit'))
    studio.querySelector('#labTask .row').append(mode)
    if(d.getElementById('labTask').hidden)studio.querySelector('#play').parentElement.append(mode)
   }
   if(id===34){const detail=d.getElementById('tags')?.closest('details');if(detail)detail.open=true}
 if(id<=24){
 st.textContent+=' #studio .supplement:has(#export),#studio .supplement:has(#sample),#studio>section details:has(#mix),#studio #beat,#studio #clearDrums,#studio .editorLabel{display:none!important}'
 if(id!==24)st.textContent+=' #studio .row:has(#chord){display:none!important}'
 }
 const main=d.querySelector('main')
 if(main){const resize=()=>{if(!dead&&main.offsetHeight)f.style.height=Math.ceil(main.getBoundingClientRect().height+4)+'px'}
 const obs=new ResizeObserver(resize);obs.observe(main);handles.push(()=>obs.disconnect());resize()}
 },{signal:life.signal})
 f.src=page
 return f
 }
 function sample(){
 if(![15,17,38].includes(id))return
 const label={15:'《小星星》开头 · 对照第三声',17:'《问与答》旋律示范',38:'《霓虹路口》鼓组示范'}[id]
 note(label);native=add(body,dom('audio'));native.controls=true;native.preload='none';native.volume=+volume.value
 if(id===15){const release=bindRecording(native);life.signal.addEventListener('abort',release,{once:true});libraryLevel(body)}
 native.src=id===15?'09 小星星·听写.wav':id===17?'02 问与答·主旋律.wav':'06 霓虹路口·只听鼓.wav'
 native.onplay=()=>{audio.stopAll()}
 if(id===15)native.ontimeupdate=()=>{if(native.currentTime>=2.1)native.pause()}
 native.onerror=()=>info('本机示例音频暂时不可用。可继续用上方工具。',true)
 }
 function card(){
 const d=add(box,dom('details','lessonCard'));add(d,dom('summary','','对照真实软件 · '+(id<=30?'Cubase':'VOCALOID')+' 第 '+id+' 号操作卡'))
 d.ontoggle=()=>{if(d.open){document.dispatchEvent(new Event('musicstop'));if(!d.classList.contains('syFloating'))d.closest('.stage')?.scrollTo(0,0)}if(d.open&&!d.querySelector('iframe'))frame('软件跟练.html?inline=1#'+id+'-1','本课软件操作卡',d.querySelector('.syReadingText')||d)
 if(!d.open)d.querySelector('iframe')?.contentDocument?.querySelector('audio')?.pause()}
 }
 if(sourceIds.has(id)){
 title.textContent='本课作品 · 可直接编辑';hint.textContent=id<=24?'草稿自动保存':'草稿与创作室同步';result.hidden=true
 frame('创作室.html?inline=1#'+id,'本课创作室',body)
 }else if(keyboardIds.has(id))keyboard()
 else if(beatIds.has(id))rhythm()
 else if(chordIds.has(id))chords()
 else mixer()
 sample()
 if(id>=25&&id<=36)card()
 const pauseAll=()=>{stop();for(const f of box.querySelectorAll('iframe')){const d=f.contentDocument;d?.getElementById('stop')?.click();d?.querySelector('audio')?.pause()}}
 volume.addEventListener('input',()=>{audio.setVolume(+volume.value);if(native&&id!==15)native.volume=+volume.value},{signal:life.signal})
 document.addEventListener('musicstop',pauseAll,{signal:life.signal})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){pauseAll();return}

 },{signal:life.signal})
 dispose=()=>{dead=true;life.abort();pauseAll();for(const h of handles)h();if(clipURL)URL.revokeObjectURL(clipURL);box.remove()}
}



