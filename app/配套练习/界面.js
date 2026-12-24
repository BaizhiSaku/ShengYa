// 读谱舞台只消费当前示范的时间和音符，不启动第二个音频时钟。
;(() => {
const $ = s => document.querySelector(s)
const mint='#93e6c5', gold='#ffd081', blue='#a6cbff', muted='#a1c4be', grid='#365751'
const rect=(x,y,w,h,c,r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const line=(x,y,X,Y,c=grid,w=1)=>`<path d="M${x} ${y}L${X} ${Y}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const text=(x,y,s,c=muted,size=15)=>`<text x="${x}" y="${y}" style="fill:${c};font-size:${size}px;text-anchor:middle">${s}</text>`
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const names='C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ')
const degree=['1','♯1','2','♭3','3','4','♯4','5','♭6','6','♭7','7']
const ink='#10342f'
const focus=[
'首尾是否同高','按键次数与占拍','唱名和琴键','两音间隔几步','同名音的距离','前后两句的方向',
'每分钟拍数','听重拍分组','一拍内的起音','空拍与长音','起音是否提前','三层鼓点',
'同音对照','逐级走向高音','相隔几个半音','动机如何改变','两句的落点','留白在哪里',
'先后与同时','中间音的距离','隔一个取一个','最低音是谁','和弦的去向','旋律下的低音',
'跟着节拍器','同一句的音色','最后一格的位置','每个音的力度','哪些声部在响','末音延续多久',
'歌声下有哪些声部','歌声的走向','第一声的起点','每次开口的位置','句尾的空隙','声部起点对齐',
'移调后的轮廓','鼓点疏密','贝斯与底鼓','和弦的织法','段落间的留白','后半句的音区',
'声部相对增益','声像位置','力度差异','混响尾音','结尾有无截断','声部进入顺序']
function draw(panel,t,still){
 const id=Number($('#tag')?.dataset.legacy||$('#tag')?.textContent.match(/第\s*(\d+)\s*课/)?.[1])
 if(panel.useRoll||!id||!$('#reading')||!focus[id-1]||!panel.events?.length)return ''
 const es=panel.events, beats=panel.beats, opts=panel.pair?.[+panel.alt]?.opts||{}
 const active=panel.running||panel.paused||still
 const lit=e=>active&&t>=e.t&&t<e.t+e.d
 const color=(e,c=mint)=>lit(e)?gold:c
 const name=p=>names[p%12]
 const X=b=>54+b*410/beats
 let svg=text(240,22,focus[id-1],mint,16)
 const reduced=panel.querySelector('input').checked
 const cursor=()=>active&&!reduced?line(X(t),34,X(t),171,gold,2):''
 const ticks=()=>seq(Math.ceil(beats),i=>line(X(i),38,X(i),151,i%4?grid:'#70918c')+text(X(i+.5),174,i+1))
 const pitchRange=es.map(e=>e.p),lo=Math.min(...pitchRange),hi=Math.max(...pitchRange)
 const Y=p=>133-(p-lo)*85/Math.max(hi-lo,2)
 if(id===13){
   if(es.some(e=>!Number.isFinite(Number(degree[e.p%12]))))return ''
   svg+=seq(5,i=>line(47,42+i*9,460,42+i*9))
   es.forEach(e=>{
     const x=X(e.t+.5),y=87-(Number(degree[e.p%12])-1)*4.5,c=color(e)
     svg+=dot(x,y,5,c)+line(x+4,y,x+4,y-24,c,2)+(y>=87?line(x-10,y,x+10,y,c):'')
     svg+=text(x,115,degree[e.p%12],c,18)+rect(x-36,y+65,72,21,c)+text(x,y+81,name(e.p),ink)
   })
   svg+=text(25,67,'谱')+text(25,114,'数')+text(25,151,'键')+cursor()
 }else if([1,5,6,14,15,16,17,32,37,42].includes(id)){
   const cx=i=>44+i*392/Math.max(1,es.length-1)
   if([6,16,17,42].includes(id))svg+=line(240,35,240,178,'#6c8c87')
   for(const p of new Set(pitchRange))svg+=line(21,Y(p),459,Y(p))
   let markers=''
   es.forEach((e,i)=>{
     const x=cx(i), y=Y(e.p), c=color(e,i>=es.length/2&&[5,6,16,17,42].includes(id)?blue:mint)
     if(i)svg+=line(cx(i-1),Y(es[i-1].p),x,y,c,3)
     markers+=dot(x,y,lit(e)?17:13,c)+text(x,y+5,degree[e.p%12],ink,14)+text(x,174,name(e.p),c)
   })
   svg+=markers
   if(id===15)svg+=text(242,56,(hi-lo)+' 个半音',gold,18)
 }else if([3,4,21].includes(id)){
   const base=Math.floor(lo/12)*12, white=[0,2,4,5,7,9,11,12,14,16,17,19].filter(p=>p<=Math.max(12,hi-base))
   const w=444/white.length
   for(const black of [false,true])for(let p=0;p<=white.at(-1);p++){
     if(white.includes(p)===black)continue
     const x=18+w*white.filter(n=>n<p).length
     const notes=es.filter(e=>e.p===p+base), on=notes.some(lit)
     svg+=rect(x+(black?-w*.31:1),36,black?w*.62:w-2,black?72:132,on?gold:black?'#142d31':notes.length?mint:'#ebf2ed',4)
     if(!black)svg+=text(x+w/2,152,name(p),ink,16)
     if(notes.length)svg+=dot(x+(black?0:w/2),black?91:121,5,black?'white':ink)
   }
 }else if([7,8,25].includes(id)){
   svg+=text(240,70,(opts.bpm||'')+' BPM',gold,30)
   es.forEach((e,i)=>{
     const x=28+(i+.5)*424/es.length, r=12+Math.round(9*e.g)
     svg+=dot(x,116,r,color(e,e.g>.6?mint:blue))+text(x,121,i+1,ink)
   })
   svg+=text(240,171,'圆点越大，起音越重')
 }else if([12,24,29,31,36,38,39,40,48].includes(id)){
   const key=e=>e.track==='drum'?'d'+e.p:e.track
   const tracks=[...new Set(es.map(key))]
   const titles={melody:'旋律',chord:'和弦',bass:'低音',d36:'底鼓',d38:'军鼓',d42:'踩镲',vocal:'歌声'}
   const h=116/tracks.length
   svg+=ticks()
   tracks.forEach((k,j)=>{
     const y=36+j*h
     svg+=text(26,y+h/2+5,titles[k]||'鼓组',muted,14)
     const notes=es.filter(e=>key(e)===k), levels=[...new Set(notes.map(e=>e.p))].sort((a,b)=>b-a)
     const row=(h-6)/levels.length
     for(const e of notes)svg+=rect(X(e.t),y+levels.indexOf(e.p)*row,Math.max(4,X(e.d)-56),Math.max(3,row-1),color(e,[mint,blue,'#d3baff','#ffa89a'][j%4]),3)
   })
   svg+=cursor()
 }else if([19,20,22,23].includes(id)){
   const groups=[...new Set(es.map(e=>e.t))], w=416/groups.length
   groups.forEach((b,i)=>{
     const group=es.filter(e=>e.t===b).sort((a,b)=>a.p-b.p),x=32+(i+.5)*w
     group.forEach((e,j)=>{
       const y=126-j*31,c=color(e,j===0?blue:mint)
       svg+=rect(x-34,y,68,26,c)+text(x,y+18,name(e.p),ink)
       if(id===20&&j)svg+=text(x+51,y+29,'+'+(e.p-group[j-1].p),gold,14)
     })
     svg+=text(x,174,id===22?'低音 '+name(group[0].p):'第 '+(b+1)+' 拍')
   })
 }else if([28,45].includes(id)){
   es.forEach((e,i)=>{
     const x=X(e.t+.5),h=e.g*104
     svg+=rect(x-28,44,56,104,grid)+rect(x-28,148-h,56,h,color(e))+text(x,173,'第 '+(i+1)+' 音')
   })
 }else if(id===43){
   ;['melody','chord'].forEach((k,i)=>{
     const g=opts.trackGain?.[k]??1,y=64+i*57
     svg+=text(48,y+5,i?'和弦':'旋律')+rect(90,y-10,310,20,grid)+rect(90,y-10,185*g,20,es.some(e=>e.track===k&&lit(e))?gold:i?blue:mint)+text(438,y+5,'×'+g)
   })
 }else if(id===44){
   svg+=line(48,99,432,99,'#719e94',3)+text(48,158,'左')+text(240,158,'中央')+text(432,158,'右')
   const positions=new Map()
   for(const e of es){
     const pan=opts.pan?.[e.track]||0
     if(!positions.has(pan)||lit(e))positions.set(pan,e)
   }
   for(const e of positions.values()){
     const x=240+(opts.pan?.[e.track]||0)*192
     svg+=dot(x,99,24,color(e))+text(x,105,lit(e)?name(e.p):'♪',ink)
   }
 }else if(id===46){
   for(const e of es){
     const x=X(e.t)
     svg+=line(x,96,x+196,96)+seq(40,i=>{
       const h=50*Math.exp(-i/(opts.reverb?13:3))
       return line(x+5*i,96-h,x+5*i,96+h,color(e,i>9?blue:mint),3)
     })
   }
   svg+=text(240,174,opts.reverb?'带混响 · 尾音示意':'干声 · 快速衰减')+cursor()
 }else{
   svg+=ticks()
   for(const [i,e] of es.entries()){
     const x=X(e.t), w=Math.max(5,X(e.d)-57), y=hi===lo?83:120-72*(e.p-lo)/(hi-lo)
     const c=color(e)
     svg+=rect(x,y,w,28,c)
     if(w>28)svg+=text(x+w/2,y+20,id===34&&es.length===4?'そらいろ'[i]:name(e.p),ink,16)

     if(id===11||id===33)svg+=line(x,33,x,y,'#ffc680',2)
   }
   svg+=cursor()
 }
 return svg
}
window.shengyaDiagram=draw

const page=decodeURIComponent(location.pathname.split('/').pop()).replace(/\.html$/,'')
document.documentElement.dataset.room=page
const make=(tag,cls,label)=>{
 const node=document.createElement(tag)
 node.className=cls
 if(label)node.textContent=label
 return node
}
function watch(node,fn){
 if(!node)return
 new MutationObserver(fn).observe(node,{childList:true,characterData:true,subtree:true})
 fn()
}
// 切到末尾课程时，仅滚动所在导航条，不改变教材的纵向阅读位置。
function revealCurrent(){
 for(const active of document.querySelectorAll('.top nav .current,#stepList .active,#tabs :is(.selected,.sel,[aria-pressed=true])')){
   const rail=active.parentElement
   if(rail.scrollWidth<=rail.clientWidth)continue
   const a=active.getBoundingClientRect(),b=rail.getBoundingClientRect()
   if(a.right>b.right)rail.scrollLeft+=a.right-b.right+5
   else if(a.left<b.left)rail.scrollLeft+=a.left-b.left-5
 }
}
for(const rail of document.querySelectorAll('.top nav,#stepList,#tabs')){
 new MutationObserver(revealCurrent).observe(rail,{childList:true,subtree:true,attributeFilter:['class','aria-pressed']})
}
window.addEventListener('resize',revealCurrent)
revealCurrent()
const panel=$('#reading music-diagram')
if(panel){
 const btn=make('button','notationMode','对照卷帘')
 btn.type='button'
 btn.setAttribute('aria-pressed','false')
 panel.querySelector('.animTop').append(btn)
 btn.onclick=()=>{
   panel.useRoll=!panel.useRoll
   btn.textContent=panel.useRoll?'回到图解':'对照卷帘'
   btn.setAttribute('aria-pressed',String(panel.useRoll))
   panel.draw(panel.time||0)
 }
 watch($('#tag'),()=>{
   panel.useRoll=false
   btn.textContent='对照卷帘'
   btn.setAttribute('aria-pressed','false')
   if(panel.events)panel.draw(panel.time||0)
   const id=Number($('#tag').dataset.legacy||$('#tag').textContent.match(/\d+/)?.[0])
   if(id)document.body.dataset.unit=Math.ceil(id/6)
 })
}
if($('#stepList')&&$('#stage')){
 watch($('#stepList'),()=>{
   const i=[...$('#stepList').children].findIndex(e=>e.matches('.active'))
   document.body.dataset.step=i+1
   for(const b of $('#stepList').children)b.setAttribute('aria-current',b.matches('.active')?'step':'false')
 })
}
const art=(content,view='0 0 480 186')=>`<svg aria-hidden="true" viewBox="${view}" fill="none">${content}</svg>`
if($('#navlinks')){
 const routePanel=$('#navlinks')
 const highlight=()=>{
   for(const id of ['home','map']){
     const current=id==='home'?routePanel.hidden:!routePanel.hidden
     $('#'+id).classList.toggle('current',current)
     if(current)$('#'+id).setAttribute('aria-current','page')
     else $('#'+id).removeAttribute('aria-current')
   }
 }
 new MutationObserver(highlight).observe(routePanel,{attributes:true,attributeFilter:['hidden']})
 highlight()
 window.addEventListener('hashchange',()=>{
   if(location.hash==='#map'&&routePanel.hidden)$('#map').click()
   if(location.hash==='#start'&&!routePanel.hidden)$('#home').click()
 })
 const badge=make('div','scoreArt')
 badge.innerHTML=art(seq(5,i=>line(10,65+i*19,466,65+i*19,'#437369'))+
   seq(8,i=>{const x=32+i*58,y=141-[0,1,2,0,2,4,5,3][i]*14,c=i===7?gold:mint
   return dot(x,y,11,c)+line(x+9,y,x+9,y-52,c,4)}))
 $('.banner').append(badge)
 const icons=['M4 17V6h16v11H4Zm5 0v-5m6 5v-5M8 6v4m8-4v4','M12 7Q8 4 3 6v13q5-2 9 1 4-3 9-1V6q-5-2-9 1v13','M5 17V8l14-3v11M5 17a2 2 0 1 0 0 .1M19 16a2 2 0 1 0 0 .1','M3 20h18M5 16V9m7 7V9m7 7V9M3 6l9-4 9 4H3','M4 5h10v3H4zm5 6h11v3H9zm-5 6h8v3H4z','M3 11v3m4-8v12m5-15v18m5-14v10m4-7v4','M3 12a9 9 0 1 1 18 0 9 9 0 0 1-18 0m7-3 5 3-5 3z','M5 8h14v13H5zm3-4h8m-7 8h6m-6 4h4','M3 5h18v12H3zM9 21h6m-3-4v4']
 document.querySelectorAll('.tileGrid>a').forEach((a,i)=>{
   const icon=make('span','mapIcon')
   icon.innerHTML=art(`<path stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" d="${icons[i%icons.length]}"/>`,'0 0 24 24')
   a.prepend(icon)
 })
}
if(page==='创作室' && document.querySelector('main#studio section')){
 const guide=make('nav','studioNav')
 guide.setAttribute('aria-label','创作室定位')
 for(const [label,selector] of [['写旋律','#board'],['配和弦','#chord'],['填歌词','#tags'],['分轨试听','#mix'],['导出作品','#export']]){
   const b=make('button','',label)
   b.onclick=()=>{
     const target=$(selector),d=target.closest('details')
     if(d&&HTMLElement.prototype.showPopover&&!d.open){
       d.dataset.centerPanel='true'
       d.querySelector('summary').click()
       delete d.dataset.centerPanel
       if(d.classList.contains('syFloating'))return
     }
     if(d)d.open=true
     target.scrollIntoView({block:'center'})
     const focus=target.querySelector('button,input,select')||target
     if(focus.tabIndex<0)focus.tabIndex=-1
     focus.focus({preventScroll:true})
   }
   guide.append(b)
 }
 $('#studio section').before(guide)
}
if(page==='软件跟练'){
 const track=make('div','stepMeter')
 track.setAttribute('aria-hidden','true')
 $('#bar').after(track)
 watch($('#pos'),()=>{
   const p=$('#bar')
   track.replaceChildren(...Array.from({length:p.max},(_,i)=>make('span',i+1===p.value?'current':i<p.value?'done':'',String(i+1).padStart(2,'0'))))
   document.body.dataset.tool=$('#menu').value<6?'cubase':'vocal'
 })
}
if(['听觉实验室','复刻台','三首歌','软件跟练'].includes(page)){
 const back=make('a','routeBack','学习地图')
 back.href='学程.html'
 ;($('header .row')||$('header')).append(back)
}
})()

