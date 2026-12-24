// 教程排版：左上标题、右侧翻页、课程目录。
// 只安排已有控件的位置和显隐，不判题、不改写学习记录。
import './界面反馈.js'
import {lecture} from './课内翻页.js'
import {showLecture,prepareView} from './课堂视图.js'
const html=document.documentElement,body=document.body,$=k=>document.getElementById(k),room=html.dataset.page
const make=(tag,cls='',text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n}
const note={get(k){try{return sessionStorage.getItem(k)}catch{return null}},set(k,v){try{sessionStorage.setItem(k,v)}catch{}}}

/* ---------- 外框 ---------- */
const bar=make('div','tutBar'),title=make('a','tutTitle'),status=make('span','tutStatus')
bar.append(title)
const arrow=(cls,sign,name)=>{const b=make('button','turn '+cls);b.type='button';b.append(make('i','',sign),make('span'));b.dataset.name=name;return b}
const prev=arrow('turnPrev','‹','上一页'),next=arrow('turnNext','›','下一页')
const foot=make('nav','tutPages');foot.setAttribute('aria-label','本单元的页')
const live=make('p','srOnly');live.setAttribute('role','status')
// 原有课程目录（含复习、七步清单）平时收起，从底栏页签左侧打开。悬浮工具由 悬浮工具.js 负责，这里不重复。
const opener=make('button','railOpen','目录');opener.type='button';opener.setAttribute('aria-controls','unitRail');opener.setAttribute('aria-expanded','false')
const drawer=make('div','unitRail');drawer.id='unitRail';drawer.hidden=true
const paging=make('div','lessonPaging')
bar.append(status)
paging.append(opener,foot)
body.append(bar,drawer,prev,next,paging,live)
function showRail(open,focus=true){
 drawer.hidden=!open;opener.setAttribute('aria-expanded',String(open));opener.title=open?'收起目录':'本节课程目录';opener.setAttribute('aria-label',opener.title)
 if(open){const now=drawer.querySelector('.sel,.active,[aria-current=page]');if(now){drawer.scrollTop+=now.getBoundingClientRect().top-drawer.getBoundingClientRect().top-drawer.clientHeight*.4;if(focus)now.focus({preventScroll:true})}}
 else if(focus)opener.focus()
}
opener.onclick=()=>showRail(drawer.hidden)
drawer.addEventListener('click',e=>{if(e.target.closest('a,button:not(#rev)'))showRail(false,false)})
document.addEventListener('pointerdown',e=>{if(!drawer.hidden&&!e.target.closest('.unitRail,.railOpen'))showRail(false,false)})

