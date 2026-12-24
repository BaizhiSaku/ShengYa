import WebSocket from './ws/wrapper.mjs'
import {randomUUID} from 'node:crypto'

const endpoint='wss://dashscope.aliyuncs.com/api-ws/v1/inference'
const model='qwen-audio-3.1-asr-flash-message'
const maxSeconds=60
export const defaults={endpoint,model,language:'auto',secret:'',revision:''}
export function publicVoice(c){
 return {endpoint:c.endpoint,model:c.model,language:c.language,enabled:!!c.revision,hasKey:!!c.secret,revision:c.revision,maxSeconds,service:new URL(c.endpoint).host}
}
function validate(raw){
 let url
 try{url=new URL(raw)}catch{throw Error('请填写完整的 WebSocket 接口地址。')}
 const local=url.protocol==='ws:'&&['127.0.0.1','localhost','[::1]'].includes(url.hostname)
 if(url.username||url.password||url.search||url.hash||(!local&&url.protocol!=='wss:'))throw Error('请使用 wss:// 完整地址，不要把密钥放进地址。')
 return url.href
}
export function voiceParams(b,old,protect){
 const endpoint=validate(String(b.endpoint||'').trim())
 const model=String(b.model||'').trim()
 if(!/^[a-z0-9_.-]{1,128}$/i.test(model))throw Error('请填写正确的语音识别模型名称。')
 if(!['auto','zh','ja','zh-ja','en'].includes(b.language))throw Error('请重新选择识别语言。')
 if(b.keep&&old.endpoint!==endpoint)throw Error('语音地址已改变，请填写对应的语音密钥。')
 const key=b.keep?protect(old.secret,'read'):String(b.key||'').trim()
 if(!key&&!endpoint.startsWith('ws://'))throw Error('请填写语音服务的 API Key。')
 if(endpoint.startsWith('ws://')&&key)throw Error('本机调试只支持免密服务。')
 if(key&&!/^[!-~]{1,2048}$/.test(key))throw Error('请检查语音密钥是否包含空格或换行。')
 return {endpoint,model,language:b.language,key}
}
export function parsePCM(buf){
 if(buf.length<6444||buf.length>44+(maxSeconds+1)*32000||buf.length%2||
  buf.toString('ascii',0,4)!=='RIFF'||buf.toString('ascii',8,16)!=='WAVEfmt '||buf.readUInt32LE(16)!==16||
  buf.readUInt16LE(20)!==1||buf.readUInt16LE(22)!==1||buf.readUInt32LE(24)!==16000||
  buf.readUInt16LE(34)!==16||buf.toString('ascii',36,40)!=='data'||buf.readUInt32LE(40)!==buf.length-44)throw Error('录音格式或长度不符合要求，请重新录音。')
 return buf.subarray(44)
}
export async function transcribe(c,pcm,signal){
 const address=validate(c.endpoint)
 const id=randomUUID().replaceAll('-','')
 if(signal?.aborted)throw Error('已取消转写。')
 return new Promise((resolve,reject)=>{
  const headers=c.key?{Authorization:'Bearer '+c.key}:{}
  const socket=new WebSocket(address,{headers,perMessageDeflate:false,followRedirects:false,handshakeTimeout:10000,maxPayload:1024*1024})
  const sentences=new Map()
  let offset=0,tick,started=false,finished=false,settled=false
  const deadline=setTimeout(()=>fail('转写超时，请稍后再试。'),35000+pcm.length/32)
  const cancel=()=>fail('已取消转写。')
  function close(error){
   if(settled)return
   settled=true;clearTimeout(deadline);clearTimeout(tick)
   signal?.removeEventListener('abort',cancel)
   if(error){socket.terminate();reject(Error(error));return}
   socket.close()
   resolve({text:[...sentences].sort(([a],[b])=>a-b).map(([,t])=>t).join('').trim().slice(0,30000)})
  }
  function fail(reason){close(reason)}
  function command(action,payload){
   socket.send(JSON.stringify({header:{action,task_id:id,streaming:'duplex'},payload}))
  }
  function pump(){
   if(settled||socket.readyState!==WebSocket.OPEN)return
   if(offset>=pcm.length){
    finished=true;command('finish-task',{input:{}});return
   }
   // 100ms 单声道 PCM16，一次 3200 字节。
   socket.send(pcm.subarray(offset,offset+3200),{binary:true})
   offset+=3200
   tick=setTimeout(pump,100)
  }
  socket.on('error',()=>fail('语音连接失败，请核对网络、地域和接口地址。'))
  socket.on('unexpected-response',(_,res)=>{
   res.resume()
   const code=res.statusCode
   fail('语音服务返回 HTTP '+code+([401,403].includes(code)?'，请检查 API Key 与业务空间。':'，请检查接口地址和地域。'))
  })
  socket.on('close',()=>{if(!settled)fail('语音连接提前断开，未收到完整结果。')})
  socket.on('open',()=>{
   const parameters={format:'pcm',sample_rate:16000,max_sentence_silence:1200}
   if(c.language!=='auto')parameters.language_hints=c.language.split('-')
   command('run-task',{task_group:'audio',task:'asr',function:'recognition',model:c.model,parameters,input:{}})
  })
  socket.on('message',(data,binary)=>{
   if(settled||binary)return
   let m
   try{m=JSON.parse(data.toString('utf8'))}catch{return fail('识别服务返回格式不正确。')}
   if(m?.header?.task_id&&m.header.task_id!==id)return
   switch(m?.header?.event){
   case 'task-started':
    if(!started){started=true;pump()}
    break
   case 'result-generated':{
    const s=m.payload?.output?.sentence
    if(s?.sentence_end===true&&!s.heartbeat&&typeof s.text==='string')sentences.set(Number(s.sentence_id??sentences.size+1),s.text)
    break
   }
   case 'task-failed':{
    const code=String(m.header.error_code||'')
    fail('识别失败'+(/^[a-z0-9_.-]{1,64}$/i.test(code)?'（'+code+'）':'')+'。请检查模型、密钥权限和服务额度。')
    break
   }
   case 'task-finished':if(finished)close();else fail('服务端提前结束，未完成整段转写。')
   }
  })
  signal?.addEventListener('abort',cancel,{once:true})
 })
}