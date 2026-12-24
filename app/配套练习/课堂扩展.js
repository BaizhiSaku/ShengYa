import {assignTones} from './示范声部.js'
import {prepareTone,sampleSource} from './engine/samples.js'
import {pianoGroup,pianoKey} from './电脑琴键.js'
import {bindRecording,libraryLevel} from './曲库音量.js'
import {decode} from './课堂音色.js'
// 只处理新版课堂。所有练习保存到本课记录，不向第三方发送作品或试听音频。
import {ev,NOTE_NAMES} from './engine/music.js'
import {writeSMF} from './engine/midi.js'
import {renderWav} from './engine/audio.js'
const newNode=(p,t,text,cls='')=>{const n=document.createElement(t);n.className=cls;n.textContent=text;p.append(n);return n}
const para=(p,s)=>newNode(p,'p',s,'body')
const row=p=>newNode(p,'div','','row')
const btn=(p,t,action)=>{const b=newNode(p,'button',t);b.type='button';b.onclick=action;return b}
const fold=(p,t,open=false)=>{const a=newNode(p,'details','');a.open=open;newNode(a,'summary',t);return a}
const noteName=n => ({1:'C♯',3:'E♭',8:'A♭',10:'B♭'}[n%12]||NOTE_NAMES[n%12])+(Math.floor(n/12)-1)
function state(b,v){b.classList.toggle('picked',v);b.setAttribute('aria-pressed',String(v))}
function file(p,title,get,format){
 const b=btn(p,'导出 '+format,async()=>{
  b.disabled=true
  try{
   const {notes,opts}=get()
   if(!notes.length)throw Error("请先写入至少一个声音。")
   const wav=format==='WAV'
   const bytes=wav?(await renderWav(notes,opts)).bytes:writeSMF(notes,opts)
   const a=document.createElement('a')
   a.download=title+(wav?'.wav':'.mid')
   a.href=URL.createObjectURL(new Blob([bytes],{type:wav?'audio/wav':'audio/midi'}))
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch(e){document.getElementById('check').textContent='暂时无法导出。'+e.message}
  finally{b.disabled=false}
 })
}
const clips=['强弱与留白','人声与伴奏','低音位置']
let cancelClip=()=>{}
document.addEventListener('musicstop',()=>cancelClip())
window.addEventListener('pagehide',()=>cancelClip())
function library(root,code){
 const k=({B1:0,L10:0,R13:0,T2:1,T4:1,T6:1,L24:2,I5:2,R25:2,L39:2,R43:2,L31:1,V13:1,P10:2,L43:1,R41:0,S31:2})[code]
 if(k==null)return
 const area=fold(root,'听我的曲库 · '+clips[k]);area.dataset.supplement='library'
 para(area,['比较相邻两段的响度与留白。','留意人声出现时伴奏的变化。','先听低音的起点，再比较它持续多久。'][k])
 const bar=row(area);libraryLevel(area)
 const out=para(area,'选择自己的音频，在本机比较开头两段，每段 8 秒。')
 let uri
 btn(bar,'选择音频',async()=>{const f=await chooseTrack();if(!f)return;cancelClip();if(uri)URL.revokeObjectURL(uri);uri=URL.createObjectURL(f);out.textContent=f.name})
 for(const start of [0,8])btn(bar,'▶ 片段 '+(start/8+1),async()=>{
  if(!uri){out.textContent='请先选择一段至少 16 秒的音频。';return}
  document.dispatchEvent(new Event('musicstop'))
  const a=new Audio(uri),release=bindRecording(a)
  cancelClip=()=>{a.pause();release();a.ontimeupdate=null;cancelClip=()=>{}}
  a.onloadedmetadata=()=>{if(a.duration<=start){out.textContent='这段录音太短，请更换。';cancelClip()}}
  a.currentTime=start;a.ontimeupdate=()=>{if(a.currentTime>=start+8)cancelClip()}
  try{await a.play()}catch{out.textContent='无法播放，请检查文件。'}
 })
 btn(bar,'停止',()=>cancelClip())
 area.addEventListener('toggle',()=>{if(!area.open)cancelClip()})
 const reveal=fold(area,'查看曲库片段解析');reveal.dataset.solution=''
 para(reveal,['强弱变化时仍然能听见声音，休止时这个声部暂停。','先找持续的背景声，再找说话或演唱的起音。','低音的持续与重新起音是两个不同线索。'][k])
}
function chooseTrack(){
 return new Promise(resolve=>{const input=document.createElement('input');input.type='file';input.accept='audio/*';input.onchange=()=>resolve(input.files[0]);input.oncancel=()=>resolve(null);input.click()})
}

const patterns={
 B4:[1,'x-x-','四拍里按两次，每次保持两拍。'],
 L2:[1,'x-xx','先保持两拍，再分开弹两次。'],
 T7:[1,'x---','让同一声保持四拍。'],
 L6:[1,'xxxxxxx-','两组各四拍，第二组最后一声保持两拍。'],
 L8:[1,'xxxx',"先安排四次起音，回听时把第一拍听成一组的开头。"],
 R6:[1,'xx..xx..',"跟 B 版数八拍，每四拍响两声、空两拍。第五拍要按时接回。"],
 L9:[2,'x-x-x-xx','前面三拍各一声，第四拍均分两声。'],
 R7:[4,'xxxxx---','第一拍分四下，第二拍只按一次并保持。'],
 R8:[4,'x-xxxxx-','第一拍先长后短，第二拍先短后长。'],
 L10:[1,'x.xx','第二拍休止，第三拍准时接上。'],
 R10:[2,'x-xx..x-','第一拍一声，第二拍两声，第三拍空，第四拍一声。'],
 R11:[2,'.xx-','先空半拍，再弹半拍，下一声保持一拍。'],
 R12:[1,'x-x-',"按 B 版的起音填写。第一、三拍各弹一次，第二、四拍保持。"],
 T8:[2,'x--xx---','照 B 版填四拍。第一声占一拍半，第二声占半拍，第三声占两拍。'],
 T9:[1,'xxxx-x','照 B 版写六拍。第四拍的音持续到下一小节第一拍结束，接着再起音。'],
 T11:[3,'xxxx--','第一拍三声均分，第二拍只响一次。'],
 T12:[2,'.xx-',"只截取 B 版开头两拍。第一格空，第二格弱起，第三格是下一小节的重拍。"],
 L11:[2,'x-xx----','照 B 版填。第二拍后半起音，延续到第四拍结束。'],
 T42:[2,'.x.x.x.x',"四拍里只在每个“和”（后半拍）上起音。"],
 T39:[3,'x-xx-x',"每拍分成三份，前一声占两份，后一声占一份，听听这种摇摆比例。"]
}
function rhythm(ctx){
 const {root,c,r,save,play}=ctx,spec=patterns[c.code]
 if(!spec)return
 const [div,goal,task]=spec,n=goal.length
 const box=fold(root,'节奏跟练 · '+(div===1?'一格一拍':'每拍分 '+div+' 格'),true)
 para(box,task+"点一下格子，就能在起音、延长和空白之间切换。")
 const line=newNode(box,'div','','exerciseKeys'),buttons=[]
 if(r.beatGrid?.length!==n){
   if(r.beatGrid?.length)r.previousBeatGrid??=r.beatGrid.slice()
   r.beatGrid=Array(n).fill('.')
 }
 const grid=r.beatGrid,bar=row(box),hint=para(box,"先听一遍目标节奏，再填出自己的版本。")
 const label={x:'起音','-':'延长','.':'空白'}
 function show(){
  buttons.forEach((b,i)=>{b.textContent=(i%div?div===2?'和':'·'+(1+i%div):'第'+(1+i/div)+'拍')+' '+label[grid[i]];state(b,grid[i]!=='.')})
 }
 for(let i=0;i<n;i++)buttons.push(btn(line,'',()=>{
  grid[i]=({'.':'x',x:'-','-':'.'})[grid[i]]
  show();save();hint.textContent='第 '+(i+1)+' 格是'+label[grid[i]]+'。'
 }))
 function render(seq){
  const notes=[]
  for(let i=0;i<seq.length;i++){
   if(seq[i]==='x')notes.push(ev(60,i/div,1/div,i%div?.55:.8))
   if(seq[i]==='-'){
    if(!i||seq[i-1]==='.')return {error:'第 '+(i+1)+"格前面还没有声音可以延长，请先安排起音。"}
    notes.at(-1).dur+=1/div
   }
  }
  return {notes,opts:{endBeat:n/div,bpm:72}}
 }
 function listen(seq){const x=render(seq);if(x.error||!x.notes.length){hint.textContent=x.error||'至少要有一次起音。';return}play(x.notes,x.opts,follow(buttons,t=>Math.floor(t*div)))}
 btn(bar,'▶ 目标节奏',()=>listen(goal))
 btn(bar,'▶ 我的节奏',()=>listen(grid))
 btn(bar,'逐格核对',()=>{
  const i=grid.findIndex((v,i)=>v!==goal[i])
  hint.textContent=i<0?'节奏一致。关掉声音，用手把这一组敲出来，再回放核对。':'第 '+(1+Math.floor(i/div))+' 拍'+(div===1?'':'的第 '+(1+i%div)+' 格')+'现在是'+label[grid[i]]+'，目标是'+label[goal[i]]+'。先改这里。'
  if(i<0){r.rhythmVerified=true;save()}else buttons[i].focus()
 })
 btn(bar,'清空这组',()=>{grid.fill('.');show();save();hint.textContent='已经清空，可以重新填写。'})
 show()
}
const harmony={
 R15:[[60,67],'选 C 和 G，同时弹响纯五度。'],
 L21:[[62,65,69],"从 D 开始，每隔一个白键选一个，一共叠三个音。"],
 L20:[[60,63,67],"固定两端的 C 和 G，把中间的 E 降半音。"],
 L19:[[60,64,67],"选出 C、E、G，分别听柱式和弦（同时弹）和分解和弦（依次弹）两种效果。"],
 R17:[[57,60,64],"保留上面的 E，把最低音换成低 A，再加上 C。"],
 R18:[[60,65,69],"在 C 和弦之后试试 F 和弦，把 C 留在最低音的位置。"],
 R23:[[60,65,69],'从 C、E、G 出发，只把后两个音移到相邻白键。'],
 L22:[[64,67,72],"把 C 大三和弦改成第一转位：把原来的低 C 往上挪高一个八度。"],
 T31:[[60,63,67],'用三个键写出 Cm。'],
 T32:[[60,64,68],'从 C 出发，连续两次各走四个半音。'],
 T33:[[60,64,67,70],'保留 C 大三和弦，加上降 B 写成 C7。'],
 R39:[[60,62,67],'用 D 暂代 E，写成 Csus2。'],
 R44:[[52,55,60],'最低音是 E，最高音是 C，补上 G 验证 C/E。']
}
function chord(ctx){
 const {root,c,r,play,save}=ctx,spec=harmony[c.code]
 if(!spec)return
 let [goal,task]=spec
 const d=fold(root,'同时按几个音 · 叠音练习',true)
 const guide=para(d,task+"逐个点选琴键，再点一次可以取消选中。")
 let diminished=false
 const spelling=p=>diminished&&p===66?'G♭4':c.code==='T32'&&p===68?'G♯4':noteName(p)
 const targets=c.code==='T32'?[['增三和弦',[60,64,68]],['减三和弦',[60,63,66]]]:
   c.code==='T31'?[['Cm',[60,63,67]],['C/E',[64,67,72]]]:
   c.code==='T33'?[['C7',[60,64,67,70]],['Cmaj7',[60,64,67,71]]]:
   c.code==='L22'?[['第一转位',[64,67,72]],['第二转位',[67,72,76]],['原位',[60,64,67]]]:
   c.code==='R39'?[['Csus2',[60,62,67]],['Cadd9',[60,64,67,74]]]:null
 const pick=targets?row(d):null
 const notes=r.stack??=[],keys=newNode(d,'div','','exerciseKeys'),bar=row(d),out=para(d,'')
 const base=Math.min(60,...goal),end=Math.max(72,...goal,...(targets||[]).flatMap(t=>t[1]))
 const buttons=[]
 function show(){
  buttons.forEach((b,i)=>state(b,notes.includes(i+base)))
  out.textContent=notes.length?'从低到高　'+notes.map(spelling).join('　'):'先选最低一个键。'
 }
 function listen(ns,arp=false){
  if(!ns.length){out.textContent='请先选键。';return}
  play(ns.map((pitch,i)=>ev(pitch,arp?i:0,arp?1:2,.72/Math.sqrt(ns.length))))
 }
 pianoGroup(keys)
 for(let i=base;i<=end;i++){
  const word=spelling(i)
  buttons.push(pianoKey(btn(keys,word,()=>{
   if(notes.includes(i)){notes.splice(notes.indexOf(i),1);listen([i])}
   else{notes.push(i);notes.sort((a,b)=>a-b);listen([i])}
   show();save()
  },[1,3,6,8,10].includes(i%12)?'dark':''),i))
 }
 if(targets){
  const select=(idx,clear)=>{
   const [title,values]=targets[idx]
   diminished=title==='减三和弦';goal=values
   if(clear){notes.length=0;save()}
   buttons.forEach((b,i)=>b.textContent=spelling(i+base))
   Array.from(pick.children).forEach((b,i)=>state(b,i===idx))
   guide.textContent='目标：'+title+'。从低到高选 '+goal.map(spelling).join('、')+'，再核对选键。'
   show()
  }
  targets.forEach(([title],i)=>btn(pick,title,()=>select(i,true)))
  select(0,false)
 }
 btn(bar,'▶ 目标',()=>listen(goal))
 btn(bar,'▶ 一起弹',()=>listen(notes))
 btn(bar,'▶ 依次弹',()=>listen(notes,true))
 btn(bar,'核对选键',()=>{
  const i=goal.findIndex((v,j)=>notes[j]!==v)
  out.textContent=i<0?(notes.length===goal.length?"选键正确。先听一遍一起弹的效果，再试着分别哼出最低音和最高音。":"目标音都选到了，但多按了别的键。"):'从低往上第 '+(i+1)+' 个音应是 '+spelling(goal[i])+'。先核对这个位置。'
  if(i<0&&notes.length===goal.length){r.chordVerified=true;save()}
 })
 btn(bar,'清空选键',()=>{notes.length=0;show();save()})
 show()
}
export function labs(ctx){
 rhythm(ctx);chord(ctx);drums(ctx);production(ctx);library(ctx.root,ctx.c.code);cases(ctx)
}


function drums({root,c,r,play,save}){
 const sets={
 I7:['先点第 1、3 拍，听两轮。再补第 2、4 拍，核对的是补完后的版本。','10101010','00000000','00000000'],
 I8:['现在摆 B。底鼓行只点第 1 拍，军鼓行只点第 3 拍，其余格留空。听两轮，再核对。','10000000','00001000','00000000'],
 I9:["踩镲每半拍敲一下：拍头重击，后半拍轻击。",'00000000','00000000','21212121'],
 L12:["先搭一小节基础鼓点，一、三拍底鼓，二、四拍军鼓，踩镲每半拍一下共八下，再到下面的合奏里做变化。",'10001000','00100010','11111111'],
 T40:["底鼓放在一、三拍，军鼓放在二、四拍，先不加踩镲。",'10001000','00100010','00000000'],
 T41:["第一轮固定为底鼓、军鼓、底鼓、空拍。下面只编第二轮，前三拍已经填好。给第四拍拍头补一声军鼓，再听两小节。",'10001000','00100010','00000000'],
 L38:["一、三拍放底鼓，二、四拍放军鼓，踩镲从每拍一下补成每半拍一下。",'10001000','00100010','11111111'],
 R40:["第一拍放底鼓、第二拍放军鼓、第三拍放底鼓，第四拍完全留空。",'10001000','00100000','00000000']
 }
 const toms=['I10','P4','R27'].includes(c.code)
 const intro=c.code==='R27'
 const def=sets[c.code]||({
 I10:['把第四拍分给高、低通鼓。试听末尾额外的一下底鼓是下一小节的第一拍。','10001000','00100000','00000000','00000010','00000001'],
 P4:['只编辑第二小节。第一小节固定为底鼓、军鼓交替。第四拍先高后低各一次通鼓。','10001000','00100000','00000000','00000010','00000001'],
 R27:['先空三拍，最后两格分别填高、低通鼓。试听时接下一小节的底鼓与军鼓。','00000000','00000000','00000000','00000010','00000001'],
 WA04:['只编辑第二小节，在第三拍后半补一声底鼓。试听从第一小节开始。','10001100','00100010','00000000']
 })[c.code]
 if(!def)return
 const [prompt,...goal]=def
 const area=fold(root,c.code==='T41'?'鼓组练习 · 编辑第二小节':'鼓组练习 · 一小节八格',true)
 para(area,prompt+"每格代表半拍：点一次是轻击，再点一次变重击，第三次清空。")
 const kit=[36,38,42],title=['底鼓','军鼓','踩镲'],cols=['一','和','二','和','三','和','四','和']
 if(toms){kit.push(48,45);title.push('高通鼓','低通鼓')}
 const parts=c.code==='T41'?(r.secondBar??=['10001000','00100000','00000000'].map(lane=>Array.from(lane,Number))):r.beats??=goal.map((_,i)=>Array.from(c.code==='L38'?['10001000','00100010','10101010'][i]:'00000000',Number))
 const controls=[]
 const drumgrid=newNode(area,'div','','syDrums')
 drumgrid.setAttribute('role','group');drumgrid.setAttribute('aria-label','一小节八个半拍')
 const ticks=newNode(drumgrid,'div','','drumTicks')
 newNode(ticks,'span','拍位')
 cols.forEach(t=>newNode(ticks,'span',t))
 title.forEach((name,i)=>{
  newNode(drumgrid,'b',name)
  const line=newNode(drumgrid,'div','','exerciseKeys')
  controls.push(cols.map((_,j)=>btn(line,'',()=>{parts[i][j]=(parts[i][j]+1)%3;draw();save()})))
 })
 const bar=row(area),report=para(area,'')
 function draw(){controls.forEach((buttons,i)=>buttons.forEach((b,j)=>{const v=parts[i][j];b.textContent=['','●','◆'][v];b.dataset.hit=v;b.setAttribute('aria-label',title[i]+'第'+(j+1)+'格'+['空','轻','重'][v]);state(b,v)}));report.textContent='空格＝不敲　● 轻击　◆ 重击'}
 const events=(data,times=1)=>Array.from({length:times},(_,n)=>data.flatMap((lane,i)=>Array.from(lane,Number).flatMap((x,j)=>x?[ev(kit[i],n*4+j*.5,.22,x===2?.96:.54,'drum')]:[]))).flat()
 const pairBars=['P4','WA04','T41'].includes(c.code)
 function preview(data,repeat){
  const basic=events(['10001000',c.code==='T41'?'00100000':'00100010','00000000'])
  const current=events(data)
  const shift=ns=>ns.map(n=>({...n,start:n.start+4}))
  if(pairBars)return play([...basic,...shift(current)],{endBeat:8})
  if(intro)return play([...current,...shift(basic)],{endBeat:8})
  if(c.code==='I10')return play([...current,ev(36,4,.22,.8,'drum')],{endBeat:5})
  const times=repeat?2:1
  play(events(data,times),{endBeat:4*times},follow(controls.flat(),t=>Math.floor(t*2)%8,8))
 }
 btn(bar,'▶ 目标',()=>preview(goal,false))
 btn(bar,pairBars||intro?'▶ 听两小节':toms?'▶ 听鼓花和落点':'▶ 听两轮',()=>{if(events(parts).length)preview(parts,true);else report.textContent='先点一格，试试看。'})
 btn(bar,'核对鼓点',()=>{
  for(let j=0;j<8;j++)for(let i=0;i<kit.length;i++){
   const v=parts[i][j],t=Number(goal[i][j])
   if((c.code==='I9'?v!==t:!!v!==!!t)){report.textContent=title[i]+'第 '+(j+1)+' 格（第 '+(1+Math.floor(j/2))+' 拍'+(j%2?'后半':'开头')+'）'+(!t?'需要留空。':c.code==='I9'?(t===2?'需要重击。':'需要轻击。'):'还差一声。');controls[i][j].focus();return}
  }
  report.textContent="鼓点位置正确。循环播放时，先只跟着其中一件鼓敲，熟练后再换另一件。";r.drumVerified=true;save()
 })
 btn(bar,'清空鼓组',()=>{parts.forEach(x=>x.fill(0));draw();save()})
 draw()
}
const targets={
 S11:['能听写开头四声的音高与时值并复弹','至少一次动机重现、一次刻意的留白','隔天按记录复弹并标出最先不同的音'],
 S12:['旋律、速度和段落边界一致','两版各有明确的乐器分工','能指出第一次变化的小节与听感'],
 S13:['十六小节且后半有一次清楚可听的变化','工程重开后可以分轨独奏','单独播放 WAV 能听清起音和尾音'],
 S21:['同一主题能对照两种和声','人声重字和气口都有位置','能说明和声变化怎样影响这句歌'],
 S22:['保留一份十六小节参考复原','另存改变织体或乐器的改编版','说清一个入口和一处过渡的修改'],
 S23:['两句各四声，首字约在 3 秒和 6 秒','保留歌手工程与单独干声','回导伴奏和人声，首尾均能对齐'],
 S31:['标明参考曲的开始时间和拍速依据','分轨可听见鼓、低音、和弦与主线','提交两处相似、一处偏差和修订位置'],
 S32:['两个场景有共同主题','同一画面点能分别对准','能说明至少两条可听的差别'],
 S33:['保留完整工程与所需素材说明','有初稿、两版修订及理由','在空工程回导分轨并与参考混音轮流核对']
}
export function originalStudio({root,c,r,play,save,db}){
 if(targets[c.code]){
  const proof=fold(root,'作品自查 · 对照作品逐项勾选',true)
  const checked=r.proof??=[]
  targets[c.code].forEach((t,i)=>{
   const label=newNode(row(proof),'label','')
   const b=newNode(label,'input','');b.type='checkbox';b.checked=!!checked[i];label.append(' '+t)
   b.onchange=()=>{checked[i]=b.checked;save()}
  })
  para(proof,"自查表只记录你自己的判断。作品文件由你保存在工程目录里，系统不会自动判定作曲好坏。")
 }
 if(!['S11','S12','S13','R33','L12','L24','L29','L43','L44','L46','L38','L39','L40','L41','L42','R40','S22','S32','S33','T48','L18','R45','R46','R49','I1','R19','R20','R21'].includes(c.code))return
 const first=c.unit==='1.1',full=['S33','R49'].includes(c.code)
 const hasLong=['S13','S22','S32'].includes(c.code)
 const d=fold(root,hasLong?'另练 · 以前的 88 BPM 八小节草稿':first?'八小节作曲纸 · 从自己的四声开始':'合奏练习 · 同一主题的两种配器',c.projectTask&&!hasLong)
 if(hasLong)para(d,'此处保留以前的练习记录。本课交付请使用上面的专用工程，速度和长度与这份草稿不同。')
 const project=db.arrangeNotebook??={};project.bars??=[]
 const defaultBars=[[60,62,64,60],[64,67,65,62],[60,62,64,60],[65,64,62,0],[60,62,64,67],[69,67,65,64],[65,62,59,62],[64,62,60,-1]]
 const banks=project.banks??=[{tone:'piano',texture:0,kit:0,bass:1,level:.55,side:0,space:.02},{tone:'flute',texture:1,kit:1,bass:1,level:.48,side:.25,space:.13}]
 const source=db.entries.NB5?.played
 if(!project.bars.length)project.bars=defaultBars.map(x=>x.slice())
 para(d,first?"每行四拍。先点一个小节，再点里面的位置改音。第一句可以直接取回准备练习里的版本，修改会自动保存在后续合奏课共用的草稿里。":"这份草稿沿用第一节的八小节旋律。低音、和弦与鼓是供对照的原创示范，可以分别开关。换配器后先跟着主线哼一遍，改动会自动保存到共用草稿。")
 let bar=0,at=0,bank=0
 const prompt=para(d,''),barline=newNode(d,'div','','exerciseKeys')
 const reset=row(d)
 const line=newNode(d,'div','','exerciseKeys')
 const edit=newNode(d,'div','','exerciseKeys')
 const choice=row(d),controls=row(d),levels=row(d),extra=row(d)
 const status=para(d,'')
 const chordNames=['C','G','C','F','C','F','G','C']
 const ch=[[48,52,55],[43,47,50],[48,52,55],[41,45,48],[48,52,55],[41,45,48],[43,47,50],[48,52,55]]
 const valid=arr=>arr&&arr.length>=4&&arr.slice(0,4).every(n=>n>=48&&n<=84)
 const readable=p=>p===-1?'延长':p?noteName(p):'休止'
 const prev=project.bars
 function update(){
  barline.replaceChildren();line.replaceChildren();edit.replaceChildren()
  prompt.textContent='第 '+(bar+1)+' 小节 · 第 '+(at+1)+' 拍'+(first?'':' · 参考和弦 '+chordNames[bar])
  prev.forEach((ns,i)=>state(btn(barline,'第 '+(i+1)+' 小节',()=>{bar=i;at=0;update()}),bar===i))
  prev[bar].forEach((p,i)=>state(btn(line,(i+1)+' · '+readable(p),()=>{at=i;update()}),at===i))
  const set=p=>{
   if(p===-1&&(at===0||!prev[bar][at-1])){status.textContent="请先在本小节前一拍放一个音，才能向后延长。";return}
   prev[bar][at]=p
   if(!p)for(let a=at+1;a<4&&prev[bar][a]===-1;a++)prev[bar][a]=0
   save();update()
   if(p>0)play([ev(p,0,.6)])
  }
  pianoGroup(edit)
  for(const n of [55,57,59,60,62,64,65,67,69,71,72,0,-1]){const key=btn(edit,readable(n),()=>set(n));if(n>0)pianoKey(key,n)}
  choice.replaceChildren();controls.replaceChildren();levels.replaceChildren()
  if(!first){
   for(let i=0;i<2;i++)state(btn(choice,'配器 '+(i+1),()=>{bank=i;update()}),i===bank)
   const setOption=(p,title,key,options)=>{
    const label=newNode(p,'label',title+' '),list=newNode(label,'select','')
    options.forEach(([text,value],i)=>{const o=newNode(list,'option',text);o.value=String(i);o.selected=banks[bank][key]===value})
    list.onchange=()=>{banks[bank][key]=options[list.selectedIndex][1];save();status.textContent="修改已保存，点播放听听当前版本。"}
   }
   setOption(controls,'旋律','tone',[['钢琴','piano'],['电钢琴','keys'],['长笛','flute'],['弦乐','violin'],['吉他','guitar'],['合成主音','lead']])
   setOption(controls,'和弦','texture',[['整小节齐按',0],['逐拍齐按',4],['分解',1],['半分解',2],['静音',3]])
   setOption(controls,'贝斯','bass',[['关闭',0],['根音',1],['交替五音',2]])
   setOption(controls,'鼓','kit',[['关闭',0],['四拍',1],['加密',2],['第四拍留空',3]])
   setOption(levels,'和弦轻重','level',[['轻',.24],['中',.48],['适中',.55],['响',.91]])
   if(c.unit!=='1.2'){
    setOption(levels,'旋律声像','side',[['偏左',-.75],['居中',0],['稍右',.25],['偏右',.75]])
    setOption(levels,'混响','space',[['关',0],['极少',.02],['少量',.13],['明显',.72]])
   }
  }
 }
 function build(mode,solo){
  const count=mode==='bar'?1:mode==='full'?16:8,events=[]
  let last
  for(let j=0;j<count;j++){
   const i=mode==='bar'?bar:j%8,start=4*j,style=banks[mode==='full'?Math.floor(j/8):bank]
   for(let q=0;q<4;q++){
    const pitch=prev[i][q]
    if(pitch>0){last=ev(pitch,start+q,1,.8,'melody',{instrument:first?'piano':style.tone});events.push(last)}
    else if(pitch===-1&&last)last.dur++
    else last=null
   }
   if(first)continue
   const tri=ch[i]
   if(style.texture===0)for(const p of tri)events.push(ev(p,start,4,style.level,'chord',{instrument:'keys'}))
   if(style.texture===4)for(let t=0;t<4;t++)for(const p of tri)events.push(ev(p,start+t,.86,style.level,'chord',{instrument:'keys'}))
   if(style.texture===1)[0,1,2,1].forEach((v,t)=>events.push(ev(tri[v],start+t,.95,style.level,'chord',{instrument:'keys'})))
   if(style.texture===2)for(const t of [0,2]){events.push(ev(tri[0],start+t,.88,style.level,'chord'));for(const p of tri.slice(1))events.push(ev(p,start+t+1,.9,style.level,'chord'))}
   if(style.bass)for(let t=0;t<4;t+=2)events.push(ev(tri[style.bass===2&&t?2:0]-12,start+t,1.7,.55,'bass',{instrument:'bass'}))
   if(style.kit)for(let t=0;t<(style.kit===3?3:4);t++){
    events.push(ev(t%2?38:36,start+t,.24,.68,'drum'),ev(42,start+t,.18,.46,'drum'))
    if(style.kit===2)events.push(ev(42,start+t+.5,.18,.32,'drum'))
   }
  }
  const set=banks[bank]
  return {notes:events.filter(n=>!solo||n.track===solo),opts:{endBeat:count*4,bpm:88,pan:{melody:first||mode==='full'?0:set.side},reverb:first||mode==='full'?0:set.space,tailSeconds:2}}
 }
 function hear(mode,solo){
  const {notes,opts}=build(mode,solo)
  if(!notes.length){status.textContent="这一层目前没有打开，请先在上面开启后再试听。";return}
  play(notes,opts,follow([...barline.children],t=>mode==='bar'?bar:Math.floor(t/4)%8));status.textContent=mode==='bar'?'正在试听选中的小节。':mode==='full'?'前八小节用配器 1，后八小节用配器 2。两段都用居中、无混响的共同设置。':'正在回放八小节，速度 88 BPM。'
 }
 if(valid(source))btn(reset,'用我练过的四声替换第 1 小节',()=>{prev[0]=source.slice(0,4);save();update()})
 btn(reset,'清空本小节',()=>{project.lastBar=[bar,prev[bar].slice()];prev[bar]=[0,0,0,0];save();update()})
 btn(reset,'撤回清空',()=>{if(!project.lastBar){status.textContent='还没有清空过小节。';return}bar=project.lastBar[0];prev[bar]=project.lastBar[1];delete project.lastBar;save();update()})
 btn(reset,'恢复本小节示范',()=>{prev[bar]=defaultBars[bar].slice();save();update()})
 btn(extra,'▶ 这一小节',()=>hear('bar'))
 btn(extra,'▶ 八小节',()=>hear('all'))
 if(!first){for(const [id,title] of [['melody','旋律'],['chord','和弦'],['bass','贝斯'],['drum','鼓']])btn(extra,'只听'+title,()=>hear('all',id))}
 if(full)btn(extra,'▶ 前后两版连听',()=>hear('full'))
 btn(extra,'停止',()=>{document.dispatchEvent(new Event('musicstop'));status.textContent='已停止。'})
 const out=row(d)
 if(!first&&c.unit!=='1.2'){
  file(out,'声芽-八小节配器',()=>build('all'),'MIDI');file(out,'声芽-八小节配器',()=>build('all'),'WAV')
  if(full){const long=row(d);newNode(long,'span','十六小节');file(long,'声芽-十六小节',()=>build('full'),'MIDI');file(long,'声芽-十六小节',()=>build('full'),'WAV')}
  para(d,"MIDI 保存的是可继续修改的演奏记录，本身不带声音。换软件打开时请重新指定音源，音色和效果以 WAV 试听为准。")
 }else file(out,'声芽-八小节练习',()=>build('all'),'WAV')
 update()
}
function production(ctx){originalStudio(ctx);mini(ctx)}


export {shape} from './示范声部.js'
function mini({root,c,r,play,save,pair}){
 const variants={
 I2:[['第一、三拍','第二、四拍'],[]],
 L7:[['60 BPM · 四秒','120 BPM · 两秒'],[60,120]],
 R6:[['慢速 60','原速 84','加快 96'],[60,84,96]],
 T11:[['两等分','三等分'],[]],
 R29:[['四次起音','持续一声'],[]],
 I3:[['从低到高','从高到低'],[]],
 I6:[['拨奏','拉奏'],[]],
 L46:[['无混响','短尾','长尾'],[0,.42,.82]],
 L44:[['偏左','居中','偏右'],[-.85,0,.85]],
 I16:[['短起音','慢起音'],[]],

 L26:[['钢琴','电钢琴','长笛','吉他'],['piano','keys','flute','guitar']],
 I14:[['单簧管','双簧管'],[]]
 }
 if(variants[c.code]){
  const [labels,values]=variants[c.code]
  const d=fold(root,'控制一个条件，听它怎样改变',true)
  const line=row(d),info=para(d,"每次点选一项试听，点另一项可以立刻切换对比。")
  labels.forEach((word,i)=>btn(line,word,()=>{
   const s=structuredClone(pair[values.length?0:i]),v=values[i]
   if(['L7','R6'].includes(c.code))s.opts.bpm=v
   if(c.code==='L46')Object.assign(s.opts,{reverb:v,reverbLength:i===1?.7:2.6,tailSeconds:2.7,send:{melody:.9}})
   if(c.code==='L44')s.opts.pan={melody:v}
   if(c.code==='L26')s.notes.forEach(n=>n.instrument=v)
   if(c.code==='R29'&&!i){s.notes=structuredClone(pair[1].notes.filter(n=>n.track!=='bass'));for(let j=0;j<4;j++)s.notes.push(ev(48,j,1,.41,'bass',{instrument:'cello'}))}
   play(s.notes,s.opts)
   Array.from(line.children).forEach((b,j)=>state(b,j===i))
   info.textContent='这次是“'+word+'”。'+c.tip
  }))
 }
 if(c.unit==='2.3'){
  const timing=fold(root,'两句试唱 · 检查字与音的位置',['L34','V04','V05','V06','L35','L36'].includes(c.code))
  para(timing,'伴奏从 0 秒起，前四下是提示。第 2 小节从 3 秒开始，第 3 小节从 6 秒开始。这里只核对文字与位置，不合成歌手的发音。')
  const mode=row(timing)
  const bilingual=c.code==='V05'
  let source=(c.code==='V04'||bilingual&&r.wordLang==='zh')?'风吹过来':'そらいろ'
  r.trialWords??=Array(8).fill('')
  let practice=bilingual&&r.wordLang==='zh'?(r.zhTrial??=Array(8).fill('')):r.trialWords
  if(['V06','V07','V10'].includes(c.code))para(timing,'这个八个音的练习只复习原来的日语双句。单字和长音实验请在 V7 副本里另做。')
  const out=para(timing,'')
  const boxes=[]
  for(let a=0;a<2;a++){
   const line=row(timing)
   for(let j=0;j<4;j++){
    const i=a*4+j
    const label=newNode(line,'label',['C','D','E','C'][j]+' · '+(3+.75*i)+' 秒 ')
    const b=newNode(label,'input','')
    b.type='text';b.maxLength=12;b.value=practice[i]||'';b.placeholder='第 '+(i+1)+' 声'
    b.style.width='6em'
    b.setAttribute('aria-label','第 '+(i+1)+' 声歌词')
    b.oninput=()=>{practice[i]=b.value;out.textContent="已记录，把两句都填完后再一起核对。";save()}
    boxes.push(b)
   }
  }
  btn(mode,'选择伴奏并跟练',async()=>{
   const file=await chooseTrack();if(!file)return
   document.dispatchEvent(new Event('musicstop'))
   const a=new Audio(URL.createObjectURL(file))
   a.volume=Number(document.getElementById('vol').value)
   let active=true,timer
   cancelClip=()=>{active=false;clearInterval(timer);a.pause();URL.revokeObjectURL(a.src);boxes.forEach(b=>b.style.outline='');cancelClip=()=>{}}
   a.onended=()=>cancelClip()
   try{
    await a.play();if(!active)return
    timer=setInterval(()=>{
     const n=Math.floor((a.currentTime-3)/.75)
     boxes.forEach((b,j)=>b.style.outline=n===j?'2px solid currentColor':'')
    },45)
   }catch{if(active)out.textContent="请选可播放的音频，建议 80 BPM 并预留四拍。"}
  })
  btn(mode,'停止',()=>cancelClip())
  const bar=row(timing)
  const fill=btn(bar,'填入第一句 '+source,()=>{for(let j=0;j<4;j++){practice[j]=boxes[j].value=source[j]}save()})
  if(bilingual)for(const [lang,word] of [['ja','日语双句'],['zh','中文双句']])btn(mode,word,()=>{
    r.wordLang=lang;source=lang==='zh'?'风吹过来':'そらいろ';practice=lang==='zh'?(r.zhTrial??=Array(8).fill('')):r.trialWords
    boxes.forEach((b,i)=>b.value=practice[i]||'');fill.textContent='填入第一句 '+source;out.textContent=word+' · '+source;save()
  })
  btn(bar,'核对两句位置',()=>{
   const i=practice.findIndex((t,i)=>t.trim()!==source[i%4])
   out.textContent=i<0?"两句歌词和目标位置都对上了。接下来请回到歌手软件里，检查辅音、元音和字尾的发音。":'按本例，第 '+(i+1)+' 声（'+(3+.75*i)+' 秒）填“'+source[i%4]+'”。'
   if(i>=0)boxes[i].focus()
  })
  if(['V09','V10','V11'].includes(c.code))bend(root,r,save)
 }
}
function bend(root,r,save){
 const d=fold(root,'音高偏移实验 · 单音示意',true)
 para(d,'先选择允许偏移的范围，再选曲线幅度。用同一个元音录音听音高滑动，歌词发音请在 V7 里检查。')
 const config=r.bend??={range:2,value:-.25}
 const out=para(d,''),bar=row(d)
 const display=()=>{out.textContent='起点偏移 '+Number((config.range*config.value).toFixed(2))+' 个半音，之后回到原音。';save()}
 for(const [k,title,nums] of [['range','PBS 范围',[1,2,4,12]],['value','曲线幅度',[-.5,-.25,0,.25,.5]]]){
  const label=newNode(bar,'label',title+' '),sel=newNode(label,'select','')
  for(const v of nums){const opt=newNode(sel,'option',k==='value'?100*v+'%':String(v));opt.value=v;opt.selected=config[k]===v}
  sel.onchange=()=>{config[k]=Number(sel.value);display()}
 }
 out.textContent='先听直音，再听滑动。当前起点偏移 '+config.range*config.value+' 个半音。'
 const line=row(d)
 async function tone(type){
  document.dispatchEvent(new Event('musicstop'))
  const ctx=new AudioContext(),gain=ctx.createGain()
  let closed=false
  const end=()=>{if(!closed){closed=true;ctx.close().catch(()=>{});if(cancelClip===end)cancelClip=()=>{}}}
  cancelClip=end
  try{await Promise.all([ctx.resume(),prepareTone('vocal')])}catch{if(!closed){end();out.textContent='无法载入元音录音，请重试。'}return}
  if(closed)return
  const {source:osc,offset}=sampleSource(ctx,'vocal',60)
  const t=ctx.currentTime+.03,peak=Math.max(.00001,Number(document.getElementById('vol').value)*.84)
  if(type==='slide'){osc.detune.setValueAtTime(config.value*config.range*100,t);osc.detune.linearRampToValueAtTime(0,t+.4)}
  if(type==='tail'){for(let i=0;i<=90;i++)osc.detune.linearRampToValueAtTime(22*Math.sin(i*4*Math.PI/90),t+1.5+i*.75/90)}
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(peak,t+.04);const hold=type==='tail'||type==='plain'?2.25:1.5;gain.gain.setValueAtTime(peak,t+hold);gain.gain.linearRampToValueAtTime(0,t+hold+.1)
  osc.connect(gain).connect(ctx.destination);osc.onended=end;osc.start(t,offset);osc.stop(t+hold+.12)
 }
 btn(line,'直音',()=>tone('plain'));btn(line,'滑回中心',()=>tone('slide'));btn(line,'末拍起伏两次',()=>tone('tail'));btn(line,'停止',()=>cancelClip())
}


function cases({root,c,play}){
 for(const ex of c.cases||[]){
  const d=fold(root,'加练 · '+ex.title)
  para(d,ex.text)
  const line=row(d)
  for(const [label,src] of [['甲',ex.a],['乙',ex.b]]){
   const sample=assignTones(c.code,decode(label+'@'+src))
   btn(line,'▶ '+label,()=>{answer.open=false;play(sample.notes,sample.opts)})
  }
  btn(line,'停止',()=>document.dispatchEvent(new Event('musicstop')))
  para(d,ex.prompt);const answer=fold(d,'我想好了，核对一下');answer.dataset.solution='';para(answer,ex.solution)
  const a=newNode(d,'a',ex.ref[0]);a.href=ex.ref[1];a.target='_blank';a.rel='noopener noreferrer'
 }
}

function follow(nodes,index,mod=0){
 let last=-1
 function clear(){for(const n of nodes){n.style.removeProperty('outline');n.removeAttribute('data-now')}document.removeEventListener('musicstop',clear)}
 // 新播放会先停止旧声。第一次实际进度到达后再注册本轮清理。
 return {onProgress(t){
 if(t<0)return
 const n=index(t);if(n===last)return
 if(last<0)document.addEventListener('musicstop',clear,{once:true})
 last=n
 nodes.forEach((b,i)=>{if((mod?i%mod:i)===n){b.style.outline='3px solid #d89628';b.dataset.now='1'}else{b.style.removeProperty('outline');b.removeAttribute('data-now')}})
 },onEnd:clear}
}


