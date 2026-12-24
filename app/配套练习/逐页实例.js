import {soundTrace} from './录音轮廓.js'
import {alignExample} from './案例同步.js'
import {mountTapping} from './跟拍操作.js'
import {waveComparison} from './波形示范.js'
import {pageSpec} from './实例谱库.js'
import {pianoGroup,pianoKey} from './电脑琴键.js'
import {layout} from './教学键盘.js'
import {mountInstrument} from './乐器演奏.js'
import {mountProduction} from './制作演示.js'
import {staff} from './精讲谱例.js'
import {moment,points} from './课堂事件.js'

const add=(host,tag,text='',cls='')=>{const b=document.createElement(tag);b.className=cls;b.textContent=text;host.append(b);return b}
const btn=(host,label,fire,cls='')=>{const b=add(host,'button',label,cls);b.type='button';b.onclick=fire;return b}
const stop=()=>document.dispatchEvent(new Event('musicstop'))
const epsilon=.00001
const quietMotion=panel=>document.documentElement.hasAttribute('data-low-motion')||panel.q('input')?.checked
const fraction=(t,from,to)=>Math.min(1,Math.max(0,(t-from)/(to-from)))
function progressAt(el,phase){
 const value=phase==null?'':phase.toFixed(4)
 if(!value){el.classList.remove('timeFill');return}
 el.classList.add('timeFill')
 el.style.setProperty('--elapsed',value)
}
const kit={36:'底鼓',38:'军鼓',42:'踩镲',45:'低通鼓',48:'高通鼓'}
const sound=n=>n.track==='drum'?kit[n.pitch]:n.spelling||note(n.pitch)
const note=p=>['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][p%12]+(Math.floor(p/12)-1)
const syllable=['Do','','Re','','Mi','Fa','','Sol','','La','','Si']
const black=p=>!syllable[p%12]
const digit=t=>String(+t.toFixed(3))
const early=c=>['B1','R1','T2','L1'].includes(c.code)
const verb={intro:'初听',explain:'拆开听',demo:'示范',follow:'跟着做',experiment:'试一试',case:'案例',transfer:'换例',mistake:'排查',recall:'自查'}
const hints={
 keys:'点琴键或按键顶的电脑键。按示范顺序弹，和弦里的音可以逐个选。',
 rhythm:'点格子听起音，空格不出声，延续格不再按。按「开始跟拍」试一轮。',
 score:'点下面的格子单听。按「逐步」按实际演奏次序核对谱面。',
 tracks:'点左侧声部名可单听，再点一次恢复。点时间格可从对应位置试听。',
 sound:'先听一版再换另一版。用自己的声音模仿，注意只改变一项。',
 blind:'先听再记。记录好以后点「看图核对」，再听一次。'
}
function piano({root,panel,c,versions,report}){
 const all=versions.flatMap(s=>s.notes.map(n=>n.pitch))
 let lo=Math.min(...all,60),hi=Math.max(...all,72)
 if(c.code==='B2'){lo=59;hi=76}
 if(c.code==='I1'&&specIntro()){lo=48;hi=76}
 function specIntro(){return root.dataset.kind==='explain'}
 while(black(lo))lo--
 while(black(hi))hi++
 const box=add(root,'div','','pianoCase')
 const keys=add(box,'div','','keyBed'),map=new Map()
 const seq=add(root,'div','','pgSequence')
 const info=add(root,'div','','pgInfo')
 const tip=add(info,'span')
 let sounding=-1
 const bassLine=c.code==='L23'&&root.dataset.kind==='case'?add(root,'div','','bassRoute'):null
 if(bassLine)seq.after(bassLine)
 const clear=btn(info,'重新弹',()=>{stop();start()})
 if(c.code==='B2'||c.code==='I1'&&specIntro()){
  root.dataset.topic='B2'
  const brackets=add(box,'div','','keyBrackets')
  for(const [first,last,label] of (lo===48?[[0,3,'两个'],[3,7,'三个'],[7,10,'两个'],[10,14,'三个'],[14,17,'两个']]:[[1,4,'两个黑键'],[4,8,'三个黑键'],[8,11,'两个黑键']])){
   const l=add(brackets,'span',label,'keyBracket'+(first===4?'':' pair'))
   l.style.left=(first*100/(lo===48?17:11))+'%';l.style.width=(last-first)*100/(lo===48?17:11)+'%'
  }
 }
 let sample,steps=[],cursor=0,chosen=[],timer,masked=false
 const label=p=>sample?.notes.find(n=>n.pitch===p)?.spelling||note(p)
 const visible=p=>c.code==='B2'?'C':panel.noTerms?label(p).replace(/-?\d+$/,''):label(p)
 const show=ns=>{for(const [p,b] of map)b.classList.toggle('keyHit',ns.includes(p))}
 function target(){
  const group=steps[cursor]||[]
  for(const [p,b] of map)b.classList.toggle('pgGoal',!masked&&group.some(n=>n.pitch===p)&&!chosen.includes(p))
  for(const [i,b] of [...seq.children].entries())b.setAttribute('aria-pressed',String(cursor===i))
  const groupLabel=c.code==='L23'&&root.dataset.kind==='case'&&!panel.alt?'片段第 '+(cursor+1)+' 组（原句第 '+(cursor+3)+' 组）':'第 '+(cursor+1)+' 组'
  tip.textContent=cursor===steps.length?'顺序正确 · 再听整句核对时值':masked?'按记忆找到下一个键':(groupLabel+' · '+group.filter(n=>!chosen.includes(n.pitch)).map(n=>visible(n.pitch)).join('、'))
 }
 function start(){clearTimeout(timer);cursor=0;chosen=[];show([]);target()}
 function hear(ps){
  stop();clearTimeout(timer)
  panel.engine.setVolume(+document.getElementById('vol').value)
  show(ps);timer=setTimeout(()=>show([]),540)
  const tone=sample.notes[0].instrument||'piano'
  panel.engine.playChord(ps,{dur:.65,instrument:tone,timbre:tone,reverb:0,vel:.64/Math.sqrt(ps.length)}).catch(()=>report('请检查音频输出'))
 }
 function press(p){
  if(cursor===steps.length)start()
  const needed=steps[cursor].map(n=>n.pitch)
  if(!needed.includes(p)||chosen.includes(p)){
   hear([p]);tip.textContent='弹到了 '+label(p)+' · '+(masked?'再找一次':'还需要 '+needed.filter(q=>!chosen.includes(q)).map(visible).join('、'));return
  }
  chosen.push(p)
  if(chosen.length===needed.length){hear(needed);cursor++;chosen=[]}else hear([p])
  target()
 }
 for(let p=lo;p<=hi;p++){
  const b=btn(keys,'',()=>press(p))
  b.dataset.pitch=p;b.tabIndex=p===60?0:-1;pianoKey(b,p);map.set(p,b)
 }
 layout(keys,lo,hi);pianoGroup(keys)
 keys.setAttribute('aria-label','用电脑键盘或点琴键弹奏')
 keys.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault();e.stopPropagation()
  map.get(e.key==='Home'?lo:e.key==='End'?hi:+e.target.dataset.pitch+(e.key==='ArrowRight'?1:-1))?.focus()
 }
 keys.onfocusin=e=>{for(const b of map.values())b.tabIndex=b===e.target?0:-1}
 const hide=btn(info,'隐藏标记',()=>{
  masked=!masked
  if(bassLine){
   sounding=-1;root.classList.remove('playingChord')
   show([])
   for(const key of map.values())key.classList.remove('bassLive')
  }
  hide.textContent=masked?'显示标记':'隐藏标记'
  root.classList.toggle('pgMasked',masked);target()
 })
 return {
  load(s){
   sample=s
   sounding=-1;root.classList.remove('playingChord')
   steps=[...new Set(s.notes.map(n=>n.start))].map(t=>s.notes.filter(n=>n.start===t))
   for(const [p,b] of map){
    b.replaceChildren();b.setAttribute('aria-label',label(p))
    if(c.code==='B2'?p%12===0:!black(p)||s.notes.some(n=>n.pitch===p)){
     add(b,'span',visible(p),'keyName')
     if(['B3','L3','R5','T17','T20'].includes(c.code)&&(!black(p)||s.notes.some(n=>n.pitch===p))){
      // 调式参照属于本页谱例。倒唱或从乐句中间开始，Do 和宫音都不跟着首音移动。
      const anchor=c.code==='R5'&&root.dataset.kind==='transfer'?67:
       c.code==='T20'&&root.dataset.kind!=='case'?60:s.notes[0].pitch
      const step=(p-anchor+120)%12
      const v=c.code==='T20'?({0:'宫',2:'商',4:'角',7:'徵',9:'羽'}[step]||''):c.code==='R5'?({0:'Do',2:'Re',4:'Mi'}[step]||''):c.code==='T17'?({60:'1',62:'2',64:'3',67:'5',72:'1̇',79:'5̇'}[p]||''):syllable[p%12]
      if(v)add(b,'span',v,'keySyllable')
     }
    }
   }
   seq.replaceChildren()
   if(bassLine){
    bassLine.replaceChildren()
    const lows=steps.map(ns=>Math.min(...ns.map(n=>n.pitch)))
    bassLine.setAttribute('aria-label','各组最低音 '+lows.map(note).join('、'))
    const start=Math.min(...lows),high=Math.max(...lows)
    const points=lows.map((p,i)=>[(i+.5)*100/lows.length,6+10*(high-p)/Math.max(1,high-start)])
    const trace=document.createElementNS('http://www.w3.org/2000/svg','svg')
    trace.setAttribute('viewBox','0 0 100 24');trace.setAttribute('preserveAspectRatio','none');trace.setAttribute('aria-hidden','true')
    const line=document.createElementNS(trace.namespaceURI,'polyline')
    // 水平阶梯线表示换键，避免把相邻最低音看成连续滑音。
    const stair=points.flatMap(([x,y],i)=>[[x-46/lows.length,y],[x+46/lows.length,y]])
    line.setAttribute('points',stair.map(pt=>pt.join(',')).join(' '));trace.append(line)
    bassLine.append(trace)
    for(const [i,p] of lows.entries()){
     const dot=add(bassLine,'span',note(p),'bassPoint')
     dot.style.left=points[i][0]+'%';dot.style.top=points[i][1]+'px'
    }
    add(bassLine,'small','最低音')
   }
  if(['T25','T26','T27','T28','T29','L4','L15','R2'].includes(c.code)&&steps.length===2){
   const x=steps[0][0].pitch,y=steps[1][0].pitch
   const meter=document.createElement('div');meter.className='intervalPath'
   const keyPos=k=>(parseFloat(k.style.getPropertyValue('--slot'))+(k.classList.contains('ebony')?.3:.5))*100/parseFloat(keys.style.getPropertyValue('--count'))
   for(let p=x;p!==y;p+=Math.sign(y-x)){
    const a=keyPos(map.get(p)),b=keyPos(map.get(p+Math.sign(y-x)))
    const step=add(meter,'button',String(Math.abs(p-x)+1),'intervalHop')
    step.type='button';step.style.left=Math.min(a,b)+'%';step.style.width=Math.abs(b-a)+'%'
    step.setAttribute('aria-label','移动第 '+Math.abs(p+Math.sign(y-x)-x)+' 个半音')
    step.onclick=()=>hear([p+Math.sign(y-x)])
   }
   root.querySelector('.intervalPath')?.remove();box.before(meter)
  }
   for(const [i,ns] of steps.entries()){
    const name=ns.map(n=>visible(n.pitch)).join(' + ')
    const b=btn(seq,name,()=>{cursor=i;chosen=[];target();hear(ns.map(n=>n.pitch))})
    b.title='第 '+(i+1)+' 组 · '+name
   }
   start()
  },
  frame(t,on){
   const hits=on?moment(sample.notes,t).active:[]
   show(bassLine&&masked?[]:hits.map(n=>n.pitch))
   const low=hits.length>1?Math.min(...hits.map(n=>n.pitch)):null
   if(bassLine){
    const current=on&&!masked&&low!=null?steps.findIndex(group=>group.includes(hits[0])):-1
    if(current!==sounding){
     sounding=current
     root.classList.toggle('playingChord',current>=0)
     if(current<0)target()
     else{
      const groupNo=current+(steps.length===2?3:1)
      tip.textContent='第 '+groupNo+' 组 · '+['C','F','G','C'][groupNo-1]+' 和弦 · 最低音 '+note(low)
     }
    }
    for(const [p,b] of map)b.classList.toggle('bassLive',current>=0&&low===p)
   }
   for(const [i,b] of [...seq.children].entries()){
    const active=hits.some(n=>steps[i].includes(n))
    b.classList.toggle('pgNow',active)
    if(bassLine){
     const dot=bassLine.children[i+1]
     dot.classList.toggle('isBass',active&&!masked)
     const a=steps[i][0].start,z=steps[i+1]?.[0].start??sample.opts.endBeat
     progressAt(b,active&&!masked&&!quietMotion(panel)?fraction(t,a,z):null)
    }
   }
  },
  dispose(){clearTimeout(timer)}
 }
}

