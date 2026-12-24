import http from 'node:http'
import path from 'node:path'
import os from 'node:os'
import fs from 'node:fs'
import {randomBytes} from 'node:crypto'
import {WebSocketServer} from 'ws'
import https from 'node:https'
import {randomInt} from 'node:crypto'
import {image,announce,vault,onboarding} from './pianoTrust.mjs'

const files=new Map(['/','/piano.js','/rhythm.js','/waterfall.js','/solo.js','/Midi.js','/midi-worker.js','/piano.css','/link.js','/app.js','/install.css','/app.webmanifest','/sw.js','/180.png','/192.png','/512.png'].map(k=>[k,new URL('./piano'+(k==='/'?'/index.html':k),import.meta.url)]))
for(const file of ['concert.mp3','soft.mp3','grand.js'])files.set('/'+file,new URL('./配套练习/engine/'+file,import.meta.url))
export function adapters(){
 return Object.entries(os.networkInterfaces()).flatMap(([name,list])=>list.filter(n=>!n.internal&&n.family==='IPv4'&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address)).map(n=>({name,ip:n.address}))).sort((a,b)=>Number(/virtual|vEthernet|vmware|VPN/i.test(a.name))-Number(/virtual|vEthernet|vmware|VPN/i.test(b.name)))
}
export async function host(ip,notify,config=null,store=null,library=null){
 let pin,until=0,remaining=0,setup,unpublish
 const proto=config?'https://':'http://',allowed=new Set()
 const check=req=>allowed.has(proto+req.headers.host)
 const secret=randomBytes(24).toString('hex')
 let origin,peer,closed=false,hidden=false,idle
 const ws=new WebSocketServer({noServer:true,maxPayload:512,perMessageDeflate:false})
 const server=(config?https:http).createServer({...(config?{key:config.key,cert:config.cert,minVersion:'TLSv1.2'}:{}),headersTimeout:5000,requestTimeout:8000},(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; worker-src 'self'; manifest-src 'self'; connect-src 'self' "+[...allowed].map(a=>a.replace(/^http/,'ws')).join(' ')+"; frame-ancestors 'none'; base-uri 'none'")
  // 限定曲目和已配对的 HTTPS 会话，原曲不进入公共静态目录或离线缓存。

  if(req.method!=='GET'||!check(req)||!files.has(req.url))return res.writeHead(404).end()
  try{
   const body=fs.readFileSync(files.get(req.url))
   if(req.url.endsWith('.mp3'))return res.writeHead(200,{'Content-Type':'audio/mpeg'}).end(body)
   if(req.url.endsWith('.png'))return res.writeHead(200,{'Content-Type':'image/png'}).end(body)
   res.setHeader('Content-Type',(req.url==='/app.webmanifest'?'application/manifest+json':req.url==='/'?'text/html':req.url.endsWith('css')?'text/css':'text/javascript')+'; charset=utf-8')
   res.end(body)
  }catch{res.writeHead(500).end()}
 })
 server.maxConnections=24
 server.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/play'||req.headers.origin!==proto+req.headers.host||!check(req)||closed)return socket.destroy()
  ws.handleUpgrade(req,socket,head,s=>{
   s.on('error',()=>s.terminate())
   let alive=true,last=Date.now(),count=0
   const timer=setTimeout(()=>s.terminate(),4000)
   const ping=setInterval(()=>{if(!alive)return s.terminate();alive=false;s.ping()},6000)
   s.on('pong',()=>alive=true)
   s.on('close',()=>{
    clearTimeout(timer);clearInterval(ping)
    if(peer===s){peer=null;hidden=false;if(!closed){notify({type:'connected',value:false});expire()}}
   })
   s.on('message',(raw,binary)=>{
    if(binary||closed)return s.terminate()
    if(Date.now()-last>1000){last=Date.now();count=0}
    // 已配对的高速滑奏可能在一秒内产生数百次触键和松键。
    if(++count>(peer===s?1200:240))return s.terminate()
    let m
    try{m=JSON.parse(raw.toString())}catch{return s.terminate()}
    if(peer!==s){
     let token
     if(config){
      if(m?.pin&&until>Date.now()&&remaining>0){
       remaining--
       if(m.pin!==pin)return s.close(4003)
       token=randomBytes(32).toString('hex')
       try{store.pair(token)}catch{return s.close(4010)}
       until=0;setup?.close();setup=null
       peer?.terminate()
      }else if(!config.token||m?.token!==config.token)return s.close(4003)
     }else if(m?.token!==secret)return s.close(4003)
     if(peer&&!token)return s.close(4009)
     peer=s;clearTimeout(timer);clearTimeout(idle)
     if(config&&library){s.ref=randomBytes(24).toString('hex');s.site=req.headers.origin}
     s.send(JSON.stringify({type:'ready',token,ref:s.ref}));notify({type:'connected',value:true});return
    }
    if(m?.type==='clear')return notify({type:'clear'})
    if(typeof m?.on!=='boolean')return
    if(m.type==='hide')hidden=m.on
    if(m.type==='pedal'||m.type==='hide')notify({type:m.type,on:m.on})
    if(m.type==='note'&&Number.isInteger(m.midi)&&m.midi>=21&&m.midi<=108)notify({type:'note',midi:m.midi,on:m.on})
   })
  })
 })
 function expire(){clearTimeout(idle);if(config?.token)return;idle=setTimeout(()=>{close();notify({type:'expired'})},config?600000:300000)}
 function close(){closed=true;setup?.close();unpublish?.();clearTimeout(idle);for(const s of ws.clients)s.terminate();ws.close();server.close();server.closeAllConnections()}
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(config?.port||0,ip,ok)})
 origin=proto+ip+':'+server.address().port
 allowed.add(origin)
 if(config){
  const alias=proto+config.name+':'+config.port
  allowed.add(alias)
  try{unpublish=announce(config.name,ip)}catch{}
  if(config.ip!==ip)allowed.delete(origin)
  origin=alias
 }
 const url=origin+'/'+(config?'':'#'+secret)
 expire()
 return {url,image:image(url),close,ip,config,
  get connected(){return !!peer},
  async enroll(){
   setup?.close()
   setup=await onboarding(config,ip)
   if(closed){setup.close();return {}}
   pin=String(randomInt(100000,1000000));remaining=6;until=Date.now()+600000;expire()
   const alternate=config.ip===ip?'https://'+ip+':'+config.port+'/':''
   return {...setup.detail,url,appQR:image(url),alternate,altQR:alternate&&image(alternate),pin,until}
  },send(m){
  if(peer?.readyState!==1||peer.bufferedAmount>64000||hidden&&m.type==='demo')return
  if(m.type==='practice'&&hidden)return false
  peer.send(JSON.stringify(m));return true
 }}
}
export function attachPiano(wc,file,safe,library){
 const store=vault(file,safe)
 let live,seq=0,restoring=false
 const trusted=e=>e.senderFrame===wc.mainFrame&&decodeURI(wc.getURL().split('#')[0])==='shengya://studio/lab/学程.html'
 const notify=m=>{
  if(wc.isDestroyed())return
  if(m.type==='expired')live=null
  if(m.type==='connected')wc.setBackgroundThrottling(!m.value)
  wc.send('piano-event',m)
 }
 function stop(){seq++;if(live&&!wc.isDestroyed())wc.setBackgroundThrottling(true);live?.close();live=null}
 async function run(a,secure){
  stop();const id=seq
  const config=secure?store.get(a.ip,a.name):null
  const h=await host(a.ip,m=>{if(id===seq)notify(m)},config,store,library)
  if(id!==seq){h.close();throw Error('cancelled')}
  live=h;return h
 }
 async function restore(){
  if(restoring||!store.data?.enabled||wc.isDestroyed()||!decodeURI(wc.getURL()).startsWith('shengya://studio/lab/学程.html'))return
  const a=adapters().find(x=>x.name===store.data.adapter)
  if(live?.ip===a?.ip)return
  restoring=true
  try{
   if(!a||store.data.expires<Date.now()){if(store.data.expires<Date.now())store.enable(false);stop();notify({type:'expired'});return}
   await run(a,true);notify({type:'restored',ip:a.ip})
  }catch{notify({type:'expired'})}finally{restoring=false}
 }
 const timer=setInterval(restore,12000)
 wc.on('destroyed',()=>{clearInterval(timer);stop()})
 wc.on('render-process-gone',stop)
 wc.on('did-start-navigation',(_e,d)=>{if(d.isMainFrame&&!d.isSameDocument)stop()})
 function status(){return {list:adapters(),secure:!!live?.config,connected:!!live?.connected,paired:!!store.data?.token,enabled:!!store.data?.enabled,ip:live?.ip}}
 wc.ipc.handle('piano-open',async(e,cmd)=>{
  if(!trusted(e))return {}
  try{
   if(cmd==='restore'){await restore();return status()}
   if(cmd==='stop'||cmd==='forget'){
    stop();if(cmd==='forget')store.forget();else store.enable(false)
    return status()
   }
   if(!cmd)return status()
   const a=adapters().find(x=>x.ip===(cmd?.ip||cmd))
   if(!a)return {error:true}
   if(cmd?.mode==='app'){
    const h=live?.config&&live.ip===a.ip?live:await run(a,true)
    store.enable(true)
    return {...status(),...await h.enroll()}
   }
   store.enable(false)
   const h=await run(a,false)
   return {url:h.url,image:h.image}
  }catch(err){return {error:true,busy:err.code==='EADDRINUSE'}}
 })
 wc.ipc.on('piano-send',(e,m)=>{
  if(!live||!trusted(e)||!['state','demo','clear','feedback'].includes(m?.type)||JSON.stringify(m).length>(m.type==='state'?32768:4096))return
  live.send(m)
 })
 return score=>!!live?.connected&&live.send({type:'practice',score})===true
}
