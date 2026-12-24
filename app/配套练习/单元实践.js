import {pianoGroup,pianoKey} from './电脑琴键.js'
import {parts,units,groupFor,storeRoute,onward,before,nextLabel} from './课程导航.js'
import {bridge,halt} from './过渡练习.js'
import {ev,sequence} from './engine/music.js'
import {createAudioEngine} from './engine/audio.js'
import {writeSMF} from './engine/midi.js'
const audio=createAudioEngine()
const fieldNames=[
 ['拍号与起音','重复、变化与休止位置','隔天重唱的结果'],
 ['主奏与和声','鼓点和低音各怎样进入','第二版换掉了什么'],
 ['参考片段与起止时间','纯音乐工程名、速度和长度','导出后重听发现什么'],
 ['场景一和场景二','哼唱、歌词或自拟音节的选择','和弦与段落转折位置'],
 ['参考段落时间与层次','自己使用的音色和替代办法','复刻与原曲的三处差异'],
 ['主歌和副歌的音域','歌词重音与换气位置','人声、伴奏和混合版的检查结果'],
 ['听见的事实与具体时间','可能的做法和另一种解释','验证方法与仍无法确定的地方'],
 ['两个场景的画面与用途','两版共同保留的主题','至少两项改变及盲听结果'],
 ['主题与全曲结构','第一轮修订 · 改动和原因','第二轮修订 · 改动和验收结果','交付清单与重新导入结果']
]
const extended=['调式对照','歌词与节奏','发展动机','低音转位','分轨练习','字音和气口','配器取舍','歌声平衡','安排最高音','过渡与鼓花','副旋律','和声张力','自动化','副歌表现','段落剪辑','导出复核']
const el=(p,tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;p.append(n);return n}
function button(p,t,fn){const b=el(p,'button',t);b.type='button';b.onclick=fn;return b}
function link(p,t,url){const n=el(p,'a',t,'btn');n.href=url;return n}
function textField(p,label,object,key,save){
 const wrap=el(p,'label',label),f=el(wrap,'input');f.type='text';f.value=object[key]||'';f.maxLength=350
 f.oninput=()=>{object[key]=f.value;save()};return f
}
let release=()=>{}
export function unmount(){release();release=()=>{};audio.stopAll();halt()}
function motifTool(root,r,save){
 const draft=r.motif??=[60,62,64,60]
 const controls=el(root,'div','','row')
 let cursor=0
 const buttons=draft.map((v,i)=>button(controls,'',()=>{cursor=i;draw()}))
 function draw(){buttons.forEach((b,i)=>{b.textContent='第 '+(i+1)+' 拍 · '+['Do','Re','Mi','Fa','Sol','La','Si','高 Do'][[60,62,64,65,67,69,71,72].indexOf(draft[i])];b.setAttribute('aria-pressed',String(i===cursor))})}
 const piano=el(root,'div','','exerciseKeys')
 const start=()=>{document.dispatchEvent(new Event('musicstop'));audio.setVolume(+document.getElementById('vol').value)}
 pianoGroup(piano)
 ;[60,62,64,65,67,69,71,72].forEach((pitch,i)=>pianoKey(button(piano,['Do','Re','Mi','Fa','Sol','La','Si','高 Do'][i],()=>{start();draft[cursor]=pitch;cursor=(cursor+1)%4;draw();save();audio.playOne(pitch,{instrument:'piano'})}),pitch))
 const bar=el(root,'div','','row')
 button(bar,'听我的四音',()=>{start();audio.play(sequence(draft),{bpm:80,timbre:'piano'})})
 button(bar,'加入下方低音',()=>{start();audio.play([...sequence(draft),ev(48,0,4,.55,'bass')],{bpm:80,timbre:'piano'})})
 button(bar,'停止',()=>audio.stopAll())
 const message=el(root,'small')
 button(bar,'导出动机 MIDI',async()=>{
 try{const data=btoa(String.fromCharCode(...writeSMF(sequence(draft),{bpm:80})))
 const result=await(await fetch('/api/export',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'我的四音动机.mid',data})})).json()
 message.textContent=result.path||result.error}catch{message.textContent='请检查本地服务。'}
 })
 draw()
}
function referenceDeck(p,r,save,cleanups,second){
 const d=el(p,'div'),index=second?'B':'A'
 el(d,'b',second?'版本 B':'版本 A')
 const input=el(d,'input');input.type='file';input.accept='audio/*';input.setAttribute('aria-label','选择本机音频 '+index)
 const a=el(d,'audio');a.controls=true;a.volume=+.3;a.preload='metadata'
 let url
 const msg=el(d,'small','仅本机播放。只记文件名和标记，重开后需重新选择音频。')
 const field='clip'+index
 const log=el(d,'p','','small');if(r['bpm'+index])log.textContent='上次跟拍约 '+r['bpm'+index]+' BPM'
 if(r[field])msg.textContent='上次 · '+r[field]+'。请重新选择本机文件。'
 input.onchange=()=>{const file=input.files[0];if(!file)return
 if(r[field]&&r[field]!==file.name&&marks.length){r.archive??=[];r.archive.push({file:r[field],marks:marks.splice(0),bpm:r['bpm'+index]});render();log.textContent='旧标记已随原文件名保留。'}
 if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file);a.src=url;if(r[field]!==file.name){delete r['bpm'+index];taps=[];const prior=r.archive?.findLast(x=>x.file===file.name);if(prior){marks.splice(0,marks.length,...structuredClone(prior.marks));render();r['bpm'+index]=prior.bpm;log.textContent='已找回同名音频标记。'}}r[field]=file.name;msg.textContent='已选择 '+file.name;save()}
 a.onplay=()=>{document.dispatchEvent(new CustomEvent('musicstop',{detail:a}));for(const other of p.parentElement.querySelectorAll('audio'))if(other!==a)other.pause()}
 const controls=el(d,'div','','row')
 button(controls,'慢放 / 原速',()=>{a.playbackRate=a.playbackRate===1?.75:1;msg.textContent=a.playbackRate+' 倍速'})
 let taps=[]
 button(controls,'跟着拍一下',()=>{const t=performance.now();if(t-taps.at(-1)>2500)taps=[];taps.push(t);taps=taps.slice(-10)
 if(taps.length<4){msg.textContent='再跟拍 '+(4-taps.length)+' 次';return}
 const bpm=Math.round(60000*(taps.length-1)/(t-taps[0]))
 msg.textContent='估计 '+bpm+' BPM。再试一半或两倍，看哪种更符合重拍。';r['bpm'+index]=bpm;log.textContent='最近跟拍约 '+bpm+' BPM';save()})
 const marks=r['marks'+index]??=[],table=el(d,'div')
 function render(){table.replaceChildren();marks.forEach((m,i)=>{
 const l=el(table,'div','','cueRow');button(l,m.t.toFixed(1)+' s',()=>{if(a.src)a.currentTime=m.t})
 const f=el(l,'input');f.type='text';f.setAttribute('aria-label','时间点 '+(i+1));f.value=m.note;f.placeholder='听见了什么？';f.oninput=()=>{m.note=f.value;save()};button(l,'移除',()=>{marks.splice(i,1);render();save()})})}
 button(controls,'标记此刻',()=>{if(!a.src){msg.textContent='请先选一段本机音频。';return}marks.push({t:a.currentTime,note:''});render();save()})
 render();cleanups.push(()=>{a.pause();if(url)URL.revokeObjectURL(url)})
}
export function project(root,item,db){
 const unit=groupFor(item),index=units.indexOf(unit),r=db.entries[item.key]??={}
 r.firstVisit??=Date.now();r.actions??=[false,false,false];r.notes??={};r.checks??=[false,false,false]
 root.replaceChildren();root.dataset.unit=unit.id
 const cleanups=[]
 const help=el(root,'div','','between')
 link(help,'← '+unit.id+' 目录','学程.html#unit'+unit.id)
 const saved=el(help,'small')
 const save=()=>storeRoute(db,item.key,saved)
 const banner=el(root,'section','','banner')
 el(banner,'div',parts[item.p].name+'　/　'+unit.id,'eyebrow')
 el(banner,'h1',unit.name);el(banner,'p',unit.lead)
 const warm=el(root,'section','','missionBlock')
 bridge(warm,unit,r,save)
 const lab=el(root,'section','','missionBlock')
 el(lab,'h2',item.p===2?'对照试听与分析':'用同一条动机再试一次')
 if(item.p===2){
 const pool=el(lab,'div','','clipPool')
 referenceDeck(pool,r,save,cleanups,false);referenceDeck(pool,r,save,cleanups,true)
 }else{
 el(lab,'p','选一拍，再按琴键替换。这个草稿会留在本节。')
 if(!r.motif&&index>0&&db.entries[units[index-1].key]?.motif)r.motif=db.entries[units[index-1].key].motif.slice()
 motifTool(lab,r,save)
 }
 const act=el(root,'section','','missionBlock')
 el(act,'h2','本节作品');el(act,'p',unit.proof)
 unit.steps.forEach((step,j)=>{const l=el(act,'label'),b=el(l,'input');b.type='checkbox';b.checked=r.actions[j];l.append(' '+(j+1)+'. '+step);b.onchange=()=>{r.actions[j]=b.checked;save()}})
 const bar=el(act,'div','','row')
 link(bar,'回看相关课','练习册.html#'+unit.reference.slice(1))
 link(bar,'创作室','创作室.html')
 if(item.p>0)link(bar,'原曲短句复刻','复刻台.html')
 for(const k of unit.projects)link(bar,extended[k],'研习.html#'+(k<8?2:3)+'-'+(k%8+1))
 const tip=el(act,'details');el(tip,'summary','卡住了，先减小难度');el(tip,'p',unit.remedy)
 const proof=el(root,'section','','missionBlock')
 el(proof,'h2','我的记录与自评')
 textField(proof,'作品名或本机保存位置',r,'work',save)
 for(const [j,label] of fieldNames[index].entries())textField(proof,label,r.notes,j,save)
 const review=el(proof,'div')
 const update=()=>{r.task=Boolean(r.work?.trim())&&r.actions.every(Boolean)&&r.checks.every(Boolean)
 status.textContent=r.task?'本节作品已自评。记录不会变成自动评分。':'可以提前预习。填写作品名并逐项核对后，首页会标出作品已自评。';save()}
 ;['我能指出两个具体时间点或音乐证据','我已经离开示范独立试过一次','我已重听作品，并写下下一版要改的一处'].forEach((t,i)=>{
 const label=el(review,'label'),b=el(label,'input');b.type='checkbox';b.checked=r.checks[i];label.append(' '+t);b.onchange=()=>{r.checks[i]=b.checked;update()}
 })
 const status=el(proof,'p','','hint');proof.addEventListener('input',update);act.addEventListener('change',update)
 const end=el(root,'div','','navFoot')
 link(end,'← 上一课',before(item).url)
 el(end,'span',unit.bridge,'bridge')
 link(end,nextLabel(item)+' →',onward(item)?.url||'学程.html#end','btn go')
 update()
 const quiet=e=>{audio.stopAll();for(const a of root.querySelectorAll('audio'))if(a!==e.detail)a.pause()}

 document.addEventListener('musicstop',quiet)
 release=()=>{document.removeEventListener('musicstop',quiet);cleanups.forEach(fn=>fn());root.replaceChildren()}
}
