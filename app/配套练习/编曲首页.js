import {emblem,staffArt} from './地图图形.js'
import {units,parts,byKey,stateOf,onward} from './新学程.js'

const $=k=>document.getElementById(k)
const node=(p,tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';n.textContent=text||'';p.append(n);return n}
const link=(p,text,url,cls='unitLink')=>{const a=node(p,'a',cls,text);a.href=url;return a}
const pad=n=>String(n).padStart(2,'0')
// 单元说明取课文第一句。课文来自现有教材，不另写一份。
const brief=t=>t.skill
// 一级只列三类，二级只列所选大类的各节与单元标题。#end 单独显示作品记录。
export function home(hash,db,old,intro){
 const prior=document.querySelector('.mapArt')
 if(prior)prior.remove()
 const previous=byKey[db.arrangementAt],get=t=>stateOf(t,db,old),finished=t=>!!get(t).task
 const missing=null
 const selected=units.find(u=>hash==='unit'+u.id)
 const phase=selected?selected.p+1:Number(hash.match(/^part([123])$/)?.[1]||0)
 const fallback=previous&&finished(previous)?onward(previous)||previous:previous
 const suggested=selected||(phase&&units.find(u=>u.id===fallback?.unit)?.p!==phase-1?units.find(u=>u.p===phase-1):units.find(u=>u.id===fallback?.unit))||units[0]
 const target=suggested.items.includes(fallback)?fallback:suggested.items.find(t=>!finished(t))||suggested.items[0]
 const warm=missing!=null&&!phase&&!previous
 const end=hash==='end'
 const started=get(target).firstVisit||get(target).attempt
 $('home').querySelector('.phaseMark')?.remove()
 if(phase&&!end){
   const mark=node($('home').querySelector('.banner'),'span','phaseMark')
   mark.innerHTML=emblem(phase-1)
   mark.setAttribute('aria-hidden','true')
 }
 $('home').dataset.level=end?'end':phase?'2':'1'
 $('where').textContent=end?'作品回顾':phase?'第 '+phase+' 类':warm?'从零开始　/　准备课':'上次学到　/　'+suggested.id+' '+suggested.name
 $('welcome').textContent=end?'我的九节作品记录':phase?parts[phase-1].name:warm?'从四个音开始，写自己的歌':target.title
 $('goal').textContent=end?"把最初的第一句和最后一版连起来回听，看看哪些地方已经能独立完成了？":phase?parts[phase-1].goal:warm?"先听两声，在琴键上找到位置，再把 Do、Re、Mi、Do 照着弹出来。":suggested.goal
 $('resume').href=end?'学程.html#NS33':warm?'从零开始.html?p='+missing:target.url
 $('resume').textContent=end?'查看原创项目 →':warm?'从准备课第 '+(missing+1)+' 步开始 →':finished(target)?'回看作品 →':(started?'继续学习 →':'开始这一课 →')
 if(phase)$('resume').textContent=(finished(target)?'回看 · ':started?'继续 · ':'开始 · ')+target.title+' →'
 // 页眉由悬浮工具收起后，二级和作品页仍能直接回到三大类。
 $('previousWork').hidden=!phase&&!end;$('previousWork').href='学程.html#home';$('previousWork').textContent='← 三大类'
 if(!phase&&!end){
   $('where').textContent=(previous?'继续学习':'从这里开始')+'   /   '+suggested.id+' '+suggested.name
   $('goal').textContent=target.skill||suggested.goal
   $('resume').textContent=(finished(target)?'回看本课':started?'继续学习':'开始学习')+'  →'
   const art=node($('home').querySelector('.banner'),'div','mapArt');art.innerHTML=staffArt()
 }
 const pending=get(target).passed&&!get(target).task&&!end&&!warm
 if(pending){
  $('goal').textContent='本课答题已通过。完成实作后，在实作末尾核对并标记完成。'
  $('resume').textContent='继续实作 →'
 }
 $('resume').onclick=()=>{if(pending)sessionStorage.setItem('sy-work-resume',target.key)}
 $('parts').replaceChildren();$('parts').hidden=end
 $('works').hidden=!end;$('toWorks').hidden=end
 parts.forEach((part,i)=>{
 if(phase&&i!==phase-1)return
 const card=node($('parts'),'section','stageSection')
 card.dataset.level=i+1
 const own=units.filter(u=>u.p===i)
 if(!phase){
 const open=node(card,'div','stageHeading')
 node(open,'span','stageNumber','第 '+['一','二','三'][i]+' 部分')
 node(open,'div','partEmblem').innerHTML=emblem(i)
 node(open,'h2','',part.name);node(open,'p','',part.goal)
 const names=node(card,'ul','stageUnits')
 for(const u of own){
 const li=node(names,'li'),a=link(li,'','#unit'+u.id,'stageUnit'+(u===suggested&&previous?' nowRow':'')),n=u.items.filter(finished).length
 const line=node(a,'span','between');node(line,'strong','',u.id+'　'+u.name);const answered=u.items.filter(t=>get(t).passed).length
 node(line,'small','',n||answered?'答对 '+answered+' · 实作 '+n+' / '+u.items.length:u.items.length+' 课')
 node(a,'span','unitGoal',u.goal)
 const meter=node(a,'span','unitMeter')
 if(u===suggested&&previous)meter.style.setProperty('--current',Math.max(0,u.items.indexOf(target))*100/u.items.length+'%')
 meter.setAttribute('aria-label','共 '+u.items.length+' 课，答题通过 '+answered+' 课，实作自评 '+n+' 课')
 meter.title=meter.getAttribute('aria-label')
 for(const lesson of u.items)node(meter,'i',finished(lesson)?'complete':get(lesson).passed?'answered':'')
 a.title=u.blocks.map(b=>b[0]).join(' · ')
 }
 const n=part.items.filter(finished).length,foot=link(card,'','#part'+(i+1),'enter')
 node(foot,'small','',n?'已自评 '+n+' / '+part.items.length+' 课':own.length+' 节 · '+part.items.length+' 课')
 node(foot,'b','','查看全部单元 →')
 return
 }
 const tabs=node(card,'div','unitTabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label',part.name+'各节')
 // 三类目录共用选节、课程列表、预览和作品步骤。
 for(const u of own)section(card,tabs,u,u===suggested,target,get,finished)
 })
 settle()
 $('proof').replaceChildren()
 for(const u of units){
 const r=get(byKey[u.key])
 const line=node($('proof'),'div','between')
 line.dataset.progress=r.task?'self':r.firstVisit?'begun':'new'
 link(line,u.id+'　'+byKey[u.key].title,byKey[u.key].url)
 const symbol=node(line,'span','proofSymbol');symbol.innerHTML=emblem(u.p);symbol.setAttribute('aria-hidden','true')
 node(line,'small','',r.task?'已自评':r.firstVisit?'练习中':'待开始')
 }
}
// 左侧选节，右侧一次列出该节全部单元。
// 窗口较矮时先收起次要说明，再压缩行距，尽量让整个目录留在一屏内。
function settle(){
 const box=$('home');box.classList.remove('lean','tight')
 const over=()=>innerWidth>=1000&&document.documentElement.scrollHeight>innerHeight+2
 for(const step of ['lean','tight'])if(over())box.classList.add(step)
}
let wait;addEventListener('resize',()=>{clearTimeout(wait);wait=setTimeout(settle,120)})
function section(card,tabs,u,opened,target,get,finished){
 const progress=u.items.filter(finished).length
 const tab=node(tabs,'button','unitSummary');tab.type='button';tab.id='tab'+u.id.replace('.','-')
 tab.setAttribute('role','tab');tab.setAttribute('aria-controls','u'+u.id.replace('.','-'))
 node(tab,'b','unitIndex',u.id)
 const text=node(tab,'span','unitText')
 node(text,'strong','',u.name);node(text,'small','',u.goal)
 node(tab,'small','unitProgress',(get(byKey[u.key]).task?'作品已自评':progress?'已自评 '+progress+' / '+u.items.length:u.items.some(t=>get(t).attempt||get(t).firstVisit)?'学习中':'未开始')+' · '+u.items.length+' 课')
 const d=node(card,'div','courseUnit')
 d.dataset.unit=u.id;d.id='u'+u.id.replace('.','-');d.setAttribute('role','tabpanel');d.setAttribute('aria-labelledby',tab.id)
 const content=node(d,'div','unitBody')
 const goal=node(content,'div','unitProof'),words=node(goal,'div','proofText')
 node(words,'p','unitLead',u.lead)
 const proof=node(words,'p');node(proof,'strong','','本节作品　');proof.append(u.proof)
 if(u.steps?.length){
   const steps=node(goal,'ol','syUnitSteps')
   for(const s of u.steps)node(steps,'li','',s)
 }
 // 验收课只从课目列表进入，作品说明保留要求与步骤。

 // 单元少的节，直接写出每课讲什么。单元多的节只列标题，保证一屏看全。
 const detailed=u.items.length<=12
 const outline=node(content,'div','outline'+(detailed?' detailed':''))
 const preview=node(content,'div','unitPreview')
 const previewName=node(preview,'strong','')
 const previewGoal=node(preview,'p','')

 function peek(t){previewName.textContent=pad(t.j+1)+'  '+t.title;previewGoal.textContent=t.skill||t.tip||u.goal}

 if(u.items.length<=12)outline.classList.add('roomy')
 const active=u.items.includes(target)?target:u.items.find(t=>!finished(t))||u.items[0]
 peek(active)
 u.blocks.forEach(([name,keys])=>{
 const group=node(outline,'details','topicGroup');node(group,'summary','',name+' · '+keys.length+' 课')
 group.open=keys.includes(active.key)||(!u.blocks.some(b=>b[1].includes(active.key))&&group===outline.firstElementChild)
 group.name='topics-'+u.id
 keys.forEach(k=>{
 const item=byKey[k],r=get(item)
 const a=link(group,'',item.url,'lessonRow'+(item===active?' nowRow':''))
 a.dataset.key=k
 a.addEventListener('pointerenter',()=>peek(item))
 a.addEventListener('focus',()=>peek(item))
 node(a,'span','lessonNumber',pad(item.j+1))
 const label=node(a,'span','lessonName',item.title)
 if(detailed)node(label,'small','lessonBrief',brief(item));else a.title=brief(item)
 if(r.passed&&!r.task)a.onclick=()=>sessionStorage.setItem('sy-work-resume',item.key)
 node(a,'small','',r.task?'已自评':r.passed?'待实作':r.firstVisit||r.attempt?'继续':'→')
 })
 })
 if(!u.blocks.some(block=>block[1].includes(u.key))){
 const project=byKey[u.key]
 const row=link(outline,'',project.url,'lessonRow projectRow')
 row.dataset.key=u.key
 if(project===active)row.classList.add('nowRow')
 node(row,'span','lessonNumber',pad(project.j+1))
 node(row,'span','lessonName',project.title)
 node(row,'small','',get(project).task?'已自评':'作品')
 row.onpointerenter=row.onfocus=()=>peek(project)
 }
 requestAnimationFrame(()=>{
   const selected=outline.querySelector('.nowRow')
   if(selected&&outline.clientHeight<outline.scrollHeight){
    const distance=selected.getBoundingClientRect().top-outline.getBoundingClientRect().top
    if(distance>outline.clientHeight-60)outline.scrollTop+=distance-outline.clientHeight/3
   }
 })
 if(u.items.length<=12){
 const plan=node(outline,'div','topicGroup');node(plan,'b','planTitle','完成本节作品的步骤')
 const list=node(plan,'ol','planSteps');for(const step of u.steps)node(list,'li','',step)
 node(plan,'p','planNote',u.remedy)
 }
 const select=on=>{d.hidden=!on;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1}
 tab.onclick=()=>{
 for(const other of tabs.children)other.choose(other===tab)
 const progress=get(active)
 $('resume').href=active.url
 $('resume').textContent=(finished(active)?'回看 · ':progress.firstVisit||progress.attempt?'继续 · ':'开始 · ')+active.title+' →'
 history.replaceState(null,'','#unit'+u.id);settle()
 }
 tab.onkeydown=e=>{
 const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!step)return
 e.preventDefault();const all=[...tabs.children],to=all[(all.indexOf(tab)+step+all.length)%all.length];to.click();to.focus()
 }
 tab.choose=select;select(opened)
}

