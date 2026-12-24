import {ev} from './engine/music.js'
import {writeSMF} from './engine/midi.js'

// 三个项目共享主题「出发」。用拍作统一坐标，试听与导出读取相同事件。
const harmony=[[48,52,55],[45,48,52],[41,45,48],[43,47,50],[48,52,55],[45,48,52],[43,47,50],[48,52,55]]
const phrases=[[60,62,67,64],[64,67,69,64],[65,67,69,65],[67,64,62],[60,62,67,64],[64,67,69,72],[71,69,67,62],[64,62,60]]
const form=[['前奏',4],['主歌',8],['过渡',4],['副歌',8],['第二段主歌',8],['第二段副歌',8],['桥段',4],['末次副歌',8],['尾奏',4]]
const names={melody:'主线',chord:'和弦',bass:'贝斯',drum:'鼓'}
export function makeStudy(unit,variant=0){
 const scene=unit==='3.2',song=unit==='3.3'
 const plan=scene?[['入口',2],['靠近',2],['开门',2],['转身',2]]:song?form:[['起句',4],['回答',4],['变化',4],['收束',4]]
 const notes=[],ranges=[]
 let bar=0
 for(const [section,len] of plan){
  ranges.push({section,from:bar,bars:len})
  for(let i=0;i<len;i++,bar++){
   const idx=scene?bar:song?i:bar%8,t=bar*4
   const chord=harmony[idx%8]
   const verse=section.includes('主歌'),sparse=['前奏','桥段','尾奏'].includes(section)
   const chase=scene&&variant===1
   const add=(track,pitch,at,dur,vel,instrument)=>notes.push(ev(pitch,t+at,dur,vel,track,{instrument}))
   const line=verse?[60,62,64]:section==='过渡'?[[60,62,64],[62,64,65],[64,65,67],[67,69,71]][i]:sparse?[60,62]:phrases[idx%8]
   const end=scene&&bar===7?3:scene&&bar===3?3.5:4
   line.forEach((pitch,j)=>{
    if(j>=end)return
    const dur=Math.min(end-j,j===line.length-1&&!sparse?4-j:.86)
    add('melody',pitch,j,dur,.62,sparse?'pluck':'piano')
   })
   if(section==='桥段')continue
   chord.forEach(pitch=>add('chord',pitch+12,0,end,.20,'keys'))
   if(sparse)continue
   const low=chase?45:chord[0]-12
   for(const beat of [0,2]){
    add('bass',low,beat,Math.min(1.72,end-beat),.54,'bass')
    add('drum',36,beat,.23,.72,'drum')
    if(beat+1<end)add('drum',38,beat+1,.18,.47,'drum')
   }
   const step=(chase&&bar>=2||section==='末次副歌'||section==='变化') ? .5 : 1
   for(let k=0;k<end;k+=step)add('drum',42,k,.11,k%1?.23:.32,'drum')
   if(section==='第二段主歌')add('chord',67,3,.45,.35,'pluck')
   if(scene&&bar===4)add('drum',48,0,.4,.74,'drum')
  }
 }
 return {notes:notes.sort((a,b)=>a.start-b.start),ranges,bars:bar,bpm:scene?120:100}
}


