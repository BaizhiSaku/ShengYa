import {guide} from './精讲教案.js'
// 从本课音频事件生成练习，只在副本上操作。不同课把不同参数交给学员。
const kinds={
 tempo:'B4 L25 P1 S31 S32',pan:'L44',space:'L46',mix:'L43',attack:'I16 X5',
 volume:'I2 I7 I8 I9 I10 L12 L28 P7 T10 T40 X4 L45 L38 T41 T38',
 length:'I4 I11 I13 P3 P5 L30 L35 L41 L47 X2 X3 S23 T8 T9 T11 T39',
 start:'I3 I18 P4 P8 T12 L11 T42 L33 L36 P12 P14 L39 L40 P13 P9 L34',
 color:'I6 I14 I15 P2 L26 P6 L31 T37 X1 I17',
 layer:'L24 L29 P10 S12 S22 L48 S33 X6'
}
const modes=Object.fromEntries(Object.entries(kinds).flatMap(([k,ids])=>ids.split(' ').map(id=>[id,k])))
const colors={piano:'钢琴',keys:'电钢琴',pad:'铺底',lead:'合成器',guitar:'吉他',flute:'长笛',vocal:'合成元音',violin:'小提琴',clarinet:'单簧管',oboe:'双簧管',horn:'圆号',brass:'铜管',bass:'贝斯',pluck:'拨弦',cello:'大提琴',band:'明亮拨弦'}
const tag={tempo:'拍速',pan:'声像宽度',space:'混响发送量',mix:'和弦轨音量',volume:'演奏力度',length:'按住时长',start:'开始时间',pitch:'音高',layer:'声部数量',color:'音色',attack:'起音快慢'}
const drum={36:'底鼓',38:'军鼓',42:'踩镲',45:'低通鼓',48:'高通鼓'}
const fmt=v=>Number(v.toFixed(3))
export function revise(grid,item,state,pair,{make,row,section,button,info,play,stop,save,name,diagram,writeSMF}){
 if(item.key==='I2')return comp(grid,state,pair,{section,make,info,button,row,diagram,play,stop,save,writeSMF})
 const id=item.key,mode=modes[id]||'pitch'
 const source=pair['L43 L44 L46 L30 L45 T38 P4 L33 L34 L35 X3 I3 B4 T11 T40 T41 P8'.split(' ').includes(id)?0:1]
 const target=structuredClone(source)
 const notes=target.notes
 const pos=mode==='start'?Math.min(notes.length-1,id==='I3'?1:0):mode==='length'?notes.reduce((i,n,j)=>n.dur>notes[i].dur?j:i,0):mode==='volume'?Math.max(0,notes.findIndex(n=>n.vel>.7)):notes.length-1
 const note=notes[pos]
 const initial=note.instrument||target.opts.timbre||'piano'
 const goal={tempo:target.opts.bpm,pan:94,space:92,mix:23,volume:Math.round(note.vel*100),length:fmt(note.dur),start:fmt(note.start),pitch:note.pitch,layer:1,color:initial,attack:initial}[mode]
 const options={
 tempo:[60,72,84,96,108,120,144],pan:[0,30,60,94],space:[0,25,50,92],mix:[23,55,100,160],
 volume:[15,35,65,95],length:[.25,.5,1,1.5,2,3,4],start:[0,.25,.5,1,1.5,2],
 pitch:[goal-3,goal-2,goal-1,goal,goal+1,goal+2,goal+3],layer:[0,1],
 color:['piano','flute','bass','keys','clarinet','oboe','violin','pad'],attack:['lead','pad']
 }
 const values=[...new Set([...options[mode],goal])].filter(v=>typeof v==='string'||v>=0).sort((a,b)=>typeof a==='number'?a-b:0)
 const wrong=values[0]===goal?values.at(-1):values[0]
 const draft=state.variant??={value:wrong}
 if(!values.includes(draft.value))draft.value=wrong
 const valueLabel=v=>({tempo:v+' BPM',space:v+'%',pan:v+'%',mix:v+'%',volume:v+'%',length:v+' 拍',start:'第 '+fmt(Number(v)+1)+' 拍',pitch:typeof v==='number'?name(v):'',color:colors[v],attack:v==='lead'?'快起音':'慢起音',layer:v?'保留全部声部':'仅保留上方声部'})[mode]||String(v)
 function build(){
 const s=structuredClone(target),v=draft.value,n=s.notes[pos]
 switch(mode){
 case 'tempo':s.opts.bpm=v;break
 case 'pan':s.opts.pan={melody:-v/100,other:v/100};break
 case 'space':s.opts.reverb=v/100;break
 case 'mix':s.opts.trackGain.chord=v/100;break
 case 'volume':n.vel=v/100;break
 case 'length':if(['P3','P5'].includes(id))s.notes.forEach(x=>x.dur=v);else n.dur=v;break
 case 'start':n.start=v;break
 case 'pitch':n.pitch=v;break
 case 'layer':if(!v)s.notes=s.notes.filter(x=>x.track!=='drum'&&x.track!=='bass'&&x.pitch>=60);break
 case 'attack':case 'color':for(const x of s.notes)if(x.track!=='drum')x.instrument=v;break
 }
 s.opts.endBeat=Math.max(s.opts.endBeat,...s.notes.map(x=>x.start+x.dur));return s
 }
 const a=section(grid),b=section(grid)
 make(a,'h3','听示范，再改草稿')
 const single=['volume','length','start','pitch'].includes(mode)
 const noteLabel=note.track==='drum'?drum[note.pitch]||'鼓点':name(note.pitch)
 const prompt=['P3','P5'].includes(id)?'调整整个和弦的时值，比较它在小节的哪一拍结束。':single?'调整第 '+fmt(note.start+1)+' 拍附近的一个音'+(mode==='pitch'?'':'（'+noteLabel+'）')+'的'+tag[mode]+'。':'只调整'+tag[mode]+'，其余条件保持不变。'
 make(a,'p',prompt+'反复对照，直到两版听起来一致。')
 const graph=make(a,'div'),ctl=row(a)
 function draw(s){graph.replaceChildren();diagram(graph,s);return s}
 button(ctl,'▶ 示范',()=>play(draw(target)))
 button(ctl,'▶ 草稿',()=>play(draw(build())),'primary')
 button(ctl,'停止',stop)
 make(a,'p','图中横向是时间。乐音按音高排列，鼓组按鼓件分行。音色与空间变化要靠听觉确认。','hint')
 make(b,'h3',tag[mode])
 const select=make(b,'select');select.setAttribute('aria-label',tag[mode])
 for(const v of values)make(select,'option',valueLabel(v)).value=String(v)
 select.value=String(draft.value)
 const actions=row(b),report=make(b,'p',state.copy?'已通过，可继续试验。':'先播放示范与草稿，再改一个参数。','callout')
 report.setAttribute('role','status')
 select.onchange=()=>{
  draft.value=values[select.selectedIndex];save()
  play(draw(build()));report.textContent='当前草稿为 '+valueLabel(draft.value)+'。对照示范后再核对。'
 }
 button(actions,'核对复刻',()=>{
 if(draft.value===goal){state.copy=true;save();report.textContent='已对齐示范。'+tag[mode]+'为 '+valueLabel(goal)+'。再换一个值，确认差别。'}
 else report.textContent='还不同。'+(typeof goal==='number'&&mode!=='layer'?'试着把数值调'+(draft.value<goal?'大':'小')+'一点。':'再听声音的开头和延续，比较各声部。')
 },'primary')
 button(actions,'查看提示',()=>{report.textContent='对照目标为 '+valueLabel(goal)+'。选中后再试听，确认差别。'})
 button(actions,'重置参数',()=>{select.value=String(wrong);select.onchange()})
 info(b,guide[id].external?'实机操作请按本课工程练习自查':'回到本课应用',guide[id].content[4])
 if(!['space','mix','pan','color','attack'].includes(mode))button(row(b),'导出草稿 MIDI',()=>{
 const s=build(),a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([writeSMF(s.notes,s.opts)],{type:'audio/midi'}))
 a.download='声芽-'+id+'.mid';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 })
 draw(build())
}

