// 每道练习的目标、可更改的维度与听觉提示共用课谱，独立于正式听辨成绩。
import {midiToName} from './engine/music.js'
const name=p=>p===38?'拍弦':midiToName(p)
const ids=new Set('I3 R24 I4 R25 R26 I5 I6 I11 I12 R29 I13 I14 I15 R28 I18 L24'.split(' '))
const board=new Set(['I3','R24','R25','R26','I5'])
const identify=new Set(['I14','I15'])
export function instrumentTask(code,pair,variant=0){
 if(!ids.has(code))return null
 const [a,b]=pair
 const low=n=>n.pitch<60
 const pickString=board.has(code),ear=identify.has(code)
 const work=code==='I3'?pair[variant]:b
 let base=[],goal=[],names=[],build
 if(pickString){
  goal=work.notes.map(n=>n.pitch)
  base=goal.map(()=>null)
  build=entries=>entries.flatMap((pitch,i)=>{
   if(!pitch)return []
   const at=work.notes[i],n=work.notes.find(note=>note.pitch===pitch)
   return n?[{...n,start:at.start,dur:at.dur}]:[]
  })
 }else if(ear){
  names=code==='I14'?['单簧管','双簧管']:['小号','圆号']
  base=[null];goal=[variant]
  // 小号和圆号只有音色不同，统一使用完整的两拍，避免凭时值猜乐器。
  build=([i])=>i===null?[]:pair[i].notes.map(n=>({...n,dur:code==='I15'?2:n.dur}))
 }else if(['I4','I11','I13'].includes(code)){
  names=['一拍','半拍'];base=[0,0,0,0]
  goal=code==='I4'?[0,1,0,1]:code==='I11'?[1,0,1,0]:[0,1,0,0]
  build=entries=>a.notes.map((n,i)=>({...n,dur:entries[i] ? .5 : 1}))
 }else if(code==='I6'){
  names=['拨奏','拉奏'];base=[0,0];goal=[0,1]
  build=entries=>a.notes.map((_,i)=>({...pair[entries[i]].notes[i]}))
 }else if(code==='I12'){
  names=['C3','D3','E3'];base=[0,1,2];goal=[0,0,0]
  build=entries=>a.notes.map(n=>low(n)?{...n,pitch:[48,50,52][entries[n.start]],spelling:names[entries[n.start]]}:{...n})
 }else if(code==='R29'){
  names=['起音','保持'];base=[0,0,0,0];goal=[0,1,1,1]
  build=entries=>{
   const notes=b.notes.filter(n=>!low(n)).map(n=>({...n})),bass=b.notes.find(low)
   let held
   entries.forEach((x,i)=>{if(!x||!held){held={...bass,start:i,dur:1};notes.push(held)}else held.dur++})
   return notes.sort((x,y)=>x.start-y.start||x.pitch-y.pitch)
  }
 }else if(code==='R28'){
  names=['C4','B3','B♭3'];base=[0];goal=[2]
  build=([i])=>[{...a.notes[0],pitch:[60,59,58][i],spelling:names[i]}]
 }else if(code==='I18'){
  names=['加入低音','留空'];base=[0,0,0,0];goal=[1,1,0,0]
  build=entries=>a.notes.filter(n=>!low(n)||!entries[n.start]).map(n=>({...n}))
 }else if(code==='L24'){
  names=['C3','F3'];base=[0,0,0,0];goal=[0,0,1,1]
  build=entries=>b.notes.map(n=>low(n)?{...n,pitch:entries[n.start]?53:48,spelling:names[entries[n.start]]}:{...n})
 }
 const label=x=>x===null?'待填':pickString?name(x):names[x]
 const valid=(x,i)=>x===null?pickString||ear:pickString?goal.includes(x):Number.isInteger(x)&&x>=0&&x<names.length&&!(code==='R29'&&!i&&x)
 return {code,base,goal,pickString,ear,work,names,build,label,valid,opts:{...work.opts,endBeat:code==='I15'?2:work.opts.endBeat}}
}