// 项目课的讲解与实作共用这一份谱。先确定需要比较的变量，再处理全曲和选段。
const plans={
 WA01:['有弱起/去掉弱起',0,'选起句。先听鼓进来前的两声，再切换版本。比较第二小节的第一拍有没有跟着移动。','两版底鼓都从第二小节开始，第一版在此前一拍先响两声。'],
 WA02:['固定晚半拍/逐段变晚',-1,'只留鼓和贝斯。第 1、5、9 小节各听一次，贝斯落后鼓声的时间一样吗？','固定版三处都晚半拍。逐段版依次晚四分之一拍、半拍、四分之三拍。'],
 WA03:['合奏',0,'合听第一小节，先记下最沉的两声。再只勾鼓，分清底鼓和高频的踩镲。','底鼓在第一、三拍，军鼓在第二、四拍。每拍还有一次踩镲。'],
 WA04:['原鼓型/多一脚底鼓',0,'只勾鼓，留意第二小节。用“一、和、二、和、三、和、四、和”数，哪一格多了一声？','第二小节第三拍后半多出一脚底鼓。第四拍的军鼓仍在原位。'],
 WA05:['原音区/贝斯升八度',0,'先单听贝斯。换到高八度版，哼出前四小节的低音，再回原音区核对。','两版低音都按 C、A、F、G 换音。只移高十二个半音，节奏和音名没变。'],
 WA06:['和弦顶音 G/和弦顶音 A',0,'先勾选贝斯和和弦，只比较第一小节。听完两版，再加回主线。','低音 C 不动，和弦只把最上面的 G 换成 A。试着指出哪一版更贴合旋律。'],
 WA07:['单音敲节奏/补回音高',0,'只勾主线。跟第一版拍手，换到第二版时继续拍，核对前两小节的起点。','前两小节的起音和时长相同。第一版只弹 C，第二版才有音高变化。'],
 WA08:['保留经过音/简化主线',0,'只勾主线。听前两小节，找第二拍末到第三拍之间极短的一声。','第一版两处都多一个短 F。去掉它并延长前音后，第三拍的 E 仍在原处。'],
 WA09:['试听一/试听二',2,'先在变化段合听两版。指出最早听到差别的小节，再单听贝斯确认。','第 11 小节第一拍，贝斯从 F 换成 A。其他声部和后面的音都没有换。'],
 WB01:['夜间探索/追逐',-1,'从头播放，在开门的位置拍手。再选「开门」，只勾鼓，找出强调那一下的通鼓。','120 BPM 时每小节两秒。走完四小节正好八秒，第五小节第一拍开门。'],
 WB02:['夜间探索/追逐',-1,'先听两种速度的八秒练习。数清小节数，再从头播放 120 BPM 的场景，检查开门的位置。','八秒内，90 BPM 能放三小节，120 BPM 能放四小节。两次结尾的提示音都在第八秒开始。'],
 WB03:['四个等长拍位/前两音靠近',0,'只勾主线，试着跟两版的第一小节哼同样四个音。再改用拍手比较。','两版都是 C、D、G、E。第二版把前两声放到第一拍里，末音延长。'],
 WB04:['探索 · 原低音/追逐 · 换低音',-1,'只听前四小节。先单听主线，再只听贝斯，最后关掉贝斯合听两版。','第一版贝斯按 C、A、F、G 换音，第二版保持 A。关掉贝斯，主线、和弦和鼓应完全相同。'],
 WB05:['探索 · 每拍一下/追逐 · 每拍两下',-1,'先选「靠近」，只勾鼓，数每小节的踩镲。再从头播放，听开门是否仍在第八秒。','只有第 3、4 小节的踩镲从每小节四下变成八下。底鼓、军鼓、贝斯和速度都没有变。'],
 WB06:['门前留半拍/门前不断',-1,'连听第 4、5 小节。用手在开门时拍一下，听门前有没有一小段安静。','两版都在第八秒开门。第一版最后半拍没有演奏事件，乐器的自然尾音还可能听得见。'],
 WB07:['弦乐同拍起/弦乐稍早起',-1,'只勾主线和和弦。听第五小节第一声钢琴，比较两版弦乐开始变响的位置。','钢琴都在第八秒。和弦轨上的弦乐在第二版提前四分之一拍，即 0.125 秒，听起来是否更合适还要结合音色判断。'],
 WB08:['对白处移开主线/对白处调轻主线',2,'选「开门」。在第 5 小节第二、三拍说一句短话，边说边比较两版。','这两拍的主线，第一版留空，第二版调轻。用同样的说话音量检查字头能否听清。'],
 WB09:['末拍留空/持续到切黑',-1,'听最后一小节。「延听一秒」会在选段后多听一秒余音。导出全曲时，两版都保留十六秒。','第一版最后一秒的前半仍有音，15.5 秒松开，第二版保持到 16 秒。MIDI 记录到 16 秒，实际尾响还要导出音频检查。'],
 WC01:['向上走/向下走',3,'只听副歌的第一小节。给同一句话试两种方向，再把更合适的一种记下来。','两版的四个起点相同，第一版由低走高，第二版由高走低。'],
 WC02:['原句尾/换句尾',3,'单听主线。把第 17–20 和 21–24 小节看成两句，注意每句最后停在哪里。','两版只换第 20、24 小节的尾音。原版是 D、C，换过以后是 C、D。'],
 WC03:['末尾低音 F/末尾低音 C',3,'选副歌，先只听贝斯，再加和弦和主线。听第 24 小节结尾时，哪一版的收束感更强？','副歌最后一个和弦连同低音从 F 换成 C，主线仍落在 C。'],
 WC04:['每拍都有踩镲/末拍少一下踩镲',3,'选副歌，单听鼓。用「连听两轮」比较第 24 小节末尾到第 17 小节开头的衔接。','第二版只去掉第 24 小节第四拍的踩镲。两轮间仍隔整整八小节。'],
 WC05:['引用前两声/引用整句',0,'只听前奏的主线，再选副歌。先唱出同样的开头，再听后两声有没有出现。','前奏开头第一版只用 C、D，第二版也带上 G、E。副歌本身没有改动。'],
 WC06:['主歌原音域/主歌拉高尾音',1,'单听主线，分别哼主歌和副歌。再换版本，听两段最高音是否还有差距。','第一版主歌最高到 E4，副歌到 C5。第二版把主歌尾音也提到 C5。'],
 WC07:['逐步抬升/同一句重复',2,'选「衔接」连听主歌末两小节、过渡和副歌前两小节。只听过渡各小节的第一声。','第一版过渡四小节从 C、D、E、G 依次起音。第二版每小节都从 C 开始，副歌位置不变。'],
 WC08:['和弦持续/只在空隙回应',3,'选副歌，先单听和弦，再加回主线。两版主线的第四拍都空出来，哪一版让开了每句开头？','第一版合成器从第一拍持续到小节末，第二版等到第四拍才响。'],
 WC09:['八小节副歌',3,'先单听主线。点「导出主旋律 MIDI」，再导入空工程，核对拍数和有没有同时响起的两个音。','默认副歌从第 17 小节到第 24 小节，导出的主线从文件第 1 拍算起，32 拍、19.2 秒。'],
 WC10:['末字拖长/末字换音',3,'先听第 17 小节，唱三个字。最后一个字从第三拍开始，第四拍还要不要换音？','第一版最后两拍保持 G，第二版从 G 转到 E。这里用钢琴提示音高，实际连唱请在歌声编辑器里听。'],
 WC11:['原句/只收短尾音/再强调第三声',3,'只勾主线，先比较前两版尾音留下的气口，再比较后两版第三声的力度。','第二版把第 17 小节最后一声收短半拍。第三版保留这段空隙，只加重第三声。'],
 WC12:['主唱独唱/尾句加和声',3,'选副歌。先单听主线，再切换到尾句加和声，只勾和弦轨试听。导出和声时保留前六小节空白。','两版钢琴主线相同。第二版把伴唱代奏放在和弦轨，只在第 23、24 小节出现。'],
 WC13:['有两次回答/去掉回答',4,'听第二段主歌。先只听和弦轨，再加回主线。找两处有回答和一处没回答的空隙。','第 25、26 小节的第四拍，第一版多一个拨弦音。第 27 小节第四拍两版都留空。'],
 WC14:['桥段只留主线/桥段保留鼓和贝斯',6,'选「收尾衔接」，记下鼓和贝斯从哪一小节回来。再单独听桥段。','第一版第 41–44 小节没有鼓和贝斯，第 45 小节第一拍一起回来。第二版让鼓和贝斯贯穿桥段。'],
 WC15:['原音量/局部减弱和弦',3,'保持舒适的小音量，比较副歌开头四小节。合听后只勾和弦，核对哪里变轻了。','第二版只在第 17–20 小节降低和弦力度。实际混音时再用音量自动化检查，别用主输出代替。']
}


