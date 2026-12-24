import {pianoGroup,pianoKey} from './电脑琴键.js'
import {byKey as planByKey} from './课程导航.js'
import {ev,chordBlockEvents,backingEvents,midiToName,midiToSolfege,isWhiteKey,eventsEnd} from './engine/music.js'
import {createAudioEngine,renderWav} from './engine/audio.js'
import {writeSMF,parseSMF} from './engine/midi.js'
import {score,drums} from './谱例.js'
import {lessons} from './课程.js'
const $=k=>document.getElementById(k)
const player=createAudioEngine()
player.setVolume(.27)
const clone=structuredClone, api='/api/studio'
const db=await (await fetch(api)).json()
db.works??=[]
let target=null,guideStep=0,wrong=0;let song,at=0,history=[],future=[],pending=Promise.resolve(),rev=0,playing=false,token=0
const lesson=lessons[Number(location.hash.slice(1))-1]
const tracks={melody:'旋律',chord:'和弦',bass:'低音',drum:'鼓组'}
const drumKeys={36:'底鼓',38:'军鼓',42:'闭镲'}
const chords=['C','Dm','Em','F','G','Am','Bdim','Cm']
const bar=()=>({mel:[],drums:[],chord:'C',texture:'none',bass:'none',part:''})
function empty(name,bpm=84){return {name,bpm,tone:'piano',bars:[bar()],mix:Object.fromEntries(Object.keys(tracks).map(k=>[k,{mute:false,gain:1,pan:0}]))}}
function button(t,fn,cls=''){const b=document.createElement('button');b.textContent=t;b.className=cls;b.onclick=fn;return b}
let ack=0
window.addEventListener('pagehide',()=>{if(rev>ack)navigator.sendBeacon(api,new Blob([JSON.stringify(db)],{type:'application/json'}))})
function persist(){
 db.at=db.works.indexOf(song);db.bar=at
 const id=++rev;$('saved').textContent='保存中'
 pending=pending.then(async()=>{if(id!==rev)return
 const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(db)})
 if(!r.ok)throw Error()
 ack=id;if(id===rev)$('saved').textContent='已保存'
 }).catch(()=>$('saved').textContent='保存失败，请导出备份')
}
function open(work,newItem=false){
 target=null;guideStep=0;wrong=0;
 stop();if(newItem){work.edited=Date.now();db.works.push(work)}
 song=work;history=[];future=[];at=newItem?0:Math.min(db.bar||0,song.bars.length-1)
 if(song.bars.some(b=>b.mel.some(n=>!isWhiteKey(n.pitch))))$('black').checked=true
 $('choice').value=work.bars.some(b=>b.mel.length)?'melody':'all'
 $('message').textContent='';$('advice').textContent='';draw();persist()
}
function change(fn){stop();history.push({song:clone(song),at});if(history.length>60)history.shift();future=[];fn();song.edited=Date.now();draw();persist()}
function restore(from,to){
 if(!from.length)return;stop();to.push({song:clone(song),at})
 const prev=from.pop();db.works[db.works.indexOf(song)]=prev.song;song=prev.song;song.edited=Date.now();at=prev.at;draw();persist()
}
function selectBar(j){at=j;draw();persist()}
function loadLine(work,notes){
 const num=Math.max(1,Math.ceil(eventsEnd(notes)/4))
 if(num>96)throw Error('这段超过 96 小节。请先导出一段较短的单旋律。')
 work.bars=Array.from({length:num},bar)
 let changed=0
 for(const n of [...notes].sort((a,b)=>a.start-b.start||b.pitch-a.pitch)){
 const tick=Math.round(n.start*2),start=tick%8/2
 const target=work.bars[Math.floor(tick/8)]
 if(!target){changed++;continue}
 if(n.track==='drum'){
 if(drumKeys[n.pitch])target.drums.push(ev(n.pitch,start,.16,n.vel,'drum'));continue
 }
 if(n.pitch<24||n.pitch>96){changed++;continue}
 const dur=Math.min(4-start,Math.max(.5,Math.round(n.dur*2)/2))
 const prev=target.mel.at(-1)
 if(prev&&prev.start===start){changed++;continue}
 if(prev&&prev.start+prev.dur>start){prev.dur=start-prev.start;changed++}
 if(n.start!==tick/2||dur!==n.dur)changed++
 target.mel.push(ev(n.pitch,start,dur,n.vel,'melody',{lyrics:String(n.lyrics||'').slice(0,20)}))
 }
 return changed
}
function fromLesson(l){
 if(l.id===33){const w=empty('问与答 · 主旋律',80);loadLine(w,ref33.notes);return w}
 if(l.id===22){const w=empty('C 和弦 · 转位对照',84);Object.assign(w.bars[0],{texture:'block',contrast:true,inversion:1});return w}
 const {notes,opts}=score(l.id===35||l.id===34?'sing':l.a)
 const lead=notes.filter(n=>['melody','other','vocal','drum'].includes(n.track))
 const s=empty(l.title+' · 练习',opts.bpm)
 if(lead.length)loadLine(s,lead)
 if(l.id===34||l.id===35)for(const b of s.bars)for(const n of b.mel)n.lyrics=l.id===35?'そらいろ'[n.start]:''
 if(l.id===27)s.bpm=72
 if(l.id===6||l.id===12||l.id===27)while(s.bars.length<2)s.bars.push(bar())
 if(l.id===18||l.id===24||l.id===42||l.id===48)Object.assign(s,arrangement(l.id===42?16:l.id===48?28:8))
 if(l.id>=19&&l.id<=23){
 s.bars=(l.id===23?['C','F','G','C']:l.id===21?['F','G']:l.id===20?['C','Cm']:['C']).map(chord=>({...bar(),chord,texture:'block'}))
 }
 if(notes.some(n=>n.track==='bass'))s.bars.forEach(b=>b.bass='root')
 if(notes.some(n=>n.track==='chord')&&l.id>=25)s.bars.forEach(b=>b.texture=l.id===40?'arp':'block')
 return s
}
function arrangement(len){
 const w=empty(len===28?'第一首歌':len===16?'开灯':'窗边',96)
 w.bars=Array.from({length:len},(_,i)=>{
 const b=bar(),intro=len===28&&i<4,end=len===28&&i>=24,chorus=(len===28?i>=16&&!end:len===16&&i>=8)
 b.part=len===28?(intro?'前奏':i<12?'主歌':i<16?'过渡':chorus?'副歌':'尾奏'):len===16?(chorus?'副歌':'主歌'):''
 b.chord=i===len-1?'C':['C','G','Am','F'][i%4]
 b.texture=intro||chorus?'arp':'block';b.bass=intro||end?'none':'root'
 const pattern=['1235','532-','3563','4321'][i%4]
 b.mel=score(i===len-1?'321-':pattern).notes.map(n=>({...n,pitch:n.pitch+(chorus?12:0)}))
 if(i===len-1)b.mel.at(-1).dur=1
 if(!intro&&!end)b.drums=drums(chorus)
 return b})
 return w
}
function events(only=false){
 const notes=[]
 for(const [j,b] of (only?[song.bars[at]]:song.bars).entries()){
 const start=j*4
 notes.push(...[...b.mel,...b.drums].map(n=>({...n,start:n.start+start})))
 if(b.contrast){
 notes.push(...chordBlockEvents(b.chord,start,2,{octave:4,instrument:'piano'}),...chordBlockEvents(b.chord,start+2,2,{octave:4,inversion:b.inversion||0,instrument:'piano'}));continue
 }
 const backing=backingEvents({bars:1,startBeat:start,chords:[b.chord],octave:3,texture:b.texture,bassStyle:b.bass})
 notes.push(...backing.map(n=>({...n,track:n.track==='arp'?'chord':n.track})))
 }
 return notes
}
function options(only=false){
 const opts={bpm:song.bpm,timbre:song.tone,endBeat:only?4:song.bars.length*4,trackGain:{},pan:{},mute:[],reverb:.08}
 for(const [name,m] of Object.entries(song.mix)){opts.trackGain[name]=m.gain;opts.pan[name]=m.pan;if(m.mute)opts.mute.push(name)}
 return opts
}
document.addEventListener('musicstop',()=>{if(playing)stop()})
function stop(){
 ++token;playing=false;player.stopAll()
 $('cursor').style.width='0';document.querySelectorAll('.now').forEach(b=>b.classList.remove('now'))
 $('position').textContent='每小节四拍。每拍分成两个小格。'
}
async function play(only){
 stop();const id=token,notes=events(only),opts=options(only)
 if(!notes.some(n=>!opts.mute.includes(n.track))&&!$('click').checked){$('advice').textContent='还没有可听的音。点格子放一个音，或打开节拍器。';return}
 playing=true;$('advice').textContent=''
 try{
 await player.play(notes,{...opts,speed:$('slow').checked?.72:1,metronome:$('click').checked,countIn:$('count').checked?2:0,loop:$('loop').checked},{
 onEnd:()=>{if(id===token)stop()},onProgress:(beat,meta)=>{
 if(id!==token)return
 if(meta.counting){$('position').textContent='准备　'+meta.count;return}
 let t=Math.min(opts.endBeat-.001,Math.max(0,beat%opts.endBeat)),j=only?at:Math.floor(t/4)
 $('cursor').style.width=(t/opts.endBeat*100)+'%'
 $('position').textContent='第 '+(j+1)+' 小节 · 第 '+(Math.floor(t%4)+1)+' 拍'
 Array.from($('bars').children).forEach((b,k)=>b.classList.toggle('now',j===k))
 document.querySelectorAll('#roll [data-step]').forEach(b=>b.classList.toggle('now',j===at&&+b.dataset.step===Math.floor(t*2)%8))
 }})
 }catch(e){$('advice').textContent='无法播放。'+e.message;stop()}
}
function guideUI(){
 $('endguide').hidden=$('tutor').hidden=!target
 $('checkRecall').hidden=!song.recall
 if(song.recall){$('tutor').hidden=false;$('tutor').textContent='不看提示，写出刚才的四拍。完成后点「检查我的四拍」。'}
 if(song.recall)$('brief').textContent='独立试一遍。画完再听，想想结尾是否回到起点。'
 else $('brief').textContent=lesson?lesson.assignment:'点格子画音，再点一次擦除。横向读时间，越往上音越高。先让老师带你写一次，接着换到空白小节自己试。'
 for(const id of ['len','drop','clone','add','black','beat','clearDrums','up','down','octup','octdown'])if(target)$(id).disabled=true
 if(!target){for(const id of ['len','black','beat','clearDrums','up','down','octup','octdown'])$(id).disabled=false;return}
 guideStep=target.findIndex(n=>!song.bars[0].mel.some(m=>m.pitch===n.pitch&&m.start===n.start&&m.dur===n.dur))
 if(guideStep<0){
 $('tutor').textContent='写好了！按「听本小节」，试着边听边哼。点「结束引导」就能自由修改。'
 return
 }
 const n=target[guideStep],cell=document.querySelector('[data-pitch="'+n.pitch+'"][data-step="'+(n.start*2)+'"]')
 $('len').value=String(n.dur*2)
 $('tutor').textContent='第 '+(guideStep+1)+' / '+target.length+' 个音　找左边的 '+midiToSolfege(n.pitch)+'（'+midiToName(n.pitch)+'），再沿这行找到第 '+(n.start*2+1)+' 格。点金色方块就行。'
 if(cell){cell.classList.add('here');$('board').scrollLeft=Math.max(0,cell.offsetLeft-$('board').offsetLeft-$('board').clientWidth*.6)}
}
function startGuide(notes){
 const practice=empty('跟写 · '+(notes.length===4?'我的四拍':lesson?.title||'旋律'),72)
 open(practice,true);target=notes;wrong=0;$('black').checked=notes.some(n=>!isWhiteKey(n.pitch))
 draw();$('tutor').scrollIntoView({block:'center'})
}
$('guide').onclick=()=>startGuide(score('1231').notes)
$('endguide').onclick=()=>{target=null;draw();$('advice').textContent='现在可以自由修改。点击已有音会擦掉它，撤销可以恢复。'}
function put(p,k,drum){
 if(target){
 const n=target[guideStep]
 if(!n){$('tutor').textContent='这句已经写好。先点「结束引导」就可以自由改。';return}
 if(k!==n.start*2||p!==n.pitch){
 stop();wrong++
 if(!drum)player.playPreview([p,n.pitch],{step:.62,dur:.44,timbre:song.tone})
 $('tutor').textContent=drum?'这是鼓组。请看上方的音名。':p===n.pitch?'音高找对了！同一行往'+(k<n.start*2?'右':'左')+'找第 '+(n.start*2+1)+' 格。':('先听你选的音，再听目标。请往'+(p<n.pitch?'上':'下')+'找 '+midiToSolfege(n.pitch)+'，时间在第 '+(n.start*2+1)+' 格。')
 return
 }
 }

 let hit=false
 change(()=>{
 const b=song.bars[at],start=k/2,len=+$('len').value/2
 if(drum){let ix=b.drums.findIndex(n=>n.pitch===p&&n.start===start)
 if(ix>=0)b.drums.splice(ix,1);else if(len){b.drums.push(ev(p,start,.15,.72,'drum'));hit=true}return}
 const prev=b.mel.find(n=>n.start<=start&&n.start+n.dur>start)
 if(prev&&(prev.pitch===p||!len)){b.mel=b.mel.filter(n=>n!==prev);return}
 if(!len)return
 const dur=Math.min(len,4-start)
 b.mel=b.mel.filter(n=>n.start>=start+dur||n.start+n.dur<=start)
 b.mel.push(ev(p,start,dur,+$('vel').value/100,'melody',{lyrics:prev?.lyrics||''}))
 b.mel.sort((a,b)=>a.start-b.start);hit=true
 })
 if(hit)player.playOne(p,drum?{track:'drum',instrument:'drum'}:{timbre:song.tone,vel:+$('vel').value/100})
}
function roll(){
 const b=song.bars[at],el=$('roll');pianoGroup(el);el.replaceChildren();$('tags').replaceChildren()
 el.append(button('↓ 音高',()=>{},'key'))
 for(let j=0;j<8;j++)el.append(button(j%2?'和':String(j/2+1),()=>player.playOne(76,{dur:.15,timbre:'piano'}),'key'))
 el.revealPianoKey=key=>{
  const option=$('black')
  if(!b.contrast&&!option.checked&&!option.disabled&&'WETYU'.includes(key)){
   option.checked=true;roll()
  }
 }
 function row(p,isDrum=false){
 const name=isDrum?drumKeys[p]:(isWhiteKey(p)?midiToSolfege(p)+' ':'')+midiToName(p)
 const key=button(name,()=>player.playOne(p,isDrum?{instrument:'drum'}:{timbre:song.tone}),'key'+(!isDrum&&!isWhiteKey(p)?' dark':''))
 if(!isDrum)pianoKey(key,p)
 el.append(key)
 for(let k=0;k<8;k++){
 const n=(isDrum?b.drums:b.mel).find(n=>n.pitch===p&&n.start<=k/2&&n.start+n.dur>k/2)
 const label=n?(isDrum?'●':n.start===k/2?(n.lyrics||'●'):'━'):''
 const cell=button(label,()=>put(p,k,isDrum),'cell '+(n?isDrum?'hit':n.start===k/2?'note':'linked':k%2?'alt':''))
 cell.dataset.step=k;cell.dataset.pitch=p;cell.setAttribute('aria-label',name+' 第 '+(k+1)+' 格'+(n?' 已放音符':''))
 el.append(cell)
 }}
 if(b.contrast){
 const ns=events(true).filter(n=>n.track==='chord')
 for(let k=0;k<3;k++){
 el.append(button(['最低音','中间音','最高音'][k],()=>player.playPreview([ns[k].pitch,ns[k+3].pitch],{instrument:'piano'}),'key'))
 for(let j=0;j<8;j++){const p=ns[k+(j<4?0:3)].pitch;el.append(button(j%4===0?midiToName(p):'━',()=>player.playOne(p,{instrument:'piano'}),'note'))}
 }
 return
 }
 let ps=b.mel.map(n=>n.pitch)
 for(let p=Math.max(72,...ps);p>=Math.min(60,...ps);p--)if(isWhiteKey(p)||$('black').checked||ps.includes(p))row(p)
 for(const p of [42,38,36])row(p,true)
 $('tags').replaceChildren(...Array.from({length:8},(_,k)=>{
 const n=b.mel.find(n=>n.start===k/2),input=document.createElement('input')
 input.type='text';input.maxLength=20;input.disabled=!n;input.placeholder=n?midiToName(n.pitch):'—';input.value=n?.lyrics||'';input.setAttribute('aria-label','第 '+(k+1)+' 格歌词')
 input.onchange=()=>change(()=>n.lyrics=input.value);return input
 }))
}
function draw(){
 const b=song.bars[at]
 $('shelf').replaceChildren(...db.works.map((s,i)=>new Option((i+1)+' · '+s.name,i,false,s===song)))
 $('undo').disabled=!history.length;$('redo').disabled=!future.length;$('drop').disabled=song.bars.length===1
 $('clone').disabled=$('add').disabled=song.bars.length>=96
 $('evaluation').textContent=''
 $('labTask').hidden=!specs[id]||song.lesson!==id
 $('handoff').hidden=!([7,18,24,42,48].includes(id))||!!target||!!song.recall
 $('shapeLabel').hidden=!b.contrast;$('shape').value=String(b.inversion||0)
 for(const k of ['texture','bass','chord'])$(k).disabled=!!b.contrast
 $('shorten').hidden=!(song.lesson===35&&at===0&&b.mel[3]?.dur===1)
 $('name').value=song.name;$('bpm').value=song.bpm;$('tone').value=song.tone
 $('bars').replaceChildren(...song.bars.map((bar,i)=>button((bar.part?bar.part+' ':'')+(i+1)+' · '+(bar.texture!=='none'||bar.bass!=='none'?bar.chord:'旋律'),()=>selectBar(i),at===i?'sel':'')))
 const tab=$('bars').children[at];$('bars').scrollLeft=tab.offsetLeft-$('bars').children[0].offsetLeft-$('bars').clientWidth/2
 for(const id of ['chord','texture','bass'])$(id).value=b[id]
 roll();guideUI()
 $('mix').replaceChildren(...Object.entries(tracks).map(([key,t])=>{
 let row=document.createElement('div');row.className='row';const m=song.mix[key]
 for(const [label,k] of [[t,'mute'],['音量','gain'],['左右','pan']]){
 const l=document.createElement('label');l.textContent=label+' ';const x=document.createElement('input')
 if(k==='mute'){x.type='checkbox';x.checked=!m.mute}else{x.type='range';x.min=k==='gain'?0:-1;x.max=k==='gain'?1.4:1;x.step=.05;x.value=m[k]}
 x.onchange=()=>change(()=>m[k]=k==='mute'?!x.checked:+x.value)
 l.append(x);row.append(l)}
 row.append(button('只听这轨',()=>change(()=>{for(const k in tracks)song.mix[k].mute=k!==key})),button('全部恢复',()=>change(()=>Object.values(song.mix).forEach(a=>a.mute=false))))
 return row
 }))
 $('info').textContent=song.bars.length+' 小节 · '+events().length+' 个音 · 约 '+(song.bars.length*240/song.bpm).toFixed(1)+' 秒。试听慢放和预备拍不写入作品。'
}