// 页面工作流：复用业务组件及其事件，不复制教学状态。
;(() => {
 const page=document.documentElement.dataset.room
 const q=(s,root=document)=>root.querySelector(s)
 const all=(s,root=document)=>Array.from(root.querySelectorAll(s))
 function node(tag,cls,label){
   const item=document.createElement(tag)
   item.className=cls
   if(label)item.textContent=label
   return item
 }
 function fold(label,...items){
   const details=node('details','supplement')
   items[0].before(details)
   details.append(node('summary','',label),...items)
   return details
 }
 function watch(el,fn,config={childList:true}){
   new MutationObserver(fn).observe(el,config)
   fn()
 }
 // 沿用原链接和锚点，只有从课程工具入口进入才显示返回条。
 const ref=new URLSearchParams(location.search).get('lesson')
 if(/^(?:[1-9]|[1-3]\d|4[0-8])$/.test(ref)&&page!=='练习册'){
   const back=node('a','lessonReturn','← 返回第 '+ref+' 课')
   back.href='练习册.html#'+ref;back.textContent='← 返回本课'
   const original=q('#backToBook, header #back, header:not(.top) a[href^="练习册.html"]')
   if(original){original.textContent=back.textContent;original.href=back.href;original.classList.add('lessonReturn')}
   else q('header').after(back)
 }
 // 平板和小屏按需打开课程目录，桌面保留快速换课。
 const rail=q('.frame > .rail')
 if(rail){
   const frame=rail.parentElement
   const directory=node('button','directory')
   const label=page==='文化'?'故事目录':page==='从零开始'?'准备课步骤':'课程目录'
   rail.id='courseDirectory'
   directory.setAttribute('aria-controls',rail.id)
   rail.before(directory)
   const resize=matchMedia('(max-width:1099px)')
   const toggle=show=>{
     frame.classList.toggle('withRail',show)
     directory.textContent=(show?'− 收起':'☰ ')+label
     directory.setAttribute('aria-expanded',String(show))
     if(show)requestAnimationFrame(()=>{
       const active=q('.sel,.active',rail)
       if(active)rail.scrollTop+=active.getBoundingClientRect().top-rail.getBoundingClientRect().top-rail.clientHeight*.4
     })
   }
   toggle(!resize.matches)
   resize.onchange=()=>toggle(!resize.matches)
   directory.onclick=()=>toggle(!frame.classList.contains('withRail'))
   rail.addEventListener('click',e=>{
     if(resize.matches&&e.target.closest('button:not(#rev)'))toggle(false)
   })
 }
 if(page==='练习册'){
   const article=q('#practice>section'), apply=q('#apply'), result=q('#result')
   const heading=q('#lesson .heading'), stage=node('ol','courseStages')
   stage.setAttribute('aria-label','本课进度')
   const nodes=['原理','听辨','理解','实作'].map((label,i)=>{
     const item=node('li','')
     item.append(node('span','',String(i+1)),document.createTextNode(label))
     stage.append(item)
     return item
   })
   heading.after(stage)
   q('#tag').after(q('#readAgain'))
   q('#readAgain').textContent='回看原理'
   const lessonNo=()=>Number(q('#tag').dataset.legacy||location.hash.slice(1)||1)
   const taskTitle=q('h2',apply), taskLabel=q('#taskDone').closest('label')
   taskTitle.textContent='动手练一遍'
   taskLabel.lastChild.textContent=' 我已完成这次实作（自评）'
   const extraActions=q('#create').parentElement
   extraActions.classList.add('extensionLinks')
   if(!extraActions.classList.contains('it-extra'))extraActions.setAttribute('aria-label','延伸练习')
   const notes=fold('记一句心得（选填）',q('#memo'))
   q('#memo').setAttribute('aria-label','本课心得')
   const review=q('#again').parentElement
   review.classList.add('repeatRow')
   const utility=node('div','lessonTools')
   article.after(utility)
   utility.append(q('#extra'),q('#record'))
   const feedback=node('div','recap')
   feedback.append(node('strong','','上一步的发现'))
   const repeatLabel=q('#again')
   repeatLabel.textContent='重新听辨'
   const lessonExit=q('#practice .navFoot')

   const completion=node('div','finishTask')
   completion.append(taskLabel)
   const taskMain=node('div','taskMain')
   const taskSide=node('div','taskSide')
   taskSide.append(feedback,review,notes,extraActions)
   taskMain.append(taskTitle,q('#assignment'))
   // 挂载点始终在任务文字下面，工具自己维护内部布局。
   const moveTool=()=>{
     const tool=q('#inlinePractice')
     if(tool&&tool.parentElement!==taskMain)taskMain.append(tool)
   }
   apply.append(taskMain,taskSide)
   taskMain.after(completion)
   moveTool()
   new MutationObserver(moveTool).observe(apply,{childList:true})
   // 将听辨任务置于示范之前，试听与作答集中在同一区域。
   const listen=q('#listen'), pre=q('#prelude')
   listen.prepend(q('#task'))
   const demo=fold('先跟老师听一遍',pre)
   const preHeading=q('b',pre)
   if(preHeading)preHeading.hidden=true
   const setDemo=()=>{demo.hidden=pre.hidden}
   watch(pre,setDemo,{attributes:true,attributeFilter:['hidden']})
   const answer=q('#guessA').parentElement
   answer.classList.add('answerRow')
   const listenTools=node('div','listenTools')
   listenTools.append(q('#help'),q('#focusExample'))
   answer.after(listenTools)
   listenTools.after(q('#diagram'))
   const controls=q('#listen .controls')
   controls.after(answer)
   const dock=node('div','feedbackDock')
   lessonExit.before(dock)
   function state(){
     const previous=document.body.dataset.phase
     const n=q('#practice').hidden?0:!apply.hidden?3:!q('#think').hidden?2:1
     document.body.dataset.phase=String(n)
     nodes.forEach((li,i)=>{
       li.className=i===n?'here':i<n?'past':''
       if(i===n)li.setAttribute('aria-current','step')
       else li.removeAttribute('aria-current')
     })
     const target=n===3?feedback:dock
     if(result.parentElement!==target)target.append(result)
     if(n===3){
       if(previous==='2')requestAnimationFrame(()=>{if(!apply.hidden)q('#lesson .heading').scrollIntoView({block:'start'})})
       const next=q('#next')
       const done=q('#taskDone').checked
       document.body.classList.toggle('practiceDone',done)
       const dest=q('#tag').dataset.next||'下一课'
       next.textContent=(done?'继续到':'先看')+dest+' →'
     }
   }
   watch(q('#practice'),state,{attributes:true,attributeFilter:['hidden']})
   watch(q('#stageTitle'),state)
   q('#taskDone').addEventListener('change',state)
   watch(q('#tag'),()=>{
     notes.open=false
     demo.open=false
     q('#extra').open=false
     document.body.dataset.currentLesson=String(lessonNo())
   })
   const retarget=()=>{
     for(const link of all('#apply a[href],#cultureLink')){
       const url=new URL(link.href,location.href)
       if(url.origin!==location.origin||url.pathname===location.pathname||!url.pathname.endsWith('.html'))continue
       if(url.searchParams.get('lesson')===String(lessonNo()))continue
       url.searchParams.set('lesson',lessonNo())
       link.href=url.href
     }
   }
   new MutationObserver(retarget).observe(apply,{attributes:true,attributeFilter:['href'],subtree:true,childList:true})
   new MutationObserver(retarget).observe(q('#cultureLink'),{attributes:true,attributeFilter:['href']})
   retarget()

 }
 if(page==='从零开始'){
   const map=q('#navlinks'),grid=q('.tileGrid',map),links=all('a',grid)
   q('h2',map).textContent='按顺序学'
   const addGroup=(title,items)=>{
     const group=node('div','tileGrid mapGroup')
     group.append(...items)
     map.append(node('h2','mapGroupHeading',title),group)
   }
   const shelf=node('a','','')
   shelf.href='书架.html'
   shelf.append(node('b','','参考书架'),node('small','','按知识点查找教材、课程和软件手册。'))
   addGroup('练耳与听歌',[links[5],links[6],links[7]])
   addGroup('创作与软件',[links[4],links[8]])
   addGroup('音乐文化与资料',[links[3],shelf])

   q('#skip').textContent='暂时跳过这一步 →'
 }
 if(page==='文化'){
   fold('查看本节资料来源',q('#src'))
   fold('展开七个分类问题',q('#lenses'))
   const notes=q('#fields').parentElement
   const entry=q('#song',notes)
   const songTitle=entry.previousElementSibling.previousElementSibling
   if(songTitle.matches('h3'))fold('给自己的歌做分类笔记',songTitle,songTitle.nextElementSibling,entry,q('#fields'),q('#saved'))
 }
 if(page==='研习'){
   const card=q('#projects .workbox')
   fold('作品位置和修改记录',q('#draft').parentElement,q('#journal').parentElement)
   
   q('#projects .paper .row').classList.add('readingExtras')
   card.querySelector('h3').textContent='完成后核对'
   
   q('#criteria').before(q('#transfer'))
   card.append(q('#draft').closest('details'))
 }
 if(page==='创作室'){
   const studio=q('main#studio')
   const exports=q('#export').closest('section')
   const templates=q('#sample').closest('section')
   const library=fold('导出、导入与作品备份',exports)
   fold('从模板新建作品',templates)
   const jump=all('.studioNav button').at(-1)
   if(!HTMLElement.prototype.showPopover)jump.addEventListener('click',()=>{library.open=true},true)
   const edit=q('section',studio)
   const head=q('#board',edit)
   const next=q('#chord').closest('.row')
   const nav=q('.studioNav')
   nav.setAttribute('aria-label','直接定位到编辑区域')
   head.before(node('h2','editorLabel','旋律与鼓点'))
   next.before(node('h2','editorLabel','和声与伴奏'))
   const transport=q('#play').closest('.row')
   transport.setAttribute('aria-label','试听控制')
   if(!q('.routeBack')){
     const a=node('a','routeBack','学习地图')
     a.href='从零开始.html#map'
     q('header .row').append(a)
   }
 }
 if(page==='软件跟练'){
   const trouble=q('#detail summary')
   if(trouble)trouble.textContent='没看到预期结果？查看排查步骤'
   q('#check').setAttribute('aria-label','完成标准')
   const title=node('strong','refTitle','跟着这一步做')
   q('#step').before(title)
 }
 if(page==='听觉实验室'||page==='三首歌'){
   const quiz=q('#question')
   const audio=page==='三首歌'?q('.panel'):q('article')
   const line=node('div','listenPrompt')
   line.append(node('span','','听的时候想一想'),quiz)
   audio.before(line)
   const answer=q('#choices')
   answer.before(node('h3','answerTitle','你的判断'))
   const help=q('#feedback')
   help.setAttribute('aria-live','polite')
 }
 if(page==='复刻台'){
   q('#listen').prepend(node('div','partName','01　听原句'))
   q('#level').before(node('div','partName','02　还原片段'))
   q('#check').classList.add('go')
   q('#mine').classList.remove('go')
 }
 if(page==='书架'){
   const search=node('input','shelfSearch')
   search.type='search'
   search.placeholder='搜索主题、教材或软件名称'
   search.setAttribute('aria-label','搜索书架')
   const count=node('p','shelfCount')
   count.setAttribute('role','status')
   q('#refs').before(search,count)
   search.oninput=()=>{
     const term=search.value.trim().toLowerCase()
     let match=0
     for(const group of all('#refs article')){
       const whole=[q('h2',group),q('p',group)].some(e=>e.innerText.toLowerCase().includes(term))
       let n=0
       for(const link of all('a',group)){
         link.hidden=!whole&&!link.textContent.toLowerCase().includes(term)
         if(!link.hidden)n++
       }
       group.hidden=n===0
       match+=n
     }
     count.textContent=match?'找到 '+match+' 条资料':'没有匹配的资料，试试“节奏”或“和弦”。'
   }
   search.oninput()
 }
})()

