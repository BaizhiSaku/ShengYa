import {units,parts,byKey,stateOf,onward} from './课程导航.js'
import {material} from './课本.js'
const $=k=>document.getElementById(k)
const node=(p,tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';n.textContent=text||'';p.append(n);return n}
const link=(p,text,url,cls='unitLink')=>{const a=node(p,'a',cls,text);a.href=url;return a}
const pad=n=>String(n).padStart(2,'0')
// 单元说明取课文第一句。课文来自现有教材，不另写一份。
const brief=t=>((material[t.key]?.body||window.textbook?.[t.legacy-1]?.[0]||'').match(/^.*?[。？！]/)||[''])[0]
// 一级只列三类，二级只列所选大类的各节与单元标题。#end 单独显示作品记录。
export function home(hash,db,old,intro){
 const previous=byKey[db.at]||byKey['L'+old.at],get=t=>stateOf(t,db,old),finished=t=>!!get(t).task
 const missing=Array.from({length:7},(_,i)=>i).find(i=>!intro.done?.includes(i))
 const selected=units.find(u=>hash==='unit'+u.id)
 const phase=selected?selected.p+1:Number(hash.match(/^part([123])$/)?.[1]||0)
 const fallback=previous&&finished(previous)?onward(previous)||previous:previous
 const suggested=selected||(phase&&units.find(u=>u.id===fallback?.unit)?.p!==phase-1?units.find(u=>u.p===phase-1):units.find(u=>u.id===fallback?.unit))||units[0]
 const target=suggested.items.includes(fallback)?fallback:suggested.items.find(t=>!finished(t))||suggested.items[0]
 const warm=missing!=null&&!phase&&!previous
 const end=hash==='end'
 const started=get(target).firstVisit||get(target).attempt
 $('home').dataset.level=end?'end':phase?'2':'1'
 $('where').textContent=end?'作品回顾':phase?'第 '+phase+' 类':warm?'从零开始　/　准备课':'上次学到　/　'+suggested.id+' '+suggested.name
 $('welcome').textContent=end?'我的九节作品记录':phase?parts[phase-1].name:warm?'从四个音开始，写自己的歌':target.title
 $('goal').textContent=end?'回听自己的第一句和最后一版。哪些地方已经能独立完成？':phase?parts[phase-1].goal:warm?'先听两声，找到琴键，再把 Do、Re、Mi、Do 弹回来。':suggested.goal
 $('resume').href=end?'学程.html#S33':warm?'从零开始.html?p='+missing:target.url
 $('resume').textContent=end?'查看原创项目 →':warm?'从准备课第 '+(missing+1)+' 步开始 →':finished(target)?'回看作品 →':(started?'继续学习 →':'开始这一课 →')
 if(phase)$('resume').textContent=(finished(target)?'回看 · ':started?'继续 · ':'开始 · ')+target.title+' →'
 // 页眉由悬浮工具收起后，二级和作品页仍能直接回到三大类。
 $('previousWork').hidden=!phase&&!end;$('previousWork').href='学程.html#home';$('previousWork').textContent='← 三大类'
 $('parts').replaceChildren();$('parts').hidden=end
 $('works').hidden=!end;$('toWorks').hidden=end
 parts.forEach((part,i)=>{
 if(phase&&i!==phase-1)return
 const card=node($('parts'),'section','stageSection')
 card.dataset.level=i+1
 const own=units.filter(u=>u.p===i)
 if(!phase){
 const open=link(card,'','#part'+(i+1),'stageHeading')
 node(open,'span','stageNumber',pad(i+1))
 node(open,'h2','',part.name);node(open,'p','',part.goal)
 const names=node(card,'ul','stageUnits')
 for(const u of own){
 const li=node(names,'li'),a=link(li,'','#unit'+u.id,'stageUnit'+(u===suggested&&previous?' nowRow':'')),n=u.items.filter(finished).length
 const line=node(a,'span','between');node(line,'strong','',u.id+'　'+u.name);node(line,'small','',n?'已自评 '+n+' / '+u.items.length:u.items.length+' 个单元')
 node(a,'span','unitGoal',u.goal)
 node(a,'small','unitTopics',u.blocks.map(b=>b[0]).join(' · '))
 }
 const n=part.items.filter(finished).length,foot=link(card,'','#part'+(i+1),'enter')
 node(foot,'small','',n?'已自评 '+n+' / '+part.items.length+' 个单元':own.length+' 节 · '+part.items.length+' 个单元')
 node(foot,'b','','查看全部单元 →')
 return
 }
 const tabs=node(card,'div','unitTabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label',part.name+'各节')
 // 整类单元很少时，三节并排全部展开，不再切换。
 const all=part.items.length<=12;card.classList.toggle('allUnits',all)
 for(const u of own)section(card,tabs,u,u===suggested,target,get,finished,all)
 })
 settle()
 $('proof').replaceChildren()
 for(const u of units){
 const r=get(byKey[u.key])
 const line=node($('proof'),'div','between')
 link(line,u.id+'　'+u.name,byKey[u.key].url)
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
function section(card,tabs,u,opened,target,get,finished,all){
 const progress=u.items.filter(finished).length
 const tab=node(tabs,'button','unitSummary');tab.type='button';tab.id='tab'+u.id.replace('.','-')
 tab.setAttribute('role','tab');tab.setAttribute('aria-controls','u'+u.id.replace('.','-'))
 node(tab,'b','unitIndex',u.id)
 const text=node(tab,'span','unitText')
 node(text,'strong','',u.name);node(text,'small','',u.goal)
 node(tab,'small','unitProgress',(get(byKey[u.key]).task?'作品已自评':progress?'已自评 '+progress+' / '+u.items.length:u.items.some(t=>get(t).attempt||get(t).firstVisit)?'学习中':'未开始')+' · '+u.items.length+' 个单元')
 const d=node(card,'div','courseUnit')
 d.dataset.unit=u.id;d.id='u'+u.id.replace('.','-');d.setAttribute('role','tabpanel');d.setAttribute('aria-labelledby',tab.id)
 const content=node(d,'div','unitBody')
 if(all){const head=node(content,'div','unitHead');node(head,'b','unitIndex',u.id);node(head,'h2','',u.name);node(head,'p','',u.goal)}
 const goal=node(content,'div','unitProof'),words=node(goal,'div','proofText')
 node(words,'p','unitLead',u.lead)
 const proof=node(words,'p');node(proof,'strong','','本节作品　');proof.append(u.proof)
 const action=node(goal,'div','row')
 link(action,'过渡练习与作品',byKey[u.key].url,'btn go')
 if(u.id==='1.1')link(action,'七步准备课','从零开始.html#start','btn')
 // 单元少的节，直接写出每课讲什么。单元多的节只列标题，保证一屏看全。
 const detailed=u.items.length<=26
 const outline=node(content,'div','outline'+(detailed?' detailed':''))
 if(u.items.length<=12)outline.classList.add('roomy')
 const active=u.items.includes(target)?target:u.items.find(t=>!finished(t))||u.items[0]
 u.blocks.forEach(([name,keys])=>{
 const group=node(outline,'details','topicGroup');node(group,'summary','',name+' · '+keys.length+' 课')
 group.open=innerWidth>=700||keys.includes(active.key)
 keys.forEach(k=>{
 const item=byKey[k],r=get(item)
 const a=link(group,'',item.url,'lessonRow'+(item===active?' nowRow':''))
 a.dataset.key=k
 const label=node(a,'span','lessonName',pad(item.j+1)+'　'+item.title)
 if(detailed)node(label,'small','lessonBrief',brief(item));else a.title=brief(item)
 node(a,'small','',r.task?'已自评':r.passed?'答题完成':r.firstVisit||r.attempt?'继续':'→')
 })
 })
 if(u.items.length<=12){
 const plan=node(outline,'div','topicGroup');node(plan,'b','planTitle','完成本节作品的步骤')
 const list=node(plan,'ol','planSteps');for(const step of u.steps)node(list,'li','',step)
 node(plan,'p','planNote',u.remedy)
 }
 const select=on=>{d.hidden=!on&&!all;tab.setAttribute('aria-selected',String(on));tab.tabIndex=on?0:-1}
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