/* ---------- 翻页 ---------- */
let set=null,at=0
// 宽窗把相关内容分栏放进同一页。窗口太小放不下时，才退回逐块翻页。
const wide=()=>innerWidth>=1100&&innerHeight>=600
const arrange=layout=>{html.classList.toggle('dense',!!layout);if(layout)set.stage.dataset.layout=layout;else delete set.stage.dataset.layout}
const list=()=>set?.drive?set.drive.pages():set?.shown||[]
const usable=p=>!p.when||p.when()
const show=els=>{for(const p of set.pages)for(const e of p.els)e.classList.toggle('offPage',!els.includes(e))}
// 相邻两组题放得下就同屏，放不下则整组移到下一页。只在进课和窗口变化时重排，答题途中不跳动。
function pack(all){
 const out=[];arrange()
 for(const p of all){
  const last=out.at(-1)
  if(p.join&&last?.joined!==undefined){
   show([...last.els,...p.els])
   if(set.stage.scrollHeight<=set.stage.clientHeight-(p.slack??40)){last.els.push(...p.els);if(!p.quiet)last.name+=' · '+p.name;continue}
  }
  out.push({name:p.name,els:[...p.els],joined:p.join||p.base?true:undefined})
 }
 // 一组练习本身超出一屏时，先填写、再弹奏。
 return out.flatMap(p=>{
  if(!p.els.some(e=>e.querySelector('.partPlay')))return [p]
  show(p.els);p.els.forEach(e=>delete e.dataset.part)
  return set.stage.scrollHeight>set.stage.clientHeight?['write','play'].map((part,j)=>({...p,name:['填写','弹奏'][j],part})):[p]
 })
}
function fit(){html.classList.add("studyMeasuring");try{fitOriginal()}finally{html.classList.remove("studyMeasuring")}}
function fitOriginal(){
 if(!set)return
 if(set.drive){set.drive.measure();paint(set.drive.at());return}
 // 新版课使用同一个导航。长谱例单列，窄窗把题目和操作分开。
 if(set.key?.startsWith('N')&&set.dense){
   const before=set.shown?.[at]?.els[0]
   const groups=innerWidth-(html.hasAttribute('data-docked')?386:0)<900
      ?[['讲解','read',['讲解','看图试听','小结']],['判断','ask',['判断']],['动手练习','do',['练习']]]
      :[['讲解','read',['讲解','看图试听','小结']],['练习','practice',['判断','练习']]]
   if(set.pages.some(p=>p.name==='谱例'&&usable(p)))groups.splice(1,0,['谱例','score',['谱例']])
   if(set.pages.some(p=>p.name==='词典'&&usable(p)))groups.splice(1,0,['词典','words',['词典']])
   set.shown=groups.map(([name,layout,keys])=>({name,layout,els:set.pages.filter(p=>keys.includes(p.name)).flatMap(p=>p.els)}))
   const target=set.shown.findIndex(p=>p.els.includes(before))
   const saved=note.get('section:'+set.key)||set.book?.record?.row?.reading?.layout
   const savedPage=set.shown.findIndex(p=>p.layout===saved)
   paint(target>=0?target:savedPage>=0?savedPage:Math.min(at,set.shown.length-1))
   return
 }
 const keep=set.shown?.[at]?.els[0],part=set.shown?.[at]?.part
 const tall=()=>set.stage.scrollHeight>set.stage.clientHeight+2
 // dense 里可给多套方案，从最紧凑的一套试起，整套放得下才用。
 const gather=d=>{
  const own=d.of.map(n=>set.pages.find(p=>p.name===n)).filter(p=>p&&usable(p)),els=[...own.flatMap(p=>p.els),...d.recap||[]]
  els.forEach(e=>delete e.dataset.part);arrange(d.layout);show(els)
  return {own,page:{name:d.name,els,layout:d.layout},over:tall()}
 }
 if(wide()&&set.dense){
  const plans=set.dense.map(plan=>plan.map(gather)),best=plans.find(plan=>plan.every(g=>!g.over))||plans.at(-1)
  set.shown=best.flatMap(g=>g.over?pack(g.own):[g.page])
 }else set.shown=pack(set.pages.filter(usable))
 let i=set.shown.findIndex(p=>p.els.includes(keep)&&p.part===part)
 if(i<0&&keep)i=set.shown.findIndex(p=>p.els.includes(keep))
 paint(i<0?Math.min(at,set.shown.length-1):i)
}
function paint(i,moved=false){
 at=i
 const pages=list(),page=pages[at]
 if(!set||!page)return
 if(!set.drive){
  arrange(page.layout);show(page.els)
  if(set.book){
   set.book.close()
   if(page.layout==='read')showLecture(set.book)
   if(moved)set.book.move(set.book.index,page.layout)
  }
  if(set.key?.startsWith('N'))note.set('section:'+set.key,page.layout)
  for(const e of page.els)page.part?e.dataset.part=page.part:delete e.dataset.part
  // 刷新或绕去工具再回来时停在原页；逐块翻页时，已走到最后一页的，下次从讲解开始。
  if(set.key)note.set('page:'+set.key,String(at===pages.length-1&&!page.layout?0:at))
 }
 const can=set.drive?{back:set.drive.canBack(),on:set.drive.canNext()}:{back:at>0,on:at<pages.length-1}
 const label=(b,ok,text,why)=>{b.disabled=!ok;b.lastChild.textContent=ok?text:why||'';b.setAttribute('aria-label',b.dataset.name+(text?'，'+text:''));b.title=ok?b.dataset.name:why||''}
 label(prev,can.back,set.drive?.backName()||pages[at-1]?.name||'')
 label(next,can.on,pages[at+1]?.name||'',at<pages.length-1?set.drive?.why?.()||'':'')
 // 章节名归中间页签，翻页按钮说明方向。
 if(!set.key?.startsWith('N')){
   if(can.back&&pages.some(p=>p.name===prev.lastChild.textContent))prev.lastChild.textContent='上一步'
   if(can.on&&pages.some(p=>p.name===next.lastChild.textContent))next.lastChild.textContent='下一步'
 }
 next.classList.toggle('ready',!!can.on)
 if(set.key?.startsWith('N')){
   title.removeAttribute('href');title.removeAttribute('title')
   prev.lastChild.textContent=can.back?'上一步':'返回章节'
   next.lastChild.textContent=can.on?'去'+pages[at+1].name:'下一课'
   prev.disabled=next.disabled=false
   prev.setAttribute('aria-label',can.back?'上一步':'返回章节')
   next.setAttribute('aria-label',can.on?'去'+pages[at+1].name:$('next').textContent)
   next.lastChild.textContent=next.getAttribute('aria-label').replace(' →','')
   prev.title=prev.getAttribute('aria-label')
   next.title=next.getAttribute('aria-label')
 }
 if(set.book&&page.layout==='read'){
  const {index,pages:lessons}=set.book
  if(index>0)prev.lastChild.textContent=prev.title='上一页'
  if(index+1<lessons.length)next.lastChild.textContent=next.title='下一页'
  prev.setAttribute('aria-label',index?'上一页，'+lessons[index-1].title:'返回章节')
  if(index+1<lessons.length)next.setAttribute('aria-label','下一页，'+lessons[index+1].title)
 }
 foot.replaceChildren(...pages.map((p,j)=>{
  const b=make('button',j===at?'now':'',p.name);b.type='button'
  if(j===at)b.setAttribute('aria-current','page')
  b.disabled=set.drive?!set.drive.canGo(j):false
  b.onclick=()=>go(j)
  if(set.book&&p.layout==='read')set.book.select(b,j===at,i=>readStep(i))
  return b
 }))
 syncPractice()
 if(moved){
  set.stage.scrollTop=0
  live.textContent=set.book&&page.layout==='read'?('讲解第 '+(set.book.index+1)+' 页，'+set.book.pages[set.book.index].title):'第 '+(at+1)+' 页，共 '+pages.length+' 页，'+page.name
  if(document.activeElement===body||document.activeElement?.disabled)foot.querySelector('.now')?.focus()
 }
}
function flowAction(){
 if(!set?.key?.startsWith('N')||set.stage!==$('lessonPage'))return
 return set.stage.courseRecord?.flow?.(list()[at]?.layout)
}
function syncPractice(){
 const action=flowAction()
 if(!action&&(!set?.key?.startsWith('N')||!['practice','ask','do'].includes(list()[at]?.layout)))return
 const name=action?.[0]||$('next').textContent.replace(' →','')
 next.disabled=false;next.lastChild.textContent=name
 next.title=name;next.setAttribute('aria-label',name)
}
document.addEventListener('sy-flow',syncPractice)
document.addEventListener('sy-flow-tab',e=>{
 if(!set?.key?.startsWith('N'))return
 const j=list().findIndex(x=>x.layout===e.detail||x.layout==='practice')
 if(j>=0&&j!==at)go(j)
})
function readStep(index){
 const book=set.book
 if(!book||!book.pages[index])return
 document.dispatchEvent(new Event('musicstop'))
 document.querySelector('#syReading .syReadingHead button')?.click()
 const direction=Math.sign(index-book.index)
 book.move(index,'read')
 paint(at,true)
 document.dispatchEvent(new CustomEvent('sy-page',{detail:{stage:set.stage,direction,quiet:true}}))
}
function go(i,arrow=false){
 if(arrow&&i>at){
  const action=flowAction()
  if(action){action[1]();return}
 }
 if(arrow&&set?.book&&list()[at]?.layout==='read'){
  const index=set.book.index+Math.sign(i-at)
  if(set.book.pages[index])return readStep(index)
 }

 if(set?.key?.startsWith('N')&&(i<0||i>=list().length)){
  document.dispatchEvent(new Event('musicstop'))
  if(i<0)location.href=set.href;else $('next').click()
  return
 }
 if(i===at||!list()[i])return
 const quiet=[...set.stage.querySelectorAll('#listen,[data-action=chooseA],#quiz,#think,music-diagram')].some(el=>el.getClientRects().length&&(el.localName!=='music-diagram'||el.running))
 const direction=Math.sign(i-at),stage=set.stage
 document.dispatchEvent(new Event('musicstop'))
 if(set.drive)set.drive.go(i);else paint(i,true)
 queueMicrotask(()=>{if(set?.stage===stage)document.dispatchEvent(new CustomEvent('sy-page',{detail:{direction,stage,quiet}}))})
}
prev.onclick=()=>go(at-1,true);next.onclick=()=>go(at+1,true)
document.addEventListener('keydown',e=>{
 if(document.querySelector('#pageIndex:popover-open, #syReading:popover-open, #appMenu:popover-open')||e.composedPath().some(n=>n.id==='sy-toolbox')||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
 if(e.key==='Escape'&&!drawer.hidden){showRail(false);return}
 if(html.classList.contains('deepOpen')||!set||!drawer.hidden||e.repeat||e.isComposing||e.target.closest('input,textarea,select,audio,iframe,[contenteditable],[role=slider]'))return
 if((e.key==='ArrowRight'||e.key==='PageDown')&&!next.disabled){e.preventDefault();go(at+1,true)}
 if((e.key==='ArrowLeft'||e.key==='PageUp')&&!prev.disabled){e.preventDefault();go(at-1,true)}
})
document.addEventListener('sy-dock',()=>{if(set?.key?.startsWith('N'))fit()})
let timer;addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(fit,120)})

