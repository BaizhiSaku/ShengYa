import {pianoKey,pianoGroup} from './电脑琴键.js'
import {guide} from './精讲教案.js'
const tones={lead:'合成器',piano:'钢琴',keys:'电钢琴',guitar:'吉他',violin:'小提琴',flute:'长笛',brass:'铜管',vocal:'元音录音',bass:'贝斯'}
const syllables=['Do','升Do','Re','降Mi','Mi','Fa','升Fa','Sol','升Sol','La','降Si','Si']
export function workshop(grid,item,state,ui,full=false){
 if(!full)return guided(grid,item,state,ui)
 const {make,row,section,button,info,play,stop,save,name,diagram,writeSMF,ev,decode}=ui
 const {content,seed}=guide[item.key],raw=decode('示范@'+seed)
 const target=seed.split('~')[0].split(' ').map(s=>{
 const n=decode('音@'+s).notes
 return {keys:n.map(k=>k.pitch),dur:Number(s.split(':')[1]||1),strong:s.includes('!')}
 })
 const playable=target.flatMap((t,i)=>t.keys.length?[i]:[])
 const kind=({T1:"tone",T2:"tone",T4:"tone",L7:"bpm",T3:"strong",L8:"strong",T7:"dur",L2:"dur",L9:"dur",T5:"dur",L10:"rest",L18:"rest"})[item.key]||"pitch"
 const diffIndex=playable[item.j%playable.length]
 function initial(){
 const notes=structuredClone(target)
 const k=notes[diffIndex].keys
 if(kind==='strong')notes[diffIndex].strong=!notes[diffIndex].strong
 else if(kind==='dur')notes[diffIndex].dur=notes[diffIndex].dur===1 ? .5 : 1
 else if(kind==='rest'&&notes.some(n=>!n.keys.length))notes.find(n=>!n.keys.length).keys=[60]
 else if(!['tone','bpm'].includes(kind))k[k.length-1]+=k.at(-1)>=72?-2:2
 return {notes,copied:false,bpm:kind==='bpm'?120:raw.opts.bpm,tone:kind==='tone'?'lead':raw.opts.timbre}
 }
 const draft=state.draft??=initial()
 let selected=0
 const l=section(grid),r=section(grid)
 make(l,'small','先听 · 再改 · 再核对')
 make(l,'h2','修好这一句')
 make(l,'p',({tone:'两版的音符完全一样，只有音色不同。先听，再用音色菜单把草稿调成示范的声音。',pitch:'草稿里有一个音不对。听两版，选中要改的格子，再点琴键替换。',strong:'有一格的重音变了。找到它，切换「重音」再试听。',dur:'有一格的时值变了。选中它，调整「时值」，再核对。',rest:'有一拍本来应该安静。听出位置，选中它并按「休止」。',bpm:'保持音符不变。比较示范和草稿的速度，用 BPM 滑块调到一样快。'})[kind])
 const graph=make(l,'div'),label=make(l,'p','','hint')
 const total=()=>draft.notes.reduce((sum,n)=>sum+n.dur,0)
 function sample(template=false){
 const seq=template?target:draft.notes,notes=[]
 let start=0
 for(const cell of seq){
 for(const pitch of cell.keys)notes.push(ev(pitch,start,cell.dur,(cell.strong ? .97 : .62)/Math.sqrt(cell.keys.length),'melody',{instrument:template?raw.opts.timbre:draft.tone}))
 start+=cell.dur
 }
 return {notes,opts:{endBeat:start,bpm:template?raw.opts.bpm:draft.bpm}}
 }
 function draw(template=false){
 graph.replaceChildren()
 const s=sample(template)
 if(s.notes.length)diagram(graph,s)
 label.textContent=(template?'示范':'我的草稿')+'　'+s.opts.endBeat+' 拍'+(template&&!state.copy?'':' · '+s.opts.bpm+' BPM · '+tones[template?raw.opts.timbre:draft.tone])
 return s
 }
 const player=row(l)
 button(player,'▶ 示范',()=>play(draw(true)))
 button(player,'▶ 我的草稿',()=>play(draw()),'primary')
 button(player,'停止',stop)
 const report=make(l,'div','','callout');report.setAttribute('role','status')
 const controls=row(l)
 function check(){
 if(kind==='tone'&&draft.tone!==raw.opts.timbre){report.textContent='再听音头和尾音。请在音色菜单里找「'+tones[raw.opts.timbre]+'」。';return}
 if(kind==='bpm'&&draft.bpm!==raw.opts.bpm){report.textContent='速度还不一致。示范每秒一拍，对应 60 BPM。';return}
 const wrong=draft.notes.findIndex((n,i)=>!target[i]||n.keys.join()!=target[i].keys.join()||n.dur!==target[i].dur||n.strong!==target[i].strong)
 if(wrong===-1&&draft.notes.length===target.length){
 if(draft.copied&&!state.copy){report.textContent='现在与示范一致。要独立复刻，请重置草稿再试。';return}
 state.copy=true;save();report.textContent='复刻成功！音符和节奏都对上了。现在可以改编，听听速度和音色怎样影响效果。';return
 }
 const i=wrong<0?draft.notes.length:wrong
 const a=draft.notes[i],b=target[i]
 if(a){selected=i;paint()}
 report.textContent='第 '+(i+1)+' 格需要再听。'+(!a?'请补一格。':!b?'比示范多了一格。':a.keys.join()!=b.keys.join()?'示范是 '+(b.keys.map(name).join(' + ')||'休止')+'。点下方琴键，再听一次。':a.dur!==b.dur?'时值应为 '+b.dur+' 拍。':'检查重音开关。')
 }
 button(controls,'核对复刻',check,'primary')
 button(controls,'回到示范音符',()=>{if(confirm('用示范音符替换草稿，进入自由改编？此操作不会获得复刻成绩。')){draft.notes=structuredClone(target);draft.copied=true;selected=0;change()}})
 button(controls,'重置草稿',()=>{if(confirm('恢复这课的初始草稿？已保存的复刻成绩保留。')){Object.assign(draft,initial());selected=0;change()}})
 info(l,'再做一次变化',content[4])
 make(r,'small','每格是一次发声或休止，不一定是一拍')
 const cells=make(r,'div','','controls');cells.id='cells'
 const instruction=make(r,'h3'),tools=row(r)
 const lab=make(tools,'label','时值　'),length=make(lab,'select')
 for(const d of [.25,.5,.75,1,1.5,2,3,4])make(length,'option',d+' 拍').value=d
 length.onchange=()=>{cell().dur=+length.value;change()}
 const accent=button(tools,'重音',()=>{cell().strong=!cell().strong;change()})
 const stack=button(tools,'叠加音',b=>b.setAttribute('aria-pressed',String(b.getAttribute('aria-pressed')!=='true')))
 stack.setAttribute('aria-pressed','false')
 const keys=make(r,'div');keys.id='keys'
 const cell=()=>draft.notes[selected]
 function paint(){
 cells.replaceChildren()
 let beat=0
 draft.notes.forEach((n,i)=>{
 const b=button(cells,(i+1)+' · '+(n.keys.map(name).join('+')||'休止')+(n.strong?' ›':'')+'\n'+n.dur+'拍',()=>{stop();selected=i;paint();draw()})
 b.style.whiteSpace='pre-line';b.dataset.begin=beat;b.dataset.end=beat+=n.dur;b.setAttribute('aria-pressed',String(i===selected))
 })
 instruction.textContent='第 '+(selected+1)+' 格　'+(cell().keys.map(n=>name(n)+' '+syllables[n%12]).join(' + ')||'休止')
 length.value=cell().dur;accent.setAttribute('aria-pressed',String(cell().strong))
 tone.value=draft.tone;speed.value=draft.bpm;value.textContent=draft.bpm+' BPM'
 }
 function change(){
 stop();save();report.textContent='已更新草稿，共 '+total()+' 拍。试听后再核对。';paint();draw()
 }
 pianoGroup(keys)
 for(let pitch=48;pitch<=84;pitch++){
 const b=button(keys,name(pitch),()=>{
 const n=cell()
 if(stack.getAttribute('aria-pressed')==='true'){
 n.keys=n.keys.includes(pitch)?n.keys.filter(k=>k!==pitch):[...n.keys,pitch].sort((a,b)=>a-b)
 }else n.keys=[pitch]
 change()
 if(n.keys.length)play({notes:n.keys.map(p=>ev(p,0,.6,.52/Math.sqrt(n.keys.length),'melody',{instrument:draft.tone})),opts:{bpm:90,endBeat:.6}},false)
 },[1,3,6,8,10].includes(pitch%12)?'black':'')
 b.title=syllables[pitch%12];pianoKey(b,pitch)
 }
 make(r,'p','C4 是中央 Do。打开「叠加音」可同时按多个音，再点一次移除。D♯ 与 E♭ 在这里是同一个键。','hint')
 const edit=row(r)
 button(edit,'休止',()=>{cell().keys=[];cell().strong=false;change()})
 button(edit,'在后面加一格',()=>{if(draft.notes.length>=32){report.textContent='这次练习最多 32 格。';return}draft.notes.splice(selected+1,0,structuredClone(cell()));selected++;change()})
 button(edit,'删一格',()=>{if(draft.notes.length<=1)return;draft.notes.splice(selected,1);selected=Math.min(selected,draft.notes.length-1);change()})
 const setting=row(r),tone=make(setting,'select');tone.setAttribute('aria-label','音色')
 for(const [k,t] of Object.entries(tones))make(tone,'option',t).value=k
 tone.onchange=()=>{draft.tone=tone.value;change()}
 const speed=make(setting,'input'),value=make(setting,'output');speed.type='range';speed.min=40;speed.max=180;speed.setAttribute('aria-label','每分钟拍数');speed.oninput=()=>{draft.bpm=+speed.value;change()}
 if(['tone','bpm'].includes(kind))r.prepend(setting)
 make(r,'p','MIDI 保存演奏指令。换软件播放时，音色可能不同。','hint')
 button(row(r),'导出我的 MIDI',()=>{
 const s=sample()
 if(!s.notes.length){report.textContent='先放入至少一个音符。';return}
 const url=URL.createObjectURL(new Blob([writeSMF(s.notes,s.opts)],{type:'audio/midi'}))
 const a=document.createElement('a');a.href=url;a.download='声芽-'+item.key+'.mid';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
 })
 report.textContent=state.copy?'你已经通过本课复刻。可以继续修改这份草稿。':'建议先听示范，再听草稿，从第一格开始逐个比对。'
 paint();draw()
}

