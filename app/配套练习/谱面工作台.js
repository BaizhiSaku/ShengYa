import {practice as sendToKeys} from './素材服务.js'
import {attachmentUI} from './模型附件.js'
import {pianoKey,pianoGroup} from './电脑琴键.js'
import {bindRecording,libraryLevel} from './曲库音量.js'
import {ev,midiToName,backingEvents,chordBlockEvents} from './engine/music.js'
import {createAudioEngine} from './engine/audio.js'
import {writeSMF} from './engine/midi.js'
import {byKey} from './课程导航.js'
const player=createAudioEngine(),clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
let media=null,loadABC,stopTimer
export function stopMusic(){clearInterval(stopTimer);player.stopAll();if(media){media.pause();media.removeAttribute('src');media.load();media=null}}
function abcLib(){
 if(!loadABC)loadABC=new Promise((resolve,reject)=>{
 const s=document.createElement('script');s.src='/lab/abcjs-basic-min.js'
 s.onload=()=>resolve(window.ABCJS);s.onerror=()=>{loadABC=null;reject(Error('谱面组件加载失败'))}
 document.head.append(s)
 });return loadABC
}
function abcPitch(p){
 const names=['C','^C','D','^D','E','F','^F','G','^G','A','^A','B']
 let n=names[p%12],oct=Math.floor(p/12)-5
 if(oct>=1)n=n.toLowerCase()+"'".repeat(oct-1)
 else n+=','.repeat(-oct)
 return n
}
export function scoreSource(notes,bpm,duration,drum){
 const perSec=bpm*4/60,count=Math.max(1,Math.round(duration*perSec)),grid=Array.from({length:count},()=>[])
 for(const [idx,[p,t,d]] of notes.entries()){
 const next=notes[idx+1]
 if(next&&next[1]>t+.07&&t+d>next[1]&&t+d-next[1]<.15){const before=notes[idx-1];if(!before||Math.abs(before[1]-t)>.065){const limit=Math.max(1,Math.round(next[1]*perSec));for(let j=clamp(Math.round(t*perSec),0,count-1);j<Math.min(limit,count);j++)grid[j].push([drum?71:p,j===clamp(Math.round(t*perSec),0,count-1)]);continue}}
 const start=clamp(Math.round(t*perSec),0,count-1),end=Math.min(count,Math.max(start+1,Math.round((t+d)*perSec)))
 for(let j=start;j<end;j++)grid[j].push([drum?71:p,j===start])
 }
 const bass=!drum&&notes.length&&notes.reduce((s,n)=>s+n[0],0)/notes.length<57
 let text='X:1\nM:4/4\nL:1/16\nK:C clef='+(bass?'bass':'treble')+'\n'
 let last=''
 for(let i=0;i<count;){
 const name=j=>[...new Set(grid[j].map(n=>n[0]))].sort((a,b)=>a-b).slice(-7).map(abcPitch)
 const ns=name(i)
 let token=ns.length>1?'['+ns.join('')+']':ns[0]||'z',j=i+1
 while(j<count&&j%16!==0&&!grid[j].some(n=>n[1])&&ns.join()===name(j).join())j++
 const len=j-i
 if(i%16===0)last=''
 const cancel=ns.length===1&&!ns[0].includes('^')&&last.includes('^'+ns[0])
 if(i%4===0)text+=' '
 text+=(cancel?'=':'')+token+(len===1?'':len)
 if(j<count&&ns.length&&ns.join()===name(j).join()&&grid[j].every(n=>!n[1]))text+='-'
 last+=token
 i=j
 if(i%16===0||i===count)text+=' |'
 if(i%32===0)text+='\n'
 }
 return text
}
function makeBackup(s){
 if(!s.bars||s.bars.length>96||!Number.isFinite(s.bpm))throw Error('无法读取作品备份')
 const group={},spb=60/s.bpm
 const add=(key,n,start)=>{if(Number.isFinite(n.pitch)&&Number.isFinite(n.start)&&Number.isFinite(n.dur))(group[key]??=[]).push([n.pitch,(start+n.start)*spb,n.dur*spb,Math.round(n.vel*127),start+n.start,n.dur])}
 s.bars.forEach((b,i)=>{
 const start=i*4
 for(const n of b.mel)add('旋律',n,start)
 for(const n of b.drums)add('鼓',n,start)
 const all=b.contrast?[...chordBlockEvents(b.chord,0,2),...chordBlockEvents(b.chord,2,2,{inversion:b.inversion})]:backingEvents({bars:1,chords:[b.chord],texture:b.texture,bassStyle:b.bass,octave:3})
 for(const n of all)add(n.track==='bass'?'贝斯':'和弦',n,start)
 })
 return {type:'backup',bpm:s.bpm,duration:s.bars.length*4*spb,meter:[4,4],tracks:Object.entries(group).map(([name,notes])=>({name,notes,drum:name==='鼓'}))}
}
// 主题切换时重画暂停中的工作台，不触发播放或保存。
const chartPaint=new WeakMap()
document.addEventListener('sy-redraw-charts',e=>{for(const canvas of e.detail?.querySelectorAll?.('canvas')||[])chartPaint.get(canvas)?.()},true)
new MutationObserver(()=>{
 const root=document.getElementById('sy-toolbox')?.shadowRoot
 for(const el of root?.querySelectorAll('canvas')||[])chartPaint.get(el)?.()
}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
function timeline(canvas,wave,start,end,t){
 chartPaint.set(canvas,()=>timeline(canvas,wave,start,end,t))
 const light=document.documentElement.dataset.theme==='light'
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 ctx.fillStyle=light?'#edf4ef':'#152943';ctx.fillRect(0,0,w,h)
 ctx.fillStyle=light?'#c4e0d9':'#304761';ctx.fillRect(w*start,0,w*(end-start),h)
 const max=Math.max(...wave,.001)
 for(let i=0;i<wave.length;i++){
 const a=h*.43*wave[i]/max
 ctx.fillStyle=i/wave.length<t?(light?'#a74a09':'#f8bf69'):(light?'#206557':'#9cdec8');ctx.fillRect(w*i/wave.length,h/2-a,Math.max(1,w/wave.length-.4),a*2+1)
 }
 ctx.fillStyle=light?'#162c40':'#fff';ctx.fillRect(clamp(w*t,0,w-3),0,3,h)
}
function roll(canvas,ns,span,t=-1){
 chartPaint.set(canvas,()=>roll(canvas,ns,span,t))
 const dark=document.documentElement.dataset.theme==='dark'
 const w=canvas.width,h=canvas.height,c=canvas.getContext('2d')
 c.fillStyle=dark?'#19283e':'#f3f6f1';c.fillRect(0,0,w,h)
 const pitches=ns.map(n=>n[0]),lo=Math.min(...pitches,60),hi=Math.max(...pitches,64),height=(h-38)/(hi-lo+1)
 c.font='19px sans-serif'
 for(let n=lo;n<=hi;n++){
 const y=12+(hi-n)*height
 if([1,3,6,8,10].includes(n%12)){c.fillStyle=dark?'#273d55':'#dee7e2';c.fillRect(67,y,w,height)}
 if(height>=20||n%12===0&&height>=2){c.fillStyle=dark?'#e1eef5':'#31504c';c.fillText(midiToName(n),5,y+Math.min(20,height))}
 }
 for(let s=0;s<span;s+=Math.max(1,Math.ceil(span/8))){
 const x=67+(w-67)*s/span;c.fillStyle=dark?'#4b6176':'#b3c9c3';c.fillRect(x,0,1,h-27);c.fillStyle=dark?'#d0ddeb':'#385552';c.fillText('+'+s+'s',x+3,h-5)}
 for(const [pitch,start,dur] of ns){
 c.fillStyle=t>=start&&t<start+dur?(dark?'#ffc36d':'#b5560b'):(dark?'#91dcc6':'#16755d')
 c.fillRect(67+(w-67)*start/span,12+(hi-pitch)*height,Math.max(3,(w-67)*dur/span-1),Math.max(3,height-2))
 }
 if(t>=0&&t<=span){c.fillStyle=dark?'#ffbf65':'#ad4b12';c.fillRect(67+(w-67)*t/span,0,3,h)}
}
function base64(bytes){let text='';for(let i=0;i<bytes.length;i+=16000)text+=String.fromCharCode(...bytes.subarray(i,i+16000));return btoa(text)}
export async function inspectMusic(p,item,ann,change,update,env,opts){
 const {api,el,btn,row,link,card,time,toast,show,valid,cleanup,field,pref,put}=env
 const addr=part=>'/api/tool/file?id='+item.id+'&part='+part
 const backup=item.ext==='.json',music=!backup&&!['.mid','.midi'].includes(item.ext)
 p.classList.add('workbench')
 const inProgress=x=>['running','queued'].includes(x.status)
 const state=card(p),current=el(state,'b',item.stage),progress=el(state,'progress'),actions=row(state)
 const redraw=x=>{current.textContent=x.stage+(x.total?' · '+x.done+' / '+x.total:'')
 progress.hidden=!inProgress(x);if(x.total){progress.max=x.total;progress.value=x.done}else progress.removeAttribute('value')}
 redraw(item)
 if(music&&item.result)btn(actions,'歌曲拆解',()=>{pause();window.open('/lab/三首歌.html?asset='+item.id,'_blank')})
 const restart=mode=>async b=>{b.disabled=true;try{await api('analyze',{id:item.id,mode});if(valid())show('项目',item.id)}finally{b.disabled=false}}
 if(inProgress(item)){
 btn(actions,'取消分析',async()=>{await api('cancel',{id:item.id});if(valid())show('项目',item.id)})
 el(state,'small','任务在本机后台运行，收起工具窗也会继续。')
 let busy=false
 const poll=setInterval(async()=>{if(!valid()||busy)return;busy=true;try{const x=await api('project?id='+item.id);if(!valid())return
 if(!inProgress(x)){clearInterval(poll);show('项目',item.id);return}redraw(x)}catch{current.textContent='暂时无法连接，正在重试。'}finally{busy=false}},1000)
 cleanup(()=>clearInterval(poll))
 }else if(!backup){
 if(item.status!=='ready')btn(actions,'重新尝试',restart(item.request||'info'))
 if(music&&item.result){
 if(item.mode!=='stems')btn(actions,'AI 分离四声部并扒谱',restart('stems'),'main')
 if(item.mode==='info')btn(actions,'只转参考谱',restart('pitch'))
 el(state,'small','本地模型估算人声、鼓、贝斯和其他伴奏。可能有串音、空声部或漏音，不能还原作者的原始工程。')
 }
 }
 if(item.kind==='trial'&&(!music||item.result&&item.mode!=='info')){
 if(!music)link(actions,'复制到创作室编辑','创作室.html?import='+item.id)
 else el(state,'small','选择声部后可导出参考 MIDI，在创作室中继续改写。')
 }
 if(!item.result&&!backup)return
 const data=backup?makeBackup(await api('file?id='+item.id+'&part=original')):await api('file?id='+item.id+'&part=result')
 if(!valid())return
 const tracks=data.tracks,tmax=data.duration
 let trackIndex=clamp(opts.track??ann.track??0,0,Math.max(0,tracks.length-1)),track=tracks[trackIndex]
 let bpm=ann.tempo||data.bpm||90,from=clamp(ann.from??0,0,Math.max(tmax-.2,0)),to=clamp(ann.to??Math.min(8,tmax),Math.min(tmax,from+.2),tmax),pos=clamp(opts.seek??ann.pos??from,0,tmax)
 let renderId=0,tempoOverride=!!ann.tempo
 const info=el(p,'div','','row')
 const labels=[music?'本机音频':backup?'声芽作品备份':'原始 MIDI',time(tmax),music?data.rate+' Hz · '+data.channels+' 声道':data.meter.join('/')+' 拍',data.bpm?(music?'估计 ':'')+data.bpm+' BPM':'速度待确认',music?(data.encoding||''):(tracks.length+' 个声部')]
 for(const t of labels)el(info,'span',t,'pill')
 if(data.tempoMap?.length>1||data.meterMap?.length>1)el(p,'small','此 MIDI 存在速度或拍号变化。回放按原时间；五线谱为所选速度下的节奏简图。')
 if(data.drumBpm&&Math.abs(data.drumBpm-(data.bpm||0))>2)el(p,'small','鼓声片段另估为 '+data.drumBpm+' BPM，与原曲估值不同。请用下方跟拍校准，仅凭数字不能确定拍速。','warn')
 const deck=card(p),heading=el(deck,'div','','between')
 el(heading,'h3',music?'原曲与估算声部':'选择一个声部')
 const clock=el(heading,'b',time(pos))
 const tabs=row(deck),wave=el(deck,'canvas','','wave')
 wave.width=1250;wave.height=172
 wave.setAttribute('aria-label','播放时间轴，可点选跳转')
 const audio=music?el(deck,'audio'):null
 if(audio){media=audio;audio.setAttribute('controlslist','nodownload');audio.controls=true;audio.preload='metadata';if(item.kind==='music'){cleanup(bindRecording(audio));libraryLevel(deck)}else audio.volume=.45}
 const seek=el(deck,'input');seek.type='range';seek.min=0;seek.max=tmax;seek.step=.01;seek.style.width='100%';seek.setAttribute('aria-label','播放位置')
 const transport=row(deck)
 const slow=el(transport,'select');slow.setAttribute('aria-label','回放速度')
 for(const n of [1,.75,.5])slow.add(new Option(n+' 倍速',n))
 slow.value=String(ann.speed||1)
 const controls=row(deck)
 const range=(txt,v)=>{const l=el(controls,'label',txt+' '),f=el(l,'input');f.type='number';f.step=.1;f.min=0;f.max=tmax;f.value=v.toFixed(2);return f}
 const A=range('起点 A',from),B=range('终点 B',to)
 const loopLabel=el(controls,'label'),loop=el(loopLabel,'input');loop.type='checkbox';loop.checked=!!ann.loop;loopLabel.append(' 循环')
 const marks=el(deck,'div')
 const sheet=card(p),summary=el(sheet,'h3'),desc=el(sheet,'small')
 const optsLine=row(sheet)
 const tempo=el(optsLine,'input');tempo.type='number';tempo.value=bpm;tempo.min=20;tempo.max=300;tempo.setAttribute('aria-label','参考速度')
 el(optsLine,'small','BPM')
 const canvas=el(sheet,'canvas','','roll');canvas.width=1050;canvas.height=300
 const audition=el(sheet,'div','','audition')
 el(audition,'small','音高对照 · 按电脑键或点琴键试听，不改谱')
 const bed=el(audition,'div','','referencePiano')
 pianoGroup(bed)
 const keyNames=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B','C']
 let white=0
 keyNames.forEach((name,i)=>{
  const black=name.includes('♯')
  const key=btn(bed,black?'':name,()=>{
   pause()
   player.setVolume(Number(document.getElementById('vol')?.value??pref('volume')??.28))
   player.playOne(60+i,{instrument:'piano',dur:.55})
  })
  pianoKey(key,60+i)
  key.setAttribute('aria-label',midiToName(60+i))
  key.className=black?'accidental':'natural'
  key.style.left=(white*12.5-(black?3.7:0))+'%'
  if(!black)white++
 })
 const sheetBox=el(sheet,'div','','sheet')
 const noteList=el(sheet,'details');el(noteList,'summary','逐音试听与修正 · 升降半音、略去误识别')
 el(noteList,'small','只修改本项目的参考谱与选段 MIDI，不改原音频。每次重新分析保留独立的修订记录。')
 const reset=btn(noteList,'恢复当前声部原谱',()=>{if(!confirm('恢复这一声部的所有原始音符？'))return;pause();delete ann.corrections[editKey()];rebuild();refresh();findPractice();remember()})
 const correction=el(noteList,'small')
 const noteRows=el(noteList,'div','','scroll')
 const suggestions=card(p);el(suggestions,'h3','这一段可以怎样练？')
 const level=el(suggestions,'select')
 ;['基础 · 听出一个变化','进阶 · 分层复刻','实践 · 独立改写'].forEach((n,i)=>level.add(new Option(n,i)))
 const route=await(await fetch('/api/curriculum')).json()
 level.value=String(ann.level??byKey[route.at]?.p??0)
 const recommendBox=el(suggestions,'div')
 const guide=el(suggestions,'div','','hint pre'),prompt=field(suggestions,'想追问什么？','请结合这段音乐，给我一项能做完并核对的练习。')
 env.bindVoice(prompt,true)
 const response=el(suggestions,'div',item.report||'','pre')
 // 听、看谱、练习各占一屏，用页签切换。只改显隐，播放、选段和保存沿用原逻辑。
 const views=[deck,sheet,suggestions],viewTabs=el(p,'div','','viewTabs');viewTabs.setAttribute('role','group');viewTabs.setAttribute('aria-label','工作台分页');deck.before(viewTabs)
 let view=clamp(opts.view??+(pref('workView')||0),0,2)
 const viewButtons=['1　听与选段','2　看谱与修正','3　练习与提问'].map((name,i)=>btn(viewTabs,name,()=>{view=i;put('workView',i);showView();if(i===1)refresh()}))
 function showView(){
 const now=view===1&&!track?0:view
 views.forEach((n,i)=>n.classList.toggle('offView',i!==now))
 viewButtons.forEach((b,i)=>{b.className=i===now?'chosen':'';b.setAttribute('aria-pressed',String(i===now))})
 viewButtons[1].disabled=!track
 }
 let context={},clip=[],allNotes=[],signal=[],clipEnd=to,selectedClip=false,token=0
 function setPosition(t){
 pos=clamp(t,0,tmax);clock.textContent=time(pos)+' / '+time(tmax);seek.value=pos
 timeline(wave,signal,from/tmax,to/tmax,pos/tmax)
 if(!sheet.hidden)roll(canvas,clip,clipEnd-from,pos-from)
 }
 function remember(){if(!valid())return;Object.assign(ann,{track:trackIndex,from,to,pos,speed:+slow.value,loop:loop.checked,level:+level.value});if(tempoOverride)ann.tempo=bpm;change()}
 function pause(){token++;player.stopAll();clearInterval(stopTimer);if(audio)audio.pause();selectedClip=false;remember()}
 function jump(t){pause();setPosition(t);if(audio&&audio.readyState)audio.currentTime=pos;remember()}
 function region(a,b){
 if(!Number.isFinite(a+b)||b<=a||a<0||a>=tmax){A.value=from;B.value=to;return toast('请让终点晚于起点，并在音乐范围内。')}
 pause();from=a;to=Math.min(b,tmax);A.value=from.toFixed(2);B.value=to.toFixed(2);jump(from);refresh();remember()
 }
 A.onchange=B.onchange=()=>region(+A.value,+B.value)
 seek.oninput=()=>jump(+seek.value)
 wave.onclick=e=>jump(tmax*e.offsetX/wave.clientWidth)
 canvas.onclick=e=>jump(from+clamp((e.offsetX/canvas.clientWidth*1050-67)/983,0,1)*(clipEnd-from))
 loop.onchange=remember
 slow.onchange=()=>{if(audio)audio.playbackRate=+slow.value;remember()}
 function editKey(){return (trackIndex===0&&item.originalKey||item.result||'backup')+'-'+trackIndex}
 function rebuild(){
 const edits=ann.corrections?.[editKey()]||{}
 allNotes=(track?.notes||[]).map((raw,i)=>{
 const n=raw.slice()
 n[0]=edits[i]??raw[0];n.uid=i
 return n
 }).filter(n=>n[0]!==-1)
 }
 function revise(uid,delta){
 pause()
 const edits=(ann.corrections??={})[editKey()]??={}
 const raw=track.notes[uid],prior=edits[uid]??raw[0]
 if(delta===null)delete edits[uid]
 else if(delta===0)edits[uid]=-1
 else edits[uid]=clamp(prior+delta,0,127)
 rebuild();refresh();findPractice();remember()
 if(delta&&delta!==0)player.playOne(edits[uid],{dur:.52,instrument:'piano'})
 }
 function select(i,initial=false){
 const wasRunning=!!audio&&!audio.paused
 if(!initial)pause()
 trackIndex=i;track=tracks[i];rebuild()
 for(const b of [playPart,playTrack]){b.disabled=!track||!!track.drum;b.title=track?.drum?"鼓点无法转换为钢琴音高，请选旋律声部":""}
 signal=track?.wave||data.wave||Array(1000).fill(0)
 if(!music){for(const n of allNotes){const j=Math.floor(n[1]/tmax*999),end=Math.min(999,Math.floor((n[1]+n[2])/tmax*999));for(let k=j;k<=end;k++)signal[k]=Math.max((n[3]/127)*(1-.6*(k-j)/(end-j+1)),signal[k])}}
 tabs.replaceChildren()
 if(!tracks.length)el(tabs,'small','原曲已能播放。点击上方分析按钮生成参考谱。')
 tracks.forEach((t,j)=>{
 const b=btn(tabs,'',()=>select(j),'track'+(i===j?' chosen':''))
 el(b,'b',music&&j===0?'原曲':t.name)
 el(b,'small',t.notes.length+(t.drum?' 次起音':' 个音')+(t.channel?' · CH '+t.channel:''))
 })
 if(audio){
 const previousPlaying=wasRunning
 audio.onloadedmetadata=()=>{if(!valid())return;audio.currentTime=pos;audio.playbackRate=+slow.value;if(previousPlaying){selectedClip=pos>=from&&pos<to;audio.play().catch(()=>{})}}
 audio.src=addr(track?.stem||'original')
 audio.onerror=()=>{if(valid())toast('该声部暂时无法播放，请检查项目文件。')}
 }
 setPosition(pos);refresh();findPractice();if(!initial||opts.track!=null)remember()
 }
 function toMusic(arr,begin,end){
 return arr.map(([pitch,t,d,v])=>ev(pitch,Math.max(t-begin,0)*bpm/60,Math.max(.04,Math.min(end,t+d)-Math.max(t,begin))*bpm/60,v/127,track?.drum?'drum':'melody'))
 }
 async function sound(begin,end,reference=false,all=false){
 pause();document.dispatchEvent(new Event('musicstop'))
 if(!reference&&audio){selectedClip=true;audio.currentTime=begin;audio.playbackRate=+slow.value;await audio.play();return}
 if(!track)return
 const tracksToPlay=all?tracks:[track],notes=[]
 for(const tr of tracksToPlay){
 const arr=tr.notes.filter(n=>n[1]+n[2]>begin&&n[1]<end)
 for(const n of toMusic(arr,begin,end))notes.push({...n,track:tr.drum?'drum':/低音|贝斯|bass/i.test(tr.name)?'bass':'melody'})
 }
 if(!notes.length)return toast('选段没有音符，请换一段。')
 if(notes.length>1800)return toast('这一段音符太多，请缩短选段再听。')
 const v=++token
 await player.play(notes,{bpm,timbre:'piano',endBeat:(end-begin)*bpm/60,speed:+slow.value,loop:loop.checked,reverb:0},{onProgress:t=>{if(v===token)setPosition(begin+t*60/bpm)},onEnd:()=>{if(v===token){setPosition(end);remember()}}})
 }
 if(audio){
 let lastUpdate=0
 audio.ontimeupdate=()=>{if(audio.readyState&&valid()&&!audio.paused){setPosition(audio.currentTime);if(performance.now()-lastUpdate>4500){lastUpdate=performance.now();remember()}}}
 audio.onplay=()=>{
 player.stopAll();clearInterval(stopTimer)
 stopTimer=setInterval(()=>{if(!valid()||audio.paused)return
 if((selectedClip||loop.checked)&&audio.currentTime>=to-.012){
 if(loop.checked)audio.currentTime=from
 else{pause();setPosition(to)}
 }},35)}
 audio.onended=()=>{if(loop.checked&&valid()){audio.currentTime=from;audio.play().catch(()=>{})}}
 audio.onpause=()=>{if(valid()&&audio.readyState){setPosition(audio.currentTime);remember()}}
 }
 btn(transport,'▶ 播放选段',()=>sound(from,to),'main');btn(transport,'停止',pause)
 if(!music)btn(transport,'合奏选段',()=>sound(from,to,false,true))
 btn(controls,'当前位置设 A',()=>region(pos,Math.max(to,Math.min(pos+8,tmax))))
 btn(controls,'当前位置设 B',()=>region(from,pos))
 btn(controls,'前一段',()=>region(Math.max(0,from-(to-from)),from||to))
 btn(controls,'后一段',()=>{if(to<tmax-.01)region(to,Math.min(tmax,to+(to-from)));else toast('已经到末尾')})
 btn(transport,'＋ 标记此刻',()=>{ann.marks??=[];ann.marks.push({at:pos,track:trackIndex,text:''});paintMarks();change()})
 btn(transport,'记时间点笔记',()=>{remember();show('笔记',null,{new:true,resource:item.id,title:item.name+' · '+time(pos),time:pos})})
 function paintMarks(){
 marks.replaceChildren()
 for(const [j,m] of (ann.marks||[]).entries()){
 const l=row(marks);btn(l,time(m.at),()=>{select(m.track);region(m.at,Math.min(tmax,m.at+8))})
 const text=el(l,'input','','grow');text.value=m.text;text.maxLength=200;text.placeholder='这里听到了什么？';text.oninput=()=>{m.text=text.value;change()}
 btn(l,'移除',()=>{ann.marks.splice(j,1);paintMarks();change()})
 }}
 paintMarks()

 function adjust(n){bpm=Math.round(clamp(n||90,20,300)*10)/10;tempoOverride=true;tempo.value=bpm;refresh();findPractice();remember()}
 tempo.onchange=()=>adjust(+tempo.value)
 let taps=[]
 btn(optsLine,'跟拍测速',b=>{const t=performance.now();if(t-taps.at(-1)>2200)taps=[];taps.push(t);taps=taps.slice(-12)
 if(taps.length<4){b.textContent='再拍 '+(4-taps.length)+' 下';return}
 const estimate=Math.round(60000*(taps.length-1)/(t-taps[0]));adjust(estimate);b.textContent='跟拍 '+bpm})
 btn(optsLine,'÷2',()=>adjust(bpm/2));btn(optsLine,'×2',()=>adjust(bpm*2))
 async function sendPractice(whole){
  if(!track||track.drum)return toast('请先选择有音高的声部。')
  pause()
  await sendToKeys(allNotes,bpm,whole?0:from,whole?tmax:to,item.name+' · '+track.name+(whole?' · 整轨':' · A–B'))
 }
 const playPart=btn(optsLine,'选段跟弹',()=>sendPractice(false),'main')
 const playTrack=btn(optsLine,'整轨跟弹',()=>sendPractice(true))

 btn(optsLine,'听谱上音符',()=>sound(from,clipEnd,true))
 btn(optsLine,'导出选段 MIDI',async()=>{
 if(!clip.length)return toast('没有可导出的音符。')
 const bytes=writeSMF(toMusic(clip,from,clipEnd),{bpm,title:'声芽参考选段'})
 const file=await(await fetch('/api/export',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:item.name.slice(0,48)+'-'+track.name.slice(0,20)+'-'+from.toFixed(1)+'.mid',data:base64(bytes)})})).json()
 toast(file.path||file.error)
 })
 const stemDownload=btn(optsLine,'导出当前声部 WAV',async()=>{const d=await api('export-stem',{id:item.id,stem:track.stem});toast('已保存到 '+d.path)})
 const aiPanel=attachmentUI(suggestions,prompt,env,{
  job:'practice',context:()=>context,
  clip:music?()=>({url:addr(track?.stem||'original'),label:track?.stem?track.name:'原曲',start:from,end:to,pause}):null,
  onAnswer:(panel,answer,snap)=>{
   const line=row(panel)
   btn(line,'存入本项目',async()=>{await update({report:'选段 '+snap.range+'\n'+answer});response.textContent=item.report;toast('分析建议已保存。')})
   btn(line,'摘录到笔记',()=>show('笔记',null,{new:true,resource:item.id,time:snap.start,title:'AI 练习建议',body:answer}))
  }
 })
 const stageButtons=row(suggestions)
 btn(stageButtons,'把本地建议存入笔记',()=>show('笔记',null,{new:true,title:item.name+' · 练习',body:guide.textContent,resource:item.id,time:from}))
 level.onchange=()=>{remember();recommend();findPractice()}
 function findPractice(){
 recommendBox.replaceChildren()
 if(!allNotes.length)return
 const target=[4,9,14][+level.value],span=Math.min(tmax,clamp(8*60/bpm,3,12))
 const candidates=[]
 let i=0
 for(let t=0;t<tmax;t+=span*.5){
 while(i<allNotes.length&&allNotes[i][1]<t)i++
 if(i>=allNotes.length)break
 const start=Math.max(0,allNotes[i][1]-.08),end=Math.min(tmax,start+span)
 let count=0,overlap=0,highest=-1,lowest=200,prev=-1
 for(let j=i;j<allNotes.length&&allNotes[j][1]<end;j++){
 const [pitch,sec,d]=allNotes[j];if(sec<prev-.06)overlap++;prev=Math.max(prev,sec+d);count++;highest=Math.max(highest,pitch);lowest=Math.min(lowest,pitch)
 }
 if(count>=2)candidates.push({start,end,count,score:Math.abs(count-target)+overlap*(+level.value===0?3:.3)+Math.max(0,highest-lowest-12)*.18+(end-start<span*.8?10:0)})
 }
 const used=[],found=candidates.sort((a,b)=>a.score-b.score)
 if(found.length)el(recommendBox,'small','按本声部起音密度、音域与重叠选段。点击切换并试听。')
 const buttons=row(recommendBox)
 for(const d of found){if(used.some(t=>Math.abs(t-d.start)<span))continue
 used.push(d.start);btn(buttons,time(d.start)+' · '+d.count+' 声',()=>{region(d.start,d.end);loop.checked=true;remember();return sound(from,to)})
 if(used.length===3)break}
 }
 function recommend(){
 const arr=allNotes.filter(n=>n[1]>=from&&n[1]<to)
 const poly=arr.some((n,i)=>i>0&&n[1]<arr[i-1][1]+arr[i-1][2]-.035)
 const first=arr.length&&!track?.drum?midiToName(arr[0][0]):null,last=arr.length&&!track?.drum?midiToName(arr.at(-1)[0]):null
 const range=from.toFixed(2)+'–'+to.toFixed(2)+' 秒',n=arr.length
 context={range,start:from,duration:+(to-from).toFixed(2),source:music?'本机模型估算':'文件音符',part:track?.stem||(track?.drum?'drums':'selected'),level:level.selectedOptions[0].textContent,tempo:tempoOverride||data.bpm?bpm:null,onsets:n,first,last,overlapping:poly,notes:arr.slice(0,26).map(e=>e.slice(0,3))}
 aiPanel.changed()
 const basis=(tempoOverride?'练习速度 '+bpm+' BPM。':data.bpm?(music?'估计 ':'原始起速 ')+data.bpm+' BPM。':'速度还不能确定。')
 const lead=range+' · '+(track?.name||'原曲')+'\n'+basis+' '
 if(!track){guide.textContent=lead+'先循环听一小段，跟着拍手。点上方「只转参考谱」或「AI 分离四声部并扒谱」后，再根据音符制定练习。';return}
 if(!n){guide.textContent=lead+'这里没有检测到新的起音，可能是休止、长音延续或信号太弱。把范围向前扩两秒，换一个声部核对。';return}
 const summary=(music?'本地估计 ':'文件记录 ')+n+' 个'+(track.drum?'击打点':'音符起点')+'。'+(poly?'有重叠音，首尾未必属于同一条旋律。':'')
 const steps=track.drum?['先听四拍，分开数低沉和清脆的两种击打。','选两小节，先复现最重的几下，再补轻声。','保持速度，把一个重音提前半拍。回到原版比较。']:[
 track.drum?'先数四拍。':poly?'放到 0.75 倍，只听开头。第一声候选为 '+first+'，接着找一条你能跟哼的线。不要把同时响的和弦音都当成主旋律。':'放到 0.75 倍，用舒服的音区跟哼。第一声参考 '+first+'，最后一声参考 '+last+'，先核对它们的高低关系。',
 '先听最低一层，再单听上方旋律。试着写出开头 '+Math.min(n,4)+' 个音，点「听谱上音符」核对，最后对照原曲的 '+last+'。',
 '隐藏参考谱，盲听三次。保留从 '+first+' 到 '+last+' 的轮廓，改一次重音或收尾，录成第二版再比较。']
 guide.textContent=lead+summary+'\n'+steps[+level.value]+(music?'\n以实际听感为准。拍速若差一倍，试试 ÷2 或 ×2。':'')
 }
 async function refresh(){
 const request=++renderId
 audition.hidden=!track||!!track.drum;sheet.hidden=!track;showView()
 clipEnd=Math.min(to,from+Math.min(24,60/bpm*16))
 clip=allNotes.filter(n=>n[1]<clipEnd&&n[1]+n[2]>from).map(n=>{const [p,t,d,v]=n;return [p,Math.max(0,t-from),Math.min(clipEnd,t+d)-Math.max(from,t),v,n.uid]})
 recommend()
 if(!track)return
 stemDownload.hidden=!track.stem
 summary.textContent=(music?'AI 参考谱':'文件音符')+' · '+track.name
 desc.textContent='图与 MIDI 导出范围 '+from.toFixed(2)+'–'+clipEnd.toFixed(2)+' 秒，共 '+clip.length+' 个音符。显示选段开头最多 16 拍，按 4/4 十六分网格近似排版。'+(track.drum?'鼓点只表示起音位置。':'五线谱省略细微时差、部分延音及密集和声，请结合卷帘核对。')
 noteRows.replaceChildren()
 const count=Object.keys(ann.corrections?.[editKey()]||{}).length
 reset.disabled=!count
 correction.textContent='这一声部已改 '+count+' 处。'+(clip.length>250?'列表显示前 250 个音。':'')
 for(const n of clip.slice(0,250)){
 const l=row(noteRows),uid=n[4]
 btn(l,(from+n[1]).toFixed(2)+'s · '+(track.drum?'击打':midiToName(n[0]))+' · '+n[2].toFixed(2)+'秒',()=>{jump(from+n[1]);player.playOne(n[0],{dur:Math.min(n[2],1.5),instrument:track.drum?'drum':'piano'})})
 if(!track.drum){btn(l,'− 半音',()=>revise(uid,-1));btn(l,'＋ 半音',()=>revise(uid,1))}
 btn(l,'略去',()=>revise(uid,0))
 if(track.notes[uid][0]!==n[0])btn(l,'还原',()=>revise(uid,null))
 }
  roll(canvas,clip,clipEnd-from,pos-from)
 sheetBox.replaceChildren()
 if(sheet.classList.contains('offView'))return
 if(!clip.length){sheetBox.textContent='此处没有音符。试试向后移一段，或切换其他声部。';return}
 try{
 const lib=await abcLib()
 if(!valid()||request!==renderId)return
 lib.renderAbc(sheetBox,scoreSource(clip,bpm,clipEnd-from,track.drum),{responsive:'resize',staffwidth:690,paddingtop:8,paddingbottom:8,add_classes:true})
 }catch{sheetBox.textContent='谱面生成失败。钢琴卷帘和音符表仍可用。'}
 }
 select(trackIndex,true)
 cleanup(()=>{if(audio&&audio.readyState&&!audio.paused){ann.pos=audio.currentTime;change()}token++;renderId++;if(audio){audio.onpause=audio.ontimeupdate=audio.onplay=audio.onended=audio.onloadedmetadata=audio.onerror=null}})
}