export function open({stage,name,href,pages,dense,drive,key,rail,saved,start,book}){
 if(set&&set.stage!==stage){arrange();set.stage.classList.remove('stage');for(const p of set.pages||[])for(const e of p.els)e.classList.remove('offPage')}
 html.classList.add('tutorial');stage.classList.add('stage')
 title.textContent=name;title.href=href;title.title='回到本节目录'
 status.replaceChildren(...(saved?[saved]:[]))
 if(rail&&rail.parentElement!==drawer)drawer.replaceChildren(rail)
 opener.hidden=!rail;showRail(false,false)
 set?.book?.close();set={stage,pages,dense,drive,key,href,book}
 at=start??(Number(key&&note.get('page:'+key))||0)
 stage.scrollTop=0
 fit()
 document.fonts?.ready.then(()=>{if(set?.stage===stage)fit()})
}
export function close(){
 if(!set)return
 set.book?.close()
 arrange();set.stage.classList.remove('stage');html.classList.remove('tutorial');set=null;showRail(false,false)
}
export const refresh=(moved=false)=>{if(set?.drive){const i=set.drive.at();paint(i,moved&&i!==at)}}

/* ---------- 讲解页：图左、按键与说明右 ---------- */
export function splitDiagram(panel,before=[],after=[]){
 const [head,options]=panel.querySelectorAll('.animTop')
 const fig=make('div','figBox'),ctl=make('div','ctlBox')
 fig.append(head,panel.querySelector('svg'))
 ctl.append(...before,panel.querySelector('.lineInfo'),panel.querySelector('.playerBar'),options,...after)
 panel.append(fig,ctl);panel.classList.add('split')
}

