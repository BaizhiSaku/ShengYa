const {ipcRenderer:ipc}=require('electron')
const classroom=process.isMainFrame&&decodeURI(location.pathname)==='/lab/学程.html'
let openPiano
if(classroom){
 const {contextBridge}=require('electron')
 let enabled=false
 contextBridge.exposeInMainWorld('syPiano',{
  listen(fn){openPiano=()=>{enabled=true;fn({type:'open'})};ipc.on('piano-event',(_,m)=>fn(m))},
  request(ip){if(enabled||ip==='restore')return ipc.invoke('piano-open',ip)},
  send(m){ipc.send('piano-send',m)}
 })
}
if(process.isMainFrame)window.addEventListener('DOMContentLoaded',()=>{
 const root=document.documentElement
 // Keep an intentional selection available for Ctrl+C and the context menu.
 window.addEventListener('pointerdown',e=>{
  if(e.button===0)root.toggleAttribute('data-copy-prose',e.altKey)
 },true)
 const report=()=>ipc.send('theme',root.dataset.theme==='dark')
 new MutationObserver(report).observe(root,{attributes:true,attributeFilter:['data-theme']})
 report()
 function button(id,label,text){
  const b=document.createElement('button')
  b.type='button';b.title=label;b.ariaLabel=label;b.textContent=text;b.dataset.win=id
  b.onclick=()=>ipc.send('bar',id)
  return b
 }
 // Keep native text editing and modal dismissal ahead of window commands.
 window.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing||e.keyCode===229||e.altKey||e.metaKey||e.repeat)return
  if(e.key==='F11'&&!e.ctrlKey&&!e.shiftKey){
   e.preventDefault();e.stopImmediatePropagation();ipc.send('bar','full');return
  }
  const editing=e.composedPath().some(n=>n.isContentEditable||n.matches?.('input,textarea,select,[role=textbox]'))
  const layer=document.querySelector('dialog[open],:popover-open,#unitRail:not([hidden]),.syNav details[open]')
  const dock=document.querySelector('#sy-toolbox')?.shadowRoot
  if(layer||dock?.querySelector('dialog[open],:popover-open'))return
  if(e.ctrlKey&&!e.shiftKey&&e.key==='Home'&&!editing){
   e.preventDefault();e.stopImmediatePropagation();ipc.send('bar','home')
  }
  if(e.key==='Escape'&&!e.ctrlKey&&root.classList.contains('fullWin')&&!editing&&!dock?.querySelector('#float.open')&&!root.hasAttribute('data-file-hover')){
   e.preventDefault();e.stopImmediatePropagation();ipc.send('bar','full')
  }
 },true)
 // Once a menu is open, move directly between neighbouring headings.
 const panels=()=>[...document.querySelectorAll('.syNav > details')].filter(d=>d.offsetWidth)
 const pick=(d,keyboard)=>{
  for(const x of panels())x.open=x===d
  if(keyboard)d.querySelector('.navPop a,.navPop button')?.focus({preventScroll:true})
 }
 document.addEventListener('pointerover',e=>{
  const h=e.target.closest?.('.syNav > details > summary')
  if(e.pointerType==='mouse'&&h&&!h.parentElement.open&&panels().some(x=>x.open))pick(h.parentElement,false)
 })
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.defaultPrevented)return
  const d=e.target.closest?.('.syNav > details')
  if(!d)return
  const dirs=panels(),n=dirs.indexOf(d)
  const entries=[...d.querySelectorAll('.navPop a,.navPop button:not(:disabled)')],i=entries.indexOf(e.target)
  const key=e.key
  if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Escape','Home','End'].includes(key))return
  e.preventDefault();e.stopImmediatePropagation()
  if(key==='Escape'){d.open=false;d.querySelector('summary').focus({preventScroll:true});return}
  if(key==='ArrowRight'||key==='ArrowLeft')return pick(dirs[(n+(key==='ArrowRight'?1:-1)+dirs.length)%dirs.length],true)
  d.open=true
  const end=entries.length-1
  const next=key==='Home'?0:key==='End'?end:key==='ArrowUp'?(i<=0?end:i-1):(i===end?0:i+1)
  entries[next]?.focus()
 },true)
 const tools=document.createElement('div')
 tools.id='windowTools'
 const out=button('out','缩小 (Ctrl+−)','−'),reset=button('reset','恢复原大小 (Ctrl+0)','100%'),plus=button('in','放大 (Ctrl++)','+'),full=button('full','全屏 (F11)','')
 full.innerHTML='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 8V3h5m4 0h5v5m0 4v5h-5m-4 0H3v-5"/></svg>'
 tools.append(out,reset,plus,full)
 // 所有页面共用同一枚可聚焦的品牌按钮。课堂页切换时连同监听器一起移动。
 const menu=button('menu','声芽菜单 (Alt)','')
 menu.className='syLogo'
 const mark=document.querySelector('.syHeader .syLogo .mark')?.cloneNode(true)||document.createElement('span')
 mark.className='mark'
 if(!mark.firstChild)mark.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V10M12 15C5 15 3 11 3 5c6 0 9 3 9 10ZM12 11c0-6 4-9 10-9 0 6-4 9-10 9Z"/></svg>'
 mark.setAttribute('aria-hidden','true')
 const word=document.createElement('span')
 word.className='appName';word.textContent='声芽'
 menu.append(mark,word)
 mountMenu(menu,ipc)
 const exports=button('exports','打开导出文件夹 (Ctrl+Shift+E)','打开导出文件夹')
 const toolbox=button('tools','工具 (Alt+Shift+M)','工具')
 toolbox.onclick=()=>document.dispatchEvent(new Event('sy-tools'))
 document.addEventListener('sy-tool-focus',()=>ipc.send('tool-focus'))
 document.addEventListener('sy-tool-theme',()=>ipc.send('tool-theme',root.dataset.theme==='dark'))
 function attach(){
  const header=document.querySelector(root.classList.contains('tutorial')?'.tutBar':'.syHeader')
  if(!header)return
  if(tools.parentNode!==header)header.append(tools)
  const logo=header.querySelector('a.syLogo')
  if(logo)logo.replaceWith(menu)
  else if(menu.parentNode!==header)header.prepend(menu)
  const pop=document.querySelector('.syNav > details:nth-child(3) .navPop')
  if(pop&&!pop.contains(exports))pop.append(exports)
  const shadow=document.querySelector('#sy-toolbox')?.shadowRoot
  if(shadow&&tools.firstElementChild!==toolbox){tools.prepend(toolbox);toolbox.hidden=true}
  if(shadow&&!shadow.querySelector('#desktopGuard')){
   const style=document.createElement('style');style.id='desktopGuard'
   style.textContent='#float.closed{display:none!important}#float,#float.open{top:clamp(calc(var(--desktopH) + 5px),var(--desired,0px),100vh)!important;max-height:calc(100dvh - var(--desktopH) - 10px)!important}:host([docked]) #float.open{top:calc(var(--desktopH) + 5px)!important;height:calc(100dvh - var(--desktopH) - 10px)!important}'
   shadow.append(style)
   const box=shadow.querySelector('#float')
   const sync=()=>{const y=box.style.top||'0px';if(box.style.getPropertyValue('--desired')!==y)box.style.setProperty('--desired',y)}
   if(box){sync();new MutationObserver(sync).observe(box,{attributes:true,attributeFilter:['style']})}
  }
 }
 attach()
 new MutationObserver(attach).observe(root,{attributes:true,attributeFilter:['class']})
 document.addEventListener('lessonready',()=>queueMicrotask(attach))
 window.addEventListener('load',attach)
 let ratio=1
 function size(){root.classList.toggle('smallWin',innerWidth*ratio<1050);root.classList.toggle('tinyWin',innerWidth*ratio<870)}
 window.addEventListener('resize',size)
 ipc.on('status',(_,zoom,isFull)=>{
  ratio=zoom/100
  root.style.setProperty('--inverse',String(1/ratio))
  root.classList.toggle('fullWin',isFull);size();window.dispatchEvent(new Event('sy-zoom'))
  reset.textContent=zoom+'%';out.disabled=zoom<=70;plus.disabled=zoom>=180
  full.ariaLabel=full.title=isFull?'退出全屏 (F11)':'全屏 (F11)'
 })
 ipc.send('bar','ready')
})





