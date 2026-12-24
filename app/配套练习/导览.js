// 声芽 006 · 只组织界面入口，课程和工具的操作沿用原事件
;(()=>{
 const html=document.documentElement, page=html.dataset.page
 // 共用样式在各页的专用样式之后加载。
 if(!page||html.hasAttribute('data-inline'))return
 const icon={
  mark:'M12 21V10M12 15C5 15 3 11 3 5c6 0 9 3 9 10ZM12 11c0-6 4-9 10-9 0 6-4 9-10 9Z',
  home:'M3 4h7v7H3zM14 4h7v4h-7zM3 15h7v5H3zM14 12h7v8h-7z',
  practice:'M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4',
  studio:'M9 17V5l12-2v12M9 17a3 3 0 1 1-3-3h3m12 1a3 3 0 1 1-3-3h3M9 9l12-2',
  library:'M3 4h5v16H3zM11 4v16m3-15 4-1 4 15-4 1z',
  theme:'M21 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z',
  sun:'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
  note:'M6 3h13v18H6zM3 7h4m-4 5h4m-4 5h4m4-10h4m-4 5h4',
  next:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7', down:'M6 9l6 6 6-6',
  menu:'M4 6h16M4 12h16M4 18h16', book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14'
 }
 const glyph=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icon[k]+'"/></svg>'
 const make=(tag,cls,content)=>{const e=document.createElement(tag);e.className=cls;if(content)e.innerHTML=content;return e}
 const link=(href,title)=>{const a=make('a','');a.href=href;a.textContent=title;return a}
 const toolbar=make('div','syHeader')
 const logo=link('学程.html','声芽');logo.className='syLogo';logo.prepend(make('span','mark',glyph('mark')))
 const nav=make('nav','syNav')
 nav.setAttribute('aria-label','主要功能')
 const map=link('学程.html','学习地图');map.insertAdjacentHTML('afterbegin',glyph('home'));nav.append(map)
 const groups=[
  ['practice','练习',[['复习题库','学程.html#review'],['听觉实验室','听觉实验室.html'],['歌曲拆解','三首歌.html'],['跟歌练习','复刻台.html'],['软件跟练','软件跟练.html']]],
  ['studio','创作',[['我的素材库','我的素材库.html'],['创作室','创作室.html'],['作品记录','学程.html#end'],['拓展作品集','研习.html#2-1']]],
  ['library','资料',[['音乐文化与笔记','文化.html'],['教材与资料','书架.html'],['旧版课程与记录','学程.html#oldpart1']]]
 ]
 for(const [key,name,items] of groups){
   const d=make('details','navMenu'),summary=make('summary','',glyph(key)+name+glyph('down')),menu=make('div','navPop')
   if(key==='practice')d.classList.add('practiceNav')
   const purposes=['巩固已学内容，重练错题','听声音，比较音高和节奏','比较歌曲片段，自己改四拍','跟着原曲还原鼓点、旋律和低音','按步骤操作 Cubase 或 VOCALOID']
   for(const [i,[t,url]] of items.entries()){
    const entry=link(url,t)
    if(url==='我的素材库.html')entry.target='_blank'
    if(key==='practice'&&i===0){entry.dataset.review='';entry.setAttribute('aria-haspopup','dialog')}
    if(key==='practice'){entry.dataset.purpose=purposes[i];entry.setAttribute('aria-label',t)}
    if(url===page+'.html'){
     entry.setAttribute('aria-current','page')
     if(['听觉实验室','复刻台','软件跟练','三首歌','书架','文化'].includes(page))summary.childNodes[1].textContent=t
    }
    menu.append(entry)
   }
   d.append(summary,menu);nav.append(d)
   d.addEventListener('toggle',()=>{if(d.open)for(const alt of nav.querySelectorAll('details'))if(d!==alt)alt.open=false})
 }
 function dismiss(){nav.querySelectorAll('details').forEach(d=>d.open=false)}
 document.addEventListener('pointerdown',e=>{if(!nav.contains(e.target))dismiss()})
 let reviewModule
 async function openHere(){
  try{
   // Only the classroom owns a live curriculum. Other pages mount the same dialog on demand.
   reviewModule??=import('./复习中心.js').then(m=>m.installReview())
   const open=await reviewModule
   await open()
  }catch{
   reviewModule=null
   window.alert('未能打开复习题库。请重新尝试，当前页面已保留。')
  }
 }
 if(page!=='学程')document.addEventListener('sy-review',openHere)
 nav.addEventListener('click',e=>{
  const a=e.target.closest('a')
  if(!a)return
  dismiss()
  if(a.hasAttribute('data-review')){
   e.preventDefault()
   a.closest('details')?.querySelector('summary')?.focus({preventScroll:true})
   if(page!=='学程')openHere()
  }
 })
 document.addEventListener('keydown',e=>{if(e.key==='Escape'){const d=nav.querySelector('details[open]');if(d){dismiss();d.querySelector('summary').focus()}}})
 const toggles=make('div','syActions')
 const night=make('button','syNight')
 function update(){
   const dark=html.dataset.theme==='dark'
   night.innerHTML=glyph(dark?'sun':'theme')
   night.title=dark?'切到浅色':'切到夜间'
   night.setAttribute('aria-label',night.title)
   const active=location.hash==='#end'?2:page==='学程'?0:groups.findIndex(g=>g[2].some(v=>v[1].split('.')[0]===page))+1
   ;[...nav.children].forEach((e,i)=>e.classList.toggle('active',i===active))
 }
 night.onclick=()=>document.dispatchEvent(new Event('sy-theme-toggle'))
 new MutationObserver(update).observe(html,{attributes:true,attributeFilter:['data-theme']})
 const notes=make('button','syNotes',glyph('note')+'<span>笔记</span>')
 notes.title='本课笔记与自评';notes.setAttribute('aria-label',notes.title)
 notes.onclick=()=>document.dispatchEvent(new Event('sy-notes'))
 const help=make('button','syGuideBtn','<b aria-hidden="true">?</b><span>使用指南</span>')
 help.type='button';help.title='使用指南 (F1)';help.setAttribute('aria-label','使用指南');help.setAttribute('aria-haspopup','dialog')
 const guideStyle=make('style','',`
 .syHeader .syActions .syGuideBtn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:36px;padding:5px 10px;font-size:14px;color:var(--text);border:1px solid var(--line);background:var(--sheet);border-radius:9px;cursor:pointer}
 .syHeader .syActions .syGuideBtn b{display:inline-grid;place-content:center;border:1.5px solid currentColor;border-radius:50%;height:18px;width:18px;font:700 13px/1 system-ui}
 .syHeader .syActions .syGuideBtn:hover{background:var(--nav-hover)}
 .tutBar .syGuideBtn{display:none!important}
 @media(max-width:1100px){.syHeader .syGuideBtn span{display:none}.syHeader .syActions .syGuideBtn{width:34px;padding-inline:4px}}
 @media(max-width:790px){html[data-page] .syHeader .syActions .syGuideBtn{display:none}}
 `)
 document.head.append(guideStyle)
 let guide
 async function showGuide(){
  if(document.querySelector('dialog[open]:not(#syUserGuide)'))return
  dismiss()
  if(document.querySelector('#appMenu:popover-open'))document.querySelector('[data-win=menu]')?.click()
  try{
   guide??=import('./使用指南.js')
   const module=await guide
   module.openGuide()
  }catch{guide=null;alert('未能打开使用指南，请重试。')}
 }
 const libraryMenu=nav.querySelector('.navLibrary .navPop')||nav.lastElementChild.querySelector('.navPop')
 const guideLink=link('#','使用指南')
 guideLink.setAttribute('aria-haspopup','dialog')
 guideLink.onclick=e=>{e.preventDefault();showGuide()}
 if(location.protocol!=='shengya:')libraryMenu?.append(guideLink)
 help.onclick=showGuide
 document.addEventListener('sy-guide',showGuide)
 window.addEventListener('keydown',e=>{
  if(e.key!=='F1'||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.isComposing)return
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)showGuide()
 },true)
 toggles.append(notes,help,night);toolbar.append(logo,nav,toggles)
 const coast=make('div','syCoast')
 coast.setAttribute('aria-hidden','true')
 
 document.body.prepend(coast,toolbar)
 window.addEventListener('hashchange',update);update()
 document.addEventListener('lessonready',({detail})=>{
  const isNew=!!detail.item?.key.startsWith('N')
  html.classList.toggle('syCourse',isNew)
  html.classList.toggle('syMap',detail.kind==='home'&&!location.hash.startsWith('#old'))
  if(!isNew){if(detail.kind==='home')requestAnimationFrame(()=>window.scrollTo(0,0));return}
  const bar=document.querySelector('.tutBar')
  if(!bar.contains(toggles))bar.append(toggles)
  const title=bar.querySelector('.tutTitle')
  const s=make('span','sySection')
  s.textContent=detail.section
  const unit=Number(String(detail.item.unit).split('.')[0])
  if(unit>=1&&unit<=3)import('./地图图形.js').then(({emblem})=>{
    if(s.isConnected){const icon=make('span','sectionSign',emblem(unit-1));icon.setAttribute('aria-hidden','true');s.prepend(icon)}
  })
  const name=make('span','syLessonName')
  name.textContent=String(detail.item.j+1).padStart(2,'0')+'  '+detail.item.title
  name.title=name.textContent
  queueMicrotask(()=>title.replaceChildren(s,name))
  const status=bar.querySelector('.tutStatus')
  status.setAttribute('role','status')
  if(!bar.querySelector('.syLogo'))bar.prepend(logo.cloneNode(true))
 })
 document.addEventListener('lessonready',({detail})=>{if(!detail.item?.key.startsWith('N'))toolbar.append(toggles)})
})()