function notation(root,s,c,alt){
 const box=add(root,'div','','pgScore')
 const symbols={
  T16:alt?'F4 ^F4 =F4 F4':'F4 ^F4 F4 F4',
  R12:alt?'(G4 A4)':'G4-G4',
  R13:alt?'!p!C4 !<(!D4 E4 !<)! !f!F4':'!f!C4 !>(!D4 E4 !>)! !p!F4',
  R14:'"1"C4 D4 E4 G4 | "2"C4 D4 E4 C4 |]'
 }
 if(root.dataset.kind==='case')Object.assign(symbols,{
  T16:alt?'^F4 F4 =F4':'^F4 F4 F4',
  R12:alt?'C4-C4':'(C4 D4)',
  R13:alt?'!p!C4 !<(!C4 C4 !<)! !f!C4':'!f!C4 !>(!C4 C4 !>)! !p!C4',
  R14:alt?'C4 D4 E4 | C4 D4 C4 |]':'C4 D4 E4 | C4 D4 E4 |]'
 })
 if(symbols[c.code]&&window.ABCJS)window.ABCJS.renderAbc(box,'X:1\n'+(c.code==='R14'?(root.dataset.kind==='case'?'M:3/4\n':'M:4/4\n'):'')+'L:1/16\nK:C\n'+symbols[c.code],{responsive:'resize',add_classes:true,staffwidth:345})
 else staff(box,s,c.code==='T15'&&!alt?'bass':'treble')
 const svg=box.querySelector('svg')
 if(!svg)return
 svg.removeAttribute('style');box.replaceChildren(svg)
 const b=svg.getBBox()
 if(b.width)svg.setAttribute('viewBox',[b.x-7,b.y-7,b.width+14,b.height+14].join(' '))
}
function beatGrid({root,panel,c,report,play,type}){
 const drum=c.code==='T40'||c.code==='T41'
 let times=[],buttons,sample,tapping,grid,clock
 let reveal=type!=='blind'
 function frame(t,on){
  if(on)tapping?.tick(t)
  else tapping?.sweep(-1)
  if(clock){
   const moving=on&&t>=0&&t<sample.opts.endBeat&&!quietMotion(panel)
   clock.classList.toggle('runTempo',moving)
   if(moving)clock.style.setProperty('--tempoPos',100*fraction(t,0,sample.opts.endBeat)+'%')
  }
  if(c.code==='T13'&&on&&t>=0)for(const b of root.querySelectorAll('[data-staff-tone]'))b.setAttribute('aria-pressed',String(moment(sample.notes,t).active.some(n=>n.pitch===+b.dataset.staffTone)))
  if(c.code==='R14'){
   const key=on?Math.floor(t):-1
   root.querySelectorAll('.pgScore .abcjs-note').forEach((n,i)=>n.classList.toggle('playedStaff',i===key))
  }
  if(!buttons)return
  buttons.forEach((b,i)=>b.classList.toggle('pgNow',on&&t>=times[i]-epsilon&&t<(times[i+1]??sample.opts.endBeat)-epsilon))
 }
 function load(s){
  sample=s;root.replaceChildren(root.querySelector('.pgLabel'))
  const {notes,opts}=s
  if(type==='score'&&c.code==='T13'){
   const view=add(root,'div','','lineExplorer')
   for(const [i,pitch] of [64,65,67,69,71,72,74,76,77].entries()){
    const text='第 '+(1+Math.floor(i/2))+(i%2?' 间':' 线')
    const b=btn(view,text,()=>{
     play([{pitch,start:0,dur:.65,vel:.6,track:'melody',instrument:'piano'}],{bpm:84,endBeat:.65},-2)
     for(const other of view.children)other.setAttribute('aria-pressed',String(other===b))
     report(text)
    },i%2?'spacePick':'linePick')
    b.dataset.staffTone=pitch;b.style.gridRow=9-i
    for(const n of notes.filter(n=>n.pitch===pitch)){
     const head=document.createElement('i')
     head.className='staffHead';head.setAttribute('aria-hidden','true')
     const ratio=(n.start+n.dur/2)/opts.endBeat
     head.style.left='calc('+100*ratio+'% + '+(1-2*ratio)+' * var(--staff-edge))'
     b.append(head)
    }
   }
  }else if(type==='score')notation(root,s,c,panel.alt)
  const regular=['T8','L11','T12','T42','R8','R7','T7'].includes(c.code)
  const sub=['R7','R8'].includes(c.code)?4:c.code==='T7'?1:2
  times=points(notes,opts.endBeat,type==='number'||(type==='rhythm'&&c.code!=='T10'))
  if(regular)times=[...new Set([...times,...Array.from({length:Math.round(opts.endBeat*sub)},(_,i)=>i/sub)])].sort((a,b)=>a-b)
  tapping=null
  grid=add(root,'div','','pgBeats')
  grid.style.setProperty('--n',Math.min(8,times.length))
  buttons=times.map((t,i)=>{
   const {kind,attack,active}=moment(notes,t)
   const end=times[i+1]??opts.endBeat
   const b=btn(grid,'',()=>play(attack.map(n=>({...n,start:0})),{...opts,endBeat:Math.max(end-t,...attack.map(n=>n.dur))},t))
   let label=kind==='rest'?'空':kind==='hold'?'延':attack.map(sound).join(' ')
   if(type==='rhythm'&&!drum&&attack.length)label=attack[0].vel>.85?'重敲':attack.length>1?'齐奏':'敲'
   if(early(c))label=attack.length?'第'+('一二三四'[i]||i+1)+'声':'安静'
   if(c.code==='T13')label=panel.alt?'第 '+(i+1)+' 间':'第 '+(i+1)+' 线'
   if(type==='number')label=kind==='rest'?'0':kind==='hold'?'—':({48:'1̣',60:'1',72:'1̇'}[attack[0]?.pitch]||sound(attack[0]))
   else if(c.code==='R11')label=['1','2̲','0̲','3','—'][i]
   if(c.code==='T12')label=attack.length?sound(attack[0]):'空'
   const beat=c.code==='T10'&&panel.alt?1+Math.floor(t/1.5):Math.floor(t)+1
   const count=type==='rhythm'?(c.code==='T10'&&panel.alt?beat+' · '+(i%3+1):c.code==='T12'&&t===4?'1':Number.isInteger(t)?beat:t%1===.5?'和':'·'):i+1
   add(b,'small',String(count))
   add(b,'b',reveal?label:'？')
   if(type==='rhythm')add(b,'small',kind==='hold'?'':digit(attack[0]?.dur??end-t)+' 拍')
   else if(!early(c)&&reveal&&!panel.noTerms)add(b,'small',digit(end-t)+' 拍')
   if(reveal)b.title=c.code==='T13'?label:active.map(sound).join(' ')||'休止'
   return b
  })
  if(c.code==='L7'&&root.dataset.kind==='case'&&Math.abs(opts.endBeat*60/opts.bpm-2)<epsilon){
   clock=add(root,'div','','tempoClock')
   add(clock,'i','','tempoNeedle').setAttribute('aria-hidden','true')
   for(const [beats,bpm] of [[2,60],[4,120]]){
    const row=add(clock,'div','','tempoStrip')
    row.classList.toggle('current',opts.bpm===bpm)
    add(row,'span',bpm+' BPM')
    for(let i=0;i<beats;i++)add(row,'b',String(i+1))
   }
   const axis=add(clock,'div','','tempoAxis')
   for(const s of ['原速 0','1 秒','2 秒'])add(axis,'span',s)
   clock.setAttribute('aria-label','原速下两段均为两秒')
  }
  const tools=add(root,'div','','pgInfo')
  if(type==='blind'){
   btn(tools,reveal?'重新遮住':'看图核对',()=>{reveal=!reveal;load(s)})
   if(c.code==='WA09')btn(tools,'静音贝斯',()=>play(notes.filter(n=>n.track!=='bass'),opts))
  }else if(type==='rhythm'){
   const explanation=add(root,'span','只在起音时敲，延和空不用再敲。','gdExplain')
   tools.before(explanation)
   tapping=mountTapping({host:tools,explanation,cells:buttons,times,notes,endBeat:opts.endBeat,paused:()=>false,start:()=>play(notes,{...opts,countIn:4},0,done=>tapping?.end(done))})
  }
  if(c.code==='R14')add(tools,'span',root.dataset.kind==='case'?'示范已经展开。每组三声，最后一声决定走哪个结尾。':'每遍四拍。共同的 C、D、E 占前三拍，第四拍选 G 或 C。')
  if(c.code==='T13')add(tools,'span',panel.alt?'从第一间数到第四间':'由下往上数五条线')
  if(c.code==='T15')add(tools,'span',panel.alt?'高音谱号 · 下加一线 C4':'低音谱号 · 上加一线 C4')
  if(c.code==='T10')add(tools,'span',panel.alt?'两个大拍，各分三份':'三拍，各分两份')
 }
 return {frame,load,masked:()=>!reveal}
}

