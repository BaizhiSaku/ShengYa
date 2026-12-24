// 课内项目只修改当前页的副本。没有文件写入，也不探测本机声库。
const node=(parent,tag,text='',cls='')=>{
 const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e
}
const button=(p,text,click,cls)=>{const b=node(p,'button',text,cls);b.type='button';b.onclick=click;return b}
const select=(p,label,items,initial,change)=>{
 const l=node(p,'label',label),s=node(l,'select')
 s.setAttribute('aria-label',label)
 for(const v of items)s.add(new Option(v,v))
 s.value=initial;s.onchange=()=>change(s.value)
 return s
}
const stop=()=>document.dispatchEvent(new Event('musicstop'))
const tone=n=>['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][n%12]+(Math.floor(n/12)-1)
const banks=['V4 日语示例音源 · 日语','V4 中文示例音源 · 中文','默认歌手']
export function voiceEditor({body,play,feedback,sample,alt,page}){
 const {notes,opts}=sample,kind=page?.kind
 const root=node(body,'div','','v7')
 const menu=node(root,'div','','v7Menu')
 node(menu,'b','VOCALOID 7　教学模拟')
 const manage=button(menu,'＋ Add Track',()=>{form.hidden=!form.hidden;stop();roll.hidden=!form.hidden||(!bank&&kind!=='demo');update();if(!form.hidden)type.focus()})
 const trial=button(menu,'▶ 试唱',()=>{
  if(!bank){form.hidden=false;feedback('请先添加歌声轨');return}
  play(notes.map(n=>({...n,instrument:'vocal',track:'vocal'})),opts)
 },'pdMain')
 const form=node(root,'div','','v7Form')
 const initial=kind==='mistake'?'Audio':'VOCALOID'
 let bank=kind==='recall'||(['demo','case'].includes(kind)&&alt)?banks[0]:''
 const type=select(form,'Track · 轨道',['VOCALOID','Audio'],initial,update)
 const family=select(form,'Voice · 版本',['V4','V7'],kind==='mistake'||kind==='intro'?'V7':'V4',update)
 const singer=select(form,'Voice · 声库',banks,banks[0],update)
 const commit=button(form,'Create · 创建',()=>{
  stop();bank=singer.value;form.hidden=true;paint();update()
  feedback(kind==='transfer'&&bank!==banks[1]?'再找中文声库':bank===banks[2]?'当前是 默认歌手。点 Add Track，改选 V4 再选自选歌手。':bank+' 已加入示例')
 },'pdMain')
 const tracks=node(root,'div','','v7Tracks')
 const inspector=node(tracks,'div','','v7Inspector')
 const timeline=node(tracks,'div','','v7Timeline')
 const ruler=node(timeline,'div','','v7Ruler')
 for(let i=1;i<=4;i++)node(ruler,'span',String(i))
 const part=button(timeline,'',()=>{if(!bank){form.hidden=false;return}roll.hidden=!roll.hidden;feedback(roll.hidden?'已收起音符区':'可选音符再改音高')},'v7Part')
 const roll=node(root,'div','','v7Editor')
 const bar=node(roll,'div','','v7Menu')
 node(bar,'b','Musical Editor')
 let chosen=0
 const which=node(bar,'span','')
 for(const step of [-1,1])button(bar,step<0?'降半音':'升半音',()=>{
  stop();const n=notes[chosen];n.pitch=Math.max(55,Math.min(72,n.pitch+step));draw()
  play([{...n,instrument:bank?'vocal':'piano',start:0,dur:.6}],{...opts,endBeat:.6})
 })
 const grid=node(roll,'div','','v7Grid')
 const hint=node(root,'small','')
 function update(){
  const audio=type.value==='Audio'
  family.disabled=audio;singer.disabled=audio
  const options=family.value==='V7'?[banks[2]]:banks.slice(0,2)
  if(singer.options[0]?.value!==options[0]||singer.options.length!==options.length){
   singer.replaceChildren(...options.map(name=>new Option(name,name)))
  }
  commit.disabled=audio
  hint.textContent=bank&&form.hidden?'音符名沿用声芽。声芽 C4 在示例中的 V7 显示为 C3，实际是同一个音。':audio?'Audio 用来放录音。要填词，请先改选 VOCALOID。':family.value==='V7'?'V7 列表里找不到自选歌手。将左边的版本切到 V4。':'教学列表只列本课用到的例子。这里用元音录音试唱。'
 }
 function draw(){
  grid.replaceChildren();which.textContent='第 '+(chosen+1)+' 音 · '+tone(notes[chosen].pitch)
  const high=Math.max(...notes.map(n=>n.pitch)),low=Math.min(...notes.map(n=>n.pitch))
  for(const [i,n] of notes.entries()){
   const b=button(grid,tone(n.pitch)+(bank?(bank===banks[1]?' 啊':' あ'):''),()=>{chosen=i;draw();grid.children[i].focus({preventScroll:true})})
   b.setAttribute('aria-pressed',String(chosen===i))
   Object.assign(b.style,{left:100*n.start/opts.endBeat+'%',width:100*n.dur/opts.endBeat+'%',top:(high-n.pitch)/Math.max(1,high-low)*65+'%'})
  }
 }
 function paint(){
  inspector.replaceChildren()
  node(inspector,'b',bank?'01　VOCALOID':'01　引导旋律')
  node(inspector,'span',bank?(bank===banks[2]?'V7 · 默认歌手':bank===banks[1]?'自选的中文':'自选歌手 · 日语'):'未选声库').title=bank||''
  trial.disabled=!bank;manage.hidden=!bank&&!form.hidden;part.disabled=!bank&&!form.hidden;
  part.textContent=bank?'Part 1　·　打开 / 收起音符区':'钢琴参考 · 未分配歌手'
  roll.hidden=!bank&&kind!=='demo';draw()
 }
 form.hidden=!!bank||kind==='demo';paint();update()
 return t=>{for(const [i,n] of notes.entries())grid.children[i]?.classList.toggle('pdNow',t>=n.start&&t<n.start+n.dur)}
}

const hosts={P3:'Live · Session / Arrangement',P4:'FL Studio · Playlist',P5:'Logic Pro · Piano Roll',P6:'REAPER · FX',P7:'Pro Tools · Edit',P8:'Sonar',P12:'录音交接',P1:'工程设置',L36:'Cubase · 回传轨',L33:'Cubase · MIDI 导出',L47:'文件复听'}
function time(n){return +n.toFixed(3)}
export function studio(ctx){
 const {code,unit,body,sample,feedback,page,alt,play}=ctx
 const {notes,opts}=sample
 const transfer=page?.kind==='transfer'
 const top=node(body,'div','','psBar')
 const title=hosts[code]||(unit==='2.3'?'VOCALOID 7':unit==='1.3'?'Cubase 13':'编曲工程')
 node(top,'b',title+' · 模拟')
 const info=node(top,'span',ctx.spec?.versions[+alt]?.name||ctx.spec?.versions[0]?.name||'')
 const result=v=>{info.textContent=v}
 const hear=(arr=notes,o=opts)=>play(arr,o)
 const act=(label,fn)=>button(top,label,()=>{stop();fn()})
 const field=(label,items,i,fn)=>select(top,label,items,items[i],v=>{stop();fn(v)})
 const slice=(start,end)=>hear(notes.filter(n=>n.start<end&&n.start+n.dur>start).map(n=>({...n,start:Math.max(0,n.start-start),dur:Math.min(n.start+n.dur,end)-Math.max(n.start,start)})),{...opts,endBeat:end-start})
 const first=()=>Math.min(...notes.map(n=>n.start))
 const delay=()=>time(first()*60/opts.bpm)
 const transpose=(steps,filter=()=>true)=>{
  for(const n of notes)if(filter(n)&&n.track!=='drum'){n.pitch+=steps;delete n.spelling}
  ctx.redraw?.();result(notes.map(n=>tone(n.pitch)).join(' · '));hear()
 }
 const mixdown=()=>{
  const original=opts.endBeat
  let to=original
  field('右定位点',['提前半拍','片段结束','延后两拍'],1,v=>{to=original+(v==='提前半拍'?-.5:v==='延后两拍'?2:0);result(time(to*60/opts.bpm)+' 秒')})
  act('预听 WAV 范围',()=>{result('0 – '+time(to*60/opts.bpm)+' 秒 · 不写文件');slice(0,to)})
 }
 switch(code){
 case 'L25':case 'V02':case 'P12':{
  const refresh=()=>result('4/4 · 一小节 '+time(240/opts.bpm)+' 秒'+(code==='P12'?' · 第 '+(first()+1)+' 拍起':''))
  refresh();body.addEventListener('input',refresh,{signal:ctx.signal})
  act('数一小节',()=>hear([0,1,2,3].map(i=>({pitch:i?72:79,start:i,dur:.12,vel:.55,instrument:'piano',track:'melody'})),{...opts,endBeat:4}))
  if(code==='P12'){const memo=node(node(top,'label','歌手备注'),'input');memo.placeholder='速度、拍号、入口';memo.maxLength=80}
  break
 }
 case 'P1':{
  let rate=48000,bits=24
  const size=()=>result(time(opts.endBeat*60/opts.bpm)+' 秒 · 双声道约 '+Math.round(rate*bits/8*2*opts.endBeat*60/opts.bpm/1024)+' KiB')
  field('Hz',['44100','48000','96000'],1,v=>{rate=+v;size()})
  field('bit',['16','24'],1,v=>{bits=+v;size()});size();body.addEventListener('input',size,{signal:ctx.signal});break
 }
 case 'L30':case 'V14':mixdown();break
 case 'R32':act('Cycle · 4 拍',()=>slice(0,4));act('Cycle · 5 拍',()=>slice(0,5));break
 case 'L36':act('核对起点',()=>result('首音 '+delay()+' 秒 · 末音 '+time(Math.max(...notes.map(n=>n.start+n.dur))*60/opts.bpm)+' 秒'));break
 case 'L27':case 'L28':case 'R34':case 'L32':case 'L35':case 'P7':{
  let i=code==='R34'?notes.length-1:['L32','L35'].includes(code)?3:code==='L27'&&transfer?1:2
  i=Math.min(i,notes.length-1)
  act('定位第 '+(i+1)+' 声',()=>{body.querySelectorAll('.pdBlock')[i]?.click();const n=notes[i];result(n?'第 '+(n.start+1)+' 拍 · '+time(n.dur)+' 拍':'已移除')})
  if(code==='L35')act('量换气空隙',()=>{const n=notes[i];result(time(((notes[i+1]?.start??opts.endBeat)-n.start-n.dur)*60/opts.bpm)+' 秒')})
  break
 }
 case 'V03':{
  const part=act('Part 1 · '+opts.endBeat+' 拍',()=>{const grid=body.querySelector('.pdRoll');grid.hidden=!grid.hidden;body.querySelector('.pdFields').hidden=grid.hidden;result(grid.hidden?'点 Part 打开音符区':'Musical Editor')})
  part.classList.add('psPart');break
 }
 case 'I17':case 'L37':{
  const test=code==='I17'?n=>n.pitch%12===4:()=>true
  const change=code==='I17'?12:2
  act(code==='I17'?'E ↑ 八度':'全选 ↑ 2 半音',()=>{if(notes.some(n=>test(n)&&n.pitch+change>84))return;transpose(change,test)})
  act(code==='I17'?'E ↓ 八度':'全选 ↓ 2 半音',()=>{if(notes.some(n=>test(n)&&n.pitch-change<36))return;transpose(-change,test)})
  break
 }
 case 'P4':act('Pattern 1',()=>slice(0,4));act('Pattern 2',()=>opts.endBeat>4?slice(4,8):result('先复制一遍'));break
 case 'P5':act('选择整个区域',()=>{body.querySelectorAll('.pdBlock').forEach(b=>b.classList.add('isSelected'));result('已框选 '+notes.length+' 个音')});break
 case 'P8':field('视图',['Track','Piano Roll','Console'],1,v=>{
  for(const f of body.querySelectorAll('.pdFields,.pdRoll,.psFader'))f.hidden=f.classList.contains('psFader')?v!=='Console':f.classList.contains('pdRoll')?v==='Console':v!=='Piano Roll'
  result(v==='Track'?'片段长度 '+opts.endBeat+' 拍':v==='Console'?'轨道电平':'单音编辑')
 });{
 const l=node(body,'label','轨道增益','psFader');l.hidden=true
 const f=node(l,'input');Object.assign(f,{type:'range',min:0,max:100,value:100})
 f.oninput=()=>{opts.trackGain=Object.fromEntries(notes.map(n=>[n.track,+f.value/100]));result(f.value+'%')}
 }break
 case 'P3':{
 const clips=new Set()
 for(const [label,test] of [['鼓',n=>n.track==='drum'],[transfer?'贝斯':'旋律',n=>n.track!=='drum']]){
 const b=act('▷ '+label,()=>{if(clips.has(test))clips.delete(test);else clips.add(test);b.setAttribute('aria-pressed',String(clips.has(test)));const a=notes.filter(n=>[...clips].some(fn=>fn(n)));if(a.length)hear(a);else result('当前没有片段发声')})
 }
 act('播放时间线',()=>hear());break
 }
 case 'R31':case 'L26':case 'P2':case 'P6':{
 const toggle=act(code==='P6'?'FX · 旁通':'音源 · 断开',()=>{
  ctx.bypass=!ctx.bypass
  toggle.textContent=ctx.bypass?'接回乐器':code==='P6'?'FX · 旁通':'音源 · 断开'
  result(ctx.bypass?'MIDI → 空 · 无声音':'MIDI → 乐器 → 输出')
  body.querySelector('.pdMain').click()
 })
 if(code==='L26')act('导入示例 MIDI',()=>{result(notes.length+' 个音 · '+opts.bpm+' BPM');hear()})
 break
 }
 case 'L47':case 'S13':case 'S22':case 'S23':{
  // 五拍跨小节例子，第二段从末拍的鼓花开始，避免把第三拍的尾部重触发。
  const cut=code==='S22'&&opts.endBeat===5?3:opts.endBeat/2
  act('前半段',()=>slice(0,cut));act('后半段',()=>slice(cut,opts.endBeat))
  if(code==='S13'&&transfer)for(const i of [4,8])act('第 '+i+' 小节',()=>slice(i*4-4,i*4))
  break
 }
 case 'L31':case 'L33':case 'V12':case 'V13':case 'L29':case 'R30':case 'R33':case 'L43':case 'L40':case 'L44':case 'L46':case 'R40':case 'L39':case 'L38':case 'R39b':case 'L41':case 'L42':{
  const label={L31:'Track Editor',L33:'MIDI 导出检查',L29:'MixConsole',L43:'MixConsole',L44:'Pan',L46:'Send · Reverb',L38:'鼓编辑器',L39:'底鼓与贝斯',L42:'八度层',V12:'和声轨',V13:'人声混音'}
  node(top,'span',label[code]||'分轨编辑')
  if(['L38','L39','R40','L41','R39b','L40'].includes(code)){
   for(let i=0;i<Math.min(4,opts.endBeat);i++)act('拍 '+(i+1),()=>slice(i,i+1))
  }else act('清除 S / M',()=>{ctx.reset()})
  break
 }
 case 'L34':case 'V04':case 'V05':case 'V06':case 'V08':{
  node(top,'span','Musical Editor · '+(code==='V08'?'DYN':code==='V05'?'音素检查':'Lyrics'))
  act('定位第二字',()=>body.querySelectorAll('.pdWords input')[1]?.focus())
  if(code==='V05'){
   const lock=act('保护音素',()=>{const input=body.querySelectorAll('.pdWords input')[1];const on=lock.getAttribute('aria-pressed')!=='true';lock.setAttribute('aria-pressed',String(on));const saved=input.value;result(on?'保留「'+saved+'」的读音':'随歌词更新');input.oninput&&input.addEventListener('input',()=>result(lock.getAttribute('aria-pressed')==='true'?'保留「'+saved+'」的读音':'随歌词更新'),{signal:ctx.signal})})
  }
  break
 }
 case 'V09':case 'V10':case 'V07':case 'V11':case 'I16':case 'X5':case 'L45':case 'R41':
  node(top,'span',({V09:'PIT / PBS',V10:'PIT · 长音',V07:'VEL · 辅音',V11:'Voice Bank',I16:'Synth · Attack',X5:'Synth · ADSR',L45:'Inserts · EQ / Compressor',R41:'Volume · Automation'})[code])
  break
 }
}

