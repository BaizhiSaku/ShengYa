// 只读课堂播放器的音符和时钟。答题器不接入此视图。
const node=(tag,cls,text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
const meter={
 T10:[[2,2,2],[3,3]],R9:[[2,2,2],[3,3]],T3:[[2,2,2],[3,3]],R35:[[2,3],[3,2]],
 T38:[[3,3],[2,2,2]],L8:[[4,4],[4,4]]
}
const describe={
 T10:'两版的八分音符一样长。A 每两个一组，B 每三个一组。点“逐步”检查每个起音。',
 R9:'每一框是一小节。金色标记是重音，跟着重音点手掌。',
 T3:'左右脚依次走，观察每组的第一步落在哪只脚。',R35:'五下总长度相同，留意第二组从哪里开始。',L8:'每小节有四拍。分组线表示小节边界，重音听实际力度。',
 T17:'1 = C。数字上方的点表示高八度，右边的横线多延长一拍。',R11:'1 = C。数字下方一条线表示半拍，0 表示休止。',
 T8:'每小格是半拍。先数长音占了几格，再看短音从哪里开始。',T9:'竖线是小节线。跨线的同音延音线表示只起音一次。',R12:'弧线连接不同音时仍要换音。同音延音线把时值相加，第二拍不用重新按键。',
 R13:'p 表示弱，f 表示强。＜ 表示渐强（cresc.），＞ 表示渐弱（dim.）。',R14:'跟着亮起的数字读两遍。第二遍先回到开头，再选对应的结尾。',
 T23:'先看 C、G、D 大调的调号，再对照下方两版最后两声。',T34:'同一个级数在不同调里对应的和弦不同。下方实作可以切调试听。',
 L22:'对照最低音。根音是给和弦命名的音，不一定在最低处。',T31:'斜线后面写低音。先听和弦，再看最低的一行。',T32:'用两个相邻音的半音数比较减三和弦与增三和弦。',T33:'看最上方的七音。B 和 B♭ 只差一个半音。',
 T36:'低声部保持 C、E、G。看上方的 D 接下来往哪里走。',R5:'同一串唱名可以有不同的起点。这里按首调比较，字母表示实际按键。',
 X4:'字与音头对齐，突出显示的是重读位置。示范用元音录音代替人声。',T44:'每三个音表示一段的缩影。观察末尾是否回到开头。',T46:'每两个音表示一个短句，字母相同表示短句相同。',
 R41:'四个音是按键力度示意。真正的轨道音量线可在练习中调整。',L44:'横向标记显示声像，左右位置不表示音高。',V10:'B 是重复起音的反例。展开实作，用同一个长音听末拍的两次起伏。'
}
const examples={
 T20:['以 C 为宫 · 五声音阶','对照 · 含 F 的五个音',['宫 C','商 D','角 E','徵 G','羽 A'],['C','D','E','F','G']],
 R28:['记谱音','降 B 单簧管 · 实音',['C4'],['B♭3']],
 X2:['元音不换','同一元音跨音高',['啊　—　—　—'],['啊','延续','延续','延续']],
 P2:['同一份 MIDI · 钢琴','同一份 MIDI · 电钢琴',['按键指令','→ 音源','→ 声音']],
 V02:['80 BPM · 预留 3 秒','60 BPM · 预留 4 秒',['0 s','0.75 s','1.5 s','2.25 s'],['0 s','1 s','2 s','3 s']],
 V03:['轨道编辑区','音符编辑区',['歌声轨上的一个片段'],['片段内的 C 音 · 两拍']],
 V04:['字位示意 · 不含真实发音','字位示意 · 不含真实发音',['风','吹','过','来']],
 V05:['日语字位 · 不含真实发音','中文字位 · 不含真实发音',['そ','ら','い','ろ'],['风','吹','过','来']],
 V06:['每音一个起点','续唱元音 · 字位示意',['そ','ら','い','ろ'],['ら','あ']],
 V07:['短音与空隙','音符连续 · 非真实辅音',['短音','休止','Re','Mi','Do'],['Do','Re','Mi','Do']],
 V08:['四音等力度','第三声加重',['Do','Re','Mi','Do']],
 V09:['平直的音符','末拍拆音模拟 · 不是连续弯音',['Do','Re','Mi','Do'],['Do','Re','Mi','Si','Do']],
 V11:['传统轨与 AI 轨需看编辑器','音色不能鉴别声库版本',['传统歌声','共同参数','AI 歌声']],
 V12:['主线','上方三度和声',['C','D','E','C'],['C + E','D + F','E + G','C + E']],
 V13:['全句和声','句尾和声',['C + E','D + F','E + G','C + E'],['C','D','E + G','C + E']],
 V14:['导出歌声','回到伴奏工程',['歌声轨','→ WAV','→ Cubase']],
 L36:['第 1 拍开始','整体晚一拍',['Do','Re','Mi','Do','空'],['空','Do','Re','Mi','Do']],
 P1:['用 60 BPM 听四拍','用 120 BPM 听四拍',['采样率 · Hz','位深 · bit','拍速 · BPM']],
 L28:['拍点相同 · 起音力度','拍点相同 · 起音力度',['均','均','均','均'],['均','均','重','均']],
 L43:['主线与伴奏','主线与伴奏',['和弦电平较高'],['和弦电平较低']],
 L46:['干声','混响尾音',['原声'],['原声 ＋ 混响']]
}
const grids={
 B4:[1,1,'四拍 · 听按下与保持'],L2:[1,1,'比较第二拍是否重新起音'],T7:[1,1,'以四分音符为一拍'],
 L6:[1,1,'四拍一小节 · 看中间的小节线'],R6:[1,1,'留空也要继续数拍'],L9:[2,2,'一拍两格 · 数“一、和”'],
 R7:[4,4,'一拍四格 · 看第一拍响几下'],R8:[4,4,'每格四分之一拍'],L10:[1,1,'整拍休止时不按键'],
 L13:[1,1,'横条与节拍格对应'],T8:[2,2,'一格半拍 · 附点四分音符占三格'],
 T11:[2,3,'第一拍均分 · 第二拍保持'],T12:[2,2,'从前一小节的末拍开始，竖线后是重拍'],
 L11:[2,2,'每格半拍 · 数第三拍有没有新的起音'],T42:[2,2,'前半拍和后半拍'],
 R19:[1,1,'和弦一起按下，数起音次数'],I2:[1,1,'留空处可以让另一声部进入']
}
const fixed={
 
 R12:[['C','D','E　—'],['C　⌒　C','E　—']],
 R13:[['f','渐弱','dim.','p'],['p','渐强','cresc.','f']],
 R14:[['1','2','3','1','2','3'],['1','2','3','1','2','1']],
 T23:[['C 大调 · 无升降号','G 大调 · F♯','D 大调 · F♯、C♯']],
 T34:[['I · C','IV · F','V · G','I · C'],['I · G','IV · C','V · D','I · G']],
 L22:[['C · 原位','低音 C','根音 C'],['C/E · 第一转位','低音 E','根音 C']],
 T31:[['C · C E G','Cm · C E♭ G'],['C · C E G','C/E · E G C']],
 T32:[['Cdim','C → E♭　3 半音','E♭ → G♭　3 半音'],['Caug','C → E　4 半音','E → G♯　4 半音']],
 T33:[['Cmaj7','C　E　G　B'],['C7','C　E　G　B♭']],
 T36:[['C','D · 经过音','E'],['C','D · 邻音','C']],
 R5:[['C · Do','D · Re','E · Mi'],['D · Do','E · Re','F♯ · Mi']],
 X4:[['我','今','天','来']],T44:[['a','b'],['a','b','a']],T46:[['a','a','b','a'],['a','b','a','b']],
 R41:[['原力度','原力度','原力度','原力度'],['原力度','减轻','减轻','恢复']],
 L44:[['左','● 中央','右'],['● 偏左','中央','右']],
 V10:[['一次起音 · 持续三拍'],['反例 · 先保持两拍，末拍反复重新起音']]
}
export function mountLens(panel,graphic,c,note){
 const id=c.code
 if(!meter[id]&&!describe[id]&&!examples[id]&&!grids[id])return
 const lens=node('div','courseLens')
 lens.dataset.topic=id
 const replace=!!meter[id]||['T17','R11','T9'].includes(id)
 graphic.append(lens)
 graphic.classList.add(replace?'lensOnly':'withLens')
 const svg=panel.q('svg')
 if(replace)svg.style.display='none'
 // SVG 按比例适配宽高。拍格共用卷帘的 55…464 坐标区间，不能按整张卡片均分。
 const align=()=>{
  if(!grids[id]||!svg.getBoundingClientRect().width)return
  const m=svg.getScreenCTM(),b=lens.getBoundingClientRect()
  if(!m||!b.width)return
  const ratio=lens.offsetWidth/b.width
  lens.style.setProperty('--start',((m.e+55*m.a-b.left)*ratio)+'px')
  lens.style.setProperty('--span',(409*m.a*ratio)+'px')
 }
 const resize=new ResizeObserver(align)
 if(grids[id]){lens.classList.add('gridLens');resize.observe(svg);resize.observe(graphic)}
 const clock=panel.q('.figBox .animTop small')
 let version=-1,cells=[],previous=-1
 function render(v){
  version=v;previous=-1;cells=[];lens.replaceChildren()
  const {notes,opts}=panel.pair[v]
  const title=node('div','lensTitle'),strip=node('div','lensStrip')
  lens.append(title,strip)
  const cell=(host,word,time,end,extra='')=>{
   const el=node('span','lensCell '+extra,word);host.append(el)
   if(time!=null)cells.push([el,time,end])
   return el
  }
  if(meter[id]){
   const grouping=meter[id][v]
   const eighth=id==='T10',size=eighth ? .5 : 1
   const count=grouping.reduce((a,b)=>a+b,0)
   const label=eighth?(v?'6/8　两大拍 · 每拍三等分':'3/4　三拍 · 每拍二等分'):id==='R35'?'五拍子 · '+grouping.join(' + '):'每 '+grouping[0]+' 拍一组'
   title.textContent=label
   clock.textContent=eighth?'八分音符等长':'按组跟拍'
   let n=0
   for(const g of grouping){
    const block=node('div','pulseGroup');block.style.flex=g;strip.append(block)
    for(let k=0;k<g;k++,n++){
     const hit=notes.find(x=>Math.abs(x.start-n*size)<.0001)
     const el=cell(block,id==='T3'?(n%2?'右':'左'):String(n+1),n*size,(n+1)*size,(id==='T38'?k===0:hit?.vel>.8)?'accent':'')
     el.append(node('small','',id==='T38'?(k===0?'低音':'和弦'):hit?.vel>.8?'重':hit?.vel<.45?'轻':'均'))
    }
   }
   lens.append(node('div','lensLegend',eighth?'六个八分音符　·　边听边数每组的开头':count+' 下　·　按亮起的位置跟拍'))
  }else if(grids[id]){
   const spec=grids[id],div=spec[v],n=Math.round(opts.endBeat*div)
   title.textContent=id==='T8'?(v?'一拍半 ＋ 半拍 ＋ 两拍':'一拍 ＋ 一拍 ＋ 两拍'):id==='T7'?(v?'四个四分音符':'一个全音符 · 四拍'):id==='T11'?(v?'第一拍 · 八分音符三连音':'第一拍 · 两个八分音符'):spec[2]
   for(let i=0;i<n;i++){
    const t=i/div
    const start=notes.some(x=>Math.abs(x.start-t)<.00001)
    const sound=notes.some(x=>x.start<=t+.00001&&x.start+x.dur>t+.00001)
    const edge=id==='T12'?i===2:i===4*div
    const b=cell(strip,start?'按':sound?'延':'空',t,t+1/div,(edge?'newMeasure ':'')+(start?'accent':''))
    const beat=id==='T12'?Math.floor(t):Math.floor(t)%4+1
    b.append(node('small','',i%div===0?String(beat||4):div===2?'和':'·'+(i%div+1)))
   }
   note.textContent='按 = 重新按键，延 = 保持上一声，空 = 不发声。'+(id==='T12'?'第一个 4 是前一小节的第四拍。':'')
  }else if(id==='T17'||id==='R11'){
   title.textContent='简谱　1 = C　　4/4'
   for(let i=0;i<4;i++){
    const group=node('div','pulseGroup');strip.append(group)
    const hits=notes.filter(n=>Math.floor(n.start)===i)
    if(!hits.length){
     const hold=notes.some(n=>n.start<i&&n.start+n.dur>i)
     cell(group,hold?'—':'0',i,i+1)
    }else for(const n of hits){
     const num={60:1,62:2,64:3,72:1}[n.pitch]
     cell(group,String(num),n.start,Math.min(i+1,n.start+n.dur),(n.pitch>=72?'highDot ':'')+(n.dur===.5?'under':''))
    }
   }
   lens.append(node('div','lensLegend',id==='T17'?'上点 · 高八度　　　横线 · 延长一拍':'下划线 · 半拍　　　0 · 休止一拍'))
  }else if(id==='T9'){
   title.textContent=v?'跨小节延音 · 只按一次 G':'小节线两侧各按一次 G'
   ;['C','D','E','G','G','E'].forEach((name,i)=>cell(strip,name,i,i+1,(i===4?'newMeasure ':'')+(v&&i===3?'tieStart':'')))
   lens.append(node('div','lensLegend','第 1 小节 · 四拍　｜　第 2 小节 · 前两拍'))
  }else{
   const ex=examples[id]
   const labels=ex?(ex[2+v]||ex[2]):(fixed[id][v]||fixed[id][0])
   title.textContent=ex?ex[v]:({R12:v?'延音线 · 同音相连':'连奏线 · 换音连贯',R14:v?'第一遍结尾 3　·　第二遍结尾 1':'相同结尾，反复两遍',T34:v?'G 大调':'C 大调',R5:v?'1 = D':'1 = C',R41:'按键力度示意',L44:'声像',T23:'五度圈的一段　C → G → D'})[id]||''
   if(!title.textContent)title.hidden=true
   labels.forEach((word,i)=>{
    const timed=!['V03','P1','P2','V11','V14','L22','T32','T33','T23','L44'].includes(id)
    const start=id==='V07'&&!v?[0,.5,1,2,3][i]:id==='V09'||id==='R12'?notes[i].start:opts.endBeat*i/labels.length
    const end=id==='V07'&&!v?[.5,1,2,3,4][i]:id==='V09'||id==='R12'?start+notes[i].dur:opts.endBeat*(i+1)/labels.length
    cell(strip,word,timed?start:null,end,(id==='X4'&&notes[i].vel>.8?'accent ':'')+(id==='R14'&&i===3?'newMeasure':''))
   })
  }
  if(!examples[id]&&!grids[id])note.textContent=describe[id]||'对照每组开头的重音，听不同的步伐。'
 }
 function frame(t,active){
  const v=+panel.alt
  if(v!==version)render(v)
  const idx=active?cells.findIndex(([,s,e])=>t>=s-1e-6&&t<e-1e-6):-1
  if(id==='T3'&&idx>=0){
   const foot=cells[idx][0]
   if(!panel.q('input').checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches)foot.style.setProperty('--lift',(-9*Math.sin(Math.PI*(t%1)))+'px')
   else foot.style.setProperty('--lift','0px')
  }
  if(idx===previous)return
  cells.forEach(([el],i)=>el.classList.toggle('sounding',i===idx));previous=idx
 }
 frame.lesson=id;panel.teachFrame=frame;frame(0,false)
 return ()=>{resize.disconnect();delete panel.teachFrame;graphic.classList.remove('lensOnly','withLens');lens.remove();svg.style.removeProperty('display')}
}

