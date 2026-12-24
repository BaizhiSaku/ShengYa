export async function request(route,body){
 const r=await fetch('/api/tool/'+route,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json','X-Shengya-Tool':'1'},body:JSON.stringify(body)})
 const d=await r.json()
 if(!r.ok||d.error)throw Error(d.error||'无法读取本机项目')
 return d
}
export const audioItem=x=>/\.(wav|mp3|flac|ogg|m4a)$/i.test(x.ext)
export const assetItem=x=>!x.archived&&(audioItem(x)||/\.midi?$/i.test(x.ext))
export const busy=x=>['queued','running'].includes(x.status)
export const source=(id,part='original')=>'/api/tool/file?id='+encodeURIComponent(id)+'&part='+encodeURIComponent(part)
export const result=id=>request('file?id='+encodeURIComponent(id)+'&part=result')
export function localFile(file){
 if(!file||!file.size||!/[.](wav|mp3|flac|ogg|m4a|midi?)$/i.test(file.name))throw Error('请选择有效的音频或 MIDI 文件。')
 if(file.size>(/\.midi?$/i.test(file.name)?6:512)*1024**2)throw Error('音频最大 512 MB，MIDI 最大 6 MB。')
 return fetch('/api/tool/import?kind=music&name='+encodeURIComponent(file.name),{method:'POST',headers:{'X-Shengya-Tool':'1'},body:file}).then(async r=>{
  const x=await r.json();if(!r.ok||!x.id)throw Error(x.error||'导入失败');return x
 })
}
export function notesOf(item,track,index){
 const edits=item.annotations?.corrections?.[(index===0&&item.originalKey||item.result||'backup')+'-'+index]||{}
 return track.notes.map(([n,t,d],i)=>[edits[i]??n,t,d]).filter(([n])=>n!==-1)
}
export async function practice(raw,bpm,begin,end,label){
 const rows=raw.filter(([n,t,d])=>Number.isInteger(n)&&n>=21&&n<=108&&Number.isFinite(t+d)&&d>0&&t<end&&t+d>begin)
 .map(([n,t,d])=>[n,Math.max(0,t-begin),Math.min(end,t+d)-Math.max(begin,t)])
 if(!rows.length)throw Error('这里没有钢琴音域内的音符。请换声部、扩大选段或先转谱。')
 if(rows.length>20000)throw Error('超过两万个音符，请在工作台缩短选段。')
 const {key}=await request('practice',{rows,bpm,label})
 window.open('/lab/钢琴跟弹.html?take='+key,'_blank')
}
export function openProject(id,view,track){
 document.dispatchEvent(new CustomEvent('sy-asset-project',{detail:{id,view,track}}))
}
// All pages use the project id. No paths or duplicate blobs are stored in the renderer.
export function audioPicker(input,apply,report){
 const bar=document.createElement('div');bar.className='row assetPicker'
 const select=document.createElement('select');select.setAttribute('aria-label','从我的素材库选择')
 select.style.maxWidth='min(320px,100%)';select.id='assetChoice'
 const project=document.createElement('button');project.textContent='打开扒谱工作台';project.disabled=true
 const shelf=document.createElement('button');shelf.textContent='我的素材库'
 const note=document.createElement('small');note.textContent='选择新音频后自动保存到素材库'
 input.before(bar);input.accept='.mp3,.wav,.flac,.ogg,.m4a';input.style.maxWidth='100%'
 bar.append(select,project,shelf,input,note)
 let current='',serial=0
 shelf.onclick=()=>window.open('/lab/我的素材库.html','_blank')
 project.onclick=()=>openProject(current)
 async function refresh(){
  const chosen=current
  const list=await request('list')
  if(chosen!==current||select.disabled)return
  const entries=list.filter(x=>audioItem(x)&&!x.archived&&x.result)
  select.replaceChildren(new Option('从我的素材库选择…',''))
  for(const x of entries)select.add(new Option(x.name,x.id))
  select.value=current
 }
 async function use(id,file){
  const seq=++serial
  input.disabled=select.disabled=project.disabled=true
  try{
   if(file){report('正在保存到素材库…');id=(await localFile(file)).id}
   let x
   for(let n=0;n<240;n++){
    x=await request('project?id='+encodeURIComponent(id))
    if(seq!==serial)return
    if(!busy(x)||x.result)break
    report(x.stage+'…');await new Promise(r=>setTimeout(r,500))
   }
   if(!x?.result||!audioItem(x)||x.archived)throw Error('暂时无法打开。请在素材库查看处理进度或重试。')
   const data=await result(id)
   if(seq!==serial)return
   await apply(x,data);current=x.id;report('已载入 · '+x.name)
  }catch(e){report(e.message)}
  finally{if(seq===serial){input.disabled=select.disabled=false;project.disabled=!current;await refresh().catch(e=>report(e.message))}}
 }
 input.onchange=()=>{const f=input.files[0];input.value='';if(f)use(null,f)}
 select.onchange=()=>{if(select.value)use(select.value);else select.value=current}
 window.addEventListener('focus',()=>refresh().catch(e=>report(e.message)))
 window.addEventListener('sy-assets-changed',()=>refresh().catch(e=>report(e.message)))
 const id=new URLSearchParams(location.search).get('asset')
 if(id)use(id);else refresh().catch(e=>report(e.message))
}