const labels={
 P10:'标记复刻起止',WA01:'循环起点与弱起',R42:'测速 · 标记拍点',WA02:'对齐两个起点',WA03:'鼓组听写',WA04:'反拍与加花',R43:'底鼓与贝斯',WA05:'低音区换八度',R44:'和弦候选',WA06:'最低音和根音',WA07:'先节奏后音高',WA08:'装饰音与骨干',X6:'比较尾音',S31:'复原对齐检查',
 P9:'委托时长',WB01:'分镜打点',WB02:'画面长度换算',P11:'方向试听',WB03:'同一角色的两种配器',WB04:'动机与低音',WB05:'追逐段的节奏密度',R45:'前奏引用',R46:'间奏和尾奏',R47:'音色与风格',WB06:'动作前留白',WB07:'起音与落点',WB08:'对白区间',WB09:'画面切黑',S32:'双场景核对',
 WC01:'主题与动作',R48:'动机筛选',WC02:'乐句的问答',WC03:'副歌低音路线',WC04:'鼓与贝斯接力',WC05:'前奏取材',WC06:'字位与音高跨度',WC07:'副歌前的过渡',WC08:'主唱与合成器',R49:'声部进场表',WC09:'歌声轨 · 单旋律检查',WC10:'字位与延续',WC11:'重读与气口',WC12:'主唱与和声',WC13:'第二段的回应',WC14:'桥段减层',L48:'动机扩写',P13:'修改记录',WC15:'小音量核对',P14:'分轨回导',R50:'设备复听',S33:'交付复核'
}
const observe={
 T1:['用途','表演形式','风格'],T5:['旋律','节奏','音色'],T6:['听到的事实','自己的判断'],T37:['听到的差别','还需要查证'],T45:['歌词再现时间','旋律或配器变化'],X1:['画面一','画面二'],P10:['时间点','复刻目标'],WC01:['人物与动作','情绪走向'],P13:['小节与轨道','修改值','复听结论'],R50:['耳机','小音箱'],S33:['起点与尾音','漏轨与电平','交付版本'],X6:['声音证据','需要验证的猜测'],R48:['最容易哼回的动机','选择理由'],P11:['给委托方的版本说明'],L48:['主歌动机','副歌变化']
}
function memo(root,code){
 const items=observe[code]
 if(!items)return
 const line=add(root,'div','','pgMemo')
 for(const item of items){
  const label=add(line,'label',item)
  const entry=add(label,'input')
  entry.placeholder=code==='WC01'&&item===items[0]?'例：雨夜赶末班车':'本页试记'
  entry.autocomplete='off';entry.maxLength=100
 }
}
function arrangement({root,panel,c,report,play,page}){
 const {code}=c
 const pre=add(root,'div','','pgWorkTop')
 const arrangement=add(root,'div','','pgArrangement')
 const inspect=add(root,'div','','pgInfo')
 memo(root,code)
 const lyric=['WC06','WC09','WC10','WC11','WC12','X2','X3','X4'].includes(code)
 const sync=c.unit==='3.2'
 const timing=sync||['WA02','R42','S31','P10'].includes(code)
 let source,notes,events=[],selected,solo,span,cursor,film,form
 const isPiano=code==='I1'
 const status=n=>nameOf(n)+' · 第 '+digit(n.start+1)+' 拍 · '+digit(n.dur)+' 拍'
 const nameOf=n=>panel.noTerms?'声音':n.track==='drum'?kit[n.pitch]:n.spelling||note(n.pitch)
 function frame(t,on){
  film?.(t,on)
  if(form)for(const [i,b] of [...form.bar.children].entries()){
   const a=form.ends[i],z=form.ends[i+1],current=on&&t>=a&&t<z
   b.classList.toggle('pgCurrent',current)
   progressAt(b,current&&!quietMotion(panel)?fraction(t,a,z):null)
   if(code==='T44'&&i===2){
    form.bar.firstElementChild.classList.toggle('returnsHere',current)
    for(const [clip,n] of events)if(n.start<form.ends[1])clip.classList.toggle('returnsHere',current)
   }
  }
  arrangement.classList.toggle('chartRunning',on)
  cursor.style.left=(on?Math.min(100,100*t/span):0)+'%';cursor.hidden=!on||quietMotion(panel)
  for(const [b,n] of events)b.classList.toggle('pgNow',on&&t+epsilon>=n.start&&t<n.start+n.dur-epsilon)
  if(on&&timing)report((60*t/source.opts.bpm).toFixed(2)+' 秒 · 第 '+(1+Math.floor(t))+' 拍')
 }
 function load(s){
  source=s;notes=structuredClone(s.notes);selected=notes[0];solo=null;span=s.opts.endBeat
  pre.replaceChildren()
  form=titlePanel(pre,c,s,page)
  if(form)for(const [i,label] of form.labels.entries()){
   const start=form.ends[i],end=form.ends[i+1]
   btn(form.bar,label,()=>play(notes.filter(n=>n.start>=start&&n.start<end).map(n=>({...n,start:n.start-start,dur:Math.min(n.dur,end-n.start)})),{...source.opts,endBeat:end-start},start))
  }
  paint()
 }
 function part(n){
  if(n.track==='drum')return ['S33','S13'].includes(code)?'鼓组':kit[n.pitch]
  if(code==='T30')return n.track==='chord'?'右手':'左手'
  if(isPiano)return n.pitch<60?'左手':'右手'
  if(['WC09','WC12'].includes(code))return notes.some(x=>x.start===n.start&&x.pitch<n.pitch)?'和声':'主唱'
  if(n.track==='bass'||n.instrument==='bass')return '贝斯'
  if(n.track==='chord')return n.instrument==='guitar'?'吉他':'伴奏'
  if(n.track==='vocal'||lyric)return '主唱'
  if(n.pitch<60&&notes.some(x=>x.start===n.start&&x.pitch>n.pitch))return '低音'
  return ({flute:'长笛',violin:'弦乐',lead:'主音',guitar:'吉他',keys:'电钢琴',piano:'钢琴',pluck:'拨弦'})[n.instrument]||'主线'
 }
 function audition(){play(notes.filter(n=>!solo||part(n)===solo),source.opts)}
 function paint(){
  if(c.unit==='3.2'||['R42','WA01','WA02','S31','P10'].includes(code)){
   pre.replaceChildren()
   film=director(pre,{c,page,panel,report,play},{...source,notes:[...notes].sort((a,b)=>a.start-b.start)})
  }
  arrangement.replaceChildren();inspect.replaceChildren();events=[]
  const names=[...new Set(notes.map(part))]
  root.classList.toggle('pgMany',names.length>2||!!film)
  const ruler=add(arrangement,'div','','pgLane')
  add(ruler,'b',timing?'秒':'拍','pgTrack')
  const ticks=add(ruler,'div','','pgRuler')
  const every=span>32?8:span>12?4:span>8?2:1
  for(let at=0;at<span;at+=every){
   const b=btn(ticks,String(timing?+((at*60/source.opts.bpm).toFixed(2)):at+1),()=>{
    const slice=notes.filter(n=>n.start+n.dur>at&&(!solo||part(n)===solo)).map(n=>({...n,start:Math.max(0,n.start-at),dur:n.dur-Math.max(0,at-n.start)}))
    play(slice,{...source.opts,endBeat:span-at},at)
   })
   b.style.left=100*at/span+'%'
   b.title='从第 '+(at+1)+' 拍试听'
  }
  cursor=add(ticks,'i','','pgHead');cursor.hidden=true
  const label=add(inspect,'span','点音符试听 · 点轨名独奏')
  for(const name of names){
   const line=add(arrangement,'div','','pgLane')
   const key=btn(line,name,()=>{solo=solo===name?null:name;paint();audition()},'pgTrack')
   key.setAttribute('aria-pressed',String(name===solo))
   const bed=add(line,'div','','pgBed')
   bed.style.setProperty('--span',span)
   const row=notes.filter(n=>part(n)===name)
   const pitches=[...new Set(row.map(n=>n.pitch))].sort((a,b)=>b-a)
   const height=Math.min(4,pitches.length)
   bed.style.height='calc('+height+' * var(--pitchH))'
   if(solo&&name!==solo)bed.classList.add('pgQuiet')
   row.forEach((n,i)=>{
    const top=pitches.length===1?0:pitches.indexOf(n.pitch)*(height-1)/(pitches.length-1)
    const b=btn(bed,n.track==='drum'?'':nameOf(n),()=>{
     selected=n
     for(const [x,m] of events)x.setAttribute('aria-pressed',String(m===n))
     label.textContent=status(n)
     play([{...n,start:0}],{...source.opts,endBeat:n.dur},n.start)
    },'pgClip')
    Object.assign(b.style,{top:'calc('+top+' * var(--pitchH))',width:100*n.dur/span+'%',left:100*n.start/span+'%'})
    b.style.setProperty('--weight',.6+.4*n.vel)
    if(n.dur/span<.07)b.textContent=''
    b.dataset.cueStart=n.start;b.title=status(n);b.setAttribute('aria-label',name+' '+b.title)
    if(n===selected)b.setAttribute('aria-pressed','true')
    events.push([b,n])
   })
   if(lyric&&name==='主唱'){
    const text=add(arrangement,'div','','pgLane')
    add(text,'b','字位','pgTrack')
    const syllables=add(text,'div','','pgWords')
    for(const [i,n] of row.entries()){
     const f=add(syllables,'input')
     const words=code==='X4'?(page.kind==='transfer'?'我今天去':'今天回家'):''
     f.value=n.word??words[i]??(code==='X2'&&i?'—':'啦')
     f.setAttribute('aria-label','第 '+(i+1)+' 个字');f.oninput=()=>n.word=f.value;f.maxLength=5
     f.style.flexGrow=n.dur
    }
   }
  }
  cursor.style.height=arrangement.offsetHeight+'px'
  if(['WA08','WC13','WC10','T48','WB06','WC05','WC14'].includes(code)){
   btn(inspect,'移除选中音',()=>{
    if(notes.length<=1)return
    if(code==='WB06'&&selected.start>=2){report('请保留第三拍的 Sol，选它前面的短音。');return}
    notes=notes.filter(n=>n!==selected);selected=notes[0];solo=null;paint();audition()
   })
  }else if(['L16','L17','R48','WC02','WC07','WC06','L1','T47'].includes(code)){
   for(const delta of [-1,1])btn(inspect,delta>0?'升高':'降低',()=>{
    selected.pitch=Math.max(36,Math.min(84,selected.pitch+delta));delete selected.spelling;paint();audition()
   })
  }else if(['WC04','WA02','P14','T5'].includes(code)){
   for(const dt of [-.5,.5])btn(inspect,dt<0?'左移半拍':'右移半拍',()=>{
    selected.start=Math.max(0,Math.min(span-selected.dur,selected.start+dt));paint();audition()
   })
  }else if(isPiano&&page.id==='NI1-case-10'){
   const repeated=notes.some(n=>part(n)==='右手'&&n.start===1)
   btn(inspect,repeated?'右手按住两拍':'右手分两次弹',()=>{
    const right=notes.filter(n=>part(n)==='右手'&&n.start===0)
    notes=notes.filter(n=>part(n)==='左手')
    for(const n of right){
     notes.push({...n,dur:repeated?2:1})
     if(!repeated)notes.push({...n,start:1,dur:1})
    }
    solo=null;selected=notes.find(n=>part(n)==='右手');paint();audition()
   })
  }else if(isPiano){
   btn(inspect,'只升右手八度',()=>{notes.forEach(n=>{if(n.pitch>=60&&n.pitch<72){n.pitch+=12;delete n.spelling}});paint();audition()})
  }else if(code==='WC09'){
   const extra=notes.filter(n=>part(n)==='和声')
   label.textContent=extra.length?'发现 '+extra.length+' 处叠音':'单声部 · 没有叠音'
   btn(inspect,'移除叠音',()=>{notes=notes.filter(n=>!extra.includes(n));solo=null;paint();audition()}).disabled=!extra.length
  }else if(timing){
   label.textContent=source.opts.bpm+' BPM · '+digit(span)+' 拍 · '+digit(span*60/source.opts.bpm)+' 秒'
   if(['WB01','WB06','WA02','WB07'].includes(code))for(const delta of [-.5,.5])btn(inspect,delta<0?'提前半拍':'推迟半拍',()=>{
    selected.start=Math.max(0,Math.min(span-selected.dur,selected.start+delta));paint();label.textContent='起点 '+digit(selected.start*60/source.opts.bpm)+' 秒';audition()
   })
  }else if(['WC11','WC15','P13'].includes(code)){
   btn(inspect,'调轻选中音',()=>{selected.vel=Math.max(.06,selected.vel*.55);paint();audition()})
  }else if(!form&&['WC03','S13'].includes(code)){
   const step=span/(code==='T44'&&span===9?3:4)
   if(Number.isInteger(step))for(let i=0;i<span/step;i++)btn(inspect,'第 '+(i+1)+' 段',()=>play(notes.filter(n=>n.start>=i*step&&n.start<(i+1)*step).map(n=>({...n,start:n.start-i*step,dur:Math.min(n.dur,(i+1)*step-n.start)})),{...source.opts,endBeat:step},i*step))
  }
  btn(inspect,solo?'恢复合听':'试听编辑',()=>{solo=null;paint();audition()})
  btn(inspect,'还原',()=>{stop();load(source)})
 }
 return {frame,load}
}

