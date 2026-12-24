(()=>{
 let ref,cb,ws,retry,ready=false,hide=false
 const secure=location.protocol==='https:'
 let token=secure?'':location.hash.slice(1),pin='',attempt=0
 if(secure){
  try{token=localStorage.getItem('sy-piano')||''}catch{}
  const link=document.createElement('link');link.rel='manifest';link.href='/app.webmanifest';document.head.append(link)
 }
 function send(obj){if(ready&&ws?.readyState===1)ws.send(JSON.stringify(obj))}
 function reset(){send({type:'clear'});cb?.clear()}
 function connect(){
  clearTimeout(retry)
  if(secure&&!token&&!pin)return cb.status('单机演奏',false)
  if(!secure&&!/^[a-f0-9]{48}$/.test(token))return cb.status('请扫描电脑上的配对二维码',false)
  if(ws&&ws.readyState<2)return
  const s=ws=new WebSocket((secure?'wss://':'ws://')+location.host+'/play')
  s.onopen=()=>{if(ws===s)s.send(JSON.stringify(pin?{pin}:{token}))}
  s.onmessage=e=>{
   if(s!==ws)return
   const m=JSON.parse(e.data)
   if(m.type==='ready'){
    ref=m.ref;attempt=0;pin=''
    if(secure&&m.token){
     token=m.token
     try{localStorage.setItem('sy-piano',token);window.pianoApp?.('已记住电脑',true)}
     catch{window.pianoApp?.('本次已连接，浏览器未允许保存配对。',false)}
    }
    ready=true;cb.status('已连接',true);send({type:'hide',on:hide})}
   if(m.type==='practice'&&ready)window.playLibraryScore?.(m.score)
   if(m.type==='state')cb.state(m.state)
   if(m.type==='demo'&&!hide)cb.demo(m.midi,m.on)
   if(m.type==='clear')cb.clear()
   if(m.type==='feedback')cb.feedback(m.text,m.ok)
  }
  s.onclose=e=>{
   if(s!==ws)return
   ref=null;ready=false;cb.clear()
   if(secure){
    const refused=e.code===4003||e.code===4010
    if(pin||refused){
     window.pianoApp?.(refused?'配对码不正确或已失效，请从电脑端重新获取。':'暂时连不上电脑，请检查网络并重试。',false)
     pin=''
    }
    if(refused){token='';try{localStorage.removeItem('sy-piano')}catch{}}
    cb.status(refused?'点声芽重新配对':e.code===4009?'已有设备连接':'离线演奏',false)
    if(token&&!document.hidden&&!refused)retry=setTimeout(connect,Math.min(12000,1500*++attempt))
    return
   }
   cb.status(e.code===4009?'已有设备，请先断开它':e.code===4003?'请重新扫码':'连接中断，正尝试重连。若已停止，请重新扫码',false)
   if(!document.hidden&&e.code!==4003)retry=setTimeout(connect,2500)
  }
 }
 window.pianoLink={canListen:()=>!!(ref&&ready),async reference(id,signal){
  if(!ref||!ready||!secure)throw Error('offline')
  const res=await fetch('/reference/'+id,{signal,cache:'no-store',headers:{Authorization:'Bearer '+ref}})
  if(!res.ok)throw Error('missing')
  return res.arrayBuffer()
 },saved:()=>!!token,pair(code){
  if(!secure||!/^\d{6}$/.test(code))return
  pin=code;ready=false;const old=ws;ws=null;old?.close();connect()
 },start(o){cb=o;connect()},note(midi,on){send({type:'note',midi,on:!!on})},pedal(on){send({type:'pedal',on:!!on})},hide(on){hide=!!on;send({type:'hide',on:hide})}}
 addEventListener('pagehide',()=>{reset();ws?.close()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){reset();if(secure)ws?.close()}else if(cb)connect()})
 addEventListener('online',()=>{if(cb)connect()})
 addEventListener('pageshow',()=>{if(cb)connect()})
})()
