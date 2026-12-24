import {el,button,play,say} from './工具箱.js'
import {ev} from './engine/music.js'
const trials={
 T2:['钢琴','合成元音'],T4:['一条旋律','加入第二条'],T5:['均匀','第二声晚半拍'],
 T7:['保持四拍','每拍按一次'],T8:['均分','加附点'],T9:['第 5 拍重弹','跨过小节线保持'],T11:['一拍两声','一拍三声'],T12:['正拍开始','提前半拍'],
 T30:['同向进行','反向进行'],T38:['三拍一组','两拍一组'],T39:['两声均分','前长后短'],T41:['四拍重复','改变末拍'],T42:['正拍','拍间'],T46:['听第一种顺序','听第二种顺序'],T47:['听第一组变化','听第二组变化'],
 I1:['双手靠近','右手移高八度'],I3:['下扫','上扫'],I4:['持续一拍','弹完收短'],I5:['只弹根音','加半拍 E'],I6:['拨奏','拉奏'],
 I10:['不加过门','第四拍加通鼓'],I11:['连着拉','每音后停顿'],I12:['保持高声部','两声部一起移动'],I13:['不留气口','留半拍换气'],I14:['单簧管','双簧管'],I15:['铜管短句','持续和弦'],I16:['快起音','慢起音'],I17:['密集','开放'],I18:['同时','交替'],
 X5:['快起音','慢起音']
}
export function lab(key,root,row,save,pair,criterion){
 const stop=()=>button(root,'停止播放',()=>document.dispatchEvent(new Event('musicstop')),'textBtn')
 function hear(s,speed=1){play(s.notes,{...s.opts,speed})}
 if(key==='I2'){
  const pos=row.chordStart??=[0,2]
  function draft(){
   const s=structuredClone(pair[1])
   for(const n of s.notes)n.start=pos[n.start===1?0:1]
   return s
  }
  const groups=[]
  function show(){groups.forEach((line,i)=>[...line.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(pos[i]===j))))}
  for(const [i,word] of ['第一个和弦','第二个和弦'].entries()){
   el(root,'b',word);const bar=el(root,'div','','row');groups.push(bar)
   for(let j=0;j<4;j++)button(bar,'第 '+(j+1)+' 拍',()=>{pos[i]=j;show();save();hear(draft());say('现在在第 '+(pos[0]+1)+'、'+(pos[1]+1)+' 拍弹。试着跟唱。')})
  }
  show()
  const bar=el(root,'div','','row')
  button(bar,'听示范',()=>hear(pair[1]));button(bar,'听我的伴奏',()=>hear(draft()),'go')
  button(bar,'核对拍位',()=>{const ok=pos[0]===1&&pos[1]===3;say(ok?criterion:pos[0]!==1?'第一拍要唱“啦”。让第一个和弦晚一拍进入。':'第三拍要唱“啦”。让第二个和弦在它之后响。',ok)})
  stop();return true
 }
 if(key==='T44'||key==='T45'){
  const seq=row.sections??=(key==='T44'?[0,1]:[0,1,0,1])
  const clips=key==='T45'?pair:pair.map((_,part)=>({notes:pair[0].notes.filter(n=>Math.floor(n.start/4)===part).map(n=>({...n,start:n.start-part*4})),opts:{endBeat:4}}))
  const bar=el(root,'div','','row')
  function draw(){bar.replaceChildren();seq.forEach((v,i)=>button(bar,(i+1)+' · '+'AB'[v],()=>{seq[i]=1-v;draw();save()}))}
  draw();el(root,'p','点字母切换这一组的材料。','muted')
  const ctl=el(root,'div','','row')
  if(key==='T44')button(ctl,'加上或移除末段',()=>{if(seq.length===2)seq.push(0);else seq.pop();save();draw()})
  button(ctl,'播放排列',()=>{let beats=0;const ns=[];for(const v of seq){ns.push(...clips[v].notes.map(n=>({...n,start:n.start+beats})));beats+=clips[v].opts.endBeat}play(ns,{endBeat:beats,bpm:100})},'go')
  button(ctl,'核对顺序',()=>{const ok=seq.join('')===(key==='T44'?'010':'0101');say(ok?criterion:'现在的顺序是 '+seq.map(v=>'AB'[v]).join(' ')+'，再对照题目改一处。',ok)})
  stop();return true
 }
 if(!trials[key])return false
 let samples=pair
 if(key==='I4')samples=[1,.35].map(d=>({notes:[0,1,2,3].flatMap(i=>[60,67].map(n=>ev(n,i,d,.45,'melody',{instrument:'guitar'}))),opts:{endBeat:4,bpm:84}}))
 const heard=row.listened??=[false,false]
 const controls=el(root,'div','','row')
 function start(i,speed=1){
  const s=samples[i];let finished=false
  play(s.notes,{...s.opts,speed},t=>{
   if(t!==-1||finished)return;finished=true
   heard[i]=true;save();mark();say(heard.every(Boolean)?'两版都听过了。'+criterion:'再听另一版，比较题目指定的地方。')
  })
 }
 const keys=trials[key].map((t,i)=>button(controls,'',()=>start(i),'go'))
 function mark(){keys.forEach((b,i)=>b.textContent=(heard[i]?'✓ ':'▶ ')+trials[key][i])}
 mark()
 if(key==='I3')for(const i of [0,1])button(controls,'半速'+trials[key][i],()=>start(i,.5))
 if(key==='I14')button(controls,'连续听两句',()=>play([...pair[0].notes,...pair[1].notes.map(n=>({...n,start:n.start+4}))],{endBeat:8,bpm:84}))
 if(key==='T7')button(controls,'两次各两拍',()=>play([ev(60,0,2),ev(60,2,2)],pair[0].opts))
 stop();return true
}
