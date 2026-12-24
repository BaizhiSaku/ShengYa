// 跨软件练习只读课谱。文件、独听和核对摘要共用同一份事件，时间单位为四分音符。
import {writeSMF,parseSMF} from './engine/midi.js'
import {practiceModel} from './项目实作.js'

const drumNames={36:'底鼓',38:'军鼓',42:'闭镲',45:'低通鼓',48:'高通鼓'}
const timbres={
 electric:'电吉他 / Electric Guitar',upright:'低音提琴 / Double Bass',pizz:'拨奏 / Pizzicato',
 piano:'钢琴 / Piano',keys:'电钢琴 / Electric Piano',guitar:'木吉他 / Acoustic Guitar',
 bass:'电贝斯 / Electric Bass',drum:'鼓组 / Drum Kit',sineLesson:'钢琴 / Piano',
 pluck:'拨弦 / Pluck',cello:'大提琴 / Cello',violin:'小提琴 / Violin',viola:'中提琴 / Viola',
 clarinet:'单簧管 / Clarinet',oboe:'双簧管 / Oboe',flute:'长笛 / Flute',horn:'圆号 / Horn',
 brass:'小号 / Trumpet',lead:'主奏 / Lead',pad:'铺底 / Pad',vocal:'歌声引导 / Piano'
}
const paired=new Set('I1 I12 I18 L29 R36 T30 L44'.split(' '))
const layered=new Set('T4 T21 S13 S33 R30 R33 L24 T38 R21 S12 R50 S32 WB04 WA06 WC03 WC08'.split(' '))
const hostVoices=new Set('V03 L32 L33 L34 V04 V05 V06 V07 L35 V08 V09 V10 V11 V12 V13 V14 L36 P12 S23'.split(' '))
const soloExercises=new Set('X2 X3 X4 R45 WC06 WC09 WC10 WC11 WC12'.split(' '))
const projectCodes=/^W[ABC]\d\d$/
const voiceKeys=new Set(['LeadVoice','HarmonyVoice'])
const byTime=(a,b)=>a.start-b.start||a.pitch-b.pitch
const lineRoles={
 Left:'左手',Right:'右手',Low:'低音',High:'高音',Chords:'和弦',LeadVoice:'主唱',
 HarmonyVoice:'伴唱',Melody:'主线',Bass:'低音',Drums:'鼓组',Counter:'回应',Strings:'弦乐'
}
function timbreName(code,index,instrument,role){
 if(role==='HarmonyVoice'||role==='LeadVoice')return '代奏钢琴 / Piano'
 if(role==='Drums'&&code==='R24')return '木吉他制弦 / Guitar Hit，军鼓键位只标位置'
 if(role==='Drums')return timbres.drum
 if(code==='I4')return index?'闷音电吉他 / Palm Mute':'电吉他 / Electric Guitar'
 if(code==='I6')return index?'低音提琴拉奏 / Bass Arco':'低音提琴拨奏 / Bass Pizzicato'
 if(code==='I11')return index?'短弓小提琴 / Violin Short':'小提琴长音 / Violin Sustain'
 if(code==='I12')return role==='High'?timbres.viola:timbres.cello
 return timbres[instrument]||timbres.piano
}

function timeSig(code,index){
 switch(code){
  case 'T10':return index?[6,8]:[3,4]
  case 'R9':case 'T3':return index?[3,4]:[2,4]
  case 'T38':return index?[2,4]:[3,4]
  case 'R35':return [5,4]
  default:return [4,4]
 }
}
function splitRole(code,n,stack){
 if(n.track==='drum')return 'Drums'
 if(n.hostVoice)return n.hostVoice
 if(projectCodes.test(code)){
  if(soloExercises.has(code)&&n.track==='melody')return 'LeadVoice'
  if(code==='WC12'&&n.track==='chord')return 'HarmonyVoice'
  if(n.track==='chord'&&n.instrument==='violin')return 'Strings'
  if(n.track==='chord'&&n.instrument==='pluck')return 'Counter'
  if(n.track==='melody'&&n.instrument==='pluck'&&code!=='WC05')return 'Counter'
 }
 if(code==='R50'&&n.pitch>=60)return 'High'
 if(n.track==='bass'||n.instrument==='bass')return 'Bass'
 if(n.track==='chord')return 'Chords'
 if(soloExercises.has(code))return 'LeadVoice'
 if(paired.has(code)){
  const low=n===stack[0]
  if(code==='I1')return low?'Left':'Right'
  return low?'Low':'High'
 }
 if(layered.has(code)&&n.pitch<60)return 'Low'
 if(code==='R17'||code==='S21')return n===stack.at(-1)?'High':'Chords'
 if(['L24','T38','R21','S12'].includes(code))return stack.length>1?'Chords':'Melody'
 return 'Melody'
}

