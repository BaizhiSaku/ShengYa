import {request,audioItem,assetItem,busy,localFile,openProject,practice,notesOf,result} from './素材服务.js'
const $=id=>document.getElementById(id),say=text=>$('message').textContent=text
let items=[],serial=0,selected=new URLSearchParams(location.search).get('id'),timer
function node(parent,tag,text,cls=''){
 const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el
}
function button(parent,text,fn,cls=''){
 const b=node(parent,'button',text,cls);b.type='button'
 b.onclick=async()=>{b.disabled=true;say('');try{await fn(b)}catch(e){say(e.message)}finally{b.disabled=false}}
 return b
}
const isScored=x=>x.result&&(!audioItem(x)||x.mode==='pitch'||x.mode==='stems')
function paint(){
 const q=$('search').value.trim().toLowerCase(),kind=$('filter').value,box=$('assets')
 const list=items.filter(x=>x.name.toLowerCase().includes(q)&&(!kind||({audio:audioItem(x),midi:!audioItem(x),score:isScored(x),stems:x.mode==='stems'})[kind]))
 $('count').textContent=list.length+' / '+items.length+' 份'
 const old=new Map([...box.children].map(c=>[c.dataset.id,c]))
 if(!list.length){box.replaceChildren();node(box,'div',items.length?'没有匹配的素材。换个关键词或筛选条件试试。':'从一份自己的录音或 MIDI 开始。已导入的音乐和试作会自动出现在这里。','empty');return}
 for(const [index,x] of list.entries()){
  const prev=old.get(x.id),key=JSON.stringify([x.name,x.status,x.result,x.rev,x.stage,x.done,selected===x.id])
  old.delete(x.id)
  if(prev?.dataset.key===key){continue}
  const tile=document.createElement('section');tile.className='tile'+(selected===x.id?' picked':'');tile.dataset.id=x.id;tile.dataset.key=key
  if(prev)prev.replaceWith(tile);else box.insertBefore(tile,box.children[index]||null)
  const top=node(tile,'div','','line spread')
  node(top,'h2',x.name);node(top,'span',busy(x)?x.stage+(x.total?' '+x.done+'/'+x.total:''):x.status!=='ready'?x.stage:x.mode==='stems'?'已分轨 · 参考谱':isScored(x)?'可跟弹':'已导入','tag')
  node(tile,'small',[x.kind==='trial'?'试作':'音乐',x.ext.slice(1).toUpperCase(),x.duration?Math.ceil(x.duration)+' 秒':'',new Date(x.created).toLocaleDateString()].filter(Boolean).join('　·　'))
  const row=node(tile,'div','','line actions')
  button(row,'打开工作台',()=>openProject(x.id))
  if(!x.result){if(!busy(x))button(row,'重新读取',()=>analyze(x,'info'));continue}
  if(audioItem(x)){
   button(row,'歌曲拆解',()=>window.open('/lab/三首歌.html?asset='+x.id,'_blank'))
   button(row,'跟歌练习',()=>window.open('/lab/复刻台.html?asset='+x.id,'_blank'))
   if(!busy(x)){
    if(!isScored(x))button(row,'只转参考谱',()=>analyze(x,'pitch'))
    if(x.mode!=='stems')button(row,'AI 分离四声部并扒谱',()=>analyze(x,'stems'),'solid')
    else button(row,'查看分轨',()=>openProject(x.id,0))
   }
  }
  if(isScored(x))button(row,'钢琴跟弹',()=>choose(tile,x),'solid')
 }
 for(const c of old.values())c.remove()
}
async function choose(tile,x){
 const panel=tile.querySelector('.choose')
 if(panel){panel.hidden=!panel.hidden;return}
 const [item,data]=await Promise.all([request('project?id='+x.id),result(x.id)])
 if(item.result!==x.result){await refresh();return say('分析结果已更新，请重新选取声部。')}
 const options=data.tracks.map((t,i)=>({index:i,name:t.name,drum:t.drum,notes:notesOf(item,t,i)})).filter(t=>!t.drum&&t.notes.some(n=>n[0]>=21&&n[0]<=108))
 const zone=node(tile,'div','','choose')
 if(!options.length){node(zone,'p','未找到可弹的旋律。请在工作台检查声部和修正记录。');return}
 node(zone,'p','选择一个声部。跟弹使用修正后的音符，鼓点不转为琴键。')
 const line=node(zone,'div','','line'),select=node(line,'select','')
 select.setAttribute('aria-label','跟弹声部')
 options.forEach((t,i)=>select.add(new Option(t.name+' · '+t.notes.length+' 个音',String(i))))
 const pick=async()=>{
  const track=options[+select.value]
  await practice(track.notes,item.annotations?.tempo||data.bpm||90,0,data.duration,item.name+' · '+track.name)
 }
 button(line,'开始整轨跟弹',pick,'solid')
 button(line,'选段与修正',()=>openProject(x.id,1,options[+select.value].index))
 const previous=options.findIndex(o=>o.index===item.annotations?.track);if(previous>=0)select.value=String(previous)
 select.focus()
}
async function analyze(x,mode){
 await request('analyze',{id:x.id,mode});selected=x.id
 await refresh();say('已提交本地分析，进度和结果会显示在该素材上。')
}
async function refresh(){
 const id=++serial;clearTimeout(timer)
 try{
  const all=await request('list')
  if(id!==serial)return
  items=all.filter(assetItem);paint()
  if(items.some(busy))timer=setTimeout(refresh,1200)
 }catch(e){say(e.message)}
}
$('add').onclick=()=>$('upload').click()
$('upload').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 $('add').disabled=true;say('正在保存到本机…')
 try{
  const item=await localFile(f);selected=item.id;$('search').value=$('filter').value=''
  await refresh();$('assets').querySelector('.picked')?.scrollIntoView({block:'nearest'})
  say('已保存。再次打开素材库即可使用，不用重新导入。')
 }catch(err){say(err.message)}finally{$('add').disabled=false}
}
$('reload').onclick=()=>{say('');refresh()}
$('search').oninput=$('filter').onchange=paint
window.addEventListener('focus',refresh)
window.addEventListener('sy-assets-changed',refresh)
window.addEventListener('pagehide',()=>clearTimeout(timer))
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
refresh()