// 讲解页的三块：理论、图与按键、总结。放得下就同屏，放不下则整块往后翻。
const explain=root=>{
 const [a,b,c]=['.theory','.showRow','.summary'].map(s=>root.querySelector(s))
 return [{name:'讲解',els:[a],base:true},{name:'看图试听',els:[b],join:true,quiet:true,slack:0},{name:'小结',els:[c],join:true,quiet:true,slack:0}]
}

/* ---------- 学程.html：T、I、P、X 课与九节实践 ---------- */
if(room==='学程'){
 $('lessonPage').addEventListener('click',event=>{
   if(event.target.closest('[data-cover]')&&set?.key?.startsWith('N'))fit()
 })
 splitDiagram(document.querySelector('#lessonPage music-diagram'),[$('workLabel'),$('cue')],[$('audioNote')])
 document.addEventListener('lessonready',e=>{
  const {kind,item,section}=e.detail
  prepareView(item)
  if(kind==='home')return close()
  const no=String(item.j+1).padStart(2,'0')
  if(kind==='lesson'){
   // 分类练习中的试听与停止放在同一组；只移动原按钮，不重建监听。
   const tools=$('tools')
   const transport=tools.querySelector(':scope > .row:has(.go)')
   const stop=tools.querySelector(':scope > .textBtn')
   if(transport&&stop&&tools.querySelector(':scope > .case'))transport.append(stop)
   const el=k=>document.querySelector('#lessonPage [data-sheet="'+k+'"]')
   open({stage:$('lessonPage'),book:item.key.startsWith('N')?lecture(item):null,name:section+'：'+no+' '+item.title,href:'学程.html#unit'+item.unit,key:item.key,rail:$('lessonPage').querySelector('.rail')||drawer.querySelector('.rail'),saved:$('saved'),
    dense:(()=>{const learn={name:'讲解',layout:'learn',of:['讲解','看图试听','小结','谱例','词典']},work={name:'练习',layout:'work',of:['判断','练习']};return [[learn,{...work,recap:[el('explain'),el('explain').querySelector('.theory')]}],[learn,work]]})(),
    pages:[...explain(el('explain')),{name:'谱例',els:[el('score')],when:()=>!$('scorecard').hidden&&$('scorecard').childElementCount},{name:'词典',els:[el('words')],when:()=>!$('dictionary').hidden},{name:'判断',els:[el('quiz')],base:true},{name:'练习',els:[el('task')],join:true}]})
  }else{
   const [help,banner,warm,lab,act,proof,end]=$('mission').children
   help.classList.add('missionHelp')
   open({stage:$('mission'),name:section+'：'+no+' 过渡练习与作品',href:'学程.html#unit'+item.unit,key:item.key,saved:help.querySelector('small'),
    dense:[[{name:'过渡练习',layout:'mission',of:['过渡练习','对照试听','动机']},{name:'作品自评',layout:'mission',of:['作品','记录与自评','下一步']}]],
    pages:[{name:'过渡练习',els:[banner,warm]},{name:item.p===2?'对照试听':'动机',els:[lab]},{name:'作品',els:[act]},{name:'记录与自评',els:[proof],base:true},{name:'下一步',els:[end],join:true,quiet:true,slack:0}]})
  }
 })
}

