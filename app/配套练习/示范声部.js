import {ev} from './engine/music.js'
// 教案版本、换例与课后加练都在解码后分配同样的演奏音色。
// 同一句只比较发声特点时，消除无关的整体响度差。原力度、起音和衰减不变。
const listeningGain={I14:{clarinet:1.18,oboe:.85},I16:{lead:.72,pad:1.44},P11:{flute:.85,lead:1.18}}
export function assignTones(code,s){
 for(const n of s.notes){
  if(code==='R24'&&n.track==='drum'&&n.pitch===38)n.instrument='guitarHit'
  if(code==='I12'&&['violin','cello'].includes(n.instrument))n.instrument=n.pitch>=60?'viola':'cello'
  if(code==='I4'&&n.instrument==='guitar')n.instrument='electric'
  if(code==='I6'&&n.instrument==='pluck')n.instrument='pizz'
  if(code==='I6'&&n.instrument==='cello')n.instrument='upright'
 }
 const tone=s.notes[0]?.instrument,level=listeningGain[code]?.[tone]
 if(level&&s.notes.every(n=>n.track==='melody'&&n.instrument===tone)){
  s.opts.trackGain={...s.opts.trackGain,melody:level}
 }
 return s
}
export function shape(c,pair){
 for(const s of pair)assignTones(c.code,s)
 if(c.code==='R13')for(const [v,s] of pair.entries()){
  const levels=[.28,.44,.66,.96]
  s.notes.forEach((n,i)=>{n.vel=levels[v?i:3-i]})
 }
 if(c.code==='B1')for(const s of pair)for(const n of s.notes)n.instrument='sineLesson'
 if(c.code==='R22'){
  // 旧和弦的 E 继续响到末尾，换和弦时不再重新敲击 E。
  const b=pair[1]
  b.notes=b.notes.filter(n=>!(n.pitch===64&&n.start===2))
  b.notes.find(n=>n.pitch===64).dur=4
 }
  if(c.code==='T36')for(const v of pair)for(const p of [48,52,55])v.notes.push(ev(p,0,3,.2,'chord',{instrument:'keys'}))

 if(c.code==='L44')pair[1].opts.pan={melody:-.90}
 if(c.code==='L46')Object.assign(pair[1].opts,{reverb:.88,reverbLength:2.4,send:{melody:.95},tailSeconds:2.6})
 if(c.code==='L43')for(const [i,sample] of pair.entries()){
  for(let j=0;j<sample.notes.length;j++)if(j%3!==2){sample.notes[j].track='chord';sample.notes[j].instrument='keys'}
  sample.opts.trackGain={chord:i?.21:1.45}
 }
 if(c.code==='R29'){
  pair[1].notes=pair[1].notes.filter(n=>n.pitch!==48)
  pair[1].notes.forEach((n,i)=>n.vel=pair[0].notes[i].vel)
  pair[1].notes.push(ev(48,0,4,.41,'bass',{instrument:'cello'}))
 }
}
