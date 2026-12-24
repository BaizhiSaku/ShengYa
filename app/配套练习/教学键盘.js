import {pianoGroup,pianoKey} from './电脑琴键.js'
// 键盘课和练习共用键距。升降号仅改变拼写，不改变同音键的坐标。
const groups={
 R3:'先按 A4（440 Hz），再与 B4、A5 比较。',
 R4:'旋律换了起点，听每一步的距离。',
 T19:'从 G 到 G，比较 F 和 F♯ 到主音的距离。',
 T26:'固定 C，再把上方的 E 降到 E♭。',
 T27:'同时亮起的是一组音，注意上面的 F 和 G。',
 T28:'把低音 C 上移八度，观察它与 E 的位置。',
 T29:'比较 B、B♭ 到右边 C 的距离。',
 R15:'先后按下和同时按下，音程大小有没有变化？',
 R16:'固定 C，比较第三个音 E 和 E♭。',
 L20:'两端 C、G 不动，听中间的 E 和 E♭。',
 T22:'从 G 到 G♯，再听它走向 A。',
 R37:'以 D 为中心，比较 B♭ 和 B。',
 R38:'先看 F 的位置，再升高半音。',
 B2:'找两个一组的黑键，再点它们左边紧挨的白键。',
 B3:'按 C、D、E，边弹边唱 Do、Re、Mi。',
 L3:'白键从 C 排到 B，右边又从 C 开始。',
 L4:'每移到紧挨的下一键算一步，黑键也要算。',
 R2:'从 C 向右、从 D 向左，各走一步，看看落在哪个键上。',
 L5:'以中央 C 为参照，相邻两个 C 相隔一个八度。',
 T25:'从 C 出发，分别点 D 和 D 左侧的黑键。',
 L15:'先数首尾之间的字母，再把黑键也算进去数移动次数。',
 L14:'听音阶在 B 停住，再试试补上右边的 C。',
 L21:'一起亮起的三个键，代表同时按下的三个音。',
 L37:'对照两版亮起的琴键，留意第三声落在哪里。'
}
const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']
const sing=['Do','','Re','','Mi','Fa','','Sol','','La','','Si']
const offsets={1:-.1,3:.1,6:-.14,8:0,10:.14}
const black=p=>p%12 in offsets
const make=(tag,cls,text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n}
function note(code,p,alt=false){
 if(p===61&&(code==='T25'||(code==='R2'&&alt)))return 'D♭'
 if(['T26','R16','L20'].includes(code)&&p%12===3)return 'E♭'
 if(['T29','R37'].includes(code)&&p%12===10)return 'B♭'
 return names[p%12]+(['L5','R3'].includes(code)?Math.floor(p/12)-1:'')
}
export function layout(keys,low,high){
 keys.classList.add('ivories')
 keys.style.setProperty('--count',Array.from({length:high-low+1},(_,i)=>low+i).filter(p=>!black(p)).length)
 let w=0
 for(const key of keys.children){
  const p=+key.dataset.pitch
  if(!black(p)){
   // 白键顶部只使用黑键之间露出的部分，避免字母被相邻黑键遮住。
   const left=p>low&&black(p-1) ? .3+offsets[(p-1)%12]:0
   const right=p<high&&black(p+1) ? .7+offsets[(p+1)%12]:1
   key.style.setProperty('--pc-center',(left+right)*50+'%')
  }
  key.classList.add(black(p)?'ebony':'ivory')
  key.style.setProperty('--slot',black(p)?w+offsets[p%12]-.3:w++)
 }
}
export function stylePractice(keys,c,low,high){
 if(!groups[c.code])return
 const list=[...keys.children]
 if(c.code==='B3'){
  for(const [i,p] of [60,62,64].entries())list[i].dataset.pitch=p
  for(const p of [61,63]){
   const spacer=make('span','spacer')
   spacer.dataset.pitch=p;spacer.setAttribute('aria-hidden','true')
   keys.insertBefore(spacer,list[(p-59)/2])
  }
 }else list.forEach((b,i)=>b.dataset.pitch=low+i)
 const outer=make('div','keyPractice')
 keys.before(outer);outer.append(keys)
 for(const b of list){
  const p=+b.dataset.pitch
  b.style.cssText=''
  if(c.code==='B2'||(black(p)&&['L3','L4'].includes(c.code)))b.textContent=''
  if(c.code==='R2'&&p===61)b.textContent='C♯/D♭'
  if(black(p)&&!['B2','R2','L3','L4'].includes(c.code))b.textContent=note(c.code,p).replace(/[0-9]/g,'')
  if(c.code==='B2')b.setAttribute('aria-label',(black(p)?'黑键':'白键')+'，从左数第 '+(p-low+1)+' 键')
 }
 keys.style.cssText=''
 layout(keys,low,high)
 
}
export function mountKeys(panel,graphic,c){
 const code=c.code
 if(!groups[code])return
 const low=code==='L5'?48:code==='B2'?59:code==='T19'?55:60
 const high=code==='R3'?81:code==='L5'?72:code==='B2'?76:72
 const shell=make('div','keyStudy'),keys=make('div','keyBed'),box=make('div','pianoCase')
 const header=make('div','keyLegend'),guide=make('div','keyBrackets')
 const tip=make('button','keyReveal','隐藏标记')
 const caption=panel.q('.lineInfo')
 const hints=make('div','keyHint')
 const byPitch=new Map()
 let last='',timer=0
 const headerText=code==='B2'?'看黑键，找 C':code==='R2'?'同一个黑键，两种写法':code==='L5'?'C3、C4 和 C5':groups[code]
 header.append(make('span','keyHeading',headerText),tip)
 tip.type='button';tip.setAttribute('aria-pressed','true')
 tip.onclick=()=>{const hidden=shell.classList.toggle('unmarked');tip.setAttribute('aria-pressed',String(!hidden));tip.textContent=hidden?'显示标记':'隐藏标记';header.firstChild.textContent=hidden?'自己找键，点按试听':headerText}
 shell.dataset.topic=code
 shell.append(header,box,hints);box.append(guide,keys)
 graphic.append(shell)
 keys.setAttribute('role','group');keys.setAttribute('aria-label','钢琴键盘，可以点按试听')
 const svg=panel.q('svg');svg.style.display='none'
 const setText=()=>{
  if(panel.eventLesson!==code||!panel.sharedPitch)return
  panel.q('.figBox .animTop small').textContent='按琴键上的字母试听'
  hints.textContent=code==='B2'?(panel.alt?'B 版 · 第二声换到右边的 C':'A 版 · 在同一个 C 键上连弹两次'):
  code==='R2'?(panel.alt?'D 往左一步 → D♭':'C 往右一步 → C♯'):
  code==='L4'?(panel.alt?'E 到 F · 一个半音':'C 到 D · 两个半音'):
  code==='L5'?(panel.alt?'C3 → C5 · 两个八度':'C3 → C4 · 一个八度'):
  panel.pair[+panel.alt].notes.map(n=>note(code,n.pitch,panel.alt)).join(panel.pair[+panel.alt].notes.every(n=>n.start===0)?'  +  ':'   →   ')
  if(code==='R2')byPitch.get(61).firstChild.textContent=note(code,61,panel.alt)
 }
 function paint(pitches){
  const id=pitches.join(',')
  if(id===last)return
  last=id
  for(const [p,k] of byPitch)k.classList.toggle('keyHit',pitches.includes(p))
 }
 for(let p=low;p<=high;p++){
  const k=make('button',''),isBlack=black(p),isC=p%12===0
  k.type='button';k.dataset.pitch=p
  const named=code==='B2'?isC:code==='B3'?[60,62,64].includes(p):code==='L5'?isC:!isBlack||[...panel.pair].some(v=>v.notes.some(n=>n.pitch===p))
  k.setAttribute('aria-label',note(code,p,false).replace(/[0-9]/g,'')+(Math.floor(p/12)-1)+'，'+(isBlack?'黑键':'白键'))
  k.tabIndex=p===60?0:-1
  if(named){
   k.append(make('span','keyName',note(code,p)))
   if(isC&&!['T19','T22','R37','R3','T28'].includes(code))k.classList.add('tonic')
   if(['B3','L3','L14'].includes(code)&&!isBlack)k.append(make('span','keySyllable',sing[p%12]))
  }
  k.onclick=async()=>{
   document.dispatchEvent(new Event('musicstop'))
   clearTimeout(timer)
   panel.engine.setVolume(+document.querySelector('#vol').value)
   paint([p])
   timer=setTimeout(()=>paint([]),500)
   const found=code==='B2'?(isC?'找到了 C，试试另一组。':isBlack?'这是黑键。找到并排的两个黑键，再向左下方看。':'再看两个一组的黑键，找它们左边的白键。'):
     code==='R2'&&p===61?'C♯ 和 D♭ 都是这个黑键。':'刚才弹了 '+note(code,p,panel.alt)+(sing[p%12]&&['B3','L3','L14'].includes(code)?' · '+sing[p%12]:'')
   caption.textContent=found
   try{await panel.engine.playPreview([p],{instrument:'piano',timbre:'piano',dur:.55})}catch{caption.textContent='请检查音频输出。'}
  }
  pianoKey(k,p);byPitch.set(p,k);keys.append(k)
 }
 if(code==='B2'){
  for(const p of [61,63,73,75])byPitch.get(p)?.classList.add('markedPair')
  for(const [p,b] of byPitch)if(p%12===0)b.dataset.direction=p===60?'左侧 C':'右侧 C'
 }
 pianoGroup(keys)
 keys.onkeydown=e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
   e.preventDefault();e.stopPropagation()
   const p=+e.target.dataset.pitch
   const next=byPitch.get(e.key==='Home'?low:e.key==='End'?high:p+(e.key==='ArrowLeft'?-1:1))
   if(next)next.focus()
 }
 keys.onfocusin=e=>{for(const k of byPitch.values())k.tabIndex=k===e.target?0:-1}
 layout(keys,low,high)
 const count=+keys.style.getPropertyValue('--count')
 if(code==='B2'){
  for(const [start,n] of [[1,2],[4,3],[8,2]]){
   const mark=make('div','keyBracket',n===2?'两个黑键':'三个黑键')
   mark.style.left=(start+.5)*100/count+'%'
   mark.style.width=n*100/count+'%'
   mark.classList.toggle('pair',n===2)
   guide.append(mark)
  }
 }
 panel.keyFrame=(t,active,reduced)=>{
  if(!active)clearTimeout(timer)
  const sounding=active?panel.events.filter(e=>t>=e.t-1e-6&&t<e.t+e.d-1e-6):[]
  paint(sounding.map(e=>e.p))
  const beat=active?Math.floor(t):-1
  if(!reduced&&beat===1&&code==='B2'&&!panel.alt&&keys.dataset.beat==='0')byPitch.get(60).animate([{transform:'translateY(-2px)',filter:'brightness(1.4)'},{transform:'translateY(2px)',filter:'brightness(1)'}],{duration:170})
  if(+keys.dataset.beat!==beat)keys.dataset.beat=beat
 }
 panel.keyFrame.lesson=code;panel.keyVersion=setText
 setText()
 return ()=>{clearTimeout(timer);delete panel.keyFrame;delete panel.keyVersion;svg.style.removeProperty('display');shell.remove()}
}