/* ---------- 练习册.html：沿用四个学习状态，只把实作拆成两页 ---------- */
if(room==='练习册'){
 const lesson=$('lesson'),reading=$('reading'),rail=document.querySelector('.rail')
 const [theory,show]=reading.querySelectorAll('article')
 splitDiagram(show.querySelector('music-diagram'),[show.querySelector('.kicker'),$('listenFor')])
 const sum=make('article','paper summary');sum.dataset.sheet='summary'
 theory.prepend($('purpose'))
 const links=make('div','summaryLinks');links.append(theory.querySelector('.source'),$('cultureLink'))
 sum.append($('contextBox'),theory.querySelector('.example'),links)
 reading.append(sum);reading.className='sheet explain'
 theory.classList.add('theory');show.classList.add('showRow')
 const apply=$('apply'),parts=explain(reading)
 // 进入听辨或实作时，把预听示范、心得展开。放不下就保持收起，由用户自己点开。
 const unfold=k=>setTimeout(()=>{
  const d=$(k)?.closest('details');if(!d||d.hidden||!wide())return
  d.open=true;if(lesson.scrollHeight>lesson.clientHeight+2)d.open=false
 })
 // 理解题出现前，用这一格说明下一步，不提前露出题目。
 const ahead=make('div','aheadBox');const listenTip=make('p');ahead.append(make('strong','','听的时候'),listenTip,make('strong','','第 2 题 · 说出原因'),make('p','','先听完 A、B 并选对，题目会出现在这里。'));$('think').before(ahead)
 let sub=0,leaf=0,reads=[{name:'讲解',els:parts.flatMap(p=>p.els)}]
 const phase=()=>$('practice').hidden?0:!apply.hidden?3:!$('think').hidden?2:1
 const resume=()=>!$('listen').hidden?1:!$('think').hidden?2:3
 // 每一项对应一屏。讲解可能按窗口高度分成两三屏；判题状态仍由 book.js 决定。
 // 宽窗里听辨与理解同屏，实作与核对同屏。
 const entries=()=>[...reads.map((r,i)=>({name:r.name,phase:0,i})),...wide()?[{name:'听辨理解',phase:1,to:2},{name:'实作核对',phase:3,i:0}]:[{name:'听辨',phase:1},{name:'理解',phase:2},{name:'实作',phase:3,i:0},{name:'核对',phase:3,i:1}]]
 const has=(e,p)=>p>=e.phase&&p<=(e.to??e.phase)
 const layout=()=>arrange(!wide()?'':phase()===0?(reads.length===1?'learn':''):phase()===3?'apply':'ear')
 const drive={
  pages(){const all=entries();if(phase()===0&&resume()>1){const e=all.slice(reads.length).find(e=>has(e,resume()));e.name='回到'+e.name}return all},
  at(){const p=phase();return entries().findIndex(e=>has(e,p)&&(p===0?e.i===leaf:p===3&&!wide()?e.i===sub:true))},
  backName:()=>phase()>=2&&(wide()||phase()===2||sub===0)?'回看讲解':'',
  canBack:()=>phase()>0||leaf>0,
  canNext(){const p=phase();return p===0||!wide()&&(p===1&&!$('next').disabled||p===3&&sub===0)},
  // 判断题答对后由原有流程进入实作，箭头只提示条件，不代替作答。
  why:()=>phase()===1?(wide()?'两题答对后翻页':'选对后翻页'):phase()===2?'答对后翻页':'',
  canGo(i){const e=entries()[i],p=phase();return has(e,p)||e.phase===0||!wide()&&e.phase===p+1&&this.canNext()||p===0&&has(e,resume())},
  go(i){
   const e=entries()[i],p=phase()
   if(e.phase===0){leaf=e.i;spread();if(p)$('readAgain').click();else sync(true)}
   else if(p===0)$('startEar').click()
   else if(e.phase<p){leaf=0;spread();$('readAgain').click()}
   else if(p===3){sub=e.i;sync(true)}
   else $('next').click()
  },
  measure(){
   if(phase()){
    layout()
    // 窄窗已答对但尚未按下一页，转回宽窗时也应进入理解题。
    if(wide()&&phase()===1&&!$('next').disabled)$('next').click()
    return
   }
   const keep=reads[leaf]?.els[0],all=parts.flatMap(p=>p.els)
   const show=els=>parts.forEach(p=>p.els[0].classList.toggle('offPage',!els.includes(p.els[0])))
   if(wide()){
    arrange('learn');show(all)
    if(lesson.scrollHeight<=lesson.clientHeight+2){reads=[{name:'讲解',els:all}];leaf=0;return}
   }
   const out=[];arrange()
   for(const p of parts){
    const last=out.at(-1)
    if(last){show([...last.els,...p.els]);if(lesson.scrollHeight<=lesson.clientHeight){last.els.push(...p.els);continue}}
    out.push({name:p.name,els:[...p.els]})
   }
   reads=out;leaf=Math.max(0,out.findIndex(r=>r.els.includes(keep)));spread()
  }
 }
 const spread=()=>parts.forEach(p=>p.els[0].classList.toggle('offPage',!reads[leaf].els.includes(p.els[0])))
 function sync(moved){lesson.dataset.sub=sub;layout();refresh(moved)}
 document.addEventListener('lessonready',e=>{
  const {item,section}=e.detail;sub=leaf=0;lesson.dataset.sub=0;listenTip.textContent=$('listenFor').textContent
  open({stage:lesson,name:section+'：'+String(item.j+1).padStart(2,'0')+' '+item.title,href:'学程.html#unit'+item.unit,rail,saved:$('save'),drive})
 })
 let was
 const watch=new MutationObserver(()=>{
  const now=phase();if(now!==3&&sub){sub=0;lesson.dataset.sub=0}
  if(was!==0&&now===0)fit();else layout()
  // 选对后，右侧第二题直接出现，不必再翻页。
  if(wide()&&now===1&&!$('next').disabled)$('next').click()
  if(was!==now&&now===1)unfold('prelude')
  if(was!==now&&now===3)unfold('memo')
  was=now;refresh(true)
 })
 for(const k of ['practice','reading','listen','think','apply'])watch.observe($(k),{attributes:true,attributeFilter:['hidden']})
 watch.observe($('next'),{attributes:true,attributeFilter:['disabled']})
}

