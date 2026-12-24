import {pianoGroup,pianoKey} from './电脑琴键.js'
import {ev,midiToName,midiToSolfege,isWhiteKey,chordBlockEvents} from './engine/music.js'
import {createAudioEngine,renderWav} from './engine/audio.js'
import {writeSMF} from './engine/midi.js'
const player=createAudioEngine()
const $=id=>document.getElementById(id)
export function el(p,tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;p.append(n);return n}
export function button(p,label,action,cls=''){const b=el(p,'button',label,cls);b.onclick=action;return b}
export function say(t,good=false){$('check').textContent=t;$('check').className='hint'+(good?' ok':'')}
let serial=0
document.addEventListener('musicstop',()=>{serial++;player.stopAll();document.querySelectorAll('#tools .sound').forEach(n=>n.classList.remove('sound'))})
$('vol').addEventListener('input',()=>player.setVolume(+$('vol').value))
export async function play(notes,opts={},tick=()=>{}){
 document.dispatchEvent(new Event('musicstop'));const token=serial
 if(!notes.length)return say('先放入一个音。')
 player.setVolume(+$('vol').value)
 try{await player.play(notes,{timbre:'piano',bpm:84,reverb:0,...opts},{onProgress:t=>{if(serial===token&&t>=0)tick(t)},onEnd:()=>{if(serial===token)tick(-1)}})}
 catch{say('无法启动声音。可以先看图，检查输出设备后再播放。')}
}
export function staff(ns,low){
 const degrees=[0,0,1,1,2,3,3,4,4,5,5,6]
 let svg='<svg role="img" aria-label="谱表位置与音名示意" viewBox="0 0 510 168">'
 for(let k=0;k<5;k++)svg+='<path d="M22 '+(42+14*k)+'H490" stroke="#5e756e"/>'
 svg+='<text x="28" y="'+(low?89:91)+'" font-family="Segoe UI Symbol,serif" font-size="68">'+(low?'𝄢':'𝄞')+'</text>'
 ns.forEach((e,i)=>{
 const x=109+i*360/Math.max(1,ns.length-1),p=e.pitch
 const pos=(Math.floor(p/12)-5)*7+degrees[p%12],y=(low?28:112)-pos*7
 for(let l=112;l<=y;l+=14)svg+='<path d="M'+(x-14)+' '+l+'h28" stroke="#153c38"/>'
 for(let l=28;l>=y;l-=14)svg+='<path d="M'+(x-14)+' '+l+'h28" stroke="#153c38"/>'
 svg+='<ellipse cx="'+x+'" cy="'+y+'" rx="9" ry="6" fill="#1f6955"/><path d="M'+(x+8)+' '+y+'v-25" stroke="#1f6955" stroke-width="2"/><text x="'+x+'" y="150" text-anchor="middle" font-size="16">'+midiToName(p)+'</text>'
 if(!isWhiteKey(p))svg+='<text x="'+(x-23)+'" y="'+(y+5)+'">♯</text>'
 })
 return svg+'</svg>'
}
export function kit(root,r,save){
 r.grid??=Array.from({length:3},()=>Array(8).fill(0))
 const lines=[]
 ;['底鼓','军鼓','踩镲'].forEach((title,j)=>{
 el(root,'b',title);const g=el(root,'div','','row beatTools');lines.push(g)
 r.grid[j].forEach((v,i)=>{
 const b=button(g,'',()=>{r.grid[j][i]=(r.grid[j][i]+1)%3;show();save();if(r.grid[j][i])play([ev([36,38,42][j],0,.15,r.grid[j][i]*.45,'drum')])})
 function show(){b.textContent=(i%2?'和':String(1+i/2))+' '+['·','轻','重'][r.grid[j][i]];b.className=r.grid[j][i]?'on':''}
 show()
 })
 })
 button(root,'听自己的鼓点',()=>play(r.grid.flatMap((a,j)=>a.flatMap((v,i)=>v?[ev([36,38,42][j],i/2,.16,.42*v,'drum')]:[])),{endBeat:4},t=>lines.forEach(g=>[...g.children].forEach((b,i)=>b.classList.toggle('sound',i===Math.floor(t*2))))),'go')
}
export function keyboard(root,r,save,key,sample){
 const long=key==='T48',count=long?32:8
 r.keys??=Array(count).fill(null)
 let at=Math.max(0,r.keys.indexOf(null))
 el(root,'p',long?'每行两小节，共八小节。每格一拍，先选位置再按琴键。延长表示保持上一个声音。':'点琴键依次填格，选某格可以单独改音。每格暂按一拍试听。','muted')
 const cells=[],buttons=[]
 for(let j=0;j<count/8;j++){
 const line=el(root,'div','','exerciseKeys')
 for(let k=0;k<8;k++){let i=j*8+k;cells.push(button(line,'',()=>{at=i;show()}))}
 }
 const low=Math.min(...sample.notes.map(n=>n.pitch),60)<60?48:60
 const keys=el(root,'div','','exerciseKeys');pianoGroup(keys)
 for(let p=low;p<=(low===48?72:76);p++){
 const b=button(keys,midiToName(p)+'\n'+midiToSolfege(p),()=>{put(p);play([ev(p,0,.7)])},isWhiteKey(p)?'':'dark');pianoKey(b,p);buttons.push([b,p])
 }
 function show(){cells.forEach((b,i)=>{const p=r.keys[i];b.textContent='第'+(i+1)+'拍\n'+(p===null?'·':p===0?'休':p===-1?'延长':midiToName(p));b.className=i===at?'picked':''})}
 function put(v){
 if(v===-1&&!(r.keys[at-1]>0||r.keys[at-1]===-1))return say('先放一个音，再延长。')
 r.keys[at]=v
 if(!v)for(let j=at+1;r.keys[j]===-1;j++)r.keys[j]=null
 if(v!==null&&at<count-1)at++;show();save()
 }
 function music(){const out=[];r.keys.forEach((p,i)=>{if(p>0)out.push(ev(p,i));else if(p===-1&&out.length)out.at(-1).dur++});return out}
 const ctrl=el(root,'div','','row')
 button(ctrl,'听我的旋律',()=>play(music(),{endBeat:r.keys.reduce((v,p,j)=>p===null?v:j+1,0)},t=>{
 cells.forEach((b,j)=>b.classList.toggle('sound',j===Math.floor(t)));buttons.forEach(([b,p])=>b.classList.toggle('sound',r.keys[Math.floor(t)]===p))
 }),'go')
 button(ctrl,'延长一拍',()=>put(-1));button(ctrl,'休止一拍',()=>put(0));button(ctrl,'擦掉这格',()=>put(null))
 button(ctrl,'检查写法',()=>{
 const ns=music();if(!ns.length)return say('请先弹一个琴键。')
 if(long){let i=r.keys.indexOf(null);return say(i>=0?'第 '+(i+1)+' 拍还没决定。若想留空，点休止一拍。':'八小节已填满。'+(r.keys.includes(0)?'已有休止。':'可以试试留一拍。')+'记下动机在哪两处出现，隔天重唱。',i<0)}
 const a=ns.map(n=>n.pitch),b=sample.notes.map(n=>n.pitch)
 const goals={T14:[67,65,67,69],T15:[60],T16:[65,66,65],T19:[65,67,66,67],T22:[67,69,68,69],T24:[60,62,64,67,62,64,66,69],T26:[60,64,60,63],T27:[60,65,60,67]}
 if(key==='T20'){
 const outside=a.filter(n=>![0,2,4,7,9].includes(n%12))
 if(a.length!==4)return say('先写四个音，再试着替换一个。')
 if(!outside.length)return say('四个音都在五声音阶内。现在换入一个 F，再听一次。',true)
 return say(outside.length===1&&outside[0]%12===5?'已换入 F。比较它和前后音的距离。':'先从 C、D、E、G、A 里挑音，再换一格为 F。',outside.length===1&&outside[0]%12===5)
 }
 if(goals[key]||key==='T18'){
 if(goals[key])b.splice(0,b.length,...goals[key])
 
 const j=b.findIndex((n,i)=>n!==a[i]);return say(j<0&&a.length===b.length?'音高顺序正确。回放一次，试着不看提示哼出来。':j<0?'末尾有多余的音。':'检查第 '+(j+1)+' 声。'+(a[j]?(a[j]>b[j]?'向低处找。':'向高处找。'):'还没写到这里。'),j<0&&a.length===b.length)
 }
 const distances=a.slice(1).map((p,j)=>p-a[j]);say('你写了 '+a.length+' 声。'+(distances.length?'相邻距离（半音）为 '+distances.join('、')+'。正数向上，负数向下。':'再放一声就能测量距离。'),true)
 })
 if(long)button(ctrl,'保存我的旋律',()=>exportClip(music(),84,'八小节单旋律'))
 show()
}
async function exportClip(notes,bpm,title,wav=false){
 if(!notes.length)return say('先完成一个音。')
 try{
 const bytes=wav?(await renderWav(notes,{bpm,sampleRate:32000,masterGain:.56})).bytes:writeSMF(notes,{bpm,title})
 let text='';for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384))
 const out=await(await fetch('/api/export',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:title+(wav?'.wav':'.mid'),data:btoa(text)})})).json()
 say(out.path?'已保存到 '+out.path:out.error,!!out.path)
 }catch{say('文件没有保存，请检查本机服务。')}
}
export function commonProject(root,r,save,id){
 const bars=id==='P11'?8:4
 el(root,'p','统一素材 · 每分钟 100 拍，4/4 拍。每四小节依次是 C、G、Am、F。','muted')
 r.changes??=[false,false,false]
 ;['最后一小节和弦缩至两拍','去掉末节第三拍底鼓','贝斯减约 3 dB（音频示意）'].forEach((t,i)=>{
 const label=el(root,'label','','case'),box=el(label,'input');box.type='checkbox';box.checked=r.changes[i]
 label.append(t);box.onchange=()=>{r.changes[i]=box.checked;save();say(r.changes.every(Boolean)?'三项都已设置。对照试听，再到真实软件里复现。':'先只改一个地方，再对照听两版。')}
 })
 function notes(edit){
 const [short,cut,bass]=edit?r.changes:[false,false,false],out=[]
 for(let j=0;j<bars;j++){
 const last=j===bars-1,t=j*4
 out.push(...chordBlockEvents(['C','G','Am','F'][j%4],t,short&&last?2:4,{instrument:'keys',vel:.38}))
 for(let k=0;k<8;k++)out.push(ev([36,43,45,41][j%4],t+k/2,.46,.6*(bass?.708:1),'bass'))
 for(let k=0;k<4;k++){
 if(!(last&&cut&&k===2))out.push(ev(k%2?38:36,t+k,.15,.64,'drum'))
 out.push(ev(42,t+k,.12,.4,'drum'))
 }}
 return out
 }
 const ctrl=el(root,'div','','row')
 for(const [label,edit] of [['听原版',false],['听修改版',true]])button(ctrl,label,()=>play(notes(edit),{bpm:100,endBeat:bars*4}),'go')
 button(ctrl,'只听末节',()=>play(notes(true).filter(n=>n.start>=(bars-1)*4).map(n=>({...n,start:n.start-(bars-1)*4})),{bpm:100,endBeat:4}))
 button(ctrl,'导出原稿 MIDI',()=>exportClip(notes(false),100,bars+'小节原稿'))
 button(ctrl,'导出修改版 WAV',()=>exportClip(notes(true),100,bars+'小节修改版',true))
 el(root,'small','原稿 MIDI 保存演奏指令。修改版 WAV 是本地合成示意。真实工程的音色、推子和交付格式请在目标软件中核对。')
}