// 2.3 原始听辨短句长短不一。跟做要保留第一小节的空白、第二和第三小节的入口。
function singer(code){
 const lead=(pitch,start,dur=1,hostVoice='LeadVoice')=>({pitch,start,dur,vel:.68,track:'melody',instrument:'piano',hostVoice})
 const eight=[60,62,64,60,60,62,64,60]
 const base=eight.map((n,i)=>lead(n,4+i))
 const take=(title,notes=base,endBeat=12)=>({title,notes,opts:{bpm:80,endBeat,reverb:0,timeSig:[4,4]},origin:'歌声练习 · 第 1 小节留空'})
 switch(code){
  case 'V03':return [take('第一个字',[lead(60,4)],5)]
  case 'V06':return [take('两个发音',[lead(60,4),lead(62,5)],6)]
  case 'V07':return [take('同音两次',[lead(60,4),lead(60,5)],6)]
  case 'V10':return [take('三拍长音',[lead(64,4,3)],7)]
  case 'L35':return [take('原句'),take('留半拍',base.map((n,i)=>i===3?{...n,dur:.5}:n))]
  case 'V12':case 'V13':{
   const other=base.map(({start},i)=>lead([64,65,67,64][i%4],start,1,'HarmonyVoice'))
   const full=take('两轨全唱',[...base,...other])
   return code==='V12'?[full]:[full,take('第一句后半加入',[...base,...other.slice(2)])]
  }
  default:return [take('两句各四字')]
 }
}
function fromProject(c){
 const {versions,labels,segment}=practiceModel(c)
 return versions.map((v,i)=>{
  const sel=v.ranges[segment]||{from:0,bars:v.bars,section:'全曲'}
  const from=4*sel.from,to=from+4*sel.bars
  const notes=v.notes.filter(n=>n.start+n.dur>from&&n.start<to).map(n=>({
   ...n,start:Math.max(n.start-from,0),dur:Math.min(to,n.start+n.dur)-Math.max(n.start,from)
  }))
  return {title:labels[i],notes,opts:{bpm:v.bpm,endBeat:to-from,reverb:0,timeSig:[4,4]},
   origin:'项目谱 · '+sel.section+' '+(sel.from+1)+'–'+(sel.from+sel.bars)+' 小节，导出从第 1 小节算起'}
 })
}
function fromClass(c,pair){
 return pair.map((s,i)=>{
  // 把正拍对齐第二小节，避免把弱起音放在强拍。
  const pad=c.code==='T12'?3:0
  const notes=s.notes.map(n=>({...n,start:n.start+pad}))
  return {title:'AB'[i]+' 版',notes,opts:{...s.opts,timeSig:timeSig(c.code,i),endBeat:s.opts.endBeat+pad},
   origin:pad?'课堂短句 · 开头多留三拍，重音对齐第 2 小节':'课堂原句'}
 })
}
function group(c,take,i){
 const stacks=new Map(),lines=new Map()
 take.notes.sort(byTime)
 for(const n of take.notes){
  if(n.track==='drum')continue
  if(!stacks.has(n.start))stacks.set(n.start,[])
  stacks.get(n.start).push(n)
 }
 for(const n of take.notes){
  const role=splitRole(c.code,n,stacks.get(n.start))
  if(!lines.has(role)){
   const voices=voiceKeys.has(role)
   const preset=timbreName(c.code,i,n.instrument,role)
   lines.set(role,{role,title:lineRoles[role],preset,voices,notes:[]})
  }
  lines.get(role).notes.push(n)
 }
 take.lines=[...lines.values()]
 for(const l of take.lines){
  if(l.role==='Drums'&&c.code==='R24'){l.title='制弦';l.preset+='（键号 38）'}
  if(l.voices&&!monophonic(l.notes))throw Error('歌声轨应为单旋律 · '+c.code)
  if(l.role==='Drums'&&c.code!=='R24'){
   const kit=[...new Set(l.notes.map(n=>n.pitch))].sort((a,b)=>a-b)
   l.preset+='（'+kit.map(p=>(drumNames[p]||'鼓')+p).join('、')+'）'
  }
 }
 return take
}
export function monophonic(notes){
 return !!notes.length&&notes.every((n,i)=>n.track!=='drum'&&(!i||n.start>=notes[i-1].start+notes[i-1].dur-1e-5))
}
export function hostTakes(c,pair){
 const raw=hostVoices.has(c.code)?singer(c.code):projectCodes.test(c.code)?fromProject(c):fromClass(c,pair)
 return raw.map((take,i)=>group(c,take,i))
}

// 不覆盖用户在宿主里选的音源，也不强写 C 大调。鼓使用通道 10，旋律和声部分轨。
export function hostMidi(take,line=null){
 const lines=line?[line]:take.lines
 if(line&&!take.lines.includes(line))throw Error('请重新选择版本。')
 const trackLabels={},notes=[]
 let index=0
 for(const l of lines){
  const track=l.role==='Drums'?'drum':['melody','chord','arp','bass','vocal','keys','guitar','pad','other'][index++]
  if(!track)throw Error('轨道过多，请分组导出。')
  trackLabels[track]=l.role
  for(const n of l.notes)notes.push({...n,track})
 }
 return writeSMF(notes,{...take.opts,title:'Shengya',neutral:true,trackLabels})
}


// 仅加载课程自带的已知文件。原练习、配套文件和项目选段分别标注，不把四拍听辨题说成完整工程。
export function extraFiles(c){
 return (c.files||[]).filter(f=>/^(01 第一次四拍|01 四音句|02 八拍问答|03 四小节分轨)$/.test(f))
}
export async function loadExtra(c,title){
 if(!extraFiles(c).includes(title))throw Error('找不到对应的配套文件。')
 const f=(title==='01 第一次四拍'?'':'编曲素材/')+title+'.mid'
 const res=await fetch(new URL(f,import.meta.url))
 if(!res.ok)throw Error('暂时读不到配套文件，可以先听课堂原句。')
 const {events,bpm,endBeat,timeSig}=parseSMF(await res.arrayBuffer())
 const map={melody:'piano',chord:'keys',bass:'bass',drum:'drum'}
 const notes=events.map(n=>({...n,instrument:map[n.track]||'piano'}))
 return group({code:'extra'},{title,notes,opts:{bpm,endBeat,reverb:0,timeSig},origin:'配套练习文件'},0)
}
