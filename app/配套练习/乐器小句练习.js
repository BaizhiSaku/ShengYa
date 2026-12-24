import {instrumentTask} from './乐器小句.js'
import {strings} from './乐器演奏.js'
import {moment} from './课堂事件.js'

const lessons={
 I3:['按顺序扫过四根弦','先听目标。按住第 5 弦的圆点，向第 2 弦划过，也可依次点四根弦。这里只核对顺序，回放按示范速度。','四个音连在一起，下扫先听低音，上扫先听高音。可以切换方向再练。'],
 R24:['用低音和拍弦接成四拍','第一拍点低 C，第三拍点 G。第二、四拍点「拍弦」。分别录入四次，回放时听有没有把低音与敲击摆反。','两个低音之间和句尾各有一下短促的制弦声。'],
 R25:['第三拍换根音','先点 C3，再点 F3。回放把每个音放两拍。跟着数四下，检查换音是不是正好在第三拍。','只有两次起音。第三拍从 C3 向上走到 F3。'],
 R26:['让根音和五音交替','在指板上依次点 C3、G3、C3、G3，每拍一个音。回听时只在回到根音的地方点头。','第一、三拍回到 C，第二、四拍走到更高的 G。'],
 I5:['给贝斯加一个过渡音','依次弹 C3、E3、F3。回放会把中间的 E3 放在第二拍后半。听它怎样接到第三拍的 F3。','E3 只有半拍。即使多弹一声，F3 仍准时进入。'],
 I4:['让第二、四拍提前收音','点音格切换一拍和半拍。第 1、3 拍响满，第 2、4 拍只响半拍。只剪音尾，四次拨弦的起点都不动。','每两个音后留半拍空隙。这里改的是时值，真实掌根闷音还会改变音色。'],
 I11:['在长短音之间换弓','四声保持原来的起点。把第一声和第三声缩短到半拍，第二声和第四声保持一拍。','你会听见短、长、短、长。留空只发生在第一和第三拍的后半。'],
 I13:['给长笛留换气的位置','点音格改变长度。只收短第二个音，让演奏者在第三拍前有半拍换气，其他三声都响满一拍。','第 2 拍后半安静，第三声仍在第 3 拍进入。'],
 I6:['给两个低音分别选奏法','第一声 C3 选拨奏，第二声 F3 选拉奏。两声都写两拍，重点听每声到第二拍时还剩多少声音。','拨弦音先响后散，拉奏能继续托住声音。选择奏法和改变音长是两种操作。'],
 I12:['上方走，低处留在原位','中提琴已经写好 E、F、G。点下面三格换大提琴的音，保留三个起音，让大提琴一直弹 C3。','中提琴向上，大提琴每拍在同一处重新起音。低音保持同一高度，不是拉一声长音。'],
 R29:['把四个低音连成一声','第一拍拉弓。点后面三格，让大提琴保持到第四拍结束。上方小提琴不用改。','整句里低音只开始一次。上面仍有四个清楚的起音。'],
 I14:['找出同一种簧管音色','先听目标，再点两件乐器分别试听。旋律、节奏相同。选最接近的一件，点核对。','这次只听乐器音色。换另一段旋律时，先听它怎么起音，再听延续时的声音。'],
 I15:['只换铜管，不换音长','两组都弹同一个和弦、保持两拍。听过目标后，点小号、圆号轮流比较，再选相符的一件。','这次没有长短提示。试着用明亮、圆润等自己的话描述区别。'],
 R28:['写 C，实际响什么音？','降 B 单簧管读到谱上的 C。点音格从 C4 往下数两个半音，听听哪个实音和目标一致。','C 到 B 是一步，B 到降 B 又是一步。软件中如果已经按实音写好，就不用再移调。'],
 I18:['低音晚两拍进来','先听目标。高音四声照旧，低音留空两拍，到第三拍才和上方一起弹，第四拍也有低音。','开头只有一条旋律，从第 3 拍才出现上下两层。'],
 L24:['只改下方的低音','上方的和弦已经写好。点每一拍的低音，前两拍放 C3，后两拍放 F3。先单听低音，再合听。','低音在第 3 拍变到 F，正好跟上方的和弦同时改变。']
}
function put(el,tag,text='',cls=''){
 const n=document.createElement(tag)
 n.textContent=text;n.className=cls
 el.append(n);return n
}
const row=p=>put(p,'div','','row')
const button=(p,label,fn,cls='')=>{
 const b=put(p,'button',label,cls)
 b.type='button';b.onclick=fn
 return b
}
export function instrumentTry({root,c,pair,engine,r,save}){
 const code=c.code,copy=lessons[code]
 if(!copy)return
 const d=put(root,'details','','instrumentTry')
 d.dataset.centerPanel='true'
 put(d,'summary',copy[0])
 const box=put(d,'div','','instExercise')
 const prompt=put(box,'p',copy[1],'body')
 const listen=row(box)
 const visual=put(box,'div','','instInstrument')
 const cells=put(box,'div','','instCells row')
 const tools=row(box)
 const status=put(box,'p','','hint')
 status.setAttribute('role','status')
 let tapping=false,task,values,cursor=0,epoch=0,timer,ui,stopWatch,heard=false,verified=false
 const saved=r.perform41
 let variant=saved?.variant===1?1:0,round=Math.max(1,Number(saved?.round)||1)
 const feedback=text=>{status.textContent=text}
 const vol=()=>Number(document.querySelector('#vol')?.value??.25)
 function persist(){r.perform41={variant,round,notes:values.slice(),checked:verified};save()}
 function resetLight(){
  epoch++;tapping=false
  clearTimeout(timer);stopWatch?.();stopWatch=null
  cells.querySelectorAll('.syNow').forEach(b=>b.classList.remove('syNow'))
  listen.querySelectorAll('button').forEach(b=>b.removeAttribute('aria-current'))
  ui?.draw({active:[],all:[],t:-1})
 }
 function stop(){
  resetLight()
  document.dispatchEvent(new Event('musicstop'))
 }
 function bind(){
  document.addEventListener('musicstop',resetLight,{once:true})
  stopWatch=()=>document.removeEventListener('musicstop',resetLight)
  return epoch
 }
 const title=()=>task.ear?'先点「听目标」，再试听各个选项。':task.pickString?'按顺序录入，听错时可以退回一声。':'点格子修改，再点「听我的」检查。'
 function picked(){
  verified=false
  delete status.dataset.result
  persist();update()
 }
 function update(){
  for(const [i,b] of [...cells.children].entries()){
   if(task.ear){
    b.setAttribute('aria-pressed',String(i===values[0]));continue
   }
   let prefix=task.pickString?'第 '+(i+1)+' 声':code==='I6'?['C3','F3'][i]:code==='R28'?'实音':'第 '+(i+1)+' 拍'
   if(['I4','I11','I13'].includes(code))prefix+=' · '+pair[0].notes[i].spelling
   b.dataset.value=task.label(values[i]);b.textContent=prefix+'　'+task.label(values[i]);b.setAttribute('aria-pressed',String(cursor===i))
  }
  mine.disabled=values.every(x=>x===null)
 }
 function enter(n){
  if(cursor===values.length){feedback('这一轮已填满。可点任一格重录，或点「重新来」。');return}
  if(!task.valid(n.pitch,cursor))return
  if(!tapping)stop()
  tapping=true
  clearTimeout(timer)
  values[cursor++]=n.pitch
  picked()
  ui.draw({active:[n],all:[n],t:0})
  engine.setVolume(vol())
  const id=stopWatch?epoch:bind()
  const original=task.work.notes.find(x=>x.pitch===n.pitch)
  engine.playOne(n.pitch,{instrument:n.instrument,track:n.track,vel:original?.vel??n.vel,dur:code==='I3' ? .85 : .52,reverb:0}).catch(()=>{if(epoch===id)feedback('载入声音失败，请重试。')})
  timer=setTimeout(()=>{if(id===epoch)resetLight()},500)
  feedback(cursor===values.length?'已录完。先听自己的顺序，再核对。':'已记 '+cursor+' 声。下一格填第 '+(cursor+1)+' 声。')
 }
 async function audition(kind,b,onlyLow=false,custom){
  stop()
  const target=kind==='目标',selection=target?task.goal:values
  if(!target&&!custom&&values.some(v=>v===null)){feedback('还有格子未填，先补齐再回听。');return}
  const opts=task.ear?{...pair[selection[0]].opts,endBeat:task.opts.endBeat}:task.opts
  if(code==='I15')opts.trackGain={...opts.trackGain,melody:selection[0]?1.23:.81}
  let notes=custom?.notes||task.build(selection)
  if(onlyLow)notes=notes.filter(n=>n.pitch<60)
  if(!notes.length)return feedback('低音格全空着，请先放入一个低音。')
  const id=bind(),times=[...new Set(notes.map(n=>n.start))].sort((a,b)=>a-b)
  if(b)b.setAttribute('aria-current','true')
  feedback('正在听'+kind+'。')
  engine.setVolume(vol())
  try{
   await engine.play(notes,custom?.opts||opts,{
    onProgress:t=>{
     if(epoch!==id||t<0)return
     const active=moment(notes,t).active
     ui?.draw({active,all:notes,t})
     if(!task.ear)for(const [i,cell] of [...cells.children].entries()){
      const index=task.pickString?times.findLastIndex(x=>x<=t):code==='I6'?Math.floor(t/2):Math.floor(t)
      cell.classList.toggle('syNow',i===index&&t<(custom?.opts||opts).endBeat)
     }
    },
    onEnd:info=>{
     if(epoch!==id)return
     resetLight()
     if(target&&info.reason==='ended')heard=true
     feedback(kind+'已听完。'+(target?title().replace('先点「听目标」，','现在'):task.ear?'选好再点核对。':'需要时可以继续改。'))
    }
   })
  }catch{if(epoch===id){resetLight();feedback('声音没有启动，请重新试听。')}}
 }
 const ref=button(listen,'▶ 听目标',()=>audition('目标',ref),'instRef')
 const mine=button(listen,'▶ 听我的',()=>audition('我的小句',mine),'instMine')
 if(['I12','I18','R29','L24'].includes(code)){
  const low=button(listen,'只听我的低音',()=>audition('低音',low,true),'instLow')
 }
 button(listen,'停止',()=>{stop();feedback('已停止。')},'instStop')
 function start(useSaved=false){
  stop()
  task=instrumentTask(code,pair,variant)
  const old=useSaved?saved?.notes:null
  values=old?.length===task.base.length&&old.every(task.valid)?old.slice():task.base.slice()
  cursor=task.pickString?values.findIndex(x=>x===null):0
  if(cursor<0)cursor=values.length
  heard=false;verified=!!(useSaved&&saved?.checked&&values.every((x,i)=>x===task.goal[i]))
  delete status.dataset.result
  if(task.ear)prompt.textContent='第 '+round+' 轮 · '+copy[1]
  if(code==='I3')prompt.textContent=variant?'从第 2 弦往第 5 弦反向划过，先响高音。回放只检查四根弦经过的顺序。':copy[1]
  visual.replaceChildren();cells.replaceChildren()
  if(task.pickString){
   const group=put(visual,'section','','syEnsemble')
   group.dataset.family=['I3','R24'].includes(code)?'guitar':'bass'
   const board=put(group,'div','','syInstrument'),bar=put(group,'div','','syPlayTools')
   ui=strings({code,box:board,tools:bar,sample:task.work,alt:!!variant,family:group.dataset.family,report:()=>{},
    play:(ns,end,label)=>{if(ns.length===1)enter(ns[0]);else audition('扫弦示范',null,false,{notes:ns,opts:{...task.opts,endBeat:end}})}})
   if(code==='I3')for(const b of bar.children)b.textContent='示范 '+b.textContent
  }else visual.hidden=true
  for(let i=0;i<(task.ear?task.names.length:values.length);i++){
   const b=button(cells,task.ear?task.names[i]:'',()=>{
    if(task.pickString){cursor=i;update();feedback('下一声写在第 '+(i+1)+' 格。');return}
    stop()
    if(task.ear){values[0]=i;cursor=i;picked();audition(task.names[i],null);return}
    cursor=i
    values[i]=(values[i]+1)%task.names.length
    picked()
    feedback(code==='R29'?'起音要重新拉弓，保持则接着上一声。':'已改为「'+task.label(values[i])+'」。点「听我的」听整句。')
   })
   if(code==='R29'&&i===0)b.disabled=true
  }
  update()
  feedback(verified?'上次已核对。'+copy[2]:title())
 }
 function grade(){
  stop()
  if(task.ear&&!heard&&verified)return feedback('上次已核对。想再练一次，请听目标或换一道。')
  if(task.ear&&!heard)return feedback('还没完整听过目标。听完后对照两件乐器，再核对。')
  const i=values.findIndex((x,j)=>x!==task.goal[j])
  verified=i===-1
  status.dataset.result=verified?'ok':'retry'
  if(verified)feedback('核对通过。'+copy[2])
  else if(task.ear)feedback(values[0]===null?'先选择一种乐器。':'再听一次目标。先听开头，再把注意力放在声音持续的部分。')
  else{
   cursor=i;update()
   feedback('先看第 '+(i+1)+' 格。'+(values[i]===null?'这里还没有声音。':('现在是「'+task.label(values[i])+'」。'))+(task.pickString?'下一次弹奏会改写这一格。':'点这一格切换，再听整句。'))
  }
  persist()
 }
 button(tools,'核对',grade,'instGrade')
 const undo=button(tools,'退一声',()=>{
  stop()
  if(cursor===0){feedback('已在第一个位置。');return}
  values[--cursor]=null;picked();feedback('下一声写在第 '+(cursor+1)+' 格。')
 })
 button(tools,'重新来',()=>{start();persist()},'instReset')
 let change
 if(code==='I3'||identifyCode())change=button(tools,identifyCode()?'换一道':'换成上扫',()=>{
  if(identifyCode())round++
  variant=code==='I3'?1-variant:Math.floor(Math.random()*2)
  start();persist()
  if(code==='I3')change.textContent=variant?'换成下扫':'换成上扫'
 })
 function identifyCode(){return ['I14','I15'].includes(code)}
 let initialized=false
 d.addEventListener('toggle',()=>{
  if(!d.open){if(initialized)stop();return}
  if(initialized){feedback(verified?'已核对。'+copy[2]:title());return}
  initialized=true
  if(identifyCode()&&saved?.variant!==0&&saved?.variant!==1)variant=Math.floor(Math.random()*2)
  start(true);undo.hidden=!task.pickString
  if(task.ear)mine.hidden=true
  if(code==='I3')change.textContent=variant?'换成下扫':'换成上扫'
 })
}
