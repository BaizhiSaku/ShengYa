import {ev} from './engine/music.js'
function put(host,tag,text,cls){
 const el=document.createElement(tag);el.textContent=text
 if(cls)el.className=cls
 if(tag==='button')el.type='button'
 host.append(el);return el
}
const keyTasks={
 B3:[['正序 Do、Re、Mi',[60,62,64]],['倒序 Mi、Re、Do',[64,62,60]]],
 L1:[['回到开头',[60,62,64,60]],['落在第二声',[60,62,64,62]]],
 B4:[['两次各两拍',[60,-1,60,-1]],['同音四次',[60,60,60,60]]],
 L2:[['先长后短',[60,-1,60,60]]],
 B5:[['四声顺序',[60,62,64,60]]],
 B6:[['原句',[60,62,64,60]],['换尾音',[60,62,64,62]]],
 B7:[['听写 A',[60,62,64,60]],['听写 B',[60,64,62,60]]],
 L3:[['从 E 上行',[64,65,67]],['从 G 下行',[67,65,64]]],
 L4:[['C 到 D 逐键走',[60,61,62]],['E 到 F',[64,65]]],
 R2:[['从 C 往右',[60,61]],['从 D 往左',[62,61]]],
 L5:[['中央 C、低 C、高 C',[60,48,72]],['一个八度',[48,60]],['两个八度',[48,72]]],
 R3:[['A4 到 B4',[69,71]],['A4 到 A5',[69,81]]],
 R4:[['第一句',[60,62,64]],['从 D 出发',[62,64,66]]],
 R5:[['C 作 Do',[60,62,64]],['D 作 Do',[62,64,66]],['从 G 唱到 Re',[67,69]]],
 T7:[['四拍一声',[60,-1,-1,-1]],['四拍两声',[60,-1,60,-1]],['四拍四声',[60,60,60,60]]],
 L6:[['末音保持两拍',[60,62,64,65,64,62,60,-1]]],
 L10:[['第三拍休止',[60,62,0,60]]],
 T16:[['两次升 F 后还原',[66,66,65]]],
 T18:[['听写 A',[60,64,67,60]],['听写 B',[60,64,67,64]]],
 L14:[['上行音阶',[60,62,64,65,67,69,71,72]],['回到 C',[67,64,62,60]]],
 T19:[['先走白键',[55,57,59,60,62,64,65,67]],['升高第七级',[55,57,59,60,62,64,66,67]]],
 R16:[['大调前五音',[60,62,64,65,67]],['小调前五音',[60,62,63,65,67]]],
 L23:[['每个根音保持四拍',[60,65,67,60].flatMap(n=>[n,-1,-1,-1])]],
 L16:[['前三声',[60,62,64]],['改变末音',[60,62,67]]],
 L27:[['改完第三声',[60,62,64,60]]],
 L32:[['主唱四音句',[60,62,64,60]]]
}
export function challengeKeys(c,root,r,play,save,label,redraw){
 const tasks=keyTasks[c.code]
 if(!tasks)return
 const panel=put(root,'div','','syTry')
 panel.dataset.challenge=c.code
 const choices=put(panel,'div','','row')
 let check=Number.isInteger(r.targetPhrase)&&tasks[r.targetPhrase]?r.targetPhrase:0
 const named=n=>n===0?'休止':n===-1?'延长':c.code==='R2'&&n===61?(check?'D♭':'C♯'):label(n)
 const blind=['B7','T18'].includes(c.code)
 const rhythm=['B4','T7','L2'].includes(c.code)
 let expected=tasks[check][1],from=0
 const reset=()=>{
  feedback.textContent=blind?'先听示范，再从记忆里弹。检查时只提示第一处差异。':rhythm?'任选同一个白键。每格一拍，保持前一个音请点「延长」。':'本轮目标　'+expected.map(named).join(' → ')
  retry.hidden=compare.hidden=true;delete panel.dataset.result
 }
 const controls=tasks.map(([name,target],i)=>{
  const b=put(choices,'button',name);b.setAttribute('aria-pressed',String(check===i))
  b.onclick=()=>{check=i;r.targetPhrase=i;save();expected=target;controls.forEach((x,j)=>x.setAttribute('aria-pressed',String(j===i)));reset()
   if(r.played.length)feedback.textContent+='　已保留刚才的记录。想从头弹，点「重新弹」。'
  }
  return b
 })
 const row=put(panel,'div','','row')
 const aud=put(row,'button',blind?'听本轮示范':'听目标')
 const mark=put(row,'button','检查顺序')
 const compare=put(row,'button','对听这一处'),retry=put(row,'button','从这里重弹')
 const feedback=put(panel,'p','');feedback.setAttribute('role','status')
 function target(){
  const key=r.played.find(n=>n>0)||60
  return expected.map(n=>rhythm&&n>0?key:n)
 }
 function sound(seq,start=0,end=seq.length){
  const events=[]
  while(start>0&&seq[start]===-1)start--
  seq.slice(start,end).forEach((n,i)=>{if(n>0)events.push(ev(n,i,1));else if(n===-1&&events.length)events.at(-1).dur++})
  return events
 }
 const bpm=c.unit==='2.3'?80:84
 aud.onclick=()=>play(sound(target()),{bpm,endBeat:expected.length})
 panel.mobileCheck=()=>{
  const goal=target(),i=r.played.length
  if(i>=goal.length){mark.click();return panel.dataset.result==='ok'?'顺序正确':'顺序有差异，请看电脑提示'}
  if(!i)return '请选择练习范围内的键'
  if(r.played[i-1]!==goal[i-1])return '第 '+i+' 步有差异，点电脑上的「退一声」'
  return '已记录 '+i+' / '+goal.length
 }
 mark.onclick=()=>{
  const goal=target(),n=Math.max(r.played.length,goal.length)
  from=0;while(from<n&&goal[from]===r.played[from])from++
  const unit=rhythm||goal.some(k=>k<=0)?'拍':'声'
  const ok=from===n
  panel.dataset.result=ok?'ok':'retry'
  retry.hidden=compare.hidden=ok||!r.played.length
  if(ok){feedback.textContent='顺序正确。'+(tasks[check+1]?'下一步选「'+tasks[check+1][0]+'」，点「重新弹」再做一遍。':'再听一遍自己的版本，留意每个音的开头。');return}
  const got=r.played[from],want=goal[from]
  const tip=want===undefined?'目标已经结束，后面多出了记录。':got===undefined?'这里还少了一步。':want===-1?'这里应保持上一声，用「延长」代替重新按键。':want===0?'这里需要安静一拍，试试「休止」。':got<=0?'这里应有一次新的起音。':got<want?'你弹得偏低，向右找。':'你弹得偏高，向左找。'
  feedback.textContent='先查第 '+(from+1)+' '+unit+'。'+tip+(blind||want==null?'':' 目标是'+named(want)+'。')+(retry.hidden?'':' 重弹会保留前面正确的部分。')
 }
 compare.onclick=()=>{
  const goal=target(),a=Math.max(0,from-1),b=Math.min(Math.max(goal.length,r.played.length),from+2)
  let start=a;while(start>0&&(r.played[start]===-1||goal[start]===-1))start--
  const offset=b-start+1
  const first=sound(goal,start,b),second=sound(r.played,start,b).map(n=>({...n,start:n.start+offset}))
  if(first.length+second.length)play([...first,...second],{bpm,endBeat:2*offset-1})
  feedback.textContent='先听目标，再听你的记录。中间空一拍，比较第 '+(from+1)+' 个位置。'
 }
 retry.onclick=()=>{
  document.dispatchEvent(new Event('musicstop'))
  r.played=r.played.slice(0,from);redraw();save();reset()
  feedback.textContent='已保留前面 '+from+' 个位置。'+(from>=expected.length?'多余记录已去掉，点「检查顺序」核对。':'从第 '+(from+1)+' 个位置接着弹。')
 }
 reset()
 return reset
}
export function earChallenge(c,root,play){
 const kind=c.code
 const box=put(root,'div','','syTry')
 box.dataset.challenge=c.code
 const task=put(box,'b',kind==='B1'?'第二声变高了吗？':kind==='R1'?'第二声更长还是更短？':'第二遍是原来的乐器吗？')
 const line=put(box,'div','','row'),again=put(line,'button','听一组新例子')
 const feedback=put(box,'p','先听两次，想好再选。这里可以反复练习，不计入正式成绩。')
 feedback.setAttribute('role','status')
 const options=kind==='B1'?['一样高','变高了']:kind==='R1'?['更短','更长']:['同一种音色','换了音色']
 let goal,notes,last='',heard=false,firstTry=true
 let detach=()=>{}
 const answers=options.map((text,i)=>{
  const b=put(line,'button',text);b.disabled=true
  b.onclick=()=>{
   if(!heard)return
   const correct=goal===i
   feedback.textContent=correct?(firstTry?'听对了。':'这次找到了。')+(kind==='B1'?(goal?'第二声升高了。':'两声一样高。')+(notes[1].vel<notes[0].vel?'第二声更轻。':'第二声更响。'):kind==='R1'?'从开始到停下作比较，第二声'+(goal?'持续得更久。':'更早停下。'):(goal?'第二次换成元音录音，四声的顺序没有变。':'两遍都是钢琴，旋律也相同。')):'再听一次。'+(kind==='B1'?'试着把两声哼得一样响，只比高度。':kind==='R1'?'从每声开始时按住手指，听到结束就松开。':'听第一个音是敲下后音量逐渐变轻，还是像持续唱出的「啊」声。')
   box.dataset.result=correct?'ok':'retry';firstTry=false
   if(correct){answers.forEach(x=>x.disabled=true);next.hidden=false}
  }
  return b
 })
 const next=put(line,'button','换一组');next.hidden=true
 const prepare=()=>{
  let key
  do{key=Math.floor(Math.random()*12)}while(String(key)===last)
  last=String(key);goal=key%2;const base=[60,62,64][Math.floor(key/4)],loud=key%4>=2
  notes=kind==='T2'?[0,2,4,0,0,2,4,0].map((d,i)=>ev(base+d,i<4?i:i+1,.9,.58,'melody',{instrument:i>=4&&goal?'vocal':'piano'})):[
   ev(base,0,1,.48,'melody',{instrument:'sineLesson'}),ev(base+(kind==='B1'&&goal?3:0),2,kind==='R1'?(goal?1.8:.4):1,kind==='B1'?(loud?.7:.23):.48,'melody',{instrument:'sineLesson'})]
  heard=false;firstTry=true;next.hidden=true;answers.forEach(b=>b.disabled=true);delete box.dataset.result
 }
 const run=()=>{heard=false;answers.forEach(b=>b.disabled=true);feedback.textContent='正在播放，听完再选。';again.textContent='重听这一组'
  detach()
  const stopped=()=>{if(!heard)feedback.textContent='这次没听完，点「重听这一组」再试。'}
  detach=()=>document.removeEventListener('musicstop',stopped)
  play(notes,{bpm:90,endBeat:kind==='T2'?9:4},{onEnd:info=>{detach();if(info?.reason!=='ended'){feedback.textContent='这次没听完，点「重听这一组」再试。';return}heard=true;answers.forEach(b=>b.disabled=false);feedback.textContent=task.textContent}})
  document.addEventListener('musicstop',stopped,{once:true})
 }
 again.onclick=run;next.onclick=()=>{prepare();run()};prepare()
}
