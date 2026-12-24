import {bank,byId,catalog,units,material,noteName} from './复习题库.js'
import {record,day,due,studied,pick,plan,valid,stats} from './复习记录.js'
import {createAudioEngine} from './engine/audio.js'
const text=(parent,tag,value='',cls='')=>{
 const el=document.createElement(tag);el.className=cls;el.textContent=value;parent.append(el);return el
}
const div=(p,c)=>text(p,'div','',c)
const btn=(p,t,fn,c='')=>{const b=text(p,'button',t,c);b.type='button';b.onclick=fn;return b}
const group=(p,t)=>text(p,'h2',t)
function diagram(host,d){
 const box=div(host,'diagram')
 if(d.kind==='numbers'){text(box,'div',d.values,'digits');return}
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 420 132');box.append(svg)
 function put(t,attrs,value=''){
  const n=document.createElementNS(svg.namespaceURI,t)
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v)
  n.textContent=value;svg.append(n)
 }
 if(d.kind==='staff'){
  put('text',{x:9,y:69,fill:'currentColor','font-size':17},d.label)
  for(let k=0;k<5;k++)put('line',{x1:105,x2:400,y1:109-22*k,y2:109-22*k,stroke:'currentColor','stroke-width':1.6})
  const y=109-11*d.i
  put('ellipse',{cx:249,cy:y,rx:14,ry:9,fill:'var(--accent)',transform:'rotate(-18 249 '+y+')'})
  const x=d.i<4?262:236
  put('line',{x1:x,x2:x,y1:y,y2:y+(d.i<4?-51:51),stroke:'var(--accent)','stroke-width':2.7})
 }else{
  for(let i=0;i<3;i++){
   put('text',{x:6,y:93-i*33,fill:'currentColor','font-size':15},['Do','Re','Mi'][i])
   put('line',{x1:47,x2:413,y1:88-i*33,y2:88-i*33,stroke:'var(--border)'})
  }
  d.seq.forEach((p,i)=>{
   put('rect',{x:50+91*i,y:79-33*p,width:84,height:18,rx:5,fill:'var(--accent)'})
   put('text',{x:88+91*i,y:123,fill:'currentColor','font-size':15},i+1)
  })
 }
}
const api='/api/review'
const unitsById=new Map(units.map(u=>[u.id,u.name]))
const answer=(q,n)=>q.type==='琴键'?noteName(12+n):q.choices[n]
let installed
export function installReview(db){
 if(installed)return installed
 const classroom=!!db
 const volume=()=>Number(document.getElementById('vol')?.value??.28)
 async function refreshProgress(){
  if(classroom)return
  const response=await fetch('/api/curriculum',{cache:'no-store'})
  if(!response.ok)throw Error('curriculum')
  const progress=await response.json()
  db={entries:progress.entries||{}}
 }
 const modal=text(document.body,'dialog','','reviewHost')
 modal.id='reviewCenter';modal.setAttribute('aria-label','复习题库')
 modal.style.cssText='padding:0;border:0;border-radius:18px;width:min(1040px,96vw);max-width:none;height:min(810px,93dvh);max-height:none;overflow:hidden;background:transparent;color:inherit;box-shadow:0 22px 90px #001c3655'
 text(document.head,'style','#reviewCenter::backdrop{background:#061825aa}#reviewCenter:not([open]){display:none!important}')
 const anchor=div(modal,'reviewRoot')
 anchor.style.cssText='display:block;height:100%;width:100%;margin:0;padding:0'
 const root=anchor.attachShadow({mode:'open'})
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./复习中心.css',import.meta.url).href;root.append(css)
 const wrap=div(root,'wrap'),head=div(wrap,'head'),back=btn(head,'‹ 题库',()=>home(),'link')
 text(head,'h1','复习题库')
 const saved=btn(head,'',()=>save(),'link saved')
 saved.title='点击重新保存'
 const close=btn(head,'关闭 ×',()=>modal.close(),'close')
 const page=div(wrap,'page')
 const player=createAudioEngine()
 let data,loading,chain=Promise.resolve(),version=0,token=0,stopUI=null,run=null,view='home'
 function load(){
  if(!loading)loading=fetch(api,{cache:'no-store'}).then(res=>{
   if(!res.ok)throw Error('read')
   return res.json()
  }).then(raw=>{
   data={...raw,items:raw.items||{},history:raw.history||[]}
   if(!valid(data.run))delete data.run
   saved.textContent='本机记录'
   return data
  }).catch(e=>{loading=null;throw e})
  return loading
 }
 function save(){
  if(!data)return
  const id=++version
  saved.textContent='保存中';saved.classList.remove('bad')
  chain=chain.then(async()=>{
   if(id!==version)return
   const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
   if(!r.ok)throw Error('write')
   if(id===version)saved.textContent='已保存'
  }).catch(()=>{saved.classList.add('bad');saved.textContent='保存失败，点此重试'})
 }
 function stop(){
  token++;player.stop();stopUI?.()
 }
 function begin(kind){
  stop();stopUI=null;view=kind
  back.hidden=kind==='home'
  page.dataset.kind=kind;page.replaceChildren();page.scrollTop=0
 }
 function flip(q){
  const a=data.items[q.id]??={}
  a.star=!a.star;save()
 }
 function origin(q){return q.c.unit+'　'+q.c.title}
 function launch(list,tag){
  if(!list.length)return
  if(valid(data.run)&&data.run!==run){
   if(list.length===1&&data.run.questions[data.run.at].id===list[0].id){run=data.run;show();return}
   if(data.run.questions.length>1&&(data.run.at>0||data.run.questions[0].ok!=null)){
    data.suspended=[data.run,...(data.suspended||[])].slice(0,4)
   }
  }
  run=data.run=plan(list,tag);save();show()
 }
 const filters={range:'done',unit:'',lesson:'',type:'',source:'',mode:'mix',find:'',limit:10}
 let pageNo=0,advanced=false
 function label(parent,index,name){
  const line=text(parent,'div','','blockName')
  text(line,'i',index);text(line,'b',name)
 }
 function home(){
  if(!data)return
  begin('home');run=null
  const s=stats(data.items),now=day(),attempted=new Set(catalog.filter(c=>studied(db.entries[c.key])).map(c=>c.key))
  const eligible=bank.filter(q=>attempted.has(q.c.key)||data.items[q.id]?.attempts)
  const daily=pick(eligible,data,db,10,true)
  const hero=div(page,'hero'),words=div(hero,'words')
  label(words,1,'今日复习 · 已练过 '+attempted.size+' 课')
  const deck=div(hero,'deck')
  deck.innerHTML='<svg viewBox="880 136 125 144" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M890 160h90v110h-90zM905 160v-14h90v110h-15M908 190h54M908 225l10 10 22-24"/></svg>'
  const resume=valid(data.run)
  text(words,'h2',resume?'继续「'+data.run.label+'」':daily.length?'今天练 '+daily.length+' 题':eligible.length?'今天的复习已完成':'从第一课开始')
  text(words,'p',resume?'第 '+(data.run.at+1)+' / '+data.run.questions.length+' 题 · 已保存上次的位置':daily.length?'先复习到期和易错的题，再做已学课程中的新题。':eligible.length?'可以自选题目，或回课堂继续学习。':'完成课堂答题后，这里会按学习记录为你出题。')
  const act=div(hero,'actions')
  if(resume)btn(act,'继续练习 →',()=>{run=data.run;show()},'primary')
  else if(daily.length)btn(act,'开始复习 →',()=>launch(daily,'今日复习'),'primary')
  else if(!eligible.length)btn(act,'试练第一课',()=>launch(bank.filter(q=>q.c.key==='NB1').slice(0,5),'第一课'),'primary')
  const thisKey=classroom?location.hash.slice(1):''
  if(catalog.some(c=>c.key===thisKey))btn(act,'只练本课',()=>launch(bank.filter(q=>q.c.key===thisKey),'本课复习'))
  const waiting=(data.suspended||[]).filter(valid)
  if(waiting.length){
   const held=text(page,'details')
   text(held,'summary','更早的未完成练习 · '+waiting.length+' 轮')
   for(const item of waiting)btn(held,item.label+' · '+(item.at+1)+' / '+item.questions.length,()=>{
    data.suspended=waiting.filter(x=>x!==item)
    if(valid(data.run))data.suspended.unshift(data.run)
    run=data.run=item;save();show()
   },'link')
  }
  label(page,2,'按状态找题')
  const cards=div(page,'cards')
  const modes=[['mix','全部题目',bank.length],['due','到期复习',s.due.length],['wrong','错题本',s.wrong.length],['star','收藏',s.stars.length],['stable','已巩固',s.stable.length]]
  const switches=[]
  for(const [key,label,n] of modes){
   const b=btn(cards,'',()=>{
    Object.assign(filters,{mode:key,range:'all',unit:'',lesson:'',source:'',type:'',find:''})
    pageNo=0;home()
   },'card')
   text(b,'strong',n);text(b,'span',label)
   b.setAttribute('aria-pressed',String(filters.mode===key&&(key!=='mix'||filters.range==='all')))
   switches.push(b)
  }
  const title=div(page,'row')
  label(title,3,'自选练习')
  btn(title,'查看记录 · 已答 '+s.done.length+' 题',history,'link')
  const grid=div(page,'filters')
  function select(label,key,choices,parent=grid){
   const l=text(parent,'label',label),el=text(l,'select')
   el.setAttribute('aria-label',label)
   for(const [k,v] of choices)el.add(new Option(v,k))
   el.value=filters[key]
   el.onchange=()=>{
    filters[key]=el.value
    if(key==='unit'){filters.lesson='';fillLessons()}
    pageNo=0;list()
   }
   return el
  }
  select('范围','range',[['done','已练课程'],['seen','浏览过的课'],['all','全部课程']])
  select('章节','unit',[['','全部九节'],...units.map(u=>[u.id,u.id+' '+u.name])])
  const extra=div(grid,'extras')
  const cl=select('课程','lesson',[],extra)
  function fillLessons(){
   cl.replaceChildren(new Option('全部课程',''))
   for(const c of catalog)if(!filters.unit||c.unit===filters.unit)cl.add(new Option(c.unit+' '+c.title,c.key))
   cl.value=filters.lesson
  }
  fillLessons()
  select('题型','type',[['','不限题型'],...['听辨','概念','应用','琴键','读图'].map(k=>[k,k])])
  const expand=btn(grid,'更多筛选',()=>{advanced=!advanced;toggle()},'link moreFilter')
  grid.append(extra)
  function toggle(){
   extra.hidden=!advanced
   expand.setAttribute('aria-expanded',String(advanced))
   expand.textContent=advanced?'收起筛选':(filters.find||filters.lesson||filters.source?'更多筛选 · 已选':'更多筛选')
  }
  toggle()
  select('来源','source',[['','课堂与换例'],['课堂','课堂原题'],['换例','新增换例']],extra)
  const search=text(extra,'input');search.type='search';search.placeholder='搜课名或题干，如「音高」';search.setAttribute('aria-label','搜索题目');search.value=filters.find
  const bar=div(page,'row controls'),count=text(bar,'b')
  select('每轮','limit',[[5,'5 题'],[10,'10 题'],[20,'20 题'],[50,'50 题'],[9999,'全部']],bar)
  let matches=[]
  const go=btn(bar,'组卷练习',()=>launch(pick(matches,data,db,Number(filters.limit),false),modes.find(m=>m[0]===filters.mode)[1]),'primary')
  const body=div(page,'list'),tail=div(page,'row')
  search.oninput=()=>{filters.find=search.value;pageNo=0;list()}
  function list(){
   const {mode,range,unit,lesson,type,source,find}=filters
   matches=bank.filter(q=>{
    const a=data.items[q.id]
    return (mode==='mix'||mode==='due'&&due(a,now)||mode==='stable'&&a?.level>=3||mode==='wrong'&&a?.wrong||mode==='star'&&a?.star)
     &&(range==='all'||(range==='seen'?!!db.entries[q.c.key]:attempted.has(q.c.key))||a?.attempts)
     &&(!unit||q.c.unit===unit)&&(!lesson||q.c.key===lesson)&&(!type||q.type===type)&&(!source||q.source===source)
     &&(q.c.title+q.text+q.c.label+unitsById.get(q.c.unit)).toLowerCase().includes(find.trim().toLowerCase())
   })
   const pages=Math.max(1,Math.ceil(matches.length/12));pageNo=Math.min(pageNo,pages-1)
   const shown=range==='done'?'已练课程':range==='seen'?'浏览过的课':'全部课程'
   count.textContent=(mode==='mix'?shown:modes.find(m=>m[0]===mode)[1])+' · '+matches.length+' 题'
   switches[0].setAttribute('aria-pressed',String(mode==='mix'&&range==='all'))
   body.replaceChildren();tail.replaceChildren()
   bar.querySelector('label').hidden=!matches.length;go.disabled=!matches.length;go.textContent='随机练 '+Math.min(matches.length,+filters.limit)+' 题'
   if(!matches.length){
    text(body,'p',!eligible.length&&mode==='mix'&&range==='done'?'还没有已练课程。试练第一课，或从全部题目中选择。':mode==='wrong'?'当前没有符合条件的错题。课堂和复习中新答错的题会自动收录。':'没有符合条件的题目，可以更换范围或清除筛选。','muted')
    btn(body,'查看全部题目',()=>switches[0].click())
   }
   for(const q of matches.slice(pageNo*12,pageNo*12+12)){
    const a=data.items[q.id],line=div(body,'item')
    const button=btn(line,'',()=>launch([q],'单题练习'),'entry')
    text(button,'small',origin(q)+'　·　'+q.type+'　'+q.source+(a?.wrong?'　待纠错':a?.level>=3?'　已巩固':a?.attempts?'　已练':''))
    text(button,'span',q.text)
    const star=btn(line,a?.star?'★':'☆',()=>{flip(q);list()},'star')
    star.setAttribute('aria-label',a?.star?'取消收藏':'收藏本题')
   }
   if(pages>1){
    const jump=d=>{pageNo+=d;list();bar.scrollIntoView({block:'start'})}
    btn(tail,'上一页',()=>jump(-1)).disabled=pageNo===0
    text(tail,'small',(pageNo+1)+' / '+pages)
    btn(tail,'下一页',()=>jump(1)).disabled=pageNo===pages-1
   }
  }
  list()
 }
 function history(){
  begin('history')
  group(page,'复习记录')
  text(page,'p','答错的题会进入错题本。当天重做可订正，之后在两个不同的复习日答对才能移出。连续通过三次到期复习，标记为已巩固。')
  text(page,'p','复习间隔依次为 1、3、7、14、30、60 天。这里只统计题库启用后的作答。旧记录只用于安排课程范围和优先顺序。','muted')
  for(const u of units){
   const qs=bank.filter(q=>q.c.unit===u.id),a=qs.map(q=>data.items[q.id]).filter(x=>x?.attempts)
   const row=div(page,'row result')
   text(row,'b',u.id+' '+u.name);text(row,'span','已练 '+a.length+' / '+qs.length+'　待纠错 '+a.filter(x=>x.wrong).length)
  }
  group(page,'最近完成')
  if(!data.history.length)text(page,'p','完成一轮后，这里会显示本轮答对的题数和错题。')
  for(const x of data.history.slice(0,20)){
   const row=div(page,'row result')
   text(row,'span',new Date(x.date).toLocaleDateString()+' · '+x.label+'　'+x.right+' / '+x.total)
   const misses=x.errors.map(id=>byId.get(id)).filter(Boolean)
   if(misses.length)btn(row,'重练 '+misses.length+' 题',()=>launch(misses,'历史错题'))
  }
 }
 function show(){
  begin('question')
  const x=run.questions[run.at],q=byId.get(x.id)
  const card=div(page,'question')
  const top=div(card,'row')
  text(top,'small',run.label+'　·　'+(run.at+1)+' / '+run.questions.length+'　·　'+q.type)
  const star=btn(top,'',()=>{flip(q);mark()},'link')
  const mark=()=>star.textContent=data.items[q.id]?.star?'★ 已收藏':'☆ 收藏'
  mark()
  const progress=text(card,'progress');progress.max=run.questions.length;progress.value=run.at+Number(x.ok!=null)
  text(card,'h2',q.text,'stem')
  if(q.diagram)diagram(card,q.diagram)
  const sound=div(card,'sound'),state=text(card,'p','','muted')
  state.setAttribute('role','status')
  const heard=new Set()
  const missing=()=>[...(q.audio||'')].filter(tag=>!heard.has(tag)).join('、')
  let samples,skip,textOnly=false
  if(q.audio){
   samples=material(q)
   const buttons=[]
   const play=async i=>{
    stop()
    const id=++token,clip=samples[i],tag='AB'[i]
    buttons[i].classList.add('playing')
    state.classList.remove('needListen')
    state.textContent='正在播放 '+tag
    player.setVolume(volume())
    const finish=()=>{
     if(id!==token)return
     buttons[i].classList.remove('playing')
     buttons[i].classList.add('heard')
     heard.add(tag)
     state.classList.remove('needListen')
     state.textContent='已听完 '+tag+'。'+(x.ok!=null?'可以重播。':textOnly?'已选择只按文字作答。':missing()?'还要听完 '+missing()+'。':'现在可以作答，也可以重听。')
    }
    try{await player.play(clip.notes,{bpm:84,reverb:0,...clip.opts},{onEnd:finish})}
    catch{if(id===token){buttons[i].classList.remove('playing');state.textContent=x.ok==null?'未能播放。请重试，或选择「只按文字作答」。':'未能播放，请重试。'}}
   }
   for(const v of q.audio){
    const i='AB'.indexOf(v)
    buttons[i]=btn(sound,'▶ 听 '+v,()=>play(i),'listen')
   }
   btn(sound,'停止',stop)
   skip=btn(sound,'只按文字作答',()=>{
    textOnly=!textOnly
    skip.setAttribute('aria-pressed',String(textOnly))
    state.classList.remove('needListen')
    state.textContent=textOnly?'本题可以直接选答案。':missing()?'请先听完 '+missing()+'。':'已听完，可以作答。'
   },'link textOnly')
   skip.setAttribute('aria-pressed','false')
   stopUI=()=>{
    for(const b of buttons)if(b)b.classList.remove('playing')
    state.classList.remove('needListen')
    state.textContent='已停止。'+(x.ok==null&&!textOnly&&missing()?'请听完 '+missing()+' 再作答。':'')
   }
   state.textContent=q.audio==='AB'?'分别听 A 和 B，再选择。可以重听。':'点「听 '+q.audio+'」后作答，可以重听。'
  }else{sound.remove();state.textContent=q.type==='琴键'?'在琴键上直接作答。点击后会听见这个音。':'选出最符合题意的一项。'}
  const key=q.type==='琴键',correct=key?q.pos:0,opts=div(card,key?'keyboard':'options')
  if(!key&&x.order.length===2&&q.choices.every(t=>t.length<=14))opts.classList.add('briefPair')
  const keys=[]
  function choose(i){
   if(x.ok!=null)return
   if(i!==-1&&!textOnly&&missing()){
    state.textContent='请先听完 '+missing()+' 再选择。也可以点「只按文字作答」。'
    state.classList.add('needListen')
    const view=page.getBoundingClientRect(),r=sound.getBoundingClientRect()
    if(r.top<view.top||state.getBoundingClientRect().bottom>view.bottom)page.scrollTop+=r.top-view.top-8
    return
   }
   stop()
   if(key){
    player.setVolume(volume())
    player.playOne(60+i,{instrument:'piano',dur:.5}).catch(()=>{})
   }
   x.chosen=i;x.ok=i===correct
   record(data,q.id,x.ok,'复习')
   save();reveal()
  }
  if(key){
   const all=Array.from({length:q.hi-q.lo+1},(_,i)=>q.lo+i),white=all.filter(i=>![1,3,6,8,10].includes(i%12))
   let n=0
   for(const i of all){
    const black=!white.includes(i)
    const b=btn(opts,'',()=>choose(i),black?'black':'white')
    b.setAttribute('aria-label','从左数第 '+(i+1)+' 键')
    if(['L4','R2'].includes(q.c.code)&&!black)b.textContent=noteName(12+i).replace(/\d/g,'')
    b.style.width=(black?.64:1)*100/white.length+'%';b.style.left=(n-(black?.32:0))*100/white.length+'%'
    if(!black)n++
    keys.push([b,i])
   }
  }else{
   for(const [j,i] of x.order.entries()){
    const b=btn(opts,'',()=>choose(i),'choice')
    text(b,'b',String(j+1));text(b,'span',q.choices[i])
    keys.push([b,i])
   }
  }
  const footer=div(card,'row answerRow')
  if(q.audio&&q.focus){
   const hint=text(footer,'details','','cue')
   text(hint,'summary','听哪里？');text(hint,'p',q.focus)
  }
  btn(footer,'还不会，查看解析',()=>choose(-1),'link')
  const result=div(card,'explanation')
  result.hidden=true
  function reveal(){
   progress.value=run.at+1
   if(q.audio){skip.hidden=true;state.textContent='可以重播，对照解析再听一遍。'}
   else state.hidden=true
   for(const [b,i] of keys){
    b.disabled=true
    if(key)b.textContent=noteName(12+i)
    if(i===correct)b.classList.add('good')
    if(i===x.chosen&&!x.ok)b.classList.add('bad')
    if(!key&&i===correct)b.firstElementChild.textContent='✓'
    if(!key&&i===x.chosen&&!x.ok)b.firstElementChild.textContent='×'
   }
   footer.remove()
   result.hidden=false;result.classList.toggle('retry',!x.ok);result.setAttribute('role','status')
   text(result,'b',x.ok?'答对了':x.chosen===-1?'已加入错题本':'再看一遍 · 已加入错题本')
   if(!x.ok)text(result,'p',(x.chosen===-1?'':'你选了「'+answer(q,x.chosen)+'」。')+'正确答案是「'+answer(q,correct)+'」。')
   text(result,'p',q.why)
   const ref=text(result,'details')
   text(ref,'summary','回顾讲解 · '+origin(q))
   text(ref,'p',q.c.body)
   if(q.c.example)text(ref,'p',q.c.example)
   btn(ref,'打开原课',()=>{modal.close();if(!classroom){location.assign('学程.html#'+q.c.key);return}if(location.hash==='#'+q.c.key)document.querySelector('.readPages:not(.now)')?.click();else location.hash=q.c.key},'link')
   const row=div(card,'row answerRow')
   const dueDay=data.items[q.id].due-day()
   text(row,'small',dueDay<=0?'今天可以重练':(dueDay===1?'明天':dueDay+' 天后')+'再复习')
   const last=run.at===run.questions.length-1
   const next=btn(row,last?'查看结果':'下一题 →',()=>{
    if(last)return complete()
    run.at++;save();show()
   },'primary')
   // 在弹窗内部按内容块定位，保留整行题干。长题先呈现解析，再留出下一题按钮。
   const viewport=page.getBoundingClientRect(),end=row.getBoundingClientRect().bottom
   if(end>viewport.bottom-6){
    const blocks=[progress,...card.querySelectorAll('.stem,.diagram,.sound,.options,.keyboard')]
    const first=blocks.find(el=>end-el.getBoundingClientRect().top<=viewport.height-16)||result
    const delta=first.getBoundingClientRect().top-viewport.top-8
    const gap=Math.ceil(page.scrollTop+delta+page.clientHeight-page.scrollHeight)
    if(gap>0)card.style.marginBottom=gap+'px'
    page.scrollTop+=delta
   }
   next.focus({preventScroll:true})
  }
  if(x.ok!=null)reveal()
 }
 function complete(){
  begin('result')
  const errors=run.questions.filter(x=>!x.ok).map(x=>x.id)
  const total=run.questions.length,right=total-errors.length
  const row={date:Date.now(),right,total,errors,label:run.label}
  data.history=[row,...data.history].slice(0,60);delete data.run;run=null;save()
  const card=div(page,'question')
  text(card,'small',row.label+' · 本轮完成')
  text(card,'h2','答对 '+right+' / '+total+' 题','stem')
  text(card,'p',errors.length?'先看错在哪，再试一遍。今天订正后，明天还会再见到这些题。':'本轮全部答对。下次到期后会自动加入复习。')
  const controls=div(card,'actions')
  if(errors.length)btn(controls,'再练错题',()=>launch(errors.map(id=>byId.get(id)),'错题订正'),'primary')
  btn(controls,'回到题库',home)
  for(const id of errors){
   const q=byId.get(id),d=text(card,'details','','result')
   text(d,'summary',q.text)
   text(d,'b',origin(q)+'　·　'+answer(q,q.type==='琴键'?q.pos:0))
   text(d,'p',q.why)
  }
 }
 let opening=0
 async function open(){
  if(modal.open)return
  document.dispatchEvent(new Event('musicstop'))
  const ticket=++opening
  for(const el of document.querySelectorAll('audio,video'))if(!el.paused)el.pause()
  modal.showModal();begin('home');text(page,'p','正在读取复习进度…')
  try{
   if(!classroom){await chain;if(!saved.classList.contains('bad'))loading=null}
   await Promise.all([refreshProgress(),load()])
   if(modal.open&&opening===ticket)home()
  }
  catch{if(!modal.open||ticket!==opening)return;page.replaceChildren();text(page,'p','未能读取复习记录。已保留原记录，请重新打开。')}
 }
 installed=open
 modal.onclose=()=>{if(!modal.open){stop();run=null}}
 document.addEventListener('musicstop',stop)
 if(classroom)document.addEventListener('sy-review',open)
 window.addEventListener('keydown',e=>{
  if(!modal.open)return
  e.stopImmediatePropagation()
  if(e.isComposing||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.composedPath()[0]?.matches?.('input,select,textarea'))return
  if(view==='question'&&/^[1-4]$/.test(e.key))root.querySelectorAll('.choice')[+e.key-1]?.click()
 },true)
 window.addEventListener('hashchange',()=>{if(modal.open)modal.close()})
 if(!classroom)return open
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href$="#review"]')
  if(a){e.preventDefault();open()}
 },true)
 if(location.hash==='#review'){
  historyReplace();open()
 }
 function historyReplace(){window.history.replaceState(null,'',location.pathname+location.search+'#home')}
 document.addEventListener('sy-review-answer',async e=>{
  const {id,ok}=e.detail
  if(!byId.has(id))return
  try{await load();record(data,id,ok,'课堂');save()}catch{console.warn('复习记录暂时不可用')}
 })
 return open
}
