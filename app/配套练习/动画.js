// 共享声学图解。以音频时钟为准，界面掉帧不会影响排好的声音。
class MusicDiagram extends HTMLElement{
 connectedCallback(){
 if(this.ready)return;this.ready=true
 this.innerHTML='<div class="animTop"><strong></strong><small>音画示范</small></div><svg viewBox="0 0 480 186" role="img"></svg><div class="lineInfo" aria-live="polite"></div><div class="playerBar"><button class="go" data-play>▶ 播放示范</button><button data-one>逐步</button><button data-re>重播</button><select aria-label="播放速度"><option value="1">原速</option><option value=".75">0.75 倍</option><option value=".5">半速</option></select></div><div class="animTop"><label><input type="checkbox"> 减少动态</label><button data-switch>换个例子</button></div>'
 const speed=this.querySelector('select'),motion=this.querySelector('input')
 this.q=s=>s==='select'?speed:s==='input'?motion:this.querySelector(s);this.q('input').checked=localStorage.getItem('sy6.lessonMotion')==='reduce'||matchMedia('(prefers-reduced-motion: reduce)').matches
 this.q('[data-play]').onclick=()=>this.run();this.q('[data-one]').onclick=()=>this.single()
 this.q('[data-re]').onclick=()=>{this.stop();this.run()}
 this.q('[data-switch]').onclick=()=>{this.alt=!this.alt;if(this.pair)this.usePair();else this.set(this.kind,this.alt)}
 this.q('select').onchange=()=>{let restart=this.running;this.stop();if(restart)this.run()}
 this.q('input').onchange=()=>this.draw(this.time||0)
 this.set(this.getAttribute('kind')||'pitch')
 this.quiet=()=>this.stop()
 document.addEventListener('musicstop',this.quiet)
 }
 disconnectedCallback(){document.removeEventListener('musicstop',this.quiet);this.stop();this.ready=false}
 set(kind,alt=false){
 this.stop(false);this.pair=null;this.alt=alt;this.kind=kind
 const n=(p,t,d=1,g=.65)=>({p,t,d,g})
 const seq=(p)=>p.map((x,i)=>n(x,i))
 const a=alt
 const presets={
 pitch:['频率与音高',[n(60,0),n(a?67:72,1)],a?'第二声比第一声高，波纹更密。':'高八度时，频率从约 262 Hz 变到 523 Hz。',a?'听高八度':'改听五度'],
 volume:['音高不变，改变轻重',[n(60,0,1,a?.8:.18),n(60,1,1,.45),n(60,2,1,a?.18:.8)],'三声音高相同。比较波纹的上下幅度，越宽的那声越响。',a?'由轻到响':'由响到轻'],
 time:['听听每一声持续多久',a?[n(60,0,2),n(60,2,2)]:[n(60,0),n(60,1),n(60,2,2)],a?'四拍只按两次，每次占两拍。':'一拍、一拍、两拍。数到四，最后一个音还在。',a?'换成三声':'换成两个长音'],
 findC:['在两个一组的黑键旁找 C',seq(a?[62,60]:[60]),a?'先听 D，再向左回到 C。':'找到金边标出的两个黑键，左边紧挨着的白键就是 C。',a?'只听 C':'从 D 回到 C'],
 threeKeys:['认一认 C、D、E',seq(a?[64,62,60]:[60,62,64]),a?'从右向左，依次是 Mi、Re、Do。':'从 C 开始，向右依次弹三个白键，听 Do、Re、Mi。',a?'向右弹':'向左弹'],
 countFour:['跟着数四拍',a?[n(60,0,2),n(60,2,2)]:seq([60,60,60,60]),a?'每个音持续两拍，手指仍然点四下。':'每拍弹一次，跟着点四下。',a?'听四个短音':'听两个长音'],
 roll:['把琴键画到时间轴上',seq(a?[60,62,64,62]:[60,62,64,60]),'左边认音高，上方数时间。只换最后一格，听结尾改变。',a?'末音换回 Do':'末音换成 Re'],
 chord:['从单音到三和弦',[...seq([60,a?63:64,67]),...[60,a?63:64,67].map(p=>n(p,3,2,.34))],a?'中间音降低半音，C、E♭、G，间隔 3 加 4。':'C、E、G 先后响，再同时响。间隔 4 加 3 个半音。',a?'换回大三和弦':'中间音降半音'],
 meter:['重音怎样分组',Array.from({length:a?6:8},(_,i)=>n(i%(a?3:2)?64:60,i,.38,i%(a?3:2)?.25:.83)),a?'强、弱、弱。重拍之间相隔三步。':'强、弱。每两步是一组。',a?'两拍一组':'三拍一组'],
 five:['五声与七声',seq(a?[60,62,64,65,67,69,71,72]:[60,62,64,67,69,72]),a?'七声示例多了 Fa 和 Si。':'这里用 C 作宫，走过宫、商、角、徵、羽，再回到高宫。',a?'换成五声':'加入 Fa、Si'],
 texture:['旋律之间的关系',[...seq([60,62,64,62,60]),...(a?[48,52,55].map(p=>n(p,0,5,.25)):[48,50,52,50].map((p,i)=>n(p,i+1,1,.48)))],a?'低处同时按住三个音，托住上面的旋律。':'低声部晚一拍模仿前面的走向。先跟上面，再跟下面。',a?'听模仿':'听和弦铺底'],
 swing:['拍内的长与短',Array.from({length:8},(_,i)=>n(i%2?67:60,Math.floor(i/2)+(i%2?(a?.5:2/3):0),i%2?(a?.5:1/3):(a?.5:2/3))),a?'每拍均分，两声一样长。':'每拍先长后短。这里用 2 比 1 演示，真实摇摆有多种比例。',a?'听长短交替':'听均分'],
 breath:['给声音留空',seq([64,67,69,67,64,67,69,67]).map((x,i)=>i===3&&a?{...x,d:.5}:x),a?'第 4 拍后半留白，下一句没有提前。':'两句之间没有留空。',a?'恢复连唱':'留出半拍'],
 layers:['逐层加入伴奏',[...seq([60,62,64,60]),...(!a?[n(48,0,2,.35),n(43,2,2,.35)]:[])],a?'只留下主旋律，音高和节奏都没有改变。':'一边听高处的短句，一边找底部的两次起音。',a?'加入低音':'静音低音']}
 const [title,events,line,label]=presets[kind]||presets.roll
 this.events=events;this.beats=Math.max(...events.map(e=>e.t+e.d),kind==='meter'?events.length:0)
 this.points=[...new Set(events.map(e=>e.t))].sort((a,b)=>a-b)
 this.q("small").textContent="音画示范";this.q('strong').textContent=title;this.q('.lineInfo').textContent=line;this.q('[data-switch]').textContent=label;this.q('svg').setAttribute('aria-label',title+'。'+line)
 this.draw(0)
 }
 setPair(engine,pair,labels,caption){
 this.pageLeave?.()
 this.stop(false);this.engine=engine;this.pair=pair;this.labels=labels;this.expl=caption;this.alt=false;this.usePair()
 }
 usePair(){
 this.stop(false);this.kind='custom'
 const {notes,opts}=this.pair[+this.alt]
 this.events=notes.map(n=>({p:n.pitch,t:n.start,d:n.dur,g:n.vel,track:n.track}))
 this.points=[...new Set(this.events.map(e=>e.t))].sort((a,b)=>a-b)
 this.beats=opts.endBeat
 this.q('strong').textContent=this.labels[+this.alt]
 this.simpleNames=!!this.noTerms||/^#T[2-6]$/.test(location.hash)&&!!this.closest('#lessonPage')||/^#[12]$/.test(location.hash)&&!!this.closest('#lesson')
 this.basicKeys=/^#[34]$/.test(location.hash)&&!!this.closest('#lesson')
 this.q('small').textContent=this.noSpeed||this.simpleNames||this.basicKeys||(/^#[56]$/.test(location.hash)&&this.closest('#lesson'))?'从左往右听':opts.bpm+' BPM'
 this.q('.lineInfo').textContent=this.expl
 this.q('[data-switch]').textContent='对照 · '+this.labels[+!this.alt]
 this.q('svg').setAttribute('aria-label',this.expl);this.eventLoad?.();this.keyVersion?.();this.draw(0)
 }
 async playPair(start,end){
 if(this.running&&this.ctrl){this.paused=true;this.running=false;this.q('[data-play]').textContent='▶ 继续';return this.ctrl.pause()}
 if(this.paused&&this.ctrl){this.paused=false;this.running=true;this.q('[data-play]').textContent='Ⅱ 暂停';return this.ctrl.resume()}
 const keep=this.index,pos=this.stepping;document.dispatchEvent(new Event('musicstop'));this.index=keep;this.stepping=pos
 const {notes,opts}=this.pair[+this.alt]
 this.running=true;this.q('[data-play]').textContent='Ⅱ 暂停'
 this.engine.setVolume(+document.querySelector('#vol').value)
 const token=this.token
 const slice=notes.filter(n=>n.start>=start-.000001&&n.start<end-.000001).map(n=>({...n,start:n.start-start,dur:Math.min(n.dur,end-n.start)}))
 try{const ctrl=await this.engine.play(slice,{...opts,endBeat:end-start,speed:+this.q('select').value},{
 onProgress:t=>{if(token!==this.token)return;if(t<0)return;this.time=Math.min(end,start+t);this.draw(this.time);if(this.stepping!=null)this.eventReadout?.(Math.min(this.time,this.stepping),true);else this.eventReadout?.(this.time)},
 onEnd:()=>{if(token!==this.token)return;this.running=false;this.paused=false;this.ctrl=null;this.time=end;this.q('[data-play]').textContent='▶ 播放示范';this.draw(end);if(this.sharedPitch){const x=this.stepping;if(x!=null){this.draw(x,true);this.eventReadout?.(x,true);this.stepping=null}else this.eventReadout?.(end)}}
 })
 if(token!==this.token){ctrl?.stop();return}
 if(this.running)this.ctrl=ctrl
 }catch{if(token!==this.token)return;this.stop();this.q('.lineInfo').textContent='请检查音频输出，或先按图中的位置学习。'}
 }
 draw(t,still=false){
 const es=this.events;if(!es)return
 const reduced=this.q('input').checked,active=this.running||this.paused||still
 const shared=this.sharedPitch&&this.pair
 if(shared&&!this.coverScore&&this.teachFrame?.lesson===this.eventLesson)this.teachFrame(this.stepping!=null&&active?Math.min(this.stepping,t):(this.stepping??t),active)
 if(shared&&!this.coverScore&&this.keyFrame&&this.keyFrame.lesson===this.eventLesson){this.keyFrame(this.stepping!=null&&active?Math.min(this.stepping,t):(this.stepping??t),active,reduced);return}
 const maxBeats=shared?Math.max(...this.pair.map(s=>s.opts.endBeat)):this.beats
 let svg='',x=55,w=409/maxBeats
 const min=Math.min(...es.map(e=>e.p),60),max=Math.max(...es.map(e=>e.p),64)
 const color=(e,lit)=>lit?'#f5b95a':(e.p<60?'#9ec9ff':'#82dfbc')
 const prep=!!this.closest('#lesson')&&document.getElementById('step')
 if(this.kind==='findC'||this.kind==='threeKeys'){
 const current=active?es.find(e=>e.t<=t&&t<e.t+e.d)?.p:null
 const label=(x,y,value)=>'<text x="'+x+'" y="'+y+'" style="fill:#192e42;text-anchor:middle;font-size:18px;font-weight:600">'+value+'</text>'
 ;[60,62,64,65,67,69,71].forEach((pitch,j)=>{
 const down=pitch===current,x=16+64*j
 svg+='<rect data-key="'+pitch+'" data-pc="'+'ASDFGHJ'[j]+'" data-down="'+down+'" x="'+x+'" y="8" width="62" height="170" rx="5" fill="'+(down?'#ffc260':'#fff9eb')+'" stroke="#34455a"/>'
 if(j<(this.kind==='threeKeys'?3:this.alt?2:1))svg+=label(x+31,135,['Do','Re','Mi'][j])+label(x+31,160,'CDE'[j])
 })
 for(const j of [1,2,4,5,6])svg+='<rect data-key="'+[0,61,63,0,66,68,70][j]+'" data-pc="'+' WE TYU'[j]+'" x="'+(64*j-3)+'" y="9" width="36" height="98" rx="4" fill="#142234" stroke="'+(j<3?'#f4ae37':'#34455a')+'" stroke-width="3"/>'
 for(const [j,key] of [...'ASDFGHJ'].entries())svg+='<text x="'+(47+j*64)+'" y="29" text-anchor="middle" style="font-size:14px;fill:#35545a">'+key+'</text>'
 for(const j of [1,2,4,5,6])svg+='<text x="'+(64*j+15)+'" y="91" text-anchor="middle" style="font-size:14px;fill:white">'+ ' WE TYU'[j]+'</text>'
 this.q('svg').innerHTML=svg
 return
 }
 const wave=['pitch','volume'].includes(this.kind)
 if(wave){
 es.forEach((e,i)=>{
 const lit=active&&t>=e.t&&t<e.t+e.d,sw=454/es.length
 const freq=3*2**((e.p-60)/12)
 let points=Array.from({length:151},(_,j)=>(j?'L':'M')+(8+(sw-20)*j/150)+','+(89+Math.sin(j/150*freq*2*Math.PI)*e.g*45).toFixed(1)).join(' ')
 svg+='<g transform="translate('+(14+i*sw)+' 0)"><rect x="0" y="17" rx="10" width="'+(sw-5)+'" height="150" fill="'+(lit?'#354e69':'#233953')+'"/><path d="'+points+'" fill="none" stroke="'+color(e,lit)+'" stroke-width="3"/><text x="'+sw/2+'" y="35">'+(i+1)+'</text><text x="'+sw/2+'" y="148">'+(prep?'':Math.round(440*2**((e.p-69)/12))+' Hz')+'</text></g>'
 })
 }else{
 const all=shared?this.pair.flatMap(s=>s.notes.map(n=>({p:n.pitch,track:n.track}))):es
 const drum=e=>e.track==='drum'
 const row=e=>drum(e)?'d'+e.p:String(e.p)
 const tonal=[...new Set(all.filter(e=>!drum(e)).map(e=>e.p))].sort((a,b)=>b-a)
 const kit=[...new Set(all.filter(drum).map(e=>e.p))].sort((a,b)=>b-a)
 const levels=[...tonal.map(String),...kit.map(n=>'d'+n)]
 const yMap=new Map(),span=Math.max(8,(tonal[0]||0)-(tonal.at(-1)||0))
 const plotH=118-kit.length*17,center=(tonal[0]+tonal.at(-1))/2
 let previous=-99
 for(const p of tonal){const y=32+plotH/2+(center-p)*plotH/span;previous=Math.max(previous+15,y);yMap.set(String(p),previous)}
 const extra=Math.max(0,previous-32-plotH)
 for(const p of tonal)yMap.set(String(p),Math.max(26,yMap.get(String(p))-extra))
 kit.forEach((p,i)=>yMap.set('d'+p,150-(kit.length-1-i)*17))
 const ys=p=>yMap.get(String(p))
 for(let j=0;j<this.beats;j++)svg+='<path d="M'+(x+w*j)+' 25v145" stroke="#456567"/><text x="'+(x+w*j)+'" y="18" data-count="'+j+'">'+(shared&&this.eventLesson==='T12'?(j||4):shared&&['L6','R6','I10','R27','T41'].includes(this.eventLesson)?j%4+1:j+1)+'</text>'
 if(!prep&&!this.simpleNames)for(let p of levels){const spelling=shared&&this.pair[+this.alt].notes.find(n=>n.track!=='drum'&&n.pitch===+p)?.spelling
 let y=ys(p),name=spelling|| (p[0]==='d'?({d36:'底鼓',d38:'军鼓',d42:'踩镲',d48:'高通鼓',d45:'低通鼓'}[p]||'鼓'):['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][p%12]+(this.basicKeys?'':Math.floor(p/12)-1))
 svg+='<text x="26" y="'+(y+13)+'" style="font-size:14px">'+name+'</text>'}
 if(shared&&this.eventState){
 const spans=this.eventState.times
 for(const [j,left] of spans.entries()){
 const right=spans[j+1]??this.beats
 if(es.some(e=>left>=e.t-.00001&&left<e.t+e.d-.00001))continue
 const on=active&&t>=left&&t<right
 svg+='<rect data-silence="'+left+'" x="'+(x+w*left+1)+'" y="26" height="142" width="'+Math.max(1,w*(right-left)-2)+'" fill="none" stroke="'+(on?'#ffc565':'#9cc4b6')+'" stroke-dasharray="5 5" stroke-width="2"/>'
 if(w*(right-left)>24)svg+='<text x="'+(x+w*(left+right)/2)+'" y="163" style="font-size:13px">空</text>'
 }
 }
 for(let e of es){const lit=active&&t>=e.t&&t<e.t+e.d
 const depth=shared&&this.eventLesson==='B1'?Math.round(9+e.g*15):17
 const start=x+e.t*w,wide=Math.max(5,w*e.d-3)
 if(shared&&lit)svg+='<rect x="'+(start-1)+'" y="'+(ys(row(e))-2)+'" width="'+(wide+2)+'" height="21" fill="none" stroke="#ffce7b" stroke-width="2" rx="6"/>'
 svg+='<rect rx="5" x="'+start+'" y="'+(ys(row(e))+(17-depth)/2)+'" width="'+wide+'" height="'+depth+'" fill="'+color(e,lit)+'" opacity="'+(lit?1:.4+e.g*.65)+'"/>'
 if(lit&&!reduced)svg+='<rect rx="4" x="'+start+'" y="'+(ys(row(e))+(17-depth)/2)+'" width="'+(wide*(t-e.t)/e.d)+'" height="'+depth+'" fill="#ffda93"/>'
 }
 if(shared&&active&&reduced)svg+='<path stroke="#ffda93" stroke-width="3" d="M'+(x+w*Math.floor(t))+' 173h'+w+'"/>'
 if(active&&!reduced)svg+='<path d="M'+(x+t*w)+' 25v146" stroke="#ffc668" stroke-width="2"/><circle cx="'+(x+t*w)+'" cy="25" r="4" fill="#ffc668"/>'
 }
 if(shared&&active&&!reduced&&!this.coverScore&&this.eventLesson==='T3'){
   // 用同一拍时钟控制落点和弹起高度，重拍比弱拍更明显。
   const phase=t%1, beat=Math.floor(t), pulse=Math.max(0,...es.filter(e=>Math.floor(e.t)===beat).map(e=>e.g))
   const cy=81-4*phase*(1-phase)*(14+32*pulse)
   svg+='<circle data-beat="'+beat+'" cx="'+(x+t*w)+'" cy="'+cy+'" r="'+(5+4*pulse)+'" fill="#ffd283" stroke="#775227" stroke-width="1"/>'
 }
 if(shared&&this.coverScore){
  const svgNode=this.q('svg')
  svgNode.innerHTML='<text x="240" y="79" style="font-size:20px;fill:#ecf9f4">先听，记住声音出现的顺序</text><text x="240" y="120" style="font-size:16px;fill:#b3dad2">'+(active?'正在听 '+(this.alt?'B':'A'):'听完后点“看图核对”')+'</text>'
  return
 }
 this.q('svg').innerHTML=shared?svg:(window.shengyaDiagram?.(this,t,still)||svg)
 }
 stop(redraw=true){
 this.stepping=null;if(this.sharedPitch&&redraw)this.eventReadout?.(-1)
 this.token=(this.token||0)+1;this.engine?.stopAll();this.ctrl=null;cancelAnimationFrame(this.raf);this.running=this.paused=false;this.time=0;this.index=0
 for(const o of this.os||[])try{o.stop()}catch{}
 this.os=[];if(this.q){this.q('[data-play]').textContent='▶ 播放示范';if(redraw)this.draw(0)}
 }
 single(){
  if(this.sharedPitch&&this.eventState){
   const {times,notes,end}=this.eventState
   const k=(this.index||0)%times.length,pos=times[k]
   document.dispatchEvent(new Event('musicstop'))
   this.index=(k+1)%times.length
   this.time=pos;this.draw(pos,true);this.eventReadout(pos,true)
   const active=notes.filter(n=>n.start<=pos+.000001&&n.start+n.dur>pos+.000001)
   if(!active.length)return // 只在明确标记为休止的位置保持安静
   // 从仍在持续的音的真实起点回听，避免把跨拍长音漏掉或当成重新敲击。
   const from=Math.min(pos,...active.map(n=>n.start))
   this.stepping=pos
   const next=times.find(x=>x>pos+.000001&&notes.some(n=>Math.abs(n.start-x)<.000001))??end
   this.run(from,next)
   return
  }
  const k=this.index||0;this.stop();this.index=(k+1)%this.points.length;this.run(this.points[k],this.points[k+1]??this.beats)
 }
 async run(start=0,end=this.beats){
 if(this.pair)return this.playPair(start,end)
 if(this.running){this.running=false;this.paused=true;cancelAnimationFrame(this.raf);this.q('[data-play]').textContent='▶ 继续';await this.ctx.suspend();return}
 const resume=this.paused
 if(!resume){const keep=this.index;document.dispatchEvent(new Event('musicstop'));this.index=keep}
 this.ctx??=new AudioContext();const c=this.ctx,serial=this.token;this.running=true;this.paused=false
 let bank
 try{
  await c.resume()
  bank=(await import('./engine/grand.js')).grandPiano
  if(!await bank.ready())throw Error('piano')
 }catch{if(serial===this.token){this.stop();this.q('[data-play]').textContent='重试载入钢琴'}return}
 if(!this.running||serial!==this.token)return
 this.q('[data-play]').textContent='Ⅱ 暂停'
 if(!resume){
 this.start=start;this.end=end;this.spb=.73/Number(this.q('select').value);this.zero=c.currentTime+.04
 const v=Number(document.querySelector('#vol,#volume')?.value??.26)
 for(const e of this.events.filter(e=>e.t>=start&&e.t<end)){
 const at=this.zero+(e.t-start)*this.spb,d=Math.min(end-e.t,e.d)*this.spb
 const key=bank.strike(c,c.destination,e.p,at,v*e.g,e.g<.59)
 if(key){key.lift(at+d);this.os.push(key.source)}
 }}
 let prev=-1
 const tick=()=>{if(!this.running)return
 this.time=this.start+Math.max(0,(c.currentTime-this.zero)/this.spb)
 if(this.time>=this.end){this.running=false;this.draw(this.end-.05,true);this.q('[data-play]').textContent='▶ 播放示范';return}
 if(this.time-prev>.025){this.draw(this.time);prev=this.time}
 this.raf=requestAnimationFrame(tick)}
 tick()
 }
}
customElements.define('music-diagram',MusicDiagram)
document.addEventListener('visibilitychange',()=>{if(document.hidden)document.dispatchEvent(new Event('musicstop'))})