// 以从 0 开始的拍号编辑独立副本。除明确指定的变动，另一版保留原来的起音、长度、力度和音色。
function arrange(unit,code,v){
 const s=makeStudy(unit,['WB01','WB02'].includes(code)?v:0)
 let notes=s.notes
 const inRange=(n,track,a,b)=>(!track||n.track===track)&&n.start>=a&&n.start<b
 const edit=(track,a,b,fn)=>notes.filter(n=>inRange(n,track,a,b)).forEach(fn)
 const remove=(track,a,b)=>{notes=notes.filter(n=>!inRange(n,track,a,b))}
 const add=(track,pitch,t,dur,vel,instrument)=>notes.push(ev(pitch,t,dur,vel,track,{instrument}))
 const line=(t,pitches,starts,durations)=>{
  remove('melody',t,t+4)
  pitches.forEach((p,i)=>add('melody',p,t+(starts?.[i]??i),durations?.[i]??1,.62,'piano'))
 }
 const range=(section,from,bars)=>s.ranges.push({section,from,bars})
 switch(code){
  case 'WA01':
   remove('',0,4)
   if(!v)line(0,[67,69],[3,3.5],[.48,.48])
   break
  case 'WA02':
   edit('bass',0,64,n=>{
    n.start+=v?(1+Math.floor(n.start/16))*.25:.5
    n.dur=.86
   })
   break
  case 'WA04':if(v)add('drum',36,6.5,.23,.72,'drum');break
  case 'WA05':if(v)edit('bass',0,64,n=>n.pitch+=12);break
  case 'WA06':if(v)edit('chord',0,4,n=>{if(n.pitch===67)n.pitch=69});break
  case 'WA07':
   for(const t of [0,4])line(t,v?[60,62,64,67]:[60,60,60,60],[0,.5,1,3],[.45,.45,1.9,.95])
   break
  case 'WA08':
   for(const t of [0,4]){
    line(t,[60,62,64,67],[0,1,2,3],[1,v?1:.75,1,1])
    if(!v)add('melody',65,t+1.75,.25,.49,'piano')
   }
   break
  case 'WA09':if(v)edit('bass',40,41,n=>n.pitch=33);break
  case 'WB01':range('走到开门',0,5);break
  case 'WB03':
   for(const t of [0,4])line(t,phrases[t/4],v?[0,.5,1,2]:null,v?[.5,.5,1,2]:null)
   break
  case 'WB04':if(v)edit('bass',0,16,n=>n.pitch=33);break
  case 'WB05':if(v)for(let t=8.5;t<16;t++)add('drum',42,t,.11,.32,'drum');break
  case 'WB06':
   range('门前门后',3,2)
   if(v)edit('',12,16,n=>{if(n.start+n.dur===15.5)n.dur+=.5})
   break
  case 'WB07':
   range('门前门后',3,2)
   edit('chord',16,17,n=>{
    n.instrument='violin'
    if(v){n.start-=.25;n.dur+=.25}
   })
   break
  case 'WB08':
   if(v)edit('melody',17,19,n=>n.vel=.16)
   else remove('melody',17,19)
   break
  case 'WB09':
   if(v)edit('',28,32,n=>{if(n.start+n.dur===31)n.dur++})
   break
  case 'WC01':line(64,v?[67,64,62,60]:[60,62,64,67]);break
  case 'WC02':
   if(v){edit('melody',78,79,n=>n.pitch=60);edit('melody',94,95,n=>n.pitch=62)}
   break
  case 'WC03':
   if(!v){
    edit('bass',92,96,n=>n.pitch=29)
    edit('chord',92,96,n=>n.pitch-=7)
   }
   break
  case 'WC04':if(v)notes=notes.filter(n=>!(n.track==='drum'&&n.pitch===42&&n.start===95));break
  case 'WC05':
   if(v)for(const [t,p] of [[2,67],[3,64]])add('melody',p,t,.86,.62,'pluck')
   break
  case 'WC06':if(v)edit('melody',16,48,n=>{if(n.start%4===2)n.pitch=72});break
  case 'WC07':
   range('衔接',10,8)
   if(v)edit('melody',48,64,n=>n.pitch=[60,62,64][n.start%4])
   break
  case 'WC08':
   for(let t=64;t<96;t+=4){
    remove('melody',t+3,t+4)
    edit('melody',t,t+3,n=>n.dur=Math.min(n.dur,t+3-n.start))
   }
   edit('chord',64,96,n=>{n.instrument='lead';if(v){n.start+=3;n.dur=1}})
   break
  case 'WC10':if(!v)line(64,[60,62,67],[0,1,2],[.86,.86,2]);break
  case 'WC11':
   if(v)edit('melody',67,68,n=>n.dur=.5)
   if(v===2)edit('melody',66,67,n=>n.vel=.9)
   break
  case 'WC12':
   remove('chord',64,96)
   if(v)edit('melody',88,96,n=>add('chord',({60:64,62:65,64:67,67:71,69:72,71:74})[n.pitch],n.start,n.dur,.48,'keys'))
   break
  case 'WC13':
   notes=notes.filter(n=>!(inRange(n,'chord',96,128)&&n.instrument==='pluck'))
   for(const t of [99,103,107]){
    edit('melody',t-1,t,n=>n.dur=1)
    if(!v&&t!==107)add('chord',67,t,.6,.6,'pluck')
   }
   remove('',107,108)
   edit('',104,107,n=>n.dur=Math.min(n.dur,107-n.start))
   break
  case 'WC14':
   range('收尾衔接',40,8)
   if(v)edit('',64,80,n=>{if(['bass','drum'].includes(n.track))notes.push({...n,start:n.start+96})})
   break
  case 'WC15':if(v)edit('chord',64,80,n=>n.vel=.08);break
 }
 return {...s,notes:notes.sort((a,b)=>a.start-b.start)}
}
export function practiceModel({unit,code}){
 const [names,segment,hint,answer]=plans[code]||[unit==='3.2'?'夜间探索/追逐':'合奏',unit==='3.3'&&code!=='L48'?3:0]
 const labels=names.split('/')
 const versions=labels.map((_,i)=>plans[code]?arrange(unit,code,i):makeStudy(unit,i))
 const focus=({WB01:4,WB05:1,WB06:4,WB07:4,WB09:3,WC07:9,WC14:9})[code]??Math.max(0,segment)
 return {versions,labels,focus,segment:['WC07','WC14'].includes(code)?focus:segment,hint,answer}
}