function guided(grid,item,state,ui){
 const {make,row,section,button,info,play,stop,save,name,decode}=ui
 const k=item.key,target=decode('示范@'+guide[k].seed)
 const l=section(grid),r=section(grid)
 // 保留旧编辑器草稿，入门跟练另存；草稿与示范仅差一个音。
 const ns=target.notes
 const focus=guide[k].focus??({L3:2,L4:1,L5:1,L6:6,T14:0,T15:0,T16:1,T17:1,T19:2,T21:3,T26:3,L20:1})[k]??ns.length-1
 const answer=ns[focus].pitch
 const early=['L3','L4'].includes(k)
 const fixed={L3:[60,62,64,65],L4:[60,61,62],L5:[48,60,72],T15:[48,60,72],T17:[48,60,72]}
 const choices=fixed[k]||[...new Set([answer-2,answer-1,answer,answer+1,answer+2,...ns.map(n=>n.pitch)])].sort((a,b)=>a-b)
 const label=p=>(early?name(p).replace(/\d+/g,''):name(p))+' · '+syllables[p%12]
 const trial=state[guide[k].reseed?'guidedArrangement':'guided']??={pitch:choices.find(n=>n!==answer)}
 const draft=()=>{const d=structuredClone(target);d.notes[focus].pitch=trial.pitch;return d}
 const pos=[...new Set(ns.map(n=>n.start))].indexOf(ns[focus].start)+1
 const lines=[...new Set(ns.map(n=>n.start))]
 const explain=({L3:'这次只用白键。C、D、E、F 依次唱作 Do、Re、Mi、Fa。',L4:'♯ 读作“升”。C♯ 是 C 右侧紧邻的黑键，升高了一个半音。',L5:'C3 是低一点的 Do，C4 是中央 Do，C5 是高一点的 Do。数字只表示高低所在的组，不表示时长。'})[k]
 make(l,'small','第一步　听示范，再听草稿')
 make(l,'h2','只改第 '+pos+' 处的音高')
 make(l,'p','旋律已经写好。听听第 '+pos+' 处的音偏高还是偏低，其他地方不用改。')
 const cells=make(l,'div','','controls');cells.id='cells'
 const ctrl=row(l)
 let heard=false,played=false
 function show(s){
 cells.replaceChildren()
 for(const [i,t] of lines.entries()){
 const b=make(cells,'button',(i===pos-1?'待改 · ':'')+(i+1)+'')
 b.type='button';b.dataset.begin=t;b.dataset.end=lines[i+1]??s.opts.endBeat
 b.onclick=()=>play({notes:s.notes.filter(n=>n.start===t).map(n=>({...n,start:0})),opts:{...s.opts,endBeat:1}},false)
 }
 }
 button(ctrl,'▶ 听示范',()=>{show(target);play(target,true,()=>{heard=true;report.textContent='现在听草稿，再试着改动指定的音。'})},'primary')
 button(ctrl,'▶ 听草稿',()=>{show(draft());play(draft(),true,()=>{played=true;report.textContent='可以选另一个音比较，或点「核对复刻」。'})})
 button(ctrl,'停止',stop)
 info(l,'记住这一点',explain||'音名后的数字标明它在第几组。同一个音名，数字越大，声音越高。')
 make(r,'small','第二步　选一个音，听它放进旋律的效果')
 const current=make(r,'h2'),bar=row(r)
 const report=make(r,'p',state.copy?'已通过。可以重听。':'先点「听示范」。','callout');report.setAttribute('role','status')
 function refresh(){
 current.textContent='草稿第 '+pos+' 处：'+label(trial.pitch)
 Array.from(bar.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(trial.pitch===choices[i])))
 show(draft())
 }
 for(const pitch of choices)button(bar,label(pitch),()=>{
  trial.pitch=pitch;played=false;save();refresh();play(draft(),true,()=>{played=true;report.textContent='听听第 '+pos+' 处，再和示范比一次。'})
 })
 const actions=row(r)
 button(actions,'核对复刻',()=>{
 if(!heard||!played){report.textContent=!heard?'请先完整听一次示范。':'请听完草稿，再核对。';return}
 if(trial.pitch!==answer){report.textContent='这个音比示范'+(trial.pitch>answer?'高。试试低一点的音。':'低。试试高一点的音。');return}
 state.copy=true;save();report.textContent='复刻成功。第 '+pos+' 处是 '+label(answer)+'。'
 },'primary')
 button(actions,'重新试一次',()=>{stop();trial.pitch=choices.find(n=>n!==answer);played=heard=false;refresh();save();report.textContent='请先听示范。'})
 refresh()
 const more=make(r,'details')
 make(more,'summary','选做 · 自由改编与旧草稿')
 make(more,'p','只做上面的练习就够了。学完软件入门后，可以在这里自由改写。')
 button(more,'打开完整编辑器',()=>{stop();grid.replaceChildren();workshop(grid,item,state,ui,true);button(grid.children[0],'返回单项跟练',()=>{stop();grid.replaceChildren();guided(grid,item,state,ui)})})
}