/* ---------- 从零开始.html：七步准备课 ---------- */
if(room==='从零开始'){
 const home=make('a','prepHome','‹ 学习地图')
 home.href='学程.html'
 bar.prepend(home)
 const lesson=$('lesson'),rail=lesson.querySelector('.rail')
 splitDiagram(lesson.querySelector('music-diagram'))
 const pages=[...explain(lesson.querySelector('[data-sheet=explain]')),{name:'试一试',els:[lesson.querySelector('[data-sheet=try]')]}]
 let last
 const sync=()=>{
  if(lesson.hidden){last=null;return close()}
  const text=$('unit').textContent.split('/').pop().trim().replace(/\s+/g,' ')
  if(!text||text===last)return
  const first=last===undefined;last=text
  open({stage:lesson.querySelector('.maincol'),name:'准备课：'+text,href:'学程.html',pages,dense:[[{name:'看与试',layout:'prep',of:['讲解','看图试听','小结','试一试']}]],rail,saved:$('note'),key:'prep'+text,start:first&&location.hash==='#step5'?9:undefined})
 }
 new MutationObserver(sync).observe($('unit'),{childList:true,characterData:true,subtree:true})
 new MutationObserver(sync).observe(lesson,{attributes:true,attributeFilter:['hidden']})
 sync()
}