$('chord').replaceChildren(...chords.map(c=>new Option(c,c)))
for(const id of ['chord','texture','bass'])$(id).onchange=()=>change(()=>{const b=song.bars[at];b[id]=$(id).value;if(id==='chord'&&b.texture==='none')b.texture='block'})
$('bpm').onchange=()=>change(()=>song.bpm=Math.min(200,Math.max(45,Math.round(+$('bpm').value||84))))
$('tone').onchange=()=>change(()=>song.tone=$('tone').value)
$('name').onchange=()=>change(()=>song.name=$('name').value.trim()||'未命名')
$('volume').oninput=()=>player.setVolume(+$('volume').value)
$('shelf').onchange=()=>{db.bar=0;open(db.works[+$('shelf').value])}
$('black').onchange=roll
$('new').onclick=()=>open(empty('新作品 '+(db.works.length+1)),true)
$('copy').onclick=()=>open({...clone(song),name:song.name+' · 副本'},true)
$('undo').onclick=()=>restore(history,future);$('redo').onclick=()=>restore(future,history)
$('beat').onclick=()=>change(()=>song.bars[at].drums=drums(true))
$('clearDrums').onclick=()=>change(()=>song.bars[at].drums=[])
$('clone').onclick=()=>change(()=>{song.bars.splice(at+1,0,clone(song.bars[at]));at++})
$('add').onclick=()=>change(()=>{song.bars.splice(at+1,0,bar());at++})
$('drop').onclick=()=>change(()=>{song.bars.splice(at,1);at=Math.min(at,song.bars.length-1)})
for(const [id,steps] of Object.entries({up:1,down:-1,octup:12,octdown:-12}))$(id).onclick=()=>{
 const notes=song.bars.flatMap(b=>b.mel)
 if(notes.some(n=>n.pitch+steps<24||n.pitch+steps>96)){$('advice').textContent='已到练习琴键范围边缘。';return}
 change(()=>notes.forEach(n=>n.pitch+=steps))
}
$('play').onclick=()=>play(false);$('one').onclick=()=>play(true);$('stop').onclick=stop
$('sample').onclick=()=>open(fromLesson(lessons[0]),true)
$('eight').onclick=()=>open(arrangement(8),true);$('final').onclick=()=>open(arrangement(28),true)
function base64(bytes){let str='';for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(str)}
$('export').onclick=async()=>{
 stop();const choice=$('choice').value,opts=options(),name=song.name
 $('export').disabled=true;$('message').textContent='正在导出…'
 try{
 let notes=events().filter(n=>choice==='melody'?n.track==='melody':choice==='backing'?n.track!=='melody':choice==='audio'?!opts.mute.includes(n.track):true)
 if(!notes.length&&choice!=='json')throw Error('所选声部是空的，请先加几个音或更换格式。')
 let bytes,ext
 if(choice==='json'){bytes=new TextEncoder().encode(JSON.stringify(song));ext='.json'}
 else if(['audio','backing'].includes(choice)){
 if(opts.endBeat*60/opts.bpm>405)throw Error('请先分段，单次 WAV 最长 405 秒。')
 if(choice==='backing')opts.mute=[]
 bytes=(await renderWav(notes,{...opts,sampleRate:32000,masterGain:.6})).bytes
 ext=choice==='audio'?' · 合奏.wav':' · 伴奏.wav'
 }else{bytes=writeSMF(notes,{...opts,title:name});ext=choice==='melody'?' · 主旋律.mid':' · 全部.mid'}
 const result=await(await fetch('/api/export',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name+ext,data:base64(bytes)})})).json()
 $('message').textContent=result.path?'已保存到 '+result.path:result.error
 }catch(e){$('message').textContent='导出提示　'+e.message}finally{$('export').disabled=false}
}
function validate(s){
 if(!s||!Array.isArray(s.bars)||!s.bars.length||s.bars.length>96||typeof s.name!=='string'||!Number.isFinite(s.bpm)||s.bpm<45||s.bpm>200||!['piano','pop','band','vocal'].includes(s.tone))throw Error('请使用本创作室保存的备份。')
 for(const b of s.bars){
 if(!Array.isArray(b.mel)||!Array.isArray(b.drums)||!chords.includes(b.chord)||!['none','arp','block','pad'].includes(b.texture)||!['none','root','fifth'].includes(b.bass)||b.mel.length>8||b.drums.length>24)throw Error('备份中的小节数据有误。')
 for(const n of [...b.mel,...b.drums])if(!Number.isInteger(n.pitch)||n.pitch<24||n.pitch>96||!Number.isInteger(n.start*2)||n.start<0||!Number.isFinite(n.dur)||n.dur<=0||n.start+n.dur>4||!Number.isFinite(n.vel))throw Error('备份中存在无法读取的音符。')
 }
 for(const k in tracks)if(!Number.isFinite(s.mix?.[k]?.gain)||!Number.isFinite(s.mix?.[k]?.pan))throw Error('备份缺少混音数据。')
 return s
}
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 let box=$('restore');box.replaceChildren()
 try{
 if(file.size>4000000)throw Error('请选择不超过 4 MB 的练习文件。')
 if(file.name.toLowerCase().endsWith('.json')){
 const s=validate(JSON.parse(await file.text()));s.name+=' · 恢复';s.lesson=null;open(s,true);box.textContent='已新建恢复版本。';return}
 const midi=parseSMF(await file.arrayBuffer())
 box.textContent='请选择要练习的轨道。原文件约 '+Math.round(midi.bpm)+' BPM。'
 for(const tr of midi.tracks.filter(t=>t.notes.length)){
 box.append(button(tr.name+' · '+tr.notes.length+' 个音',()=>{
 try{
 const s=empty(file.name.replace(/\.midi?$/i,''),Math.min(200,Math.max(45,Math.round(midi.bpm||90))))
 const changed=loadLine(s,tr.notes)
 open(s,true);box.textContent='已新建练习副本。对齐、缩短或略过 '+changed+' 处。只取单旋律或常用三种鼓声。'
 }catch(err){box.textContent=err.message}
 }))
 }
 }catch(err){box.textContent='无法导入。'+err.message}finally{e.target.value=''}
}
$('shape').onchange=()=>change(()=>song.bars[at].inversion=+$('shape').value)
$('shorten').onclick=()=>change(()=>song.bars[0].mel[3].dur=.5)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
const id=lesson?.id
const specs={
 22:'先听两个和弦。第二个和弦最低音是 Mi。试着切换到原位，再切回来，听出变化。图上第一行是最低音。',
 27:'第一小节已经写好。切换到第 2 小节，依次放 Mi、Re、Do。最后一个 Do 占两拍，记得把画笔改成两拍。',
 33:'素材来自跟练卡的《问与答》。从头数四小节，检查后导出单旋律 MIDI。回到软件跟练导入文件。',
 34:'展开「更多音高、移调与歌词」，按起音依次填 そ、ら、い、ろ。第 2 小节也试一次。',
 35:'听一遍连唱版。第 1 小节的最后一音占一整拍，试着把它缩短半拍，第 2 小节保持原位。'
}
function taskCheck(){
 const bars=song.bars,mel=bars.flatMap((b,j)=>b.mel.map(n=>({...n,start:n.start+4*j})))
 if(id===22){
 const ns=events().filter(e=>e.track==='chord')
 return [0,2].every((t,j)=>ns.filter(n=>n.start===t).map(n=>n.pitch).sort((a,b)=>a-b).join()===(j?'64,67,72':'60,64,67'))?'两个和弦的最低音从 Do 换到 Mi，根音仍是 C。':'把第二个和弦的最低音从 Do 换到 Mi。选择「第一转位」，再听一遍。'
 }
 if(id===27||id===33){
 const goal=id===27?score('1231321-').notes:ref33.notes
 if(id===33&&song.bpm!==80)return '速度需要和示范保持一致，设为每分钟 80 拍。'
 for(let j=0;j<goal.length;j++){
 const n=goal[j],m=mel[j],place='第 '+(Math.floor(n.start/4)+1)+' 小节第 '+(n.start%4+1)+' 拍'
 if(!m||m.start!==n.start)return place+'应该有一次起音。看看它是不是提前或推迟了。'
 if(n.pitch!==m.pitch)return place+'的音偏'+(m.pitch>n.pitch?'高，请往下找。':'低，请往上找。')
 if(n.dur!==m.dur)return place+'的音要持续 '+n.dur+' 拍。先点原音擦除，再选合适的画笔。'
 }
 if(mel.length!==goal.length||bars.length!==(id===27?2:4))return '音符已对上，再核对尾部有没有多余的小节或音符。'
 return id===27?'两小节七个音都对了，末音正好持续两拍。':'四小节、14 个音、80 BPM 都一致。请导出主旋律，自己在 VOCALOID 中检查起点。'
 }
 if(id===34){
 for(let j=0;j<8;j++)if(mel[j]?.lyrics!=='そらいろ'[j%4])return '请检查第 '+(j+1)+' 个音的歌词格。目标是「'+'そらいろ'[j%4]+'」。'
 return '八个起音都填好了字，接下来到歌手编辑器听咬字。'
 }
 if(id===35){
 if(mel[3]?.dur===1)return '第四音仍占一拍。试着把它的后半拍留空。'
 if(mel[4]?.start!==4)return '第二句提前或推迟了。只改上一句的末音。'
 const goal=score('breath').notes
 return mel.length===goal.length&&goal.every((n,i)=>n.start===mel[i].start&&n.pitch===mel[i].pitch&&n.dur===mel[i].dur)?'只缩短了第四音，下一句仍然准时进来。听听这半拍空白。':'对比原稿，除第四个音的长度外，其余音符保持原位。'
 }
}
const ref33=id===33?parseSMF(await (await fetch('./02 问与答·主旋律.mid')).arrayBuffer()):null
if(ref33)ref33.notes=ref33.events
function lessonCopy(){
 const w=fromLesson(lesson);w.lesson=id;w.edition=2
 return w
}
function configureLesson(){
 if(!lesson)return
 $('back').href='练习册.html#'+id
 if(id>=25&&id<=36){$('card').href='软件跟练.html#'+id+'-1';$('card').textContent='第 '+id+' 号操作卡'}
 if(specs[id]){
 $('labTask').hidden=false;$('directions').textContent=specs[id]
 $('verify').onclick=()=>$('evaluation').textContent=taskCheck()
 $('fresh').onclick=()=>open(lessonCopy(),true)
 $('source').onclick=()=>{
 stop()
 const src=id===33?{notes:ref33.notes,opts:{bpm:80}}:score(id===35?'sing':id===27?'1231321-':lesson.a)
 player.play(src.notes,src.opts)
 }
 }
 const prevId={7:6,18:6,24:18,42:24,48:42}[id]
 if(prevId){
 $('handoff').hidden=false;$('handTitle').textContent='沿用「'+planByKey['L'+prevId].title+'」的作品？'
 function refresh(){
 const choices=db.works.map((w,i)=>({w,i})).filter(({w})=>w.lesson!==id&&!w.recall).sort((a,b)=>Number(b.w.lesson===prevId)-Number(a.w.lesson===prevId)||(b.w.edited||0)-(a.w.edited||0)||b.i-a.i)
 $('previous').replaceChildren(...choices.map(({w,i})=>new Option((w.lesson===prevId?planByKey['L'+prevId].title+' · ':'')+w.name+'（作品 '+(i+1)+'）',i)))
 $('inherit').disabled=!choices.length
 if(!choices.length)$('previous').append(new Option('暂时没有上一稿'))
 }
 refresh()
 $('inherit').onclick=()=>{
 const w=clone(db.works[+$('previous').value]);if(!w)return
 w.lesson=id;w.edition=2;w.name=w.name.slice(0,30)+' · '+planByKey['L'+id].title+'副本';delete w.recall
 open(w,true);$('advice').textContent='副本已创建，原稿没有改变。'
 }
 $('useSample').onclick=()=>open(lessonCopy(),true)
 }
}
function beginRecall(){
 const w=empty('我的独立四拍',72);w.recall=true;w.origin=id;open(w,true)
 $('len').value='2';$('tutor').scrollIntoView({block:'center'})
}
$('recall').onclick=beginRecall
$('checkRecall').onclick=()=>{
 const ns=song.bars[0].mel
 const template=score('1231').notes
 const bad=template.findIndex((n,k)=>ns[k]?.pitch!==n.pitch||ns[k].start!==n.start||ns[k].dur!==1)
 if(bad<0&&ns.length===4){$('tutor').textContent='你独立写出了四拍。试着把最后一个音换掉，听听哪一版更像结束。';play(true);return}
 const m=ns[bad],n=template[bad]
 let hint=!n?'有多余的音。':!m||m.start!==n.start?'先找对时间。每两小格是一个脚步。':m.pitch!==n.pitch?'音偏'+(m.pitch>n.pitch?'高，往下试。':'低，往上试。'):'让这个音占一拍。'
 $('tutor').textContent='从第 '+(bad+1)+' 拍再试。'+hint+' 需要示范时可以点「带我写四拍」。'
 if(m&&n&&m.pitch!==n.pitch){stop();player.playPreview([m.pitch,n.pitch],{step:.68,timbre:song.tone})}
}
$('brief').textContent=lesson?lesson.assignment:'点格子画音，再点一次擦除。横向读时间，越往上音越高。先让老师带你写一次，接着换到空白小节自己试。'
configureLesson()
const phrase=lesson?fromLesson(lesson).bars[0].mel:[]
$('challenge').hidden=!phrase.length
$('challenge').onclick=()=>startGuide(phrase)
if(lesson){
 const active=db.works[db.at]
 const item=(active?.lesson===id||active?.recall&&active.origin===id?active:null)||db.works.filter(w=>w.lesson===id).reverse().sort((a,b)=>(b.edited||0)-(a.edited||0))[0]
 if(item&&(item.recall||!specs[id]||item.edition===2))open(item)
 else open(lessonCopy(),true)
}else if(db.works.length)open(db.works[db.at]||db.works[0]);else open(empty('第一次四拍'),true)

// 悬浮工具仅传入项目 ID，使用原有导入验证和新建副本流程。
const imported=new URLSearchParams(location.search).get('import')
if(imported&&/^[a-f0-9-]{36}$/.test(imported)){
 const wrapper=$('restore').closest('details')
 for(let el=wrapper;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true
 try{
 const meta=await (await fetch('/api/tool/project?id='+imported)).json()
 if(!['.mid','.midi','.json'].includes(meta.ext))throw Error('该项目不包含可编辑音符')
 const r=await fetch('/api/tool/file?id='+imported+'&part=original')
 if(!r.ok)throw Error('找不到素材文件')
 const f=new File([await r.blob()],'试作-'+meta.name.replace(/\.(json|mid|midi)$/i,'')+meta.ext)
 await $('file').onchange({target:{files:[f]}})
 if(meta.ext!=='.json')wrapper.scrollIntoView({block:'center'})
 historyReplace()
 }catch(e){$('restore').textContent=e.message}
}
function historyReplace(){window.history.replaceState(null,'',location.pathname+location.hash)}