// 仅接管内容区的补充说明和操作面板。目录、菜单、词典等保留原交互。
// 使用原节点，保留表单值、文件选择、播放控制和监听器。
;(()=>{
 if(!HTMLElement.prototype.showPopover)return
 const root=document.documentElement
 const panel=document.createElement('aside')
 panel.id='syReading';panel.popover='manual'
 panel.innerHTML='<div class="syReadingHead"><strong></strong><button type="button" aria-label="关闭面板">×</button></div><div class="syReadingText"></div>'
 const close=panel.querySelector('button'),content=panel.lastElementChild
 let trigger,box,watch,centered
 function transfer(dest,node){
   if(dest.moveBefore&&node.isConnected&&dest.isConnected)dest.moveBefore(node,null)
   else dest.append(node)
 }
 function dismiss(focus=false){
   if(!trigger)return
   const last=trigger
   watch.disconnect()
   panel.hidePopover()
   box.open=false
   box.classList.remove('syFloating')
   last.removeAttribute('aria-controls')
   if(panel.parentElement===box){
     for(const node of [...content.childNodes])transfer(box,node)
     panel.remove()
   }
   content.replaceChildren()
   trigger=box=null
   if(focus&&last.isConnected)last.focus({preventScroll:true})
 }
 function place(){
   if(!trigger)return
   const r=trigger.getBoundingClientRect()
   const top=Math.max(8,...[...document.querySelectorAll('.syHeader,.tutBar')].map(e=>e.getBoundingClientRect().bottom+6))
   const foot=document.querySelector('.tutPages')?.getBoundingClientRect()
   const bottom=foot?.height?foot.top-6:innerHeight-8
   if(!r.width||(!centered&&(r.bottom<top||r.top>bottom)))return dismiss()
   // 讲解补充限制在原卡片，留出下方操作区；位置不足时在触发按钮上方展开。
   const paper=trigger.closest('.syExample')?.closest('.theory')?.getBoundingClientRect()
   if(paper&&paper.height>160){
    const lo=Math.max(top,paper.top+6),hi=Math.min(bottom,paper.bottom-6)
    const spaceBelow=hi-r.bottom-5,spaceAbove=r.top-lo-5
    if(Math.max(spaceBelow,spaceAbove)>=86){
     const scroll=content.scrollTop
     panel.style.width=Math.min(paper.width-24,Math.max(240,paper.right-r.left-14))+'px'
     panel.style.maxHeight='none'
     const down=spaceBelow>=Math.min(panel.offsetHeight,128)||spaceBelow>=spaceAbove
     panel.style.maxHeight=(down?spaceBelow:spaceAbove)+'px'
     panel.style.left=Math.min(r.left,paper.right-panel.offsetWidth-12)+'px'
     panel.style.top=(down?r.bottom+5:r.top-panel.offsetHeight-5)+'px'
     content.scrollTop=scroll
     return
    }
   }
   const below=bottom-r.bottom-8,above=r.top-top-8
   const large=panel.classList.contains('syEditor')
   const edge=Math.min(innerWidth,trigger.closest('.stage')?.getBoundingClientRect().right||innerWidth)
   panel.style.width=Math.max(1,Math.min(large?880:488,edge-24))+'px'
   // 居中的交互面板不必先解除高度限制，否则每次按琴键都可能让内部的滚动位置归零。
   const scroll=content.scrollTop
   if(!centered)panel.style.maxHeight='none'
   const up=panel.offsetHeight>below&&above>below
   const center=centered||panel.offsetHeight>Math.max(above,below)&&Math.max(above,below)<(large?420:160)
   const limit=Math.max(88,center?bottom-top:up?above:below)
   panel.style.maxHeight=limit+'px'
   if(!centered&&scroll)content.scrollTop=scroll
   panel.style.left=Math.max(12,Math.min(large?(edge-panel.offsetWidth)/2:r.left,edge-panel.offsetWidth-12))+'px'
   panel.style.top=Math.max(top,Math.min(bottom-panel.offsetHeight,center?(top+bottom-panel.offsetHeight)/2:up?r.top-8-panel.offsetHeight:r.bottom+8))+'px'
 }
 function eligible(d){
   if(d.hasAttribute('data-inline-help'))return false
   if(d.closest('nav,.rail,.unitRail,.wordList,.topicGroup,#syReading,.outline,.syNav'))return false
   if(d.matches('.syExample,.syHistory,.source,#detail,#guide,#retry,#teacher,.lessonCard,#tools details,.homework details'))return true
   return ['创作室','从零开始','三首歌','复刻台','文化','研习'].includes(root.dataset.page)
 }
 document.addEventListener('click',e=>{
   const s=e.target.closest('details > summary')
   if(!s||!eligible(s.parentElement)||e.target.closest('a,button,input'))return
   const d=s.parentElement
   if(d.open&&d!==box)return
   e.preventDefault()
   if(trigger===s)return dismiss(true)
   dismiss()
   trigger=s;box=d;centered=d.dataset.centerPanel==="true"
   panel.classList.toggle('syEditor',!!d.querySelector('select,input,textarea,button,iframe')||d.matches('.lessonCard'))
   panel.querySelector('strong').textContent=s.textContent
   panel.setAttribute('aria-label',s.textContent)
   s.setAttribute('aria-controls',panel.id)
   d.classList.add('syFloating')
   const nodes=[...d.childNodes].filter(n=>n!==s)
   d.append(panel);for(const node of nodes)transfer(content,node)
   d.open=true;panel.showPopover()
   content.scrollTop=0
   watch=new MutationObserver(()=>{if(!d.open||!s.isConnected||!panel.isConnected)dismiss();else place()})
   watch.observe(d,{attributes:true,attributeFilter:['open']})
   watch.observe(content,{childList:true,subtree:true})
   for(let parent=d;parent;parent=parent.parentElement)watch.observe(parent,{childList:true,attributes:true,attributeFilter:['hidden','open','data-layout']})
   place()
   if(trigger&&e.detail===0)close.focus({preventScroll:true})
 },true)
 close.onclick=()=>dismiss(true)
 document.addEventListener('pointerdown',e=>{
   if(trigger&&!panel.contains(e.target)&&!trigger.contains(e.target))dismiss()
 },true)
 document.addEventListener('keydown',e=>{
   if(trigger&&e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss(true)}
 },true)
 document.addEventListener('scroll',e=>{if(trigger&&!panel.contains(e.target))place()},true)
 window.addEventListener('resize',place)
 for(const name of ['hashchange','pagehide','lessonready'])window.addEventListener(name,()=>dismiss(),true)
})()

