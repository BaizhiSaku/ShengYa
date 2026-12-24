import {ev,sequence,chordBlockEvents,chordArpEvents,eventsEnd} from './engine/music.js'
export const pitch=[60,62,64,65,67,69,71,72]
export function line(text){
 let out=[],t=0
 for(const x of text){
  if(x==='^'){out.at(-1).pitch+=12;continue}
  if(x==='-')out.at(-1).dur++
  else if(x!=='.')out.push(ev(pitch[+x-1],t))
  t++
 }
 return out
}
export function drums(dense=false,start=0){
 const a=Array.from({length:4},(_,j)=>ev(j%2?38:36,start+j,.18,.82,'drum'))
 for(let j=0;j<8;j+=dense?1:2)a.push(ev(42,start+j/2,.12,.58,'drum'))
 return a
}
export function score(code){
 let notes=line('1231'),opts={bpm:84,reverb:0,timbre:'piano',chordTimbre:'piano'}
 const tri=(name,start=0,inversion=0,dur=2)=>chordBlockEvents(name,start,dur,{inversion})
 const low=ev(36,0,4,.72,'bass'),pad=chordBlockEvents('C',0,4,{octave:3})
 const setEnd=dur=>notes[3].dur=dur
 if(code==='35--'){
  notes=[ev(pitch[2],0,2),ev(pitch[4],2,2)]
  notes.forEach(n=>{n.track='vocal'})
  opts.bpm=90;opts.endBeat=4
 }else if(/^[1-7.^-]+$/.test(code)){
  notes=line(code)
  if(code==='3565'||code==='3556')notes.forEach(n=>{n.track='vocal';n.lyrics='あ'})
 }
 else switch(code){
 case 'slow':opts.bpm=60;break
 case 'fast':opts.bpm=120;break
 case 'meter3':case 'meter4':case 'click72':case 'click120':
  opts.bpm=code.startsWith('click')?Number(code.slice(5)):95
  notes=Array.from({length:8},(_,j)=>ev(j%(code==='meter3'?3:4)===0?79:72,j,.18,j%(code==='meter3'?3:4)===0?.95:.4))
  opts.endBeat=8
  break
 case 'quarter':case 'eighth':
  notes=sequence(Array(code==='quarter'?4:8).fill(64),{dur:code==='quarter'?1:.5});break
 case 'sync':notes[1].dur=.5;notes[2].start=1.5;notes[2].dur=1.5;break
 case 'drumFull':case 'drumBare':case 'busier':case 'steady':
  notes=[...drums(code==='drumFull'),...drums(['drumFull','busier'].includes(code),4)];opts.bpm=108;opts.endBeat=8;break
 case 'windowRest':case 'windowFull':
  notes=line('1235321'+(code==='windowRest'?'.':'-'));opts.endBeat=8;break
 case 'stack':notes=tri('C');break
 case 'arp':notes=sequence([60,64,67],{dur:.65});break
 case 'Fblock':case 'Gblock':notes=tri(code[0]);break
 case 'minor':case 'major':case 'invert':
  notes=[...tri('C'),...tri(code==='minor'?'Cm':'C',2,code==='invert'?1:0)];break
 case 'home':case 'pop':notes=(code==='home'?['C','F','G','C']:['C','G','Am','F']).flatMap((c,j)=>tri(c,j*4,0,4));opts.bpm=108;break
 case 'withBass':case 'noBass':notes.push(...pad);if(code==='withBass')notes.push(low);break
 case 'soft':case 'bright':opts.timbre=code==='soft'?'piano':'band';break
 case 'quietEnd':notes[2].vel=.31;notes[3].vel=.14;break
 case 'full':case 'minusLead':notes=[...(code==='full'?notes:[]),low,...drums()];break
 case 'cut':setEnd(.14);opts.endBeat=4;break
 case 'tail':setEnd(2);break
 case 'sing':case 'singFull':case 'breath':case 'syllables':
  notes=line('35653565').slice(0,code==='syllables'?4:8)
  notes.forEach((n,j)=>{n.track='vocal';n.lyrics='そらいろ'[j%4];if(j===3&&code==='breath')n.dur=.5});opts.bpm=90
  if(code==='singFull'){notes.push(low,ev(36,4,4,.72,'bass'),...drums(false,0),...drums(false,4));opts.endBeat=8}break
 case 'late':notes=line('.1235');break
 case 'together':case 'offset':notes=line(code==='offset'?'.1231':'1231');notes.push(low,...pad);break
 case 'transpose':case 'partial':notes=sequence([60,62,64,...(code==='transpose'?[62,64,66]:[60,62,66])]);break
 case 'bassPulse':case 'bassLong':
  notes=[...drums(),...(code==='bassLong'?[low]:[ev(36,0,2,.8,'bass'),ev(36,2,2,.8,'bass')])]
  opts.endBeat=4;break
 case 'arpBack':case 'solidBack':notes.push(...(code==='solidBack'?pad:chordArpEvents('C',0,4,{octave:3,step:1})));break
 case 'break':case 'noBreak':notes=line('12351351');if(code==='break')notes[3].dur=.5;break
 case 'lift':case 'same':case 'arrange':
  notes=line('12311231');if(code==='lift')notes.slice(4).forEach(n=>n.pitch+=12)
  if(code==='arrange')notes.push({...low,start:4},...drums(true,4));break
 case 'balance':case 'crowd':notes.push(...pad);opts.trackGain={chord:code==='balance'?.23:1.6,melody:.55};break
 case 'pan':notes.slice(2).forEach(n=>{n.track='other';n.instrument='piano'});opts.pan={melody:-.94,other:.94};break
 case 'contrast':case 'even':notes.forEach((n,j)=>n.vel=code==='even'?.64:j%2?.16:.95);break
 case 'dry':case 'room':notes=line('1.3.');notes.forEach(n=>n.dur=.45);opts.endBeat=4
  if(code==='room'){opts.reverb=.92;opts.reverbLength=1.7;opts.send={melody:1};opts.tailSeconds=1.4}break
 default:throw Error('缺少示例 '+code)
 }
 return {notes,opts:{endBeat:Math.max(1,eventsEnd(notes)),...opts}}
}
