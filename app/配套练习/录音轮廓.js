// 从实际离线播放输出取每段的最大和最小采样，避免将两种乐器画成同一条示意曲线。
import {renderWav} from './engine/audio.js'
const traces=new Map()
async function envelope(n,opts){
 const sr=24000,bpm=opts.bpm||84
 const {bytes}=await renderWav([{...n,start:0}],{...opts,bpm,sampleRate:sr,endBeat:n.dur,tailSeconds:0,countIn:0,metronome:false})
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const channels=view.getUint16(22,true)
 // 只取标在格子内的音符时间。末端余响不越过格子边界。
 const frames=Math.min(Math.floor(n.dur*60*sr/bpm),Math.floor((bytes.length-44)/(2*channels)))
 const high=[],low=[]
 for(let j=0;j<180;j++){
  const from=Math.floor(frames*j/180),to=Math.floor(frames*(j+1)/180)
  let max=0,min=0
  for(let i=from*channels;i<to*channels;i++){
   const v=view.getInt16(44+2*i,true)
   max=Math.max(max,v);min=Math.min(min,v)
  }
  // 全部音色使用同一显示比例。保留音头和衰减，窄屏也能辨认。
  const scale=x=>(46*Math.sqrt(x/32768))
  high.push(j+','+(50-scale(max)).toFixed(1))
  low.push(j+','+(50+scale(-min)).toFixed(1))
 }
 return [...high,...low.reverse()].join(' ')
}
export async function soundTrace(host,n,opts){
 const key=JSON.stringify([n.instrument,n.pitch,n.track,n.dur,n.vel,opts.bpm,opts.reverb,opts.trackGain,opts.pan,opts.timbre])
 if(!traces.has(key)){
  if(traces.size>=72)traces.delete(traces.keys().next().value)
  traces.set(key,envelope(n,opts))
 }
 const loading=traces.get(key)
 host.innerHTML='<svg viewBox="0 0 180 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50H180" stroke="currentColor" opacity=".3"/></svg>'
 const svg=host.firstChild
 try{
  const points=await loading
  if(host.firstChild!==svg)return
  const poly=document.createElementNS('http://www.w3.org/2000/svg','polygon')
  poly.setAttribute('fill','currentColor');poly.setAttribute('opacity','.86')
  poly.setAttribute('points',points);svg.append(poly)
  host.dataset.audioSource=n.instrument||opts.timbre||'piano'
 }catch{
  if(traces.get(key)===loading)traces.delete(key)
  if(host.firstChild===svg)host.textContent='录音未载入，请重试。'
 }
}
