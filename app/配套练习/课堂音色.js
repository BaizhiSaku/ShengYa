import {ev} from './engine/music.js'
const semis=[0,0,2,4,5,7,9,11],kits={K:36,S:38,H:42,T:48,L:45}
export function decode(src){
 const [name,raw]=src.split('@'),[text,tone='piano',tempo=84]=raw.split('~')
 let offset=0,notes=[]
 for(let tok of text.trim().split(/\s+/)){
  const [symbol,num='1']=tok.split(':'),len=Number(num)
  const stack=symbol.replace(/[!?]/g,'').split('+'),strength=symbol.includes('!')?.96:symbol.includes('?')?.28:.68
  // 架子鼓每个鼓件独立落槌。加踩镲不应顺便压低原来的底鼓和军鼓。
  const voices=Math.max(1,stack.filter(n=>n!=='0'&&!kits[n]).length)
  for(let [index,token] of stack.entries()){
   if(token==='0')continue
   const drum=kits[token],vel=drum?strength:strength/Math.sqrt(voices),pitch=drum||60+semis[+token[0]]+(token.includes('#')?1:token.includes('b')?-1:0)+(token.includes('^')?12:token.includes('_')?-12:0)
   // 不能用 MIDI 键号单独推断升降号，例如 D♭ 与 C♯ 同键但写法不同。
   const spelling=drum?'':'CDEFGAB'[Number(token[0])-1]+(token.includes('#')?'♯':token.includes('b')?'♭':'')+(4+Number(token.includes('^'))-Number(token.includes('_')))
   const delta=tone==='down'?index*.065:tone==='up'?(stack.length-index-1)*.065:0
   if(!Number.isFinite(pitch+offset+len)||len<=delta)throw Error(src)
   notes.push(ev(pitch,offset+delta,len-delta,vel,drum?'drum':'melody',{spelling,instrument:drum?'drum':['down','up'].includes(tone)?'guitar':tone}))
  }
  offset+=len
 }
 notes.sort((a,b)=>a.start-b.start)
 return {name,notes,opts:{endBeat:offset,bpm:+tempo,reverb:0,timbre:tone}}
}