function createPanel(panel,graphic,c,p,spec){
 const root=add(graphic,'section','','keyStudy pgExample')
 root.dataset.instrument=c.code;root.dataset.view=spec.type;root.dataset.kind=p.kind
 const svg=panel.q('svg')
 svg.style.display='none'
 const caption=panel.q('.lineInfo')
 const report=message=>{if(caption.textContent!==message)caption.textContent=message}
 let ui,epoch=0,after,playing=false
 function cancel(){
  if(playing&&['keys','rhythm','sound','tracks'].includes(spec.type))ui?.frame?.(0,false)
  epoch++;playing=false;after?.(false);after=null
 }
 async function play(ns,opts,offset=0,onFinish){
  stop()
  const own=epoch;after=onFinish;playing=true
  panel.engine.setVolume(+document.getElementById('vol').value)
  try{
   await panel.engine.play(ns.map(n=>({...n})),{...opts,speed:+panel.q('select').value},{
    onProgress:t=>{if(epoch!==own)return;if(t<0){report('预备 · '+Math.ceil(-t));ui.frame(t,true)}else ui.frame(offset+t,t<opts.endBeat)},
    onEnd:()=>{if(epoch===own){ui.frame(0,false);after?.(true);after=null;cancel()}}
   })
  }catch{if(epoch===own){cancel();report('请检查音频输出')}}
 }
 const top=add(root,'div','','pgLabel')
 add(top,'strong',spec.title)
 const choices=add(top,'div','','pgVariants')
 if(spec.versions.length===2&&spec.versions.every((v,i)=>v.name==='AB'[i]))choices.classList.add('pgRedundant')
 const ctx={root,panel,c,versions:spec.versions,type:spec.type,report,play,page:p}
 const roll=(c.code==='I1'&&p.kind==='transfer')||c.code==='L13'&&p.kind==='transfer'
 const drum=['WA03','WA04','T40','T41','P10','WB05'].includes(c.code)&&spec.versions.every(s=>s.notes.every(n=>n.track==='drum'))
 ui=spec.type==='ear'?dictation(ctx):roll?editorRoll(ctx):['B5','B6'].includes(c.code)&&spec.versions.every(v=>v.notes.length===4)?noteBlocks(ctx):drum?rhythmBoard(ctx):spec.type==='sound'?(c.code==='B1'?waveComparison(ctx):soundLab(ctx)):spec.type==='keys'?piano(ctx):spec.type==='tracks'?arrangement(ctx):beatGrid(ctx)
 const originalRead=panel.eventReadout
 panel.eventReadout=(t,manual)=>{
  if(panel.eventLesson!==c.code)return
  const s=panel.pair[+panel.alt]
  if(!spec.versions.includes(s))return
  const current=s.notes.filter(n=>n.start<=t+epsilon&&n.start+n.dur>t+epsilon)
  const starts=[...new Set(s.notes.filter(n=>n.start<=t+epsilon).map(n=>n.start))]
  const label=spec.linked?.[+panel.alt]?.title||s.name
  let message=t<0?(/^[AB]$/.test(label)?'点「逐步」听下一处变化。':label):t>=s.opts.endBeat?'播放结束':!current.length?'留空':early(c)?'第 '+starts.length+' 声':current.map(sound).join('、')
  if(ui.masked?.())message=t<0?'先听再记':t>=s.opts.endBeat?'播放结束':'只听声音'
  if(t>=0&&!early(c)&&t<s.opts.endBeat&&!ui.masked?.()){
   if(c.code==='T10'&&panel.alt)message='第 '+(Math.floor(t/1.5)+1)+' 大拍 · '+message
   else if(c.code==='T12')message=(t>=4?'第一拍':'预备第 '+(Math.floor(t)+1)+' 拍')+' · '+message
   else message='第 '+(1+Math.floor(t))+' 拍 · '+message
  }
  caption.dataset.event=t<0?'idle':t>=s.opts.endBeat?'end':'start'
  report(message)
 }
 const ver=()=>{
  if(panel.eventLesson!==c.code)return
  const s=panel.pair[+panel.alt]
  if(!spec.versions.includes(s))return
  cancel();ui.load(s)
  for(const [i,b] of [...choices.children].entries())b.setAttribute('aria-pressed',String(spec.versions[i]===s))
  panel.eventReadout(-1)
 }
 for(const s of spec.versions)btn(choices,s.name,()=>{
  stop()
  if(spec.versions.length===2)panel.alt=s===spec.versions[1]
  else panel.pair[+panel.alt]=s
  panel.usePair();panel.run()
 })
 panel.keyVersion=ver
 panel.keyFrame=ui.frame;panel.keyFrame.lesson=c.code
 document.addEventListener('musicstop',cancel)
 ver()
 const dispose=()=>{
  if(playing)panel.engine.stopAll()
  cancel();document.removeEventListener('musicstop',cancel);ui.dispose?.()
  delete panel.keyFrame;delete panel.keyVersion
  if(panel.eventLesson===c.code)panel.eventReadout=originalRead
  root.remove();svg.style.removeProperty('display')
 }
 dispose.hint=roll?'选音符后改位置，再点「听修改」核对。':drum?'点鼓名单听，点格子编辑。':hints[spec.type];return dispose
}

