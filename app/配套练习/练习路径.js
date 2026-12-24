// 复用已有播放器、题目和判题。界面只负责组织操作和展示当前步骤。
;document.addEventListener('DOMContentLoaded',()=>{
 const html=document.documentElement
 const page=html.dataset.page
 const names={听觉实验室:'听觉实验室',三首歌:'歌曲拆解',复刻台:'跟歌练习',软件跟练:'软件跟练'}
 if(!names[page]||html.hasAttribute('data-inline')||html.classList.contains('inlineCard'))return
 const main=document.querySelector('main')
 const q=s=>main.querySelector(s)
 const make=(tag,cls,label)=>{const e=document.createElement(tag);e.className=cls;if(label)e.textContent=label;return e}
 const box=(cls,...nodes)=>{const e=make('div',cls);e.append(...nodes.filter(Boolean));return e}
 const step=(i,label)=>{const e=make('div','routeStep',label);e.prepend(make('span','routeNumber',i));return e}
 function fold(title,...nodes){
  const d=make('details','routeFold')
  d.dataset.inlineHelp=''
  d.append(make('summary','',title),...nodes.filter(Boolean))
  return d
 }
 function observe(el,fn){new MutationObserver(fn).observe(el,{childList:true,subtree:true,characterData:true});fn()}
 function volume(){
  const v=q('#vol').closest('label'),library=q('sy-library-volume'),row=v.parentElement
  const settings=fold('音量',box('volumeSliders',v,library))
  settings.classList.add('volumeFold')
  row.append(settings)
 }
 const top=make('div','routeHead')
 const heading=make('h1','routeTitle',names[page])
 const tabs=q('#tabs')||q('nav')
 tabs.before(top);top.append(heading,tabs)
 main.classList.add('guidedPractice')
 if(page!=='软件跟练'){
  tabs.setAttribute('aria-label',names[page]+'选题')
  observe(tabs,()=>{
   for(const b of tabs.children)if(!b.hasAttribute('aria-pressed'))b.setAttribute('aria-pressed',String(b.matches('.sel,.selected')))
  })
  tabs.addEventListener('click',e=>{
   if(!e.target.closest('button'))return
   for(const d of main.querySelectorAll('.routeFold'))d.open=false
   requestAnimationFrame(()=>{const b=tabs.querySelector('[aria-pressed=true]');b?.focus({preventScroll:true})})
  })
 }
 if(page==='听觉实验室'){
  const area=q('section'),player=q('article'),guide=q('#guide'),feedback=q('#feedback')
  const listen=step(1,'听一遍'),answer=step(2,'做判断')
  const prompt=q('#question'),nav=q('section footer')
  const help=fold('素材和文件说明',q('aside'))
  guide.dataset.inlineHelp=''
  guide.querySelector('summary').textContent='看解析和软件练习'
  const head=box('listenTitle',q('#name'),q('#count'))
  player.prepend(box('playHeading',listen,q('#versions')))
  const beat=q('#beat'),rail=box('beatRoute'),bars=q('#bars')
  bars.hidden=true;bars.before(rail)
  rail.setAttribute('aria-hidden','true')
  const cues=['先听四声，再跟哼第一声','从第 4 秒开始对比 A 和 B','比较第 5 小节前后的鼓点','听第四声在什么时候停下','记住第一声，再听第三声']
  let current=-1,needle
  bars.showAt=(index,at)=>{
   if(index!==current){
    current=index
    const n=[4,4,8,8,8][index],block=800/n
    const focus=[[0,3],[1],[4],[3,7],[2]][index]
    const labels=Array.from({length:n},(_,i)=>{
     const x=block*i,mid=x+block/2,target=focus.includes(i)
     const name=index===0?(i===3?'？':i+1):index===1?'第 '+(i+1)+' 小节':index===2?(i+1):index===3?i%4+1:i===2?'？':i+1
     const shape=index===0?'<circle cx="'+mid+'" cy="33" r="25"/>':'<rect x="'+(x+4)+'" y="9" width="'+(block-8)+'" height="48" rx="8"/>'
     return '<g class="'+(target?'target':'')+'">'+shape+'<text x="'+mid+'" y="40">'+name+'</text></g>'
    }).join('')
    const emphasis=['','M300 57h96','M404 57h392','M379 57h17M779 57h17','M204 57h92'][index]
    rail.innerHTML='<svg viewBox="0 0 800 70" text-anchor="middle">'+(index===0?'<path d="M100 33H700" stroke="currentColor" opacity=".5"/>':'')+labels+(emphasis?'<path d="'+emphasis+'" stroke="currentColor" stroke-width="5"/>':'')+'<path class="readHead" d="M0 2v64" stroke-width="4"/></svg>'
    needle=rail.querySelector('.readHead')
    listen.lastChild.textContent=cues[index]
   }
   const span=[4,16,32,8,8][index]
   const t=Math.max(0,Math.min(at/span,1))
   needle.setAttribute('transform','translate('+(2+796*t)+' 0)')
   const cells=rail.querySelectorAll('g')
   cells.forEach((e,i)=>e.classList.toggle('active',at>0&&i===Math.min(cells.length-1,Math.floor(t*cells.length))))
  }
  const gate=guide.querySelector('summary')
  const lock=()=>{
   guide.open=false
   gate.textContent='作答后看解析和软件练习'
   gate.setAttribute('aria-disabled','true')
   main.classList.remove('stepReady')
  }
  gate.addEventListener('click',e=>{if(gate.getAttribute('aria-disabled')==='true'){e.preventDefault();feedback.textContent='先选一个答案，再展开解析。'}})
  observe(q('#choices'),lock)
  bars.showAt(Math.max(0,+head.querySelector('#count').textContent.match(/\d+/)[0]-1),0)

  const intro=q('#intro'),choices=q('#choices')
  const end=box('routeBottom',box('routeHelp',guide,help),nav)
  area.replaceChildren(head,intro,player,box('questionLine',answer,prompt),choices,feedback,end)
  choices.addEventListener('click',e=>{
   if(!e.target.closest('button'))return
   for(const b of choices.children)b.setAttribute('aria-pressed',String(b===e.target.closest('button')))
   gate.removeAttribute('aria-disabled');gate.textContent='看解析和软件练习';main.classList.add('stepReady')
  })

  q('#seek').setAttribute('aria-label','调整播放位置')
  q('#next').addEventListener('click',()=>{help.open=false;window.scrollTo(0,0)})
 }
 if(page==='三首歌'){
  volume()
  const [listen,practice]=main.querySelectorAll('main>section')
  const panel=q('.panel'),wave=q('#wave'),about=panel.querySelector(':scope>small')
  const diagram=fold('看波形和时间刻度',wave,about)
  diagram.classList.add('waveFold')
  diagram.addEventListener('toggle',()=>{if(diagram.open)window.dispatchEvent(new Event('resize'))})
  panel.append(diagram)
  diagram.hidden=true
  const title=q('#title'),artist=q('#artist'),label=q('#label'),intro=q('#intro')
  const choices=q('#choices'),facts=q('#facts'),answer=q('#answer'),feedback=q('#feedback')
  const heading=box('trackTitle',title,artist)
  label.classList.add('songHint')
  const titleLine=box('questionLine',step(2,'做判断'),q('#question'))
  panel.prepend(step(1,'对比 A 和 B'))
  const art=q('#art');art.hidden=true
  listen.replaceChildren(heading,art,label,intro,panel,titleLine,choices,feedback,answer,facts)
  answer.textContent='暂不作答，直接看图解'
  answer.addEventListener('click',()=>{
   diagram.hidden=false;diagram.open=true
   main.classList.add('stepReady')
  })
  const pad=q('#pad')
  observe(pad,()=>{
   const type=[...tabs.children].findIndex(b=>b.classList.contains('selected'))
   const items=[...pad.children]
   practice.classList.toggle('modified',items.some(b=>b.getAttribute('aria-pressed')==='true'))
   items.forEach(b=>{
    const mark=b.querySelector('i')
    if(!mark||mark.querySelector('svg'))return
    const altered=b.getAttribute('aria-pressed')==='true'
    const level=altered&&type===0?'<path d="M10 55h80v35H10z"/><path fill="none" stroke="currentColor" stroke-dasharray="4 4" d="M10 55V20h80v35"/>':'<path d="M10 20h80v70H10z"/>'
    const voices=(type===1?!altered:true)?'<rect x="10" y="14" width="80" height="22" rx="6"/>':''
    const low=type===1||altered?'<rect x="10" y="62" width="80" height="22" rx="6"/>':''
    mark.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true" fill="currentColor">'+(type===0?level:voices+low)+'</svg>'
   })
  })
  choices.addEventListener('click',e=>{for(const b of choices.children)b.setAttribute('aria-pressed',String(b===e.target.closest('button')))})
  practice.firstElementChild.replaceWith(step(3,'自己改四拍'))
  practice.classList.add('songPractice')
  const transfer=q('#transfer').closest('details')
  transfer.dataset.inlineHelp=''
  const original=make('small','padNote','四拍练习单独演奏，不改变原曲。')
  q('#instructions').after(original)
  const bottom=q('main>footer')
  bottom.querySelector('small').textContent='先对比两个片段，再试着改变四拍。'
  bottom.classList.add('routeBottom')
  observe(q('#title'),()=>{diagram.open=false;diagram.hidden=true;transfer.open=false;main.classList.remove('stepReady')})
 }
 if(page==='复刻台'){
  volume()
  const listen=q('#listen'),write=q('#grid').closest('section')
  const footer=q('main>footer'),intro=box('trackTitle',q('#title'),q('#label'))
  listen.querySelector('.partName').replaceWith(step(1,'听原曲'))
  listen.querySelector('.routeStep').after(intro)
  const controls=q('#play').parentElement
  controls.classList.add('playStrip')
  const rail=box('positionRail',q('#rail'),q('#caption'))
  controls.after(rail)
  const marker=step(2,'还原片段')
  write.querySelector('.partName').replaceWith(box('playHeading',marker,q('#level')))
  const audit=make('section','checkArea')
  write.after(audit)
  const actions=q('#check').parentElement,hint=q('#hint'),tips=q('#help').parentElement
  const more=q('#method').closest('details')
  more.dataset.inlineHelp=''
  const guide=fold('需要线索',tips)
  const extra=fold('改编与导出',box('row',q('#mode'),q('#export')),q('#save'),write.querySelector(':scope>small:last-child'))
  const old=q('#next').parentElement
  const save=extra.querySelector('#save')
  observe(save,()=>{if(save.textContent)extra.open=true})
  const note=footer.querySelector('small')
  more.append(note)
  const next=q('#next')
  const tools=box('secondaryTools',guide,extra,more)
  footer.replaceChildren(tools,next)
  footer.classList.add('routeBottom')
  old.remove()
  audit.append(step(3,'回听和检查'),actions,hint)
  q('#mine').textContent='听我的版本'
  q('#export').textContent='导出我的 MIDI'
  q('#check').textContent='检查这一步'
  q('#grid').setAttribute('aria-label','填写片段')
  const grid=q('#grid')
  observe(grid,()=>{
   grid.dataset.cells=grid.childElementCount
   for(const b of grid.children)b.setAttribute('aria-pressed',String(b.matches('.chosen,.miss')))
  })
  const initial=make('small','firstGridHint')
  controls.after(initial)
  observe(hint,()=>{
   const first=hint.textContent.startsWith('先听原曲')
   initial.textContent=first?hint.textContent:''
   initial.hidden=!first;hint.hidden=first
   main.classList.toggle('stepReady',hint.textContent.includes('复刻成功'))
  })
  observe(q('#level'),()=>{marker.lastChild.nodeValue=q('#level').textContent.startsWith('自由')?'自由改编':'还原片段'})
  observe(q('#title'),()=>{more.open=false;extra.open=false;guide.open=false})
  next.addEventListener('click',()=>window.scrollTo(0,0))
 }
 if(page==='软件跟练'){
  const card=q('#card'),material=q('#material'),check=q('#check'),line=q('.stepMeter')
  const note=fold('旧版练习说明',card.firstElementChild)
  const title=box('walkTitle',q('#tag'),q('#heading'))
  const checkBox=box('walkCheck',check,q('.selfNote'))
  const help=q('.helpRow'),detail=q('#detail')
  detail.dataset.inlineHelp=''
  help.append(note)
  const ending=q('#ending'),footer=q('#card footer')
  const copy=q('#step')
  const visual=box('deviceGuide')
  visual.innerHTML='<svg viewBox="842 130 188 86" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="M850 140h76v50h-76zM875 204h26M888 190v14M940 165h24l-7-7m7 7-7 7M980 190v-12a20 20 0 0 1 40 0v12"/><path d="M978 177h8v14h-8zM1014 177h8v14h-8z"/></svg>'
  title.append(visual)
  observe(title.querySelector('#heading'),()=>{visual.hidden=!(q('#menu').value==='0'&&q('#bar').value===1);note.open=false})
  card.replaceChildren(title,copy,material,checkBox,help,ending,footer)
  line.removeAttribute('aria-hidden');line.setAttribute('aria-label','本课操作步骤')
  q('#bar').setAttribute('aria-label','本课进度')
  const audio=q('#audio')
  audio.addEventListener('playing',()=>main.classList.add('stepReady'))
  const update=()=>{
   main.classList.remove('stepReady')
   const item=lessons[+q('#menu').value]
   if(!item)return
   line.replaceChildren(...item.slice(2).map(([name],i)=>{
    const b=make('button','walkJump')
    b.type='button';b.title=name;b.setAttribute('aria-label','第 '+(i+1)+' 步 '+name)
    if(i+1===q('#bar').value)b.setAttribute('aria-current','step')
    b.append(make('i','',String(i+1)),make('b','',name))
    b.onclick=()=>go(+q('#menu').value,i)
    return b
   }))
  }
  observe(q('#pos'),update)
 }
},{once:true})
