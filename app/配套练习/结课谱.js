// 四份交付谱只使用声芽的教学片段。所有定位在四分音符拍上，导出时不裁掉预备拍。
import {parseSMF,writeSMF} from './engine/midi.js'
import {practiceModel} from './项目实作.js'

export const projects={
 S13:{name:'十六小节纯音乐',bpm:84,bars:16,versions:['对照 · 四小节重复','改写 · 问答与换乐器'],ranges:[[1,16,'全曲'],[1,4,'开头'],[5,8,'回答'],[8,9,'换乐器处'],[9,12,'再问'],[13,16,'收尾']],
  direction:'听改写版，先选「开头」，再选「回答」。比较两段末音。选「换乐器处」，只听第 8、9 小节的旋律。',
  proof:'对照版每四小节回到 C。改写版先停在 G 上，再用 C 回答。第 9 小节由另一件乐器接过旋律，低音和鼓仍在原位。改过音后以你的版本为准。'},
 S22:{name:'十六小节改编',bpm:84,bars:16,versions:['参考版','改编版'],ranges:[[1,16,'全曲'],[1,4,'主题'],[5,8,'展开'],[8,9,'鼓花与下一拍'],[9,12,'后半段'],[13,16,'收尾']],
  direction:'先独听主线，切换两版，核对它始终一样。再只听第 8–9 小节的鼓。改编版先关掉三处改动，再逐项打开，听清每一步的作用。',
  proof:'默认改编版用木吉他弹和弦，把长音拆成短音，在第 8 小节第 4 拍用高、低通鼓接到下一小节的底鼓。两下相隔半拍，第二下之后接回第 9 小节第一拍。对照自己的版本，指出是哪一次改动让你听到变化。'},
 S23:{name:'十六小节试唱',bpm:80,bars:17,versions:['原句 · 唱满','改句 · 留换气'],ranges:[[1,17,'全曲含预备'],[1,3,'预备与双句'],[2,5,'第一段'],[6,9,'第二段'],[10,13,'回应'],[14,17,'收尾']],
  direction:'第一小节有四下钢琴提示。选「预备与双句」，听两版的第 2、3 小节。改句版每句最后一声收短半拍。第 4 小节第一次换了开头。你可以改音，再把主唱单独送到 V7。',
  proof:'先在第 3 秒和第 6 秒找两句开头。第 18 小节入口是 51 秒，后面可留余响。改句保留每句起点，在句末腾出半拍换气。用自己的歌手填字后，单独听清字头和气口。'},
 S32:{name:'二十秒配乐',bpm:120,bars:10,versions:['夜间探索','追逐'],ranges:[[1,10,'完整画面'],[1,2,'引入'],[3,6,'门前'],[6,7,'开门前后'],[7,10,'门后']],
  direction:'在原 WB01 的八小节前加两小节引入，开门从 8 秒移到 12 秒。两版都先听第 6–7 小节，再比较完整画面。试着只改变开门那一下，其他节奏不动。',
  proof:'120 BPM 下两小节是 4 秒。第 7 小节开头对齐 12 秒，第 11 小节开头对齐 20 秒。切换两版，留意追逐时踩镲更密、低音也变了。用同一开门落点比较场景的不同。'}
}
const clips=new Map()
const make=(track,instrument,pitch,start,dur,vel)=>({track,instrument,pitch,start,dur,vel})
const sort=(a,b)=>a.start-b.start||a.pitch-b.pitch
export async function fourBars(){
 if(!clips.has('03')){
  const load=async()=>{
   const r=await fetch(new URL('./编曲素材/03 四小节分轨.mid',import.meta.url))
   if(!r.ok)throw Error('读不到 03 四小节分轨，请重新打开。')
   const m=parseSMF(await r.arrayBuffer())
   if(m.bpm!==84||m.endBeat!==16||m.trackNames.length!==4)throw Error('配套谱版本不符。')
   return m.events
  }
  clips.set('03',load().catch(err=>{clips.delete('03');throw err}))
 }
 return clips.get('03')
}
function instruments(code,version,config,seed){
 const rewrite=!!version,arrange=code==='S22',events=[]
 const voices={melody:'piano',chord:'keys',bass:'bass',drum:'drum'}
 for(let copy=0;copy<4;copy++)for(const n of seed){
  const at=n.start+copy*16
  let {track,pitch,dur,vel}=n
  let instrument=voices[track]
  if(track==='melody'){
   if(!arrange&&rewrite){
    if(n.start===14&&copy%2===0)pitch=79
    if(copy>=2){track='other';instrument=config.wind==='clarinet'?'clarinet':'flute'}
   }
   if(Number.isInteger(config.edits?.[at]))pitch=Math.max(48,Math.min(84,config.edits[at]))
  }
  if(arrange&&rewrite){
   if(track==='chord'){
    if(config.guitar!==false)instrument='guitar'
    if(config.short!==false){
     for(let k=0;k<4;k++)events.push(make(track,instrument,pitch,at+k,.55,vel*.87))
     continue
    }
   }
   if(track==='drum'&&config.fill!==false&&at===31){
    if(pitch===38)events.push(make('drum','drum',48,31,.24,.68),make('drum','drum',45,31.5,.24,.71))
    continue
   }
  }
  events.push(make(track,instrument,pitch,at,dur,vel))
 }
 return events
}
function singer(version,config){
 const events=[]
 const patterns=[[60,62,64,60],[64,65,67,64],[67,65,64,62],[64,62,60,60]]
 const lines=[0,0,1,0,1,1,2,1,2,1,2,3,0,1,2,3]
 const chords=[[48,55,60,64],[43,50,59,62],[45,52,57,60],[48,55,60,64]]
 if(config.count!==false)for(let beat=0;beat<4;beat++)events.push(make('keys','piano',beat?79:84,beat,.13,.46))
 for(let i=0;i<16;i++){
  const start=i*4+4
  patterns[lines[i]].forEach((p,j)=>{
   const at=start+j
   const chosen=config.edits?.[at]
   const pitch=Number.isInteger(chosen)?Math.min(76,Math.max(55,chosen)):p
   events.push(make('vocal','vocal',pitch,at,version&&j===3?.5:1,.67))
  })
  for(let half=0;half<2;half++){
   const [low,...upper]=chords[(i*2+half)%4],at=start+half*2
   events.push(make('bass','piano',low,at,1.9,.44))
   upper.forEach((p,j)=>events.push(make('chord','piano',p,at+j*.5,1.8-j*.55,.31)))
  }
 }
 return events
}
function scene(version,config){
 const source=practiceModel({unit:'3.2',code:'WB01'}).versions[version]
 if(source.bars!==8||source.bpm!==120)throw Error('请核对 WB01 的画面长度。')
 const events=source.notes.map(n=>({...n,start:n.start+8}))
 for(const [i,p] of [60,64,67,64].entries())events.push(make('melody','piano',p,i*2,1.6,.43))
 for(let i=0;i<2;i++)events.push(make('bass','bass',version?45:48,i*4,3.85,.41))
 for(const n of events)if(n.track==='drum'&&n.start===24&&n.pitch===48){
  if(config.cue==='light')n.vel=.18
  if(config.cue==='early')n.start-=.5
 }
 return events
}
export function makeScore(code,version=0,config={},seed=[]){
 const data=projects[code]
 if(!data||![0,1].includes(version))throw Error('没有对应的练习谱。')
 const notes=(code==='S23'?singer(version,config):code==='S32'?scene(version,config):instruments(code,version,config,seed)).sort(sort)
 if(!notes.length||notes.some(n=>!(n.start>=0&&n.dur>0&&n.start+n.dur<=data.bars*4+.00001)))throw Error('音符超出乐段范围。')
 const tracks={melody:'Melody',bass:'Bass',drum:'Drums',vocal:'LeadVoice',chord:'Chords',keys:'CountIn',other:config.wind==='clarinet'?'ReplyClarinet':'ReplyFlute'}
 return {...data,code,version,notes,opts:{bpm:data.bpm,timeSig:[4,4],endBeat:data.bars*4,neutral:true,title:'Shengya '+code,trackLabels:tracks,reverb:.04,tailSeconds:code==='S32'?0:.85}}
}
export function segment(score,range=0,part='all'){
 const [startBar,endBar]=score.ranges[range]||score.ranges[0],begin=(startBar-1)*4,end=endBar*4
 const filter=n=>part==='all'||(part==='backing'?n.track!=='vocal':part==='melody'?['melody','other'].includes(n.track):part===n.track)
 const notes=score.notes.filter(n=>filter(n)&&n.start<end&&n.start+n.dur>begin)
  .map(n=>({...n,start:Math.max(n.start-begin,0),dur:Math.min(n.start+n.dur,end)-Math.max(n.start,begin)}))
 return {notes,opts:{...score.opts,endBeat:end-begin},begin,end}
}
export function midiFile(score,part){
 const {notes,opts}=segment(score,0,part)
 if(part==='vocal'&&notes.some((n,i)=>i&&notes[i-1].start+notes[i-1].dur>n.start+.00001))throw Error('同一条歌声轨不能同时发两个音。')
 const bytes=writeSMF(notes,opts)
 const read=parseSMF(bytes)
 if(read.noteCount!==notes.length||Math.abs(read.endBeat-opts.endBeat)>.01)throw Error('导出回读不一致。')
 return bytes
}
// WAV 渲染器附加的保护余量不属于画面。20 秒的严格版本必须恰好在第 11 小节截断。
export function cutFilm(bytes){
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.length),n=v.getUint32(24,true)*20*v.getUint16(22,true)*2
 if(n+44>bytes.length)throw Error('配乐不足 20 秒。')
 const file=bytes.slice(0,n+44),header=new DataView(file.buffer,file.byteOffset,file.length)
 header.setUint32(4,n+36,true);header.setUint32(40,n,true)
 const frames=header.getUint32(24,true)*.012|0,channels=header.getUint16(22,true)
 for(let i=0;i<frames;i++)for(let j=0;j<channels;j++){
  const at=file.length-2*((i+1)*channels-j)
  header.setInt16(at,Math.round(header.getInt16(at,true)*i/frames),true)
 }
 return file
}