function soundLab({root,c,panel,play,report}){
 const rows=add(root,'div','','pgWaves'),actions=add(root,'div','','pgInfo')
 let blocks,sample
 function load(s){
  sample=s;rows.replaceChildren();actions.replaceChildren()
  const v=c.code==='T2',short=c.code==='R1'
  for(const [i,n] of s.notes.entries()){
   const b=btn(rows,'',()=>{play([{...n,start:0}],{...s.opts,endBeat:n.dur},n.start);report(b.title)},'pgSound')
   b.style.flexGrow=n.dur
   const label=short?(n.dur>=1.8?'长音':n.dur>=.75?'中等长度':'短音'):'第'+('一二三四'[i]||i+1)+'声'
   b.title=label
   add(b,'span',label)
   const diagram=add(b,'div','','pgSignal')
   soundTrace(diagram,n,s.opts)
   if(v)add(b,'small',({vocal:'人声元音',piano:'钢琴',pluck:'拨弦',flute:'长笛'})[n.instrument]||'乐器')
   const gap=(s.notes[i+1]?.start??s.opts.endBeat)-n.start-n.dur
   if(short&&gap>epsilon){
    const pause=add(rows,'div','安静','pgSilence')
    pause.style.flexGrow=gap
   }
  }
  blocks=[...rows.querySelectorAll('button')]
  add(actions,'span',short?'横向长度表示声音持续多久。':v?'从左往右看每一声的起伏，听它怎样开始、怎样变轻。':'波形示意 · 起伏幅度看轻重，疏密看高低。')
 }
 return {load,frame(t,on){blocks?.forEach((b,i)=>b.classList.toggle('pgNow',on&&t>=sample.notes[i].start&&t<sample.notes[i].start+sample.notes[i].dur))}}
}
function pageType(c,p){
 if(c.unit==='1.2')return null
 if(['B7','R10','T18','S11','WA09'].includes(c.code))return null
 if(c.unit.startsWith('3.')){
  if(['follow','case'].includes(p.kind))return null
  if(['WA05','R44','WA06','R48'].includes(c.code))return 'keys'
  if(!['demo','intro','explain','mistake','recall'].includes(p.kind))return null
  if(/项目分轨|出发|第 ?17|第 ?41|第 ?45|16 秒|第 ?5 小节|第 ?8 小节|第 ?9 小节/.test(p.body+' '+p.action)&&p.kind!=='demo')return null
  return 'tracks'
 }
 if(c.code==='L7')return null
 if(['B1','R1','T2'].includes(c.code))return p.kind==='follow'?null:'sound'
 if(['T13','T14','T15','T16','L13','R12','R13','R14','R11','T17'].includes(c.code))return null
 if(['B2','B3','L3','L4','R2','L5','R3','R4','L15','T25','T26','T27','R15','L14','T19','R16','L21','L20','T28','T29','T22','R37','R38'].includes(c.code))return null
 if(['T21','L19','R17','R18','L23','R36','T30','L22','T31','T32','T33','R39','T34','T35','T36','S21','T20','T23','T24','R5'].includes(c.code))return p.kind==='follow'?null:'keys'
 if(['B4','L2','T7','L6','L8','R6','L9','R7','R8','L10','R9','T3','T8','T9','T10','T11','T12','L11','R35','T38','T39','T40','T41','T42'].includes(c.code))return null
 if(p.kind==='follow'&&!['T1','T5','T6','B5','L18','T44','T46'].includes(c.code))return null
 return 'tracks'
}
const software=c=>['1.3','2.2','2.3'].includes(c.unit)
function clipStart(a,b){
 const times=[...new Set([...a.notes,...b.notes].map(n=>n.start))].sort((x,y)=>x-y)
 const sig=(s,t)=>s.notes.filter(n=>n.start===t).map(n=>[n.pitch,n.dur,n.vel,n.instrument].join(',')).sort().join('|')
 return times.find(t=>sig(a,t)!==sig(b,t))??0
}
// 把页内素材与题库 pair 分开。换页或离开时撤下临时监听，保留题库和存档对象。
export function pageController(panel,graphic,c,original,mount,sync){
 if(software(c))return null
 const initial=panel.pair,lesson=c.code,labels=panel.labels,expl=panel.expl,read=panel.eventReadout
 const head=panel.q('.figBox .animTop')
 const host=add(head,'div','','pgActions')
 const modes=panel.q('.syModes')
 let component=original,custom=false,disposed=false
 function release(){
  if(disposed)return
  disposed=true
  graphic.querySelector('.pgCurtain')?.remove();component?.();component=null;host.remove();modes.classList.remove('pgOnly')
  delete panel.dataset.scene;delete panel.dataset.example;delete panel.dataset.phase;delete panel.dataset.coverPage
  delete panel.inlineExample;delete panel.pageLeave;delete panel.pgCount
  if(panel.eventLesson===lesson&&custom){
   panel.eventReadout=read;panel.pair=initial;panel.labels=labels;panel.expl=expl;panel.alt=false;panel.usePair()
  }
 }
 panel.pageLeave=release
 function setup(page){
  let spec=pageSpec(c,page)
  const linked=alignExample(c,page,initial,spec)
  panel.inlineExample=linked?.linked
  if(linked)spec=linked
  if(['B7','R10','T18','S11'].includes(c.code)){
   if(!panel.coverScore)panel.q('[data-cover]')?.click()
   spec={type:'ear',title:c.code==='R10'?'四拍起音记录':'听写 · 弹出自己的记录',versions:spec?.versions||initial}
  }
  if(c.code==='B1'){
   const s=structuredClone(spec?.versions||initial)
   for(const v of s)for(const n of v.notes)n.instrument='sineLesson'
   if(spec)spec.versions=s
   else if(page.kind!=='follow')spec={title:page.kind==='intro'?'点任一行，单独听这一声':'同一时间窗 · 比较两声',type:'sound',versions:s}
  }
  const type=spec?.type||pageType(c,page)
  const customView=!!type
  if(custom||customView){
   component?.();component=null
   panel.eventReadout=read
   const s=spec?.versions||initial
   panel.pair=[s[0],s[1]||s[0]]
   if(c.code==='B1'&&!spec){panel.pair=structuredClone(panel.pair);for(const v of panel.pair)for(const n of v.notes)n.instrument='sineLesson'}
   panel.labels=labels;panel.expl=spec?.title||expl
   panel.alt=page.version==='B'
   panel.usePair()
   if(type==='instrument')component=mountInstrument(panel,graphic,{...c,page})
   else if(customView){
    const family=type==='keys'&&c.code==='I1'&&page.kind==='transfer'?'tracks':type
    component=createPanel(panel,graphic,c,page,{type:family,title:spec?.title||labelsFor(c),versions:s})
   }else component=mount()
  }
  custom=customView
  panel.pgCount=spec?.versions.length??2
  modes.classList.toggle('pgOnly',panel.pgCount!==2)
  panel.dataset.scene=type||component?.family||graphic.querySelector('.keyStudy')?.dataset.topic||'original'
  panel.dataset.example=spec?spec.title:c.title
  return spec
 }
 function labelsFor(c){return labelsByCode(c)}
 function change(p){
  stop();delete panel.compareText;delete panel.dataset.coverPage
  host.replaceChildren()
  panel.dataset.phase=p.kind
  const spec=setup(p)
  const hidden=panel.coverScore||['R10','B7','S11','T18','WA09'].includes(c.code)
  const pair=panel.pair
  const status=add(host,'span',verb[p.kind]||'本页','pgMode')
  const control=(text,fn)=>btn(host,text,fn)
  const play=(start=0,end=panel.beats)=>{
   stop();panel.run(start,end)
  }
  function focus(){
   const start=clipStart(...pair)
   const s=pair[+panel.alt],t=start<s.opts.endBeat?start:0
   const next=s.notes.find(n=>n.start>t+epsilon)?.start??s.opts.endBeat
   play(t,Math.min(s.opts.endBeat,Math.max(next,t+.375)))
  }
  const canCompare=panel.pgCount===2
  const both=()=>{panel.q('[data-switch]').click();play()}
  if(hidden){
   status.textContent='先听再记'
  }else if(p.kind==='recall'&&c.code!=='I1'){
   const mask=add(graphic,'div','','pgCurtain')
   add(mask,'b','先听，想好再看')
   btn(mask,'▶ 听当前版本',()=>play())
   const show=btn(mask,'看图核对',()=>{delete panel.dataset.coverPage;mask.remove();panel.draw(panel.time||0);panel.eventReadout?.(-1)})
   panel.dataset.coverPage='yes'
  }else if(p.kind==='mistake'){
   if(canCompare)control('对比另一版',both)
   if(!spec)control('听变化处',focus)
  }else if(p.kind==='explain'&&!spec){
   control('逐声听',()=>panel.q('[data-one]').click())
  }else if(p.kind==='case'&&!spec){
   if(canCompare)control('换一版对照',both)
  }else if(p.kind==='demo'&&canCompare){
   control('重听变化处',focus)
  }else if(p.kind==='intro'&&canCompare&&c.code!=='I1'){
   control('换一版听',both)
  }
  if(spec?.linked||spec?.type==='ear'||c.code==='B1')return p
  if(spec){
   const primary=component?.hint||hints[spec.type]
   let action=primary
   if(spec.type==='tracks'||c.code==='I1'&&p.kind==='transfer')action=hints.tracks
   if(p.kind==='transfer'&&spec.type==='instrument')action=component.hint
   if(spec.type==='sound')action='点上方选项试听。用自己的声音模仿两次，只改变一个条件。'
   if(spec.type==='keys'&&c.code!=='I1')action=hints.keys
   if(c.code==='I1'&&p.kind==='transfer')action='先选原位，拖选右手的两个音，或点「选上方两条」，再升高 12 半音。'
   if(c.code==='L13')action=component.hint
   if(['B5','B6'].includes(c.code)&&spec.versions.every(v=>v.notes.length===4))action='在同一列点另一个音，点「听我的四声」核对。'
   if(['WA03','WA04','T40','T41','P10','WB05'].includes(c.code)&&component?.hint)action=component.hint
   if(p.kind==='transfer')return {...p,action:p.action||action,hint:c.code==='I1'?action:primary||spec.title}
   if((p.specific||p.id==='NI1-case-10')&&p.action&&['case','follow'].includes(p.kind))return {...p,hint:spec.title}
   if(p.kind==='case'&&action)return {...p,action,hint:spec.title}
   if(p.kind==='follow'&&action)return {...p,action,hint:spec.title}
  }
  return p
 }
 return {
  prepare(p){
   graphic.querySelector('.pgCurtain')?.remove()
   const page=change(p)
   return {page,component}
  },
  release
 }
}
function labelsByCode(c){return labels[c.code]||c.title}

