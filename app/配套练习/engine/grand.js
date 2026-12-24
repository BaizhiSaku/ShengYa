// Salamander Grand Piano v3 · Alexander Holm · CC BY 3.0
// Soft and concert stereo recordings at A0, C1, D#1, F#1 ... C8.
// Each sprite includes 72 ms of silence between sounds. Never read past a region.
const regions={"concert":[[0.1,7.5],[7.672,7.416656],[15.160656,7.333344],[22.566,7.25],[29.888,7.166656],[37.126656,7.083344],[44.282,7.0],[51.354,6.916656],[58.342656,6.833344],[65.248,6.75],[72.07,6.666656],[78.808656,6.583344],[85.464,6.5],[92.036,6.244438],[98.352437,5.988906],[104.413344,5.733344],[110.218688,5.477781],[115.768469,5.222219],[121.062687,4.966656],[126.101344,4.711094],[130.884437,4.455563],[135.412,4.2],[139.684,4.0125],[143.7685,3.825],[147.6655,3.6375],[151.375,3.45],[154.897,3.2625],[158.2315,3.075],[161.3785,2.8875],[164.338,2.7]],"soft":[[0.1,6.0],[6.172,5.933344],[12.177344,5.866656],[18.116,5.8],[23.988,5.733344],[29.793344,5.666656],[35.532,5.6],[41.204,5.533344],[46.809344,5.466656],[52.348,5.4],[57.82,5.333344],[63.225344,5.266656],[68.564,5.2],[73.836,4.995563],[78.903563,4.791094],[83.766656,4.586656],[88.425313,4.382219],[92.879531,4.177781],[97.129312,3.973344],[101.174656,3.768906],[105.015563,3.564437],[108.652,3.311],[112.035,3.156969],[115.263969,3.003],[118.338969,2.849],[121.259969,2.695],[124.026969,2.541],[126.639969,2.387],[129.098969,2.233],[131.403969,2.079]]}
// Retuning adapted from kinwie's Salamander V3 mapping (Data/tune_ret.txt), in cents.
const cents=[10,13,11,-3,-9,-9,-11,-7,-4,0,-6,-3,-3,-6,-3,0,-4,-8,-8,-5,-7,-8,-12,-13,-12,-17,-17,-27,-38,-92]
const banks={},inflight={}
const path=new URL('.',import.meta.url)
// 每个采样区域用同一组常数调整，之后踏板、音区与力度逻辑不变。
function adjustStereo(buffer,ranges,width=.62){
 const L=buffer.getChannelData(0),R=buffer.getChannelData(1),sr=buffer.sampleRate
 for(const [at,sec] of ranges){
  const lo=Math.round(at*sr),hi=lo+Math.round(sec*sr),end=Math.min(hi,lo+Math.round(.65*sr))
  let l=1e-10,r=1e-10,m=0
  for(let i=lo;i<end;i++){l+=L[i]*L[i];r+=R[i]*R[i];m+=L[i]*R[i]}
  const gain=Math.max(.50,Math.min(2,Math.pow(r/l,.235)))
  const a=.5*(1+width),b=1-a
  const scale=Math.min(2.25,Math.sqrt((l+r)/((a*a+b*b)*(l*gain*gain+r/(gain*gain))+4*a*b*m)))
  const ll=scale*a*gain,lr=scale*b/gain,rl=scale*b*gain,rr=scale*a/gain
  for(let i=lo;i<hi;i++){
   const x=L[i],y=R[i]
   L[i]=x*ll+y*lr;R[i]=x*rl+y*rr
  }
 }
}


async function load(kind){
 if(banks[kind])return true
 if(inflight[kind])return inflight[kind]
 inflight[kind]=(async()=>{
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),9000)
  try{
   const res=await fetch(new URL(kind+'.mp3',path),{signal:abort.signal})
   if(!res.ok)throw Error('unavailable')
   const bytes=await res.arrayBuffer()
   const Offline=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext
   const ctx=new Offline(2,128,32000)
   const buffer=await ctx.decodeAudioData(bytes)
   const [t,d]=regions[kind].at(-1)
   if(buffer.numberOfChannels!==2||Math.abs(buffer.duration-t-d-.072)>.1)throw Error('invalid piano bank')
   adjustStereo(buffer,regions[kind])
   banks[kind]=buffer
   return true
  }catch(error){console.warn('声芽钢琴采样暂不可用',kind,error.message);return false}
  finally{clearTimeout(timer);delete inflight[kind]}
 })()
 return inflight[kind]
}
export async function ready(){
 if(banks.concert&&banks.soft)return true
 const results=await Promise.all([load('concert'),load('soft')])
 return results.some(Boolean)
}
export function strike(ctx,dest,pitch,at,level,soft=false){
 const kind=soft&&banks.soft?'soft':banks.concert?'concert':'soft'
 if(!banks[kind]||pitch<21||pitch>108)return null
 const index=Math.round((pitch-21)/3),root=21+index*3
 const [offset,length]=regions[kind][index]
 const rate=2**((pitch-root+cents[index]/100)/12),end=at+length/rate
 const source=ctx.createBufferSource(),bus=ctx.createGain()
 source.buffer=banks[kind];source.playbackRate.value=rate
 bus.gain.value=level
 source.connect(bus);bus.connect(dest)
 source.addEventListener('ended',()=>{source.disconnect();bus.disconnect()},{once:true})
 source.start(at,offset,length);source.stop(end)
 function lift(t,fast=false){
  if(t>=end)return
  // 上方无制音器琴弦有更长的余音。快速复按只收掉上一声。
  const fade=fast?.012:pitch>=89?.18:pitch<48?.084:.054
  const start=fast?t:Math.max(t,at+.038)
  bus.gain.cancelScheduledValues(start)
  bus.gain.setTargetAtTime(.000001,start,fade)
  source.stop(Math.min(end,start+fade*6))
 }
 return {source,bus,lift}
}
export const grandPiano={ready,strike,get status(){return banks.concert&&banks.soft?'ready':banks.concert||banks.soft?'partial':'loading'}}

