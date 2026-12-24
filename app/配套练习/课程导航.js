import {lessons} from './课程.js'
import {material} from './课本.js'
import {levels,units} from './单元教案.js'
export {units}
export const parts=levels.map(([name,goal,proof],p)=>({name,goal,proof,items:[],groups:units.filter(u=>u.p===p).map(u=>[u.name,u.goal,[...u.blocks.flatMap(b=>b[1]),u.key]])}))
export const catalog=[],byKey={}
for(const unit of units){
 const part=parts[unit.p]
 unit.items=[]
 for(const [label,keys] of [...unit.blocks,['过渡练习与作品',[unit.key]]]){
 for(const key of keys){
 const legacy=key.startsWith('L')?Number(key.slice(1)):0,project=key===unit.key
 const item={key,p:unit.p,g:unit.g,j:unit.items.length,unit:unit.id,label,goal:unit.goal,legacy,project,number:part.items.length+1,title:project?'单元实践 · '+unit.name:legacy?lessons[legacy-1].title:material[key].title,idx:catalog.length,url:legacy?'练习册.html#'+legacy:'学程.html#'+key}
 if(byKey[key])throw Error('重复课号 '+key)
 item.name=unit.id+' · '+item.title
 part.items.push(item);catalog.push(item);unit.items.push(item);byKey[key]=item
 }}
}
export function groupFor(t){return units[t.p*3+t.g]}
export const heading=t=>t.unit+' '+groupFor(t).name+'　/　'+t.label+'　/　'+(t.j+1)+' / '+groupFor(t).items.length
export const stateMark=(item,r)=>r?.task?'已自评':r?.passed?'已答题':r?.firstVisit||r?.attempt?'进行中':'未开始'
export const read=async kind=>{const r=await fetch('/api/'+kind);if(!r.ok)throw Error('无法读取课程进度');return r.json()}
export const stateOf=(item,db,old)=>item.legacy?old.entries?.[item.legacy]||{}:db.entries?.[item.key]||{}
export function menuFor(item,db,old,host){
 const u=groupFor(item)
 host.innerHTML='<a class="toPlan" href="学程.html#unit'+u.id+'">← '+u.id+' '+u.name+'</a>'
 for(const [title,keys] of [...u.blocks,['练习与作品',[u.key]]]){
 const detail=document.createElement('details');detail.open=keys.includes(item.key)
 const h=document.createElement('summary');h.textContent=title;detail.append(h)
 for(const k of keys){const t=byKey[k],r=stateOf(t,db,old),a=document.createElement('a')
 a.href=t.url;a.className='unitLink'+(k===item.key?' sel':'')
 a.textContent=(r.task?'✓ ':r.passed?'◉ ':'')+(t.project?'◆ ':String(t.j+1).padStart(2,'0')+' ')+t.title
 a.title=stateMark(t,r);if(k===item.key)a.setAttribute('aria-current','page');detail.append(a)}
 host.append(detail)
 }
 const link=document.createElement('a');link.href='学程.html';link.className='toPlan';link.textContent='查看全部九节 →';host.append(link)
}
export const onward=t=>catalog[t.idx+1]
export const before=t=>catalog[t.idx-1]
export const go=t=>{location.href=t?.url||'学程.html#end'}
export function nextLabel(t){const n=onward(t);return !n?'查看学习成果':n.unit!==t.unit?'进入 '+n.unit+' '+groupFor(n).name:n.title}
export const snapshot=async()=>await Promise.all([read('curriculum'),read('book')])
let chain=Promise.resolve(),latest=0
export function storeRoute(db,key,el){
 db.at=key
 const id=++latest
 if(el)el.textContent='保存中'
 chain=chain.then(async()=>{
  if(id!==latest)return
  const body=JSON.stringify(db)
  const r=await fetch('/api/curriculum',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:false})
  if(!r.ok)throw Error()
  if(id===latest&&el)el.textContent='已保存'
 }).catch(()=>{if(id===latest&&el)el.textContent='保存失败，请保留此页'})
 return chain
}