// 具有垂直音高坐标的钢琴卷帘。移动选区时不改变事件的起点和长度。
function editorRoll({panel,c,page,root,report,play}){
 const twoHands=c.code==='I1'
 const grid=add(root,'div','','pgRoll')
 const footer=add(root,'div','','pgInfo')
 const noteInfo=add(footer,'span')
 let ns,sample,bars=[],selected=new Set(),focus
 const audition=()=>play(ns,sample.opts)
 const setChoice=(list)=>{
  selected=new Set(list)
  for(const [b,n] of bars)b.setAttribute('aria-pressed',String(selected.has(n)))
  noteInfo.textContent=list.length?'选中 '+list.map(n=>note(n.pitch)).join('、'):'点一下音符，再拖选相邻音符'
 }
 const transpose=amount=>{
  if(!selected.size)return report('请先选音符')
  if(twoHands&&amount===12&&([...selected].some(n=>n.pitch===48)||selected.size!==2))return report('保留最低的 C3，只选右手两条。')
  if([...selected].some(n=>n.pitch+amount>79||n.pitch+amount<48))return report('已到示范音区边缘')
  stop()
  for(const n of selected){n.pitch+=amount;delete n.spelling}
  paint();audition()
 }
 function paint(){
  grid.replaceChildren();bars=[]
  const levels=twoHands?[79,76,67,64,48]:[...new Set([...ns.map(n=>n.pitch),60,62,64,65,67])].sort((a,b)=>b-a)
  const ruler=add(grid,'div','','pgRollLine');add(ruler,'b','拍')
  const scale=add(ruler,'div','','pgScale')
  for(let x=0;x<sample.opts.endBeat;x++)add(scale,'small',String(x+1))
  grid.style.setProperty('--len',sample.opts.endBeat)
  pianoGroup(grid)
  for(const pitch of levels){
   const line=add(grid,'div','','pgRollLine')
   const key=btn(line,note(pitch),()=>play([{pitch,track:'melody',instrument:'piano',start:0,dur:.6,vel:.6}],{...sample.opts,endBeat:.6}),'pgPitch')
   pianoKey(key,pitch)
   const bed=add(line,'div','','pgBed')
   bed.style.setProperty('--span',sample.opts.endBeat)
   for(const n of ns.filter(n=>n.pitch===pitch)){
    const b=btn(bed,twoHands?(pitch<60?'左手 · ':'右手 · ')+pitch:note(pitch),e=>{
     if(e.detail)return
     setChoice(e.ctrlKey?[...selected,n]:[n])
    },'pgClip')
    b.dataset.rollPitch=pitch
    b.style.left=n.start*100/sample.opts.endBeat+'%';b.style.width=n.dur*100/sample.opts.endBeat+'%'
    b.onpointerdown=e=>{
     if(e.button!==0)return
     const first=levels.indexOf(pitch)
     const group=e.ctrlKey||e.shiftKey?[...selected]:[]
     setChoice([...group,n]);b.setPointerCapture(e.pointerId)
     b.onpointermove=m=>{
      if(!b.hasPointerCapture(m.pointerId))return
      const target=document.elementFromPoint(m.clientX,m.clientY)?.closest('.pgRollLine')
      if(!target||!grid.contains(target))return
      const last=[...grid.children].indexOf(target)-1
      if(last<0)return
      if(!twoHands&&e.clientX>bed.getBoundingClientRect().right-12){n.dur=sample.opts.endBeat-n.start;noteInfo.textContent='延长至末拍';return}
      if(twoHands)setChoice([...group,...ns.filter(v=>{const index=levels.indexOf(v.pitch);return index>=Math.min(first,last)&&index<=Math.max(first,last)})])
      else if(levels[last]!==n.pitch){n.pitch=levels[last];delete n.spelling;noteInfo.textContent='移到 '+note(n.pitch)}
     }
     b.onlostpointercapture=()=>{if(!twoHands)paint()}
    }
    bars.push([b,n])
   }
  }
  setChoice([...selected])
 }
 function load(s){
  sample=s;ns=structuredClone(s.notes)
  selected=new Set(twoHands?[]:[ns[2]||ns[0]])
  paint()
 }
 if(twoHands){
  btn(footer,'选上方两条',()=>setChoice(ns.filter(n=>n.pitch>48)))
  btn(footer,'升高 12 半音',()=>transpose(12))
 }else{
  btn(footer,'升半音',()=>transpose(1));btn(footer,'降半音',()=>transpose(-1))
  btn(footer,'延长一拍',()=>{for(const n of selected)n.dur=Math.min(sample.opts.endBeat-n.start,n.dur+1);paint();audition()})
 }
 btn(footer,'听修改',audition);btn(footer,'还原',()=>{stop();load(sample)})
 return {load,frame(t,on){for(const [b,n] of bars)b.classList.toggle('pgNow',on&&n.start<=t&&t<n.start+n.dur)}}
}
function noteBlocks({root,c,play,report,panel}){
 const grid=add(root,'div','','pgBlockEditor')
 const bar=add(root,'div','','pgInfo')
 let s,notes,chosen=2,blocks=[]
 function change(i,p){
  chosen=i;notes[i].pitch=p;delete notes[i].spelling
  paint();play([{...notes[i],start:0}],{...s.opts,endBeat:notes[i].dur},notes[i].start)
  report('第 '+(i+1)+' 声 · '+note(p))
 }
 function paint(){
  blocks=[];grid.replaceChildren()
  for(const p of [67,65,64,62,60]){
   const r=add(grid,'div','','pgBlockRow');add(r,'strong',note(p).slice(0,-1))
   for(const [i,n] of notes.entries()){
    const cell=btn(r,n.pitch===p?note(p).slice(0,-1):'',()=>change(i,p))
    cell.setAttribute('aria-label','第 '+(i+1)+' 声 '+note(p))
    if(n.pitch===p){cell.classList.add('pgOn');blocks.push([cell,n]);if(i===chosen)cell.classList.add('pgTarget')}
   }
  }
 }
 function load(sample){s=sample;notes=structuredClone(s.notes);chosen=c.code==='B6'?3:2;paint()}
 add(bar,'span',c.code==='B6'?'试着只改最后一列':'在同一列点另一格可以改音高')
 btn(bar,'听我的四声',()=>play(notes,s.opts));btn(bar,'还原',()=>load(s))
 return {load,frame(t,on){for(const [b,n] of blocks)b.classList.toggle('pgNow',on&&n.start<=t&&t<n.start+n.dur)}}
}
function rhythmBoard({root,c,panel,play,report}){
 const grid=add(root,'div','','pgRhythm')
 const controls=add(root,'div','','pgInfo')
 const pads=[]
 const names={36:'底鼓',38:'军鼓',42:'踩镲',48:'高通鼓',45:'低通鼓'}
 let s,ns,count,sub
 function draw(){
  pads.length=0;grid.replaceChildren()
  const pitches=[...new Set([36,38,...s.notes.map(n=>n.pitch)])]
  grid.style.setProperty('--count',count)
  add(grid,'small','拍')
  for(let i=0;i<count;i++)add(grid,'small',i%sub===0?String(1+(i/sub)%4):'和')
  for(const p of pitches){
   btn(grid,names[p],()=>play(ns.filter(n=>n.pitch===p),s.opts))
   for(let i=0;i<count;i++){
    const at=i/sub
    const hit=ns.find(n=>n.pitch===p&&n.start===at)
    const b=btn(grid,hit?(hit.vel>.82?'●':'•'):'',()=>{
     if(hit)ns.splice(ns.indexOf(hit),1)
     else ns.push({pitch:p,start:at,dur:1/sub,vel:.74,track:'drum',instrument:'drum'})
     draw();report(names[p]+' · 第 '+(i+1)+' 格'+(hit?'留空':'加入'))
    })
    b.setAttribute('aria-pressed',String(!!hit))
    b.setAttribute('aria-label',names[p]+'第 '+(i+1)+' 格')
    pads.push([b,i])
   }
  }
 }
 function load(sample){
  s=sample;ns=structuredClone(s.notes);sub=s.opts.endBeat>4?1:2;count=s.opts.endBeat*sub;draw()
 }
 add(controls,'span','点格子添加或移除，点鼓名单听。')
 btn(controls,'听修改',()=>play([...ns].sort((a,b)=>a.start-b.start),s.opts))
 btn(controls,'清空',()=>{ns=[];draw()});btn(controls,'还原',()=>load(s))
 return {load,frame(t,on){for(const [b,i] of pads)b.classList.toggle('pgNow',on&&Math.floor(t*sub)===i)}}
}