export function projectStudy({root,c,r,save,play}){
 const scene=c.unit==='3.2',song=c.unit==='3.3'
 const area=document.createElement('section')
 area.className='projectStudy'
 root.append(area)
 const make=(p,tag,t,cl='')=>{const n=document.createElement(tag);n.textContent=t;n.className=cl;p.append(n);return n}
 const row=()=>make(area,'div','','row')
 const button=(p,t,fn)=>{const b=make(p,'button',t);b.type='button';b.onclick=fn;return b}
 const stop=()=>document.dispatchEvent(new Event('musicstop'))
 make(area,'h3',scene?'画面练习 · 16 秒开门场景':song?'原创示范 · 从副歌到全曲':'听写练习 · 十六小节分轨')

 const {versions,labels,segment:initial,hint,answer}=practiceModel(c)
 make(area,'p',(scene?'四四拍，120 BPM。0 秒进入，4 秒靠近，8 秒开门，12 秒转身，16 秒切黑。':'四四拍，100 BPM。')+hint,'body')
 const controls=row()
 function select(label,items){
  const l=make(controls,'label',label+' '),s=make(l,'select','')
  items.forEach(([key,txt])=>s.add(new Option(txt,key)))
  s.onchange=()=>{stop();reset()}
  return s
 }
 const version=versions.length>1?select(scene?'场景':'版本',labels.map((label,i)=>[i,label])):null
 const model=versions[0]
 const segment=select('范围',[[-1,'全曲 · '+model.bars+' 小节'],...model.ranges.map((s,i)=>[i,s.section+' · '+(s.from+1)+'–'+(s.from+s.bars)+' 小节'])])
 segment.value=String(initial)
 const tracks=row(),checks={}
 for(const [id,name] of Object.entries(names)){
  const l=make(tracks,'label','')
  const cb=checks[id]=make(l,'input','');cb.type='checkbox';cb.checked=true;l.append(' '+name);cb.onchange=()=>{stop();reset()}
 }
 const status=make(area,'p','','hint')
 const meter=make(area,'progress','');meter.setAttribute('aria-label','选段播放进度');meter.style.width='100%'
 const current=()=>versions[Number(version?.value||0)]
 const range=()=>model.ranges[Number(segment.value)]||{section:'全曲',from:0,bars:model.bars}
 function reset(){meter.value=0;meter.max=range().bars*4;status.textContent='从第 '+(range().from+1)+' 小节开始。勾选想听的轨道，再点播放。'}
 reset()
 function excerpt(solo){
  const {from,bars}=range()
  return current().notes.filter(n=>n.start+n.dur>from*4&&n.start<(from+bars)*4&&(solo?n.track==='melody':checks[n.track].checked)).map(n=>({...n,start:Math.max(0,n.start-from*4),dur:Math.min((from+bars)*4,n.start+n.dur)-Math.max(from*4,n.start)}))
 }
 const actions=row()
 function listen(repeat=false,tail=0){
  const notes=excerpt(false),s=range()
  if(!notes.length){status.textContent='这个选段里没有选中的声音。请勾选主线，或选择另一个段落。';return}
  const length=s.bars*4
  if(repeat)notes.push(...notes.map(n=>({...n,start:n.start+length})))
  meter.max=length*(repeat?2:1)+tail
  let lastTick=-1
  play(notes,{bpm:model.bpm,endBeat:meter.max,reverb:0},{onProgress(beat){
   if(!area.isConnected||Math.floor(beat)===lastTick)return
   lastTick=Math.floor(beat)
   meter.value=Math.floor(beat)
   if(tail&&beat>=length){status.textContent='已过选段终点，听一秒余音。';return}
   const b=Math.min(beat,meter.max-.001)%length+s.from*4
   const part=model.ranges.find(v=>b<(v.from+v.bars)*4)
   status.textContent=(repeat?(beat>=length?'第二轮 · ':'第一轮 · '):'')+part.section+' · 第 '+(1+Math.floor(b/4))+' 小节，第 '+(1+Math.floor(b%4))+' 拍 · '+(b*60/model.bpm).toFixed(1)+' 秒'
  },onEnd(info){if(info.reason==='ended'){meter.value=meter.max;status.textContent='选段播放完毕。可以换一条轨道再听。'}}})
 }
 button(actions,'播放所选轨道',()=>listen())
 if(c.code==='WC04')button(actions,'连听两轮',()=>listen(true))
 if(c.code==='WB09')button(actions,'延听一秒',()=>listen(false,2))
 if(c.code==='WB02')for(const bpm of [90,120]){
  const count=bpm*8/60
  button(actions,bpm+' BPM · 八秒',()=>{
   const ticks=Array.from({length:count},(_,i)=>ev(i%4?42:36,i,.14,.55,'drum',{instrument:'drum'}))
   ticks.push(ev(76,count,.5,.58,'melody',{instrument:'piano'}))
   meter.max=count;meter.value=0
   play(ticks,{bpm,endBeat:count+.5,reverb:0},{onProgress(beat){
    meter.value=Math.min(beat,count)
    status.textContent=beat>=count?'第八秒 · 开门':bpm+' BPM · 第 '+(1+Math.floor(beat/4))+' 小节，第 '+(1+Math.floor(beat%4))+' 拍'
   },onEnd(info){if(info.reason==='ended')status.textContent='第八秒听到钢琴，共走了 '+count/4+' 小节。'}})
  })
 }
 const stopButton=root.querySelector('.workStop');if(stopButton)actions.append(stopButton)
 function download(solo){
  const notes=excerpt(solo)
  if(!notes.length){status.textContent='请至少选一条有声音的轨道。';return}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([writeSMF(notes,{bpm:model.bpm,endBeat:range().bars*4})],{type:'audio/midi'}))
  a.download='声芽-'+c.code+'-'+(version?.selectedOptions[0].text||'出发')+'-'+range().section+(solo?'-单旋律':'-所选轨')+'-'+model.bpm+'.mid'
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 button(actions,'导出选段 MIDI',()=>download(false))
 if(song)button(actions,'导出主旋律 MIDI',()=>download(true))
 const reveal=make(area,'details','')
 make(reveal,'summary','听完再核对')
 make(reveal,'p',answer,'body')
 const l=make(area,'label',scene?'记下画面时间、声音时间和调整量':song?'写下要保留的版本及一句原因':'记下小节、拍、轨道和复听结果')
 const memo=make(l,'textarea','');memo.value=r.studyMemo||'';memo.rows=2;memo.maxLength=1500
 memo.style.width='100%';memo.oninput=()=>{r.studyMemo=memo.value;save()}
 make(area,'small','记录随本课自动保存。导出文件从所选段落的第一拍算起，MIDI 不包含歌声和效果器。')
}


