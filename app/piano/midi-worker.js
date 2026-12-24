'use strict'
importScripts('./Midi.js')
onmessage=({data})=>{
 try{
  if(new DataView(data).getUint32(0)!==0x4d546864)throw Error()
  const midi=new Midi(data)
  const rows=[]
  for(const tr of midi.tracks){
   if(tr.channel===9)continue
   const hand=/left|低音|左手|\bLH\b/i.test(tr.name)?'left':/right|旋律|右手|\bRH\b/i.test(tr.name)?'right':''
   for(const n of tr.notes){
    if(n.midi<21||n.midi>108||!Number.isFinite(n.time+n.duration)||n.duration<=0)continue
    rows.push([n.midi,n.time,n.duration,hand])
    if(rows.length>20000)return postMessage({error:'曲子太长，请截取两万个音以内的钢琴片段。'})
   }
  }
  postMessage(rows.length?{rows,tempoBpm:Math.round(midi.header.tempos[0]?.bpm||120)}:{error:'没有可弹的音符。请选含钢琴旋律的 MIDI。'})
 }catch{postMessage({error:'读不出这份谱子，请选择标准 MIDI 文件。'})}
}