// 使用谱面里每一声的真实起止时间；画面标记和音乐片段的时间范围分别显示。
function director(host,{c,page,panel,report,play},source){
 const code=c.code,span=source.opts.endBeat,bpm=source.opts.bpm
 const seconds=60*span/bpm,transfer=page.kind==='transfer',recall=page.kind==='recall'
 const line=add(host,'div','','pgCue')
 const label=add(line,'strong','')
 const actions=add(line,'div','','pgInfo')
 const board=add(host,'div','','pgBoard')
 if(!recall&&(code==='WB01'||code==='WB06')){
  const scene=add(host,'div','','doorStory')
  host.insertBefore(scene,board)
  for(const [index,title] of ['握住门把','门打开','门停住'].entries()){
   const frame=add(scene,'div','','doorFrame')
   const x=[37,22,11][index]
   frame.innerHTML='<svg viewBox="0 0 50 46" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M7 42V3H38V42M2 42H45"/><path d="M8 4L'+x+' '+(4+index*3)+'V'+(41-index*3)+'L8 41Z" fill="currentColor" opacity=".5"/><circle cx="'+(x-3)+'" cy="24" r="2" fill="#e99438"/></svg>'
   add(frame,'span',title)
  }
 }
 const frames=[...host.querySelectorAll('.doorFrame')]
 const swing=frames[1]
 if(swing){
  swing.querySelector('span').textContent='正在开门'
  frames[2].querySelector('span').textContent='开到位'
 }
 const leaf=swing?.querySelector('path:nth-child(2)'),handle=swing?.querySelector('circle')
 const swingAt=amount=>{
  if(!leaf)return
  const x=37-26*amount,inset=6*amount
  leaf.setAttribute('d','M8 4L'+x+' '+(4+inset)+'V'+(41-inset)+'L8 41Z')
  handle.setAttribute('cx',x-3)
 }
 let lagBar,lagStart,lagEnd
 const scale=add(board,'div','','pgFilm')
 const pos=add(board,'i','','pgNeedle')
 const stamp=add(line,'output','0.00 秒')
 let range=seconds,markers=[]
 const eventStarts=[...new Set(source.notes.map(n=>n.start))]
 const cueAt=2*60/bpm // 开门对应第三拍，秒数随谱例速度变化。
 if(swing){
  const film=swing.parentElement
  film.style.gridTemplateColumns=[cueAt-.25,.25,range-cueAt].map(v=>'minmax(0,'+Math.max(.001,v)+'fr)').join(' ')
  board.style.backgroundSize=100*(30/bpm)/range+'% 100%'
  board.style.setProperty('--cue',100*cueAt/range+'%')
  board.classList.add('filmScale')
  for(const [i,node] of frames.entries())node.title=digit([0,cueAt-.25,cueAt][i])+' 秒 · '+node.textContent
 }
 const mark=(t,word)=>{markers.push([t,word]);return t}
 const formula=['P9','WB02','S32','R42','S31'].includes(code)
 const rangeMode=['P9','S32'].includes(code)&&!transfer&&!recall
 if(recall&&['WB01','P9','WB02'].includes(code)){
  label.textContent=code==='WB01'?'四拍一组 · 听开门的高音':'数完整小节'
  mark(0,'起点');mark(code==='WB01'?16*60/bpm:seconds,code==='WB01'?'开门':'终点')
 }else if(rangeMode){
  range=20;label.textContent='委托时间线 · 20 秒'
  mark(0,'开场');mark(12,'开门');mark(20,'切黑')
 }else if(code==='WB01'||code==='WB06'){
  label.textContent=code==='WB01'?'动作标记 · 开门':'第三拍的动作'
  const actual=60*(source.notes.at(-1)?.start||0)/bpm
  mark(0,'准备');mark(cueAt,'落点')
  if(Math.abs(actual-cueAt)>.01){
   mark(actual,'起音')
   const gap=add(board,'span','','cueGap')
   lagBar=gap;lagStart=Math.min(actual,cueAt);lagEnd=Math.max(actual,cueAt)
   gap.style.left=100*Math.min(actual,cueAt)/range+'%'
   gap.style.width=100*Math.abs(actual-cueAt)/range+'%'
   label.textContent='声音比动作'+(actual>cueAt?'晚 ':'早 ')+digit(Math.abs(actual-cueAt))+' 秒'
  }else label.textContent='声音与动作同时开始'
  mark(seconds,'结束')
 }else if(code==='WB08'){
  label.textContent='对白区 · 第二、三拍';mark(0,'主奏');mark(60/bpm,'对白');mark(180/bpm,'主奏')
 }else if(code==='WB09'){
  label.textContent='画面结束前检查余音'
  mark(0,'起点');const tail=Math.max(...source.notes.map(n=>n.start+n.dur))*60/bpm
  if(tail<seconds-.01)mark(tail,'松键')
  mark(seconds,'切黑')
 }else if(code==='R42'){
  range=12;label.textContent='第一拍到第十七拍';mark(0,'第 1 拍');mark(6,'第 9 拍');mark(12,'第 17 拍')
 }else if(code==='WA01'){
  const hit=source.notes.find(n=>n.track==='drum'&&n.pitch===36)
  const from=hit?.start??0
  label.textContent='循环左边界 · 底鼓起点'
  if(from>0)mark(0,'弱起区')
  mark(from*60/bpm,'第一拍');mark(seconds,'末端')
  btn(actions,'从底鼓听',()=>play(source.notes.filter(n=>n.start>=from).map(n=>({...n,start:n.start-from})),{...source.opts,endBeat:span-from},from))
 }else if(code==='WB02'){
  range=transfer?seconds:8
  label.textContent='用时长反推拍速';mark(0,'开始');mark(range,'转折')
 }else{
  label.textContent=({WB03:'角色动作',WB04:'同一角色的低音',WB05:'追逐段',WB07:'对齐起音',R45:'引用位置',R46:'段落出口',R47:'短、短、长',P11:'方向样带',WA02:'首尾对齐',S31:'首尾测速',P10:'选段标记'})[code]||'试听时间线'
  mark(0,'起点');mark(seconds,'结束')
  if(code==='WB07'&&eventStarts.length>1)mark(eventStarts[1]*60/bpm,'第二声')
 }
 if(formula){
  if(code==='R42'){
   const field=add(actions,'input');field.type='number';field.min=1;field.max=120;field.value=12;field.setAttribute('aria-label','测得的秒数')
   const out=add(actions,'span','秒 · 80 BPM')
   field.oninput=()=>out.textContent=+field.value>0?'秒 · '+digit(16*60/+field.value)+' BPM':'请输入秒数'
  }else{
   const out=add(actions,'span')
   const calc=v=>out.textContent=v+' BPM · '+digit(range*v/60)+' 拍 · '+digit(range*v/240)+' 小节'
   calc(bpm)
   for(const tempo of (code==='S31'?[84,90]:[80,90,120]))btn(actions,String(tempo),()=>calc(tempo))
  }
 }else if(['WB01','WB06','WB07','WB08','WB09'].includes(code)){
  const record=btn(actions,'只看画面',()=>{
   stop()
   play([],{...source.opts,visualOnly:true,metronome:false,countIn:0,endBeat:span,tailSeconds:0})
  })
  record.title='只走时间线，不演奏音符'
 }
 markers.sort((a,b)=>a[0]-b[0])
 let prior=-Infinity
 for(const [time,title] of markers){
  const b=btn(scale,title+' · '+digit(time)+'s',()=>{
   const beat=time*bpm/60
   if(beat>=span-epsilon){report('画面标记 · '+digit(time)+' 秒');pos.style.left=100*time/range+'%';return}
   const rest=source.notes.filter(n=>n.start+n.dur>beat+epsilon).map(n=>({...n,start:Math.max(0,n.start-beat),dur:n.dur-Math.max(0,beat-n.start)}))
   play(rest,{...source.opts,endBeat:span-beat,visualOnly:!rest.length},beat)
  })
  if((time-prior)/range<.22){b.classList.add('cueNear');board.classList.add('cueCrowded')}else prior=time
  b.style.left=100*time/range+'%'
  b.style.transform='translateX(-'+(100*time/range)+'%)'
 }
 if(rangeMode||Math.abs(range-seconds)>.001)stamp.textContent='短例 '+digit(seconds)+' 秒'
 return (at,on)=>{
  if(!on){
   pos.style.left='0%'
   pos.hidden=true
   swingAt(.5)
   lagBar?.style.removeProperty('--gap')
   stamp.textContent=rangeMode||Math.abs(range-seconds)>.001?'短例 '+digit(seconds)+' 秒':'0.00 秒'
   for(const b of host.querySelectorAll('.doorActive,.pgCurrent'))b.classList.remove('doorActive','pgCurrent')
   return
  }
  const t=Math.max(0,at)*60/bpm
  const reduced=quietMotion(panel)
  pos.hidden=reduced
  if(!reduced)pos.style.left=Math.min(100,100*t/range)+'%'
  if(lagBar)lagBar.style.setProperty('--gap',reduced?'1':fraction(t,lagStart,lagEnd).toFixed(3))
  if(leaf){
   const u=fraction(t,cueAt-.25,cueAt)
   swingAt(reduced?.5:u*u*(3-2*u))
  }
  frames.forEach((b,i)=>b.classList.toggle('doorActive',i===(t<cueAt-.25?0:t<cueAt?1:2)))
  stamp.textContent=t.toFixed(2)+' 秒'
  for(const [i,b] of [...scale.children].entries())b.classList.toggle('pgCurrent',t>=markers[i][0]&&t<(markers[i+1]?.[0]??Infinity))
 }
}
function titlePanel(host,c,s,page){
 const {code}=c
 const rhythm=['T44','T46','T43','L18','L16','L17','T47','T48','WC02','WC05','WC07','R49','L48']
 if(!rhythm.includes(code))return
 const bar=add(host,'div','','pgForm')
 const half=s.notes.length/2
 const repeated=Number.isInteger(half)&&s.notes.slice(0,half).every((n,i)=>n.pitch===s.notes[i+half].pitch&&n.dur===s.notes[i+half].dur)
 const sections={
  T44:s.opts.endBeat===9?['A','B','A']:['A','B'],
  T46:page.kind==='transfer'||s.notes[2]?.pitch===60?['A','A','B','A']:['A','B','A','B'],
  T43:['A',repeated?'A':'A′'],L18:['第 1 句','第 2 句','第 3 句','第 4 句'],L16:['动机',repeated?'原样重复':'改变末音'],L17:['问句',repeated?'重复问句':'答句'],
  T47:['原句','变形'],WC02:['上句','下句'],WC05:['前奏','副歌'],R49:['第一、二拍','第三、四拍'],WC07:['过渡','副歌入口'],L48:['原动机','副歌']
 }
 const labels=sections[code]||['前半','后半']
 if((code==='L18'&&s.opts.endBeat<32)||(['T43','T47','WC05','WC02','L48'].includes(code)&&s.opts.endBeat<=4))return
 const ends=code==='WC07'?[0,Math.min(4,s.opts.endBeat-1),s.opts.endBeat]:Array.from({length:labels.length+1},(_,i)=>i*s.opts.endBeat/labels.length)
 return {bar,labels,ends}
}

