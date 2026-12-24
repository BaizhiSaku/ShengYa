// 浏览器端仅保留当前一次录音。发送前可取消，不会自动提交提问。
let session
function monoWav(pcm){
 const bytes=new ArrayBuffer(44+pcm.length*2),v=new DataView(bytes)
 const ascii=(o,s)=>{for(const ch of s)v.setUint8(o++,ch.charCodeAt(0))}
 ascii(0,'RIFF');v.setUint32(4,bytes.byteLength-8,true);ascii(8,'WAVEfmt ')
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true)
 v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true)
 ascii(36,'data');v.setUint32(40,pcm.length*2,true)
 for(let i=0;i<pcm.length;i++){
  const x=Math.min(1,Math.max(-1,pcm[i]))
  v.setInt16(44+i*2,Math.round(x*(x<0?32768:32767)),true)
 }
 return bytes
}
async function wav(blob){
 const ctx=new OfflineAudioContext(1,1,16000)
 const data=await ctx.decodeAudioData(await blob.arrayBuffer())
 if(data.length<3200)throw Error('录音太短，请多说几个字。')
 const pcm=data.getChannelData(0)
 return monoWav(pcm)
}
export function voiceInput(input,{api,settings,cleanup,question=false}){
 if(!input||input.disabled||input.readOnly)return
 const bar=document.createElement('div')
 bar.className='syVoice'
 const target=input.closest('label.field')||input
 target.after(bar)
 const action=document.createElement('button'),cancel=document.createElement('button'),msg=document.createElement('small')
 action.type=cancel.type='button'
 action.className='voiceAction';cancel.textContent='取消';cancel.hidden=true
 msg.setAttribute('role','status')
 bar.append(action,cancel,msg)
 let current,pending=''
 const idle=()=>{action.disabled=false;action.textContent='语音输入';cancel.hidden=true;bar.dataset.state='idle'}
 idle()
 function finish(s,notice){
  if(!s||current!==s)return
  current=null
  if(session===s)session=null
  clearInterval(s.tick);clearTimeout(s.limit)
  s.controller.abort()
  if(s.rec?.state==='recording')s.rec.stop()
  s.stream?.getTracks().forEach(track=>track.stop())
  s.parts.length=0
  s.observer?.disconnect()
  window.removeEventListener('pagehide',s.cancel)
  window.removeEventListener('hashchange',s.cancel)
  idle();msg.textContent=notice
 }
 function insert(text,from,to){
  const size=input.value.length-(to-from)+text.length
  if(input.maxLength>=0&&size>input.maxLength){
   msg.textContent='文字超出输入框长度。请复制需要的部分。'
   const box=document.createElement('textarea')
   box.value=text;box.readOnly=true;box.setAttribute('aria-label','转写结果');bar.append(box);box.select()
   return
  }
  input.setRangeText(text,from,to,'end')
  input.dispatchEvent(new Event('input',{bubbles:true,composed:true}))
  input.focus({preventScroll:true})
  msg.textContent=question?'已填入，请检查后手动发送。':'文字已插入。'
 }
 async function submit(s,blob){
  try{
   const bytes=await wav(blob)
   if(current!==s)return
   const r=await fetch('/api/tool/voice-transcribe',{method:'POST',headers:{'Content-Type':'audio/wav','X-Shengya-Tool':'1','X-Voice-Revision':s.config.revision},body:bytes,signal:s.controller.signal})
   const d=await r.json()
   if(current!==s||!input.isConnected)return
   if(!r.ok||d.error)throw Error(d.error||'转写没有完成。')
   if(!d.text?.trim())throw Error('未识别到内容，请靠近麦克风再试一次。')
   finish(s,'')
   if(input.value!==s.initial){
    pending=d.text;action.textContent='插入转写';cancel.hidden=false
    msg.textContent='输入框内容已变，请把光标放到要插入的位置。'
   }else insert(d.text,s.start,s.end)
  }catch(e){finish(s,e.name==='EncodingError'?'录音无法解码，请重新录制。':e.message)}
 }
 function ready(s){
  if(current!==s||s.rec.state!=='recording')return
  clearInterval(s.tick);clearTimeout(s.limit)
  s.rec.stop();s.stream.getTracks().forEach(track=>track.stop())
  action.textContent='确认转写';bar.dataset.state='ready'
  msg.textContent='确认后将这段录音发给 '+s.config.service+'。'
 }
 action.onclick=async()=>{
  if(pending){const text=pending;pending='';idle();insert(text,input.selectionStart,input.selectionEnd);return}
  if(current){
   if(current.rec?.state==='recording'){ready(current);return}
   if(bar.dataset.state==='ready'){
    const s=current
    bar.dataset.state='loading';action.disabled=true;action.textContent='转写中…'
    msg.textContent='仅发送录音，取消可停止等待。'
    await s.done
    if(current===s)await submit(s,new Blob(s.parts,{type:s.rec.mimeType}))
   }
   return
  }
  if(session){msg.textContent='请先结束另一处语音输入。';return}
  const s=current=session={controller:new AbortController(),parts:[],initial:input.value,start:input.selectionStart,end:input.selectionEnd}
  s.cancel=()=>finish(s,'已取消。')
  window.addEventListener('pagehide',s.cancel);window.addEventListener('hashchange',s.cancel)
  action.disabled=true;cancel.hidden=false;msg.textContent='正在检查语音设置…'
  try{
   const config=await api('voice-settings',undefined,s.controller.signal)
   if(current!==s)return
   if(!config.enabled){
    finish(s,'请先在设置中配置语音转文字。')
    if(settings)settings()
    return
   }
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('当前窗口不支持录音。请使用声芽桌面版或本机地址。')
   s.config=config
   msg.textContent='正在请求麦克风权限…'
   document.dispatchEvent(new Event('musicstop'))
   const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false})
   if(current!==s){stream.getTracks().forEach(t=>t.stop());return}
   s.stream=stream;s.rec=new MediaRecorder(stream)
   s.rec.ondataavailable=e=>{if(current===s&&e.data.size)s.parts.push(e.data)}
   s.done=new Promise(resolve=>{s.rec.onstop=resolve})
   s.rec.onerror=()=>finish(s,'录音中断，请检查麦克风。')
   stream.getAudioTracks()[0].onended=()=>finish(s,'麦克风已断开。')
   s.rec.start(500);s.began=performance.now()
   bar.dataset.state='recording';action.textContent='结束录音';action.disabled=false
   const timer=()=>{
    if(!input.isConnected||!bar.getClientRects().length){s.cancel();return}
    const sec=Math.floor((performance.now()-s.began)/1000)
    msg.textContent='录音中 '+sec+' / '+config.maxSeconds+' 秒 · 尚未上传'
   }
   timer();if(current!==s)return
   s.tick=setInterval(timer,300)
   s.limit=setTimeout(()=>ready(s),config.maxSeconds*1000)
  }catch(e){
   finish(s,({NotAllowedError:'麦克风权限未开启。请检查系统和浏览器的麦克风权限。',NotFoundError:'没有找到麦克风。',NotReadableError:'无法使用麦克风，请检查其他应用是否正在占用。'})[e.name]||e.message)
  }
 }
 cancel.onclick=()=>{if(current)current.cancel();else{pending='';idle();msg.textContent='已取消。'}}
 cleanup?.(()=>{if(current)current.cancel();pending=''})
 return bar
}