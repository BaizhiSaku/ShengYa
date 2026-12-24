const rate=24000
const ioLimit=128*1024*1024
const guard=(ok,msg)=>{if(!ok)throw Error(msg)}
function encode(bytes){
 let s=''
 for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384))
 return btoa(s)
}
// 只复制选区的 PCM 样本。导出新的标准 WAV，不携带原文件头、标签或文件名。
export async function sliceWav(blob,start,end){
 guard(blob?.size>0&&blob.size<=ioLimit,'请选用 128 MB 以内的文件，长录音可先在本地剪短。')
 guard(Number.isFinite(start)&&start>=0&&Number.isFinite(end)&&end>start,'请确认选段起止时间。')
 guard(end-start<=60.00001,'每次最多发 60 秒。请缩短选段。')
 const ctx=new OfflineAudioContext(1,1,rate)
 let buf
 try{buf=await ctx.decodeAudioData(await blob.arrayBuffer())}catch{throw Error('无法解码这段声音，请使用可播放的 WAV、MP3、FLAC 或 M4A。')}
 const a=Math.round(start*rate),b=Math.min(buf.length,Math.round(end*rate)),n=b-a
 guard(n>0,'起点超过录音长度，请换一个位置。')
 const wav=new Uint8Array(44+n*2),view=new DataView(wav.buffer)
 const tag=(pos,v)=>wav.set(new TextEncoder().encode(v),pos)
 const word=(pos,v)=>view.setUint16(pos,v,true),num=(pos,v)=>view.setUint32(pos,v,true)
 tag(0,'RIFF');num(4,36+n*2);tag(8,'WAVEfmt ');num(16,16);word(20,1);word(22,1)
 num(24,rate);num(28,rate*2);word(32,2);word(34,16);tag(36,'data');num(40,n*2)
 const channels=Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i))
 let peak=0
 for(let i=0;i<n;i++){
  let s=0
  for(const ch of channels)s+=ch[a+i]
  const v=Math.round(Math.min(1,Math.max(-1,s/channels.length))*32767)
  peak=Math.max(peak,Math.abs(v));view.setInt16(44+i*2,v,true)
 }
 guard(peak>0,'选段没有检测到声音。请确认声部和起止时间。')
 return {mime:'audio/wav',bytes:wav,start:a/rate,end:b/rate}
}
async function shrink(file){
 guard(file?.size>0&&file.size<=20*1024**2,'请选择 20 MB 内的图片。')
 guard(['image/png','image/jpeg','image/webp'].includes(file.type),'请选 PNG、JPEG 或 WebP 图片。')
 let img
 try{img=await createImageBitmap(file)}catch{throw Error('图片读取失败，请换一张。')}
 try{
  const scale=Math.min(1,1800/Math.max(img.width,img.height))
  const cv=document.createElement('canvas')
  cv.width=Math.max(1,Math.round(img.width*scale));cv.height=Math.max(1,Math.round(img.height*scale))
  const g=cv.getContext('2d');g.fillStyle='white';g.fillRect(0,0,cv.width,cv.height);g.drawImage(img,0,0,cv.width,cv.height)
  const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/jpeg',.87))
  guard(blob&&blob.size<3000000,'图片太大，请截取需要的区域。')
  return {mime:blob.type,bytes:new Uint8Array(await blob.arrayBuffer()),size:cv.width+' × '+cv.height}
 }finally{img.close()}
}
export function attachmentUI(parent,prompt,env,{clip,context=()=>({}),job='lesson',onAnswer,config,notify}={}){
 const {el,btn,row,field,api,valid,cleanup,show}=env
 const box=el(parent,'div','','mcAttach'),modes=row(box),controls=el(box,'div'),tools=row(box)
 const status=el(box,'small','','mcStatus');status.setAttribute('role','status')
 let mode='text',current=null,request=null,objectURL='',version=0,file=null,start,end
 const kinds={text:clip?'只发文字与统计':'文字',...(clip?{clip:'听当前选段'}:{audio:'选音频'}),image:'看图片'}
 const group=Object.keys(kinds).map(k=>btn(modes,kinds[k],()=>select(k)))
 const say=t=>{status.textContent=t}
 function reset(){
  version++;request?.abort();request=null
  current?.querySelector('audio')?.pause()
  if(objectURL)URL.revokeObjectURL(objectURL)
  objectURL='';current?.remove();current=null;prepare.disabled=false;say('')
 }
 cleanup(reset)
 const changed=()=>{if(current||prepare.disabled){reset();say('内容已更改，请重新预览。')}}
 prompt.addEventListener('input',changed);cleanup(()=>prompt.removeEventListener('input',changed))
 function select(k){
  reset();mode=k;file=null;controls.replaceChildren()
  group.forEach((b,i)=>b.setAttribute('aria-pressed',String(Object.keys(kinds)[i]===k)))
  if(k==='audio'||k==='image'){
   const input=el(controls,'input');input.type='file';input.accept=k==='audio'?'audio/*': 'image/png,image/jpeg,image/webp'
   input.setAttribute('aria-label',k==='audio'?'选择本地音频':'选择图片')
   input.onchange=()=>{reset();file=input.files[0]||null}
   if(k==='audio'){
    const r=el(controls,'div','','mcRange')
    start=field(r,'开始（秒）','0','number');end=field(r,'结束（秒）','15','number')
    for(const n of [start,end]){n.step='0.1';n.min='0';n.oninput=changed}
   }
  }
  if(k==='clip')el(controls,'small','使用「听与选段」中当前声部和起止时间。发送原速声音，最长 60 秒。')
  if(k==='audio')el(controls,'small','最长 60 秒，超出录音末尾自动截到结尾。只在本机生成试听。')
  if(k==='image')el(controls,'small','可选乐谱或软件截图。请遮住姓名、密钥等隐私内容。')
  notify?.(k==='clip'?'audio':k)
 }
 const prepare=btn(tools,'预览发给 AI 的内容',async()=>{
  reset()
  const id=version,question=prompt.value.trim()
  if(!question)return say('请先写下问题。')
  if(['audio','image'].includes(mode)&&!file)return say('请先选择文件。')
  const snapshot=JSON.stringify(context()),part=mode==='clip'?clip():null
  const route=mode==='text'?job:mode==='clip'?'audio':mode
  const ac=new AbortController();request=ac
  const active=()=>id===version&&valid()&&!ac.signal.aborted
  prepare.disabled=true;say('正在本机准备预览…')
  try{
   const s=await api('models',undefined,ac.signal)
   if(!active())return
   const chosen=config?.()||s.routes[route]
   const c=s.profiles.find(x=>x.id===chosen)
   if(!c||(['audio','image'].includes(route)&&!c[route])){
    say(config?'当前连接没有启用此输入。请编辑连接并核对模型能力，或换一个模型。':'此任务还没有可用连接。请在模型管理中心勾选对应能力，再保存任务分配。')
    if(!config&&!tools.querySelector('.mcOpen'))btn(tools,'模型管理中心',()=>show('设置',null,{models:true}),'mcOpen')
    return
   }
   let media
   if(mode==='clip'){
    guard(part.end-part.start<=60.00001,'所选片段超过 60 秒。请先回「听与选段」缩短范围。')
    const r=await fetch(part.url,{signal:ac.signal})
    guard(r.ok,'无法读取选中的声部。请重新选择。')
    guard(+r.headers.get('Content-Length')<=ioLimit,'文件大于 128 MB，请先用本地工具剪短。')
    media=await sliceWav(await r.blob(),part.start,part.end)
   }
   if(mode==='audio')media=await sliceWav(file,start.valueAsNumber,end.valueAsNumber)
   if(mode==='image')media=await shrink(file)
   if(!active())return
   const unchanged=()=>snapshot===JSON.stringify(context())&&question===prompt.value.trim()&&(!part||JSON.stringify(part)===JSON.stringify(clip()))&&(!config||chosen===config())
   guard(unchanged(),'选段或模型已改变，请重新预览。')
   current=el(box,'section','','mcPreview card')
   const panel=current
   const title=el(panel,'strong',c.name+' · '+c.model);title.tabIndex=-1
   el(panel,'small','目标地址 '+c.endpoint)
   el(panel,'p',question+(snapshot==='{}'?'':'\n'+snapshot),'pre')
   let attachment
   if(media){
    objectURL=URL.createObjectURL(new Blob([media.bytes],{type:media.mime}))
    if(route==='audio'){
     el(panel,'b',(part?.label||'本地音频')+' · '+media.start.toFixed(2)+'–'+media.end.toFixed(2)+' 秒 · WAV')
     if(part)el(panel,'small','音频和本机估算的音符可能不同，以试听为准。')
     const a=el(panel,'audio');a.controls=true;a.volume=.35;a.src=objectURL
     a.onplay=()=>{part?.pause?.();document.dispatchEvent(new Event('musicstop'))}
    }else{
     el(panel,'b','图片 · '+media.size)
     const im=el(panel,'img');im.src=objectURL;im.alt='发送前预览'
    }
    attachment={mime:media.mime,data:encode(media.bytes)}
    el(panel,'small',Math.ceil(media.bytes.length/1024)+' KB · 仅发送上述信息与预览附件。请确认有权分享，服务商可能存储或计费。')
   }else el(panel,'small','只发送上面的文字和数据，不含音频或图片。服务商可能计费。')
   const bar=row(panel),reply=el(panel,'p','','mcReply pre')
   reply.setAttribute('role','status')
   const send=btn(bar,route==='audio'?'确认发送音频':route==='image'?'确认发送图片':'确认发送',async()=>{
    if(!unchanged()){reset();say('选段或内容已变，请重新预览。');return}
    send.disabled=true;prepare.disabled=true;reply.textContent='正在等待模型回答…'
    const task=new AbortController();request=task
    const cancel=btn(bar,'取消请求',()=>task.abort())
    try{
     const r=await fetch('/api/ask',{method:'POST',headers:{'X-Shengya-Tool':'1','Content-Type':'application/json'},signal:task.signal,body:JSON.stringify({job:route,question,context:JSON.parse(snapshot),profile:c.id,revision:s.revision,confirmed:true,attachment})})
     const d=await r.json()
     if(!active())return
     if(task.signal.aborted)throw Error('请求已取消。')
     if(!d.answer)throw Error(d.error||'没有可用的回答。')
     reply.textContent=(unchanged()?'':'内容已变，这是之前的回答。\n')+d.answer
     onAnswer?.(panel,d.answer,JSON.parse(snapshot))
    }catch(e){
     if(active()){reply.textContent=task.signal.aborted?'请求已取消，已发出的数据无法撤回。':e.message;send.disabled=false}
    }finally{cancel.remove();if(active())prepare.disabled=false}
   },'main')
   btn(bar,'关闭预览',reset);say('请核对内容与接收方。')
   title.focus({preventScroll:true});panel.scrollIntoView({block:'start'})
  }catch(e){if(active())say(e.message)}
  finally{if(active())prepare.disabled=false}
 },'main')
 select('text')
 return {reset,changed}
}