function dictation({root,c,panel,play,report,page}){
 const counting=c.code==='R10'
 const slots=counting?4:c.code==='S11'&&page.kind!=='transfer'?8:c.code==='T18'&&page.kind==='transfer'?3:4
 const grid=add(root,'div','','pgEar')
 grid.style.setProperty('--slots',slots)
 let selected=0,sample,entries=[]
 const direction=!counting&&c.code==='B7'?add(root,'div','','earContour'):null
 const answers=add(root,'div','','pgAnswers')
 const controls=add(root,'div','','pgInfo')
 const prompt=add(controls,'span',counting?'每个格子代表一拍。点一下记一个起音。':'先听，试着弹回听到的声音。')
 const names=['C','D','E','F','G','A','B'],pitches=[60,62,64,65,67,69,71]
 const boxes=Array.from({length:slots},(_,i)=>btn(grid,'',()=>{
  selected=i
  if(counting){entries[i]=(entries[i]+1)%5;check()}
  update()
 }))
 function update(){
  if(direction)for(const [i,b] of [...direction.children].entries()){
   const step=pitches.indexOf(entries[i])
   b.setAttribute('aria-valuenow',Math.max(1,step+1))
   b.classList.toggle('dotPlaced',step>=0);b.style.setProperty('--pos',step<0?3:step)
  }
  boxes.forEach((b,i)=>{
   const value=entries[i]
   b.textContent=counting?('●'.repeat(value)||'空'):value===-1?'延':value?note(value).slice(0,-1):'—'
   b.setAttribute('aria-pressed',String(i===selected))
   b.setAttribute('aria-label','第 '+(i+1)+(counting?' 拍':' 格')+' · '+b.textContent)
  })
 }
 const check=()=>{
  if(panel.coverScore){answers.replaceChildren();return}
  const expected=counting?Array.from({length:4},(_,i)=>sample.notes.filter(n=>Math.floor(n.start)===i).length||'空'):Array.from({length:slots},(_,i)=>{
   const n=sample.notes.find(x=>x.start<=i&&x.start+x.dur>i)
   return !n?'空':n.start===i?noteNameOnly(n.pitch):'延'
  })
  answers.replaceChildren()
  const line=add(answers,'div','','answerTrack')
  line.style.setProperty('--slots',slots)
  let first=-1
  for(let i=0;i<slots;i++){
   const goal=expected[i]??'延',given=counting?(entries[i]||'空'):entries[i]===-1?'延':entries[i]?noteNameOnly(entries[i]):'空'
   const b=add(line,'b',String(goal));if(first<0&&given!==goal){first=i;b.className='firstDiff'}
  }
  if(first!==-1){
   const near=first
   const action=btn(answers,'第 '+(near+1)+' 格不同 · 回听附近',()=>{
    const from=Math.max(0,near-1),end=Math.min(sample.opts.endBeat,from+2)
    play(sample.notes.filter(n=>n.start>=from&&n.start<end).map(n=>({...n,start:n.start-from,dur:Math.min(n.dur,end-n.start)})),{...sample.opts,endBeat:end-from})
   })
  }else add(answers,'span','已对齐，留意音长。')
  root.classList.remove('earMasked')
  const mask=controls.querySelector('[aria-expanded]')
  if(mask){mask.textContent='隐藏音名';mask.setAttribute('aria-expanded','true')}
 }
 const noteNameOnly=p=>note(p).slice(0,-1)
 if(direction){
  direction.style.setProperty('--slots',slots)
  boxes.forEach((_,i)=>{
   const dot=add(direction,'div','','earDot')
   dot.setAttribute('role','slider');dot.tabIndex=0
   dot.setAttribute('aria-label','第 '+(i+1)+' 声的相对高度');dot.setAttribute('aria-orientation','vertical')
   dot.setAttribute('aria-valuemin','1');dot.setAttribute('aria-valuemax','7')
   function place(k){
    selected=i;entries[i]=pitches[Math.min(6,Math.max(0,k))];update();check()
    if(!panel.coverScore)report('已修改第 '+(i+1)+' 声')
   }
   const drag=e=>{const rect=dot.getBoundingClientRect();place(Math.floor(7*(1-(e.clientY-rect.top)/rect.height)))}
   dot.onpointerdown=e=>{if(e.isPrimary&&e.button===0){dot.setPointerCapture(e.pointerId);drag(e)}}
   dot.onpointermove=e=>{if(dot.hasPointerCapture(e.pointerId))drag(e)}
   dot.onkeydown=e=>{if(['ArrowUp','ArrowDown'].includes(e.key)){e.stopPropagation();e.preventDefault();place((entries[i]?pitches.indexOf(entries[i]):3)+(e.key==='ArrowUp'?1:-1))}}
  })
  prompt.textContent='先听，再上下拖圆点记高低，也可以直接弹键。'
 }
 const cover=panel.q('[data-cover]')
 cover?.addEventListener('click',check)
 if(!counting){
  const labels=btn(controls,'隐藏音名',()=>{
   const on=root.classList.toggle('earMasked')
   labels.textContent=on?'显示音名':'隐藏音名'
   labels.setAttribute('aria-expanded',String(!on))
  })
  if(page.kind==='follow')labels.click()
  const keyboard=add(root,'div','','pianoCase')
  const bed=add(keyboard,'div','','keyBed')
  for(let pitch=60;pitch<72;pitch++){
   const b=btn(bed,'',()=>{
    stop()
    panel.engine.setVolume(+document.getElementById('vol').value)
    panel.engine.playOne(pitch,{instrument:'piano',dur:.5}).catch(()=>report('检查音频输出'))
    entries[selected]=pitch;selected=(selected+1)%slots;update();check()
   })
   if(!black(pitch))add(b,'span',names[pitches.indexOf(pitch)],'keyName')
   pianoKey(b,pitch);b.dataset.pitch=pitch;b.setAttribute('aria-label',note(pitch))
  }
  pianoGroup(bed);layout(bed,60,71)
 }
 if(c.code==='S11')btn(controls,'延续上一拍',()=>{
  if(selected===0||!entries[selected-1]){report('请先用琴键记下前一拍，再选择后一格延续。');return}
  entries[selected]=-1;selected=(selected+1)%slots;update();check()
 })
 btn(controls,'听我的记录',()=>{
  const events=[]
  entries.forEach((v,i)=>{
   if(!v)return
   if(v===-1){
    const last=events.at(-1)
    if(last&&last.start+last.dur===i)last.dur++
    return
   }
   if(counting){for(let j=0;j<v;j++)events.push({pitch:60,start:i+j/v,dur:.8/v,vel:.58,track:'melody',instrument:'piano'})}
   else events.push({pitch:v,start:i,dur:1,vel:.62,track:'melody',instrument:'piano'})
  })
  if(!events.length)return report('先记下一声再回放。')
  play(events,{...sample.opts,endBeat:slots})
 })
 btn(controls,'清空',reset)
 function reset(){selected=0;entries=Array(slots).fill(0);update();check()}
 return {load(s){sample=s;reset();check()},frame(t,on){boxes.forEach((b,i)=>b.classList.toggle('pgNow',on&&Math.floor(t)===i))},dispose(){cover?.removeEventListener('click',check)}}
}