// 两组可独立移动的短和弦，对应电钢琴课原谱。界面用第 1～4 拍，音频从 0 开始。
function comp(grid,state,pair,{section,make,info,button,row,diagram,play,stop,save,writeSMF}){
 const a=section(grid),b=section(grid),target=pair[1]
 const positions=state.chordBeats??=[0,2]
 const starts=[...new Set(target.notes.map(n=>n.start))]
 make(a,'h3','给歌声留出第一拍和第三拍')
 make(a,'p','跟着数四拍，在第一、三拍唱“啦”。移动两个短和弦，让它们在你停唱的时候响起。')
 const view=make(a,'div'),controls=row(a)
 function build(){
 const s=structuredClone(target)
 for(const n of s.notes)n.start=positions[starts.indexOf(n.start)]
 return s
 }
 function draw(s){
 view.replaceChildren();diagram(view,s)
 for(const el of b.querySelectorAll('[data-chord]'))el.setAttribute('aria-pressed',String(positions[+el.dataset.chord]===+el.dataset.beat))
 return s
 }
 button(controls,'▶ 示范',()=>play(draw(target)))
 button(controls,'▶ 草稿',()=>play(draw(build())),'primary')
 button(controls,'停止',stop)
 make(b,'h3','点击格子，选择和弦从哪一拍开始')
 const text=['第一个和弦 · C、E、G','第二个和弦 · F、A、C']
 const out=make(b,'div')
 for(let n=0;n<2;n++){
 make(out,'p',text[n])
 const line=row(out)
 for(let i=0;i<4;i++){
 const pick=button(line,'第 '+(i+1)+' 拍',()=>{
 positions[n]=i;save();feedback.textContent='当前在第 '+(positions[0]+1)+' 拍和第 '+(positions[1]+1)+' 拍。听一遍再核对。'
 play(draw(build()))
 })
 pick.dataset.chord=n;pick.dataset.beat=i
 }
 }
 const feedback=make(b,'p',state.copy?'已通过，可继续调整。':'每个和弦响半拍。先听草稿，再调整两个起点。','callout')
 feedback.setAttribute('role','status')
 const check=row(b)
 button(check,'核对复刻',()=>{
 const bad=positions.findIndex((v,j)=>v!==starts[j])
 if(bad<0){state.copy=true;save();feedback.textContent='复刻成功。两次伴奏都在停唱时进入。再试试第一、三拍，对比人声与和弦重叠的效果。'}
 else if(positions[0]===positions[1])feedback.textContent='两个和弦叠到了一起。试着把它们放在不同的拍子。'
 else feedback.textContent='第 '+(bad+1)+' 个和弦的位置还不对。听听示范里第 '+(starts[bad]+1)+' 拍发生了什么。'
 },'primary')
 button(check,'重置拍位',()=>{stop();positions.splice(0,2,0,2);save();draw(build());feedback.textContent='已回到第一、三拍。'})
 button(check,'导出草稿 MIDI',()=>{
 const s=build(),link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([writeSMF(s.notes,s.opts)],{type:'audio/midi'}));link.download='声芽-电钢琴.mid';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 })
 draw(build())
}

