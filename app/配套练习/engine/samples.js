// 声芽本地录音。音色表与录音均随应用发布；源许可见 recordings/来源.txt。
import {regions} from './recordings/regions.js'
import {grandPiano} from './grand.js'

const aliases={pop:'lead',band:'electric',arp:'guitar'}
const kit={35:36,40:38,44:42,47:45,50:48,57:49}
const loaded=new Map(),pending=new Map()
const SR=32000
let decoder
function resolve(name){
 const key=aliases[name]||name
 return Object.hasOwn(regions,key)||key==='sineLesson'?key:'piano'
}
// 每次加载 keys.wav 后在内存中一次性减轻锐利瞬态，不改变钢琴、鼓、其他音色或音头坐标。
// 32 kHz 单声道音库。高架均衡 2.3 kHz, -3.5 dB，斜度 S=1。

function softenFmKeys(buffer,zones){
 const x=buffer.getChannelData(0),sr=buffer.sampleRate
 const A=10**(-3.5/40),theta=2*Math.PI*2300/sr,c=Math.cos(theta),t=Math.sqrt(2*A)*Math.sin(theta)
 const b0=A*((A+1)+(A-1)*c+t),b1=-2*A*((A-1)+(A+1)*c),b2=A*((A+1)+(A-1)*c-t)
 const a0=(A+1)-(A-1)*c+t,a1=2*((A-1)-(A+1)*c),a2=(A+1)-(A-1)*c-t
 const rise=Math.round(sr*.009)
 for(const [,,start,count] of zones){
  let x1=0,x2=0,y1=0,y2=0
  for(let j=0;j<count;j++){
   const i=start+j,s=x[i]
   const v=(b0*s+b1*x1+b2*x2-a1*y1-a2*y2)/a0
   x2=x1;x1=s;y2=y1;y1=v
   x[i]=v*.94*(j<rise ? .5-.5*Math.cos(j*Math.PI/rise):1)
  }
 }
}

async function decodeBank(key){
 const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),18000)
 try{
  const res=await fetch(new URL('./recordings/'+key+'.wav',import.meta.url),{signal:ac.signal})
  if(!res.ok)throw Error(String(res.status))
  const bytes=await res.arrayBuffer()
  decoder??=new (globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext)(1,128,SR)
  const buffer=await decoder.decodeAudioData(bytes)
  const last=regions[key].at(-1)
  if(buffer.sampleRate!==SR||buffer.length!==last[2]+last[3]+96)throw Error('采样长度不匹配')
  if(key==='keys')softenFmKeys(buffer,regions[key])
  loaded.set(key,buffer)
 }catch(err){throw new Error('未能载入本地录音 '+key+'，请重试。',{cause:err})}
 finally{clearTimeout(timer);pending.delete(key)}
}
export async function prepareTone(name){
 const key=resolve(name)
 if(key==='sineLesson'||loaded.has(key))return
 if(key==='piano'){
  if(!await grandPiano.ready())throw Error('钢琴录音暂时不可用，请重试。')
  return
 }
 if(!pending.has(key))pending.set(key,decodeBank(key))
 await pending.get(key)
}
export function sampleSource(ctx,name,pitch){
 const key=resolve(name),bank=loaded.get(key)
 if(!bank)throw Error('请先载入音色 '+key)
 const drum=key==='drum'||key==='guitarHit',zones=regions[key]
 const z=key==='guitarHit'?zones[0]:drum?zones.find(r=>r[0]===(kit[pitch]||pitch))||zones.find(r=>r[0]===42):
   zones.reduce((a,b)=>Math.abs(a[0]-pitch)<=Math.abs(b[0]-pitch)?a:b)
 const [root,cents,start,count,loop]=z
 const rate=drum?1:2**((pitch-root-cents/100)/12)
 const source=ctx.createBufferSource()
 source.buffer=bank
 source.playbackRate.value=rate
 if(loop){
  source.loop=true
  source.loopStart=(start+loop)/SR
  source.loopEnd=(start+count)/SR
 }
 return {source,offset:start/SR,limit:loop?Infinity:count/SR/rate}
}
export function strikeRecording(ctx,dest,name,pitch,at,duration,velocity){
 const key=resolve(name)
 if(key==='piano'){
  const note=grandPiano.strike(ctx,dest,Math.max(21,Math.min(108,pitch)),at,.96*velocity,velocity<.59)
  if(!note)throw Error('钢琴录音未就绪')
  note.lift(at+duration)
  return note.source
 }
 const {source,offset,limit}=sampleSource(ctx,key,pitch),bus=ctx.createGain()
 const drum=key==='drum'||key==='guitarHit'
 if(key==='guitarHit')velocity=Math.min(1,velocity*1.55)
 if(drum)at=Math.round(at*ctx.sampleRate)/ctx.sampleRate
 const fade=drum ? .014 : Math.min(.08,Math.max(.012,duration*.13))
 // 弦乐铺底的慢起音在短拍里会被截在极弱处。只为短音补偿，仍保留原始起音。
 if(key==='pad'&&duration<.36)velocity*=1+1.6*Math.min(1,(.36-duration)/.16)
 const hold=drum?Math.max(0,limit-fade):Math.max(0,Math.min(duration,limit-fade))
 bus.gain.setValueAtTime(velocity,at)
 bus.gain.setValueAtTime(velocity,at+hold)
 bus.gain.linearRampToValueAtTime(0,at+hold+fade)
 source.connect(bus).connect(dest)
 source.addEventListener('ended',()=>{source.disconnect();bus.disconnect()},{once:true})
 source.start(at,offset)
 source.stop(at+Math.min(limit,hold+fade))
 return source
}