// 声芽菜单，独立样式避免和课堂、编辑器里的同名控件冲突。
function mountMenu(trigger,ipc){
 const root=document.documentElement, panel=document.createElement('div')
 panel.id='appMenu';panel.popover='manual';panel.setAttribute('role','dialog');panel.setAttribute('aria-label','声芽菜单')
 document.body.append(panel)
 const view=panel.attachShadow({mode:'open'})
 view.innerHTML=`<style>:host{font:14px/1.3 "Microsoft YaHei UI","Microsoft YaHei",sans-serif}
*{box-sizing:border-box}
.menu{width:560px;max-width:100%;padding:14px;color:var(--text);background:var(--sheet)}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
.cols>div+div{padding-left:14px;border-left:1px solid var(--line)}
h3{margin:0 0 4px;padding:0 10px;font-size:12px;font-weight:600;color:var(--sub)}
section+section{margin-top:10px;padding-top:10px;border-top:1px solid var(--line)}
button{position:relative;display:flex;align-items:center;gap:10px;width:100%;height:36px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:inherit;font:inherit;text-align:left;white-space:nowrap;cursor:pointer;transition:box-shadow .12s}
button:hover{background:var(--mist)}
button:active{background:var(--paper)}
button:focus-visible,input:focus-visible{outline:2px solid var(--amber);outline-offset:-2px}
button[aria-current]{background:var(--nav-hover);font-weight:600}
button[aria-current]::before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:3px;border-radius:2px;background:var(--amber)}
button[aria-pressed=true]{background:var(--green);color:var(--on)}
i{flex:none;display:grid;place-items:center;width:20px;height:20px;color:var(--green)}
i svg{width:100%;height:100%}
[aria-pressed=true] i{color:inherit}
small{margin-left:auto;font-size:12px;color:var(--sub)}
.tools{display:grid;grid-template-columns:1fr 1fr;gap:2px}
footer{display:flex;align-items:center;gap:4px;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}
footer button{width:auto;gap:6px}
footer input{width:92px;margin:0 auto 0 2px;accent-color:var(--green);cursor:pointer}
footer .set{border:1px solid var(--line);background:transparent;font-weight:600}
footer .set:hover{background:var(--mist)}
@media(prefers-reduced-motion:reduce){button{transition:none}
}
</style><div class="menu"><div class="cols"><div><section><h3>学习</h3><button data-cmd="home"><i></i>学习地图</button>
<button data-cmd="first"><i></i>第一课</button><button data-cmd="review"><i></i>复习题库</button>
<button data-cmd="part1"><i></i>音乐基础</button>
<button data-cmd="part2"><i></i>进阶学习</button>
<button data-cmd="part3"><i></i>独立实践</button>
</section><section><h3>练与写</h3><button data-cmd="studio"><i></i>创作室</button>
${classroom?'<button data-cmd="piano"><i></i>连接手机 / iPad</button>':''}<button data-cmd="importFile"><i></i>导入文件</button><button data-cmd="ear"><i></i>听觉实验室</button>
</section></div><div><section><h3>工具</h3><div class="tools"><button data-tool="导航"><i></i>导航</button>
<button data-tool="笔记"><i></i>笔记</button>
<button data-tool="词典"><i></i>词典</button>
<button data-tool="试作"><i></i>试作</button>
<button data-tool="音乐"><i></i>音乐</button>
<button data-tool="项目"><i></i>项目</button>
</div></section><section><h3>文件夹</h3><button data-cmd="exports"><i></i>导出的作品<small>打开 ↗</small></button>
<button data-cmd="data"><i></i>学习资料<small>打开 ↗</small></button>
</section></div></div><footer><button data-cmd="mute" aria-label="静音" aria-pressed="false"><i></i></button>
<input type="range" min="0" max="100" value="70" aria-label="课堂音量"><button class="set" data-tool="设置"><i></i>设置</button>
<button data-cmd="more">编辑与窗口</button>
<button data-cmd="guide" title="使用指南 (F1)">使用指南</button>
<button data-cmd="quit">退出</button>
</footer></div>`
 const get=s=>view.querySelector(s),find=id=>get('[data-cmd="'+id+'"]')
 const main=get('.menu'),grid=get('.cols'),range=get('input'),mute=find('mute'),more=find('more')
 const style=document.createElement('style')
 style.textContent=`
 :host{position:fixed;inset:0 auto auto 0;box-sizing:border-box;width:min(560px,calc(100vw * var(--inverse,1) - 24px));max-width:none;max-height:calc(100dvh * var(--inverse,1) - 80px);margin:0;padding:0;border:1px solid var(--line);border-radius:14px;box-shadow:0 16px 45px #08142638,0 3px 9px #091c3121;background:var(--sheet);color:var(--text);overflow:auto;overscroll-behavior:contain;zoom:var(--inverse,1);app-region:no-drag}
 :host *{app-region:no-drag}
 [hidden]{display:none!important}
 h3{letter-spacing:.08em;font-size:13px;color:var(--sub)}
 button{font-size:15px;height:38px}
 button:hover{background:color-mix(in srgb,var(--green) 12%,var(--sheet))}
 i svg{width:18px;height:18px}
 .tools{gap:5px}.tools button{background:transparent;border:1px solid var(--border);height:41px}
 .tools button:hover{border-color:var(--green);background:var(--nav-hover)}
 [data-cmd=quit]:hover{background:color-mix(in srgb,var(--bad) 10%,var(--sheet));color:var(--bad)}
 footer button{padding:0 6px;font-size:14px}
 footer input{background:transparent;min-width:52px;max-width:84px;margin:0}
 footer output{min-width:39px;color:var(--sub);font-variant-numeric:tabular-nums;font-size:12px}
 .set{margin-left:auto}footer{flex-wrap:wrap}
 .key{margin-left:auto;letter-spacing:0;font:12px system-ui;color:var(--sub)}
 .more button{justify-content:space-between}
 .more button:last-child{margin-bottom:0}
 @media(max-height:630px){
  .menu{padding:9px 12px}
  .cols button{height:31px}
  .tools button{height:35px}
  h3{margin-bottom:2px}
  section+section{margin-top:6px;padding-top:6px}
  footer{margin-top:7px;padding-top:6px}
 }
 @media(prefers-reduced-motion:no-preference){:host(:popover-open){animation:show .12s ease-out}@keyframes show{from{opacity:0;transform:translateY(-4px)}}}
 `
 view.append(style)
 const paths={
 importFile:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
 home:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 review:'M4 4h16v16H4zM8 9l2 2 5-5M8 16h8',
 first:'M8 5l11 7-11 7z',part1:'M4 18v-5m5 5V7m5 11V3m5 15v-8',
 part2:'M3 8h18M3 13h12M3 18h7m8-6 3 3-3 3',
 part3:'M5 21V3m0 1c6-4 8 4 15 0v10c-7 4-9-4-15 0',
 studio:'M10 16V4l10-2v7M10 16a3 3 0 1 1-3-3h3m3 6 7-7 2 2-7 7-3 .5z',
 piano:'M2 5h20v14H2zM7 5v14m5-14v14m5-14v14M6 6v6h2V6m8 0v6h2V6',
 ear:'M5 10a7 7 0 1 1 12 5c-2 2-1 6-6 6a4 4 0 0 1-4-4m2-7a3 3 0 1 1 5 2l-2 3',
 导航:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16 8l-2 6-6 2 2-6z',
 笔记:'M6 3h13v18H6zM3 7h4m-4 5h4m-4 5h4m4-9h4m-4 4h4',
 词典:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14',
 试作:'m4 15 12-12 5 5L9 20l-6 1zM13 6l5 5M4 15l5 5',
 音乐:'M9 17V5l12-2v12M9 17a3 3 0 1 1-3-3h3m12 1a3 3 0 1 1-3-3h3M9 9l12-2',
 项目:'M3 19V5h7l2 3h9v11zM3 11h18',
 设置:'M4 6h5m4 0h7M4 12h10m4 0h2M4 18h3m4 0h9M9 4h4v4H9zm5 6h4v4h-4zm-7 6h4v4H7z',
 exports:'M3 15v5h18v-5M12 15V3m-5 5 5-5 5 5',
 data:'M3 19V5h7l2 3h9v11zM3 11h18',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 muted:'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6'
 }
 function icon(el,key){el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'}
 for(const i of view.querySelectorAll('i'))icon(i,i.parentNode.dataset.cmd||i.parentNode.dataset.tool)
 const extra=document.createElement('div');extra.className='cols more';extra.hidden=true;grid.after(extra)
 function shortcut(b,k){const s=document.createElement('span');s.className='key';s.textContent=k;b.append(s)}
 shortcut(find('importFile'),'Ctrl + O')
 shortcut(find('home'),'Ctrl + Home');shortcut(find('studio'),'Ctrl + Shift + M')
 for(const [name,items] of [['编辑',[['undo','撤销','Ctrl + Z'],['redo','重做','Ctrl + Y'],['cut','剪切','Ctrl + X'],['copy','复制','Ctrl + C'],['paste','粘贴','Ctrl + V'],['selectAll','全选','Ctrl + A'],['help','关于声芽','']]],['窗口',[['back','后退','Alt + ←'],['forward','前进','Alt + →'],['in','放大','Ctrl + +'],['out','缩小','Ctrl + −'],['reset','实际大小','Ctrl + 0'],['full','切换全屏','F11'],['close','关闭窗口','Ctrl + W']]]]){
  const group=document.createElement('div'),head=document.createElement('h3');head.textContent=name;group.append(head);extra.append(group)
  for(const [id,label,key] of items){const b=document.createElement('button');b.dataset.cmd=id;b.textContent=label;shortcut(b,key);group.append(b)}
 }
 const output=document.createElement('output');range.after(output)
 const volume=()=>document.querySelector('input#vol,input#volume')
 let remembered=0,previous=null
 function syncVolume(){
  const v=volume(),max=Number(v?.max)||1
  const val=Number(v?.value??localStorage.getItem('sy6.volume')??.28)
  range.max=max;range.step=v?.step||.01;range.value=val
  if(val>0)remembered=val
  output.value=Math.round(val/max*100)+'%';range.setAttribute('aria-valuetext',output.value)
  mute.title=val?'静音':'取消静音';mute.ariaLabel=mute.title;mute.setAttribute('aria-pressed',String(!val))
  icon(mute.firstElementChild,val?'mute':'muted')
 }
 function changeVolume(){
  const v=volume()
  if(v){v.value=range.value;for(const t of ['input','change'])v.dispatchEvent(new Event(t,{bubbles:true}))}
  localStorage.setItem('sy6.volume',range.value);syncVolume()
 }
 range.oninput=changeVolume
 function switchPane(on){grid.hidden=on;extra.hidden=!on;more.textContent=on?'返回菜单':'编辑与窗口';more.setAttribute('aria-expanded',String(on));panel.scrollTop=0}
 const shown=()=>panel.matches(':popover-open')
 function position(){
  if(!shown())return
  const box=trigger.getBoundingClientRect(),scale=Number(root.style.getPropertyValue('--inverse'))||1
  const x=Math.max(12,Math.min(box.left/scale,innerWidth/scale-panel.offsetWidth-12))
  panel.style.left=x+'px';panel.style.top=(box.bottom/scale+18)+'px'
 }
 function close(focus=true){
  if(!shown())return
  panel.hidePopover();trigger.setAttribute('aria-expanded','false');ipc.send('menu-state',false)
  if(focus)(previous?.isConnected?previous:trigger).focus({preventScroll:true})
 }
 function toggle(){
  if(shown())return close()
  if(!trigger.isConnected)return
  previous=document.activeElement===document.body?trigger:document.activeElement
  document.querySelectorAll('.syNav details[open]').forEach(d=>d.open=false)
  switchPane(false);syncVolume()
  if(classroom)find('piano').lastChild.textContent=window.document.documentElement.dataset.pianoOnline==='yes'?'管理钢琴 · 已连接':'连接手机 / iPad'
  const current=root.dataset.page==='学程'?(location.hash==='#NB1'?'first':location.hash.match(/^#(?:part|unit)([1-3])/)?.[1]?'part'+location.hash.match(/^#(?:part|unit)([1-3])/)[1]:root.classList.contains('syMap')?'home':''):({'创作室':'studio','听觉实验室':'ear'})[root.dataset.page]
  view.querySelectorAll('[aria-current]').forEach(n=>n.removeAttribute('aria-current'))
  if(current)find(current)?.setAttribute('aria-current','page')
  panel.showPopover();trigger.setAttribute('aria-expanded','true');ipc.send('menu-state',true);position()
  find(current||'home')?.focus({preventScroll:true})
 }
 trigger.setAttribute('aria-controls',panel.id);trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-haspopup','dialog')
 trigger.onmousedown=e=>e.preventDefault()
 trigger.onclick=toggle;ipc.on('toggle-menu',toggle)
 // 只有单按左 Alt 才切换菜单，组合键和切换应用时取消。
 let solo=false
 const cancel=()=>{solo=false}
 ipc.on('cancel-solo-alt',cancel)
 window.addEventListener('blur',cancel)
 window.addEventListener('pointerdown',cancel,true)
 window.addEventListener('keydown',e=>{
  if(e.key!=='Alt'){cancel();return}
  if(!e.repeat)solo=e.code!=='AltRight'&&!e.ctrlKey&&!e.shiftKey&&!e.metaKey
 },true)
 window.addEventListener('keyup',e=>{
  if(e.key!=='Alt')return
  if(solo){e.preventDefault();toggle()}
  cancel()
 },true)
 view.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b||!shown())return
  const {cmd,tool}=b.dataset
  if(cmd==='mute'){range.value=+range.value?0:remembered||Math.min(.28,+range.max);changeVolume();return}
  if(cmd==='more'){switchPane(extra.hidden);(extra.hidden?grid:extra).querySelector('button').focus();return}
  close()
  if(cmd==='importFile')return document.dispatchEvent(new Event('sy-import-file'))
  if(cmd==='guide')return document.dispatchEvent(new Event('sy-guide'))
  if(cmd==='review')return document.dispatchEvent(new Event('sy-review'))
  if(cmd==='piano'&&e.isTrusted)return openPiano?.()
  if(tool)document.dispatchEvent(new CustomEvent('sy-open-tool',{detail:tool}))
  else if(['in','out','reset','full'].includes(cmd))ipc.send('bar',cmd)
  else ipc.send('app-command',cmd)
 })
 document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(panel)&&!trigger.contains(e.target))close(false)},true)
 window.addEventListener('blur',()=>close(false))
 window.addEventListener('resize',position)
 window.addEventListener('hashchange',()=>close(false))
 window.addEventListener('keydown',e=>{
  if(!shown())return
  e.stopPropagation()
  if(e.key==='Escape'){e.preventDefault();close();return}
  if(e.key==='Alt'||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.target===panel&&view.activeElement===range&&e.key.startsWith('Arrow'))return
  const nodes=[...view.querySelectorAll('button,input')].filter(n=>n.offsetWidth&&!n.disabled)
  const i=nodes.indexOf(view.activeElement)
  let next
  if(e.key==='Tab')next=nodes[(i+(e.shiftKey?-1:1)+nodes.length)%nodes.length]
  else if(e.key==='Home')next=nodes[0]
  else if(e.key==='End')next=nodes.at(-1)
  else if(e.key.startsWith('Arrow')&&i>=0){
   const center=n=>{const r=n.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}
   const a=center(nodes[i]),axis=Number(['ArrowUp','ArrowDown'].includes(e.key)),dir=['ArrowUp','ArrowLeft'].includes(e.key)?-1:1
   let best=Infinity
   for(const n of nodes){
    const c=center(n),along=(c[axis]-a[axis])*dir,across=Math.abs(c[1-axis]-a[1-axis])
    if(along>6&&along+across*3<best){next=n;best=along+across*3}
   }
  }else return
  e.preventDefault();next?.focus()
 },true)
}



