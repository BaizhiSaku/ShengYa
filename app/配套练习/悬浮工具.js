import {modelCenter} from './模型中心.js'
import {attachmentUI} from './模型附件.js'
import {voiceInput} from './语音输入.js'
import {pianoWindow} from './电脑琴键.js'
import {libraryLevel} from './曲库音量.js'
import {inspectMusic,stopMusic} from './谱面工作台.js'
const host=document.createElement('div')
host.id='sy-toolbox';document.body.append(host)
const shadow=host.attachShadow({mode:'open'})
shadow.innerHTML='<link rel="stylesheet" href="/lab/工具窗.css"><div class="closed" id="float"><button id="handle" title="拖动可移动声芽工具，Alt+Shift+M 显示或收起"><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M8 20V6L23 3V17M8 10L23 7"/><ellipse cx="5" cy="21" rx="3.5" ry="2.8"/><ellipse cx="20" cy="18" rx="3.5" ry="2.8"/></svg>工具</button><div class="bar" hidden><strong><span>⠿</span> 声芽工具</strong><div><button id="min">收起</button> <button id="hide">隐藏</button></div></div><nav class="tabs" hidden></nav><div class="wrap" hidden><div id="body"></div></div></div><div id="toast" role="status" hidden></div>'
let remoteRoot=null
const $=s=>remoteRoot?.querySelector(s)||shadow.querySelector(s),box=$('#float'),handle=$('#handle'),body=$('#body'),tabs=$('.tabs')
const el=(p,tag,text='',cls='')=>{let n=document.createElement(tag);n.className=cls;n.textContent=text;p.append(n);return n}
const btn=(p,text,fn,cls='')=>{let b=el(p,'button',text,cls);b.type='button';b.onclick=async()=>{try{await fn(b)}catch(e){toast(e.message)}};return b}
const row=p=>el(p,'div','','row'),card=p=>el(p,'section','','card')
const field=(p,label,val='',type='text')=>{let l=el(p,'label',label,'field'),input=el(l,type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.value=val||'';return input}
const link=(p,title,href)=>{let a=el(p,'a',title);a.href=href;return a}
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const pretty=t=>new Date(t).toLocaleString('zh-CN',{hour12:false})
let tipTimer
function toast(t){const a=$('#toast');a.textContent=t;a.hidden=false;clearTimeout(tipTimer);tipTimer=setTimeout(()=>a.hidden=true,3800)}
async function api(route,data,signal){
 const r=await fetch('/api/tool/'+route,data===undefined?{signal}:{method:'POST',headers:{'Content-Type':'application/json','X-Shengya-Tool':'1'},body:JSON.stringify(data),keepalive:['note','update'].includes(route)&&JSON.stringify(data).length<10000,signal})
 const d=await r.json();if(!r.ok||d.error)throw Error(d.error||'本地服务没有响应');return d
}
const at=()=>decodeURIComponent(location.pathname.split('/').at(-1))+location.search+location.hash
const title=()=>document.querySelector('#lessonPage:not([hidden]) #title,#lesson:not([hidden]) #title,#mission:not([hidden]) h1,#heading,#home:not([hidden]) #welcome')?.textContent||document.documentElement.dataset.page||document.title
const pref=key=>localStorage.getItem('sy6.'+key),put=(key,val)=>localStorage.setItem('sy6.'+key,val)
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
function place(x,y){box.style.right='auto';box.style.left=clamp(x,6,innerWidth-box.offsetWidth-6)+'px';box.style.top=clamp(y,6,innerHeight-box.offsetHeight-6)+'px'}
let opened=false,active='导航',serial=0,clean=[],lastFocus,skipClick=false,currentId='',catalog=null
// 独立窗口只接管工具的显示。控件、课程记录和自动保存始终由原课堂维护。
const desktop=location.protocol==='shengya:'&&window===window.top
const bar=$('.bar'),notice=$('#toast')
let floating=null,remoteHost=null
const split=btn(bar.lastElementChild,'独立窗口',()=>floating?returnTools():detach())
split.id='detach';split.hidden=!desktop
bar.lastElementChild.prepend(split)
function syncTheme(){
 if(!remoteHost)return
 remoteHost.toggleAttribute('dark',host.hasAttribute('dark'))
 host.dispatchEvent(new CustomEvent('sy-redraw-charts',{detail:remoteRoot}))
 document.dispatchEvent(new Event('sy-tool-theme'))
}
new MutationObserver(syncTheme).observe(host,{attributes:true,attributeFilter:['dark']})
function syncButtons(){
 split.textContent=floating?'收回主窗口':'独立窗口'
 split.title=floating?'将工具放回声芽主窗口':'在独立窗口中打开，可拖到另一块显示器'
 host.toggleAttribute('separate',!!floating)
 for(const b of document.querySelectorAll('.syQuick [data-tab]')){
  b.setAttribute('aria-pressed',String(opened&&b.dataset.tab===active))
 }
 if(floating)floating.document.title='声芽'
}
function returnTools(saveMode=true,closing=false){
 const old=floating
 if(!old)return
 floating=null;remoteHost=null;remoteRoot=null
 shadow.append(box,notice)
 if(saveMode)put('utilityMode','inside')
 syncButtons();syncDock();position()
 if(!closing&&!old.closed)old.close()
}
function raiseTools(){
 if(!floating)return
 floating.focus();document.dispatchEvent(new Event('sy-tool-focus'))
}
function detach(){
 if(floating&&!floating.closed){raiseTools();return}
 const w=window.open('about:blank','shengya-tools')
 if(!w){toast('未能打开独立窗口，已保留在主窗口内。');return}
 floating=w
 const doc=w.document
 doc.open();doc.write('<!doctype html><meta charset=utf-8><title>声芽</title><body></body>');doc.close()
 pianoWindow(w)
 doc.documentElement.lang='zh-CN'
 doc.body.style.cssText='margin:0;overflow:hidden'
 remoteHost=doc.createElement('div')
 remoteHost.id='sy-toolbox';remoteHost.setAttribute('separate','')
 doc.body.append(remoteHost)
 remoteRoot=remoteHost.attachShadow({mode:'open'})
 const css=doc.createElement('link');css.rel='stylesheet';css.href=new URL('/lab/工具窗.css',location.href).href
 remoteRoot.append(css,box,notice)
 css.onerror=()=>{if(floating===w){returnTools();toast('工具样式未加载，已收回主窗口。')}}
 w.addEventListener('pagehide',()=>{
  if(floating===w){returnTools(false,true);close()}
 },{once:true})
 if(desktop)desktopFiles(w)
 w.addEventListener('keydown',e=>{
  if(e.isComposing||e.repeat||e.defaultPrevented||e.keyCode===229)return
  if(e.key==='Escape'&&(remoteRoot?.querySelector('dialog[open],:popover-open')||w.document.documentElement.hasAttribute('data-file-hover')))return
  if(e.key==='Escape'||(e.altKey&&e.shiftKey&&e.code==='KeyM')||(e.ctrlKey&&e.key==='w')){e.preventDefault();close()}
 },true)
 put('utilityMode','outside');syncTheme();syncButtons();syncDock()
 w.focus()
}
box.addEventListener('click',e=>{
 const a=e.target.closest('a[href]')
 if(!floating||!a||a.download||a.hasAttribute('download'))return
 const u=new URL(a.href,location.href)
 if(u.origin!==location.origin||!u.pathname.startsWith('/lab/')||!u.pathname.endsWith('.html'))return
 e.preventDefault();e.stopPropagation()
 close();location.href=u.href
},true)
document.addEventListener('sy-asset-project',e=>{const {id,view,track}=e.detail||{};if(/^[a-f0-9-]{36}$/.test(id))show('项目',id,{view,track})})
function chooseTab(tab){
 if(tab==='词典'&&!desktop){lexicon.then(open=>open?.());return}
 if(opened&&active===tab){if(floating)raiseTools();else close();return}
 show(tab)
}
document.addEventListener('sy-tools',()=>opened?close():show(active,active==='项目'&&currentId?currentId:null))
document.addEventListener('sy-open-tool',e=>{
 const tab=e.detail
 if(tab==='词典'&&!desktop){chooseTab(tab);return}
 if(tab!=='词典'&&!tabNames.includes(tab))return
 if(opened&&active===tab){raiseTools();return}
 show(tab)
})
document.addEventListener('sy-close-tool',()=>{if(opened)close()})
function shortcuts(){
 if(!document.querySelector('.tutPages')||document.querySelector('.syQuick'))return
 const sheet=el(document.head,'link');sheet.rel='stylesheet';sheet.href='/lab/快捷工具.css'
 const wrap=el(document.body,'div','','syQuick')
 wrap.setAttribute('role','group');wrap.setAttribute('aria-label','课堂常用工具')
 const icons={
  笔记:'M6 3h13v18H6zM3 7h4m-4 5h4m-4 5h4m4-9h4m-4 4h4',
  词典:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14',
  试作:'m4 15 12-12 5 5L9 20l-6 1zM13 6l5 5M4 15l5 5',
  音乐:'M9 17V5l12-2v12M9 17a3 3 0 1 1-3-3h3m12 1a3 3 0 1 1-3-3h3M9 9l12-2',
  项目:'M3 19V5h7l2 3h9v11zM3 11h18'
 }
 for(const group of [['笔记','词典'],['试作','音乐','项目']]){
  const rail=el(wrap,'div')
  for(const tab of group){
   const b=btn(rail,'',()=>chooseTab(tab))
   b.title=({笔记:'本课笔记与自评',词典:'术语词典',音乐:'音乐导入与扒谱',试作:'导入试作',项目:'文章与歌曲项目'})[tab]
   b.setAttribute('aria-label',b.title);b.dataset.tab=tab
   b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[tab]+'"/></svg><span>'+tab+'</span>'
  }
 }
 const foot=document.querySelector('.tutPages')
 function fit(){
  const prev=document.querySelector('.turnPrev'),next=document.querySelector('.turnNext')
  if(!prev||!next||!foot.firstElementChild)return
  const left=prev.getBoundingClientRect().right+12,right=next.getBoundingClientRect().left-12
  wrap.style.left=left+'px';wrap.style.right=(innerWidth-right)+'px'
  const pages=[...foot.parentElement.querySelectorAll('.railOpen,.tutPages > button')].filter(el=>el.offsetWidth)
  if(!pages.length){wrap.dataset.size='hide';return}
  const room=Math.min((pages[0].getBoundingClientRect().left-left)/2,(right-pages.at(-1).getBoundingClientRect().right)/3)
  wrap.dataset.size=room>=80?'wide':room>=40?'icons':'hide'
 }
 const resize=new ResizeObserver(fit)
 for(const el of [foot,foot.parentElement,document.querySelector('.turnPrev'),document.querySelector('.turnNext')])if(el)resize.observe(el)
 new MutationObserver(fit).observe(foot,{childList:true})
 // 在 Electron 缩放变化时立即重新计算，避免等到下一帧或下一次窗口 resize。
 window.addEventListener('sy-zoom',fit)
 window.addEventListener('resize',fit)
 document.fonts.ready.then(fit)
 fit();syncButtons()
}
document.addEventListener('lessonready',()=>queueMicrotask(shortcuts))
window.addEventListener('load',shortcuts)
shortcuts()

function syncDock(){
 const root=document.documentElement
 const dock=!floating&&opened&&innerWidth>=1100&&['笔记','导航'].includes(active)&&!!document.getElementById('lessonPage')?.courseRecord
 host.toggleAttribute('docked',dock)
 if(root.hasAttribute('data-docked')!==dock){
   root.toggleAttribute('data-docked',dock)
   document.dispatchEvent(new Event('sy-dock'))
 }
 $('#min').textContent=innerWidth<760?'返回课堂':'收起'
}
document.addEventListener('sy-theme-toggle',()=>{theme(pref('theme')!=='dark');if(opened&&['导航','设置'].includes(active))show(active)})
document.addEventListener('sy-notes',()=>chooseTab('笔记'))
window.addEventListener('resize',syncDock)
const pos=()=>JSON.parse(pref(opened?'panel':'button')||'null')
function position(){
 if(floating)return
 const p=pos()
 const x=p?p[0]*(innerWidth-box.offsetWidth):innerWidth-box.offsetWidth-13
 const y=p?p[1]*(innerHeight-box.offsetHeight):opened?(innerHeight-box.offsetHeight)/2:11
 place(x,y)
}
function theme(dark){document.documentElement.dataset.theme=dark?'dark':'light';host.toggleAttribute('dark',dark);put('theme',dark?'dark':'light')}
theme(pref('theme')==='dark')
function drag(node){
 node.onpointerdown=e=>{
 if(floating||host.hasAttribute('docked')||e.button!==0||node!==handle&&e.target.closest('button'))return
 const x=e.clientX,y=e.clientY,r=box.getBoundingClientRect()
 let moved=false
 node.setPointerCapture(e.pointerId)
 node.onpointermove=m=>{const dx=m.clientX-x,dy=m.clientY-y;if(!moved&&Math.abs(dx)+Math.abs(dy)<5)return;moved=true;box.classList.remove('hiddenEdge');place(r.left+dx,r.top+dy)}
 node.onpointerup=node.onpointercancel=()=>{node.onpointermove=null
 if(moved){const p=box.getBoundingClientRect();put(opened?'panel':'button',JSON.stringify([p.left/Math.max(1,innerWidth-p.width),p.top/Math.max(1,innerHeight-p.height)]))
 if(node===handle){put('hidden','0');skipClick=true;setTimeout(()=>skipClick=false,100)}}
 }
 }
}
drag(handle);drag($('.bar'));window.addEventListener('resize',position)
$('link').addEventListener('load',()=>requestAnimationFrame(position))
new ResizeObserver(()=>{if(box.offsetWidth&&box.offsetHeight)position()}).observe(box)
function clear(){
 serial++;for(const f of clean.reverse())f();clean=[];stopMusic()
 body.replaceChildren();$('.wrap').scrollTop=0
}
function close(hidden=false){
 if(floating)returnTools(false)
 clear();opened=false;box.className='closed'+(hidden?' hiddenEdge':'');put('hidden',hidden?'1':'0')
 handle.hidden=false;handle.title=hidden?"点击唤回工具，或按 Alt+Shift+M":"按住拖动，点击打开声芽工具"
 for(const s of ['.bar','.wrap','.tabs'])$(s).hidden=true
 syncButtons();syncDock();position();if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})
}
$('#min').onclick=()=>close();$('#hide').onclick=()=>{close(true);toast('点右侧「工具」或按 Alt + Shift + M 重新打开。')}
handle.onclick=()=>{if(!skipClick)show(active,active==='项目'&&currentId?currentId:null)}
window.addEventListener('keydown',e=>{
 if(e.isComposing||e.repeat||e.keyCode===229)return
 if(e.altKey&&e.shiftKey&&e.code==='KeyM'){e.preventDefault();opened?close():show(active)}
 if(shadow.querySelector('#sy-lex[open]'))return
 if(opened&&!floating&&e.key==='Escape'&&!e.defaultPrevented&&!document.querySelector('dialog[open],:popover-open,#unitRail:not([hidden]),.syNav details[open]')&&!document.documentElement.hasAttribute('data-file-hover')){e.stopPropagation();close()}
},true)
host.addEventListener('keydown',e=>e.stopPropagation())
const tabNames=['导航','笔记','试作','音乐','项目','设置']
tabNames.forEach(k=>{const b=btn(tabs,k,()=>show(k));b.title=({试作:'试作导入',音乐:'音乐导入与扒谱',项目:'文章与歌曲项目',设置:'软件设置与 AI 接口'})[k]||k})
function show(tab='导航',id=null,options={}){
 if(!opened){
   lastFocus=document.activeElement
   if(document.documentElement.classList.contains('tutorial')&&!(desktop&&['笔记','导航'].includes(tab)))document.dispatchEvent(new Event('musicstop'))
 }
 clear();opened=true;active=tab;currentId=id||''
 const token=serial
 box.className='open'+(tab==='导航'?' compact':'')
 handle.hidden=true;for(const s of ['.bar','.tabs','.wrap'])$(s).hidden=false
 Array.from(tabs.children).forEach((b,i)=>{b.className=tabNames[i]===tab?'chosen':'';b.setAttribute('aria-pressed',String(tabNames[i]===tab))})
 const pane=el(body,'div')
 const valid=()=>serial===token&&pane.isConnected
 const cleanup=fn=>valid()?clean.push(fn):fn()
 const env={api,el,btn,row,field,bindVoice,link,card,toast,time,pretty,show,valid,cleanup,put,pref,title,at}
 const render=async()=>{
 if(tab==='词典'){
  const {lookup}=await import('./术语词典.js')
  if(!valid())return
  pane.className='dictionary'
  el(pane,'h2','术语词典')
  const {input,update}=lookup(pane)
  update();input.focus({preventScroll:true})
 }
 if(tab==='导航')nav(pane)
 if(tab==='笔记')await notes(pane,id,options,env)
 if(tab==='设置')await settings(pane,options,env)
 if(tab==='音乐'||tab==='试作')await importer(pane,tab==='试作',env,options.file)
 if(tab==='项目')id?await project(pane,id,env,options):await list(pane,env)
 }
 render().catch(err=>{if(valid()){el(pane,'p',err.message,'hint warn');btn(pane,'重试',()=>show(tab,id,options))}})
 if(desktop&&!floating&&pref('utilityMode')!=='inside')detach()
 else if(floating)raiseTools()
 syncButtons();syncDock();position();put('hidden','0');$('.bar strong').focus?.()
}
function nav(p){
 const quick=btn(p,pref('theme')==='dark'?'切到浅色':'切到夜间',()=>{theme(pref('theme')!=='dark');quick.textContent=pref('theme')==='dark'?'切到浅色':'切到夜间'})
 el(p,'b',title());el(p,'small','Alt + Shift + M 显示或收起')
 const tools=row(p);if(document.getElementById('lessonPage')?.courseRecord)btn(tools,'本课笔记与自评',()=>show('笔记'),'main');tools.append(quick);btn(tools,'术语词典',()=>chooseTab('词典'))
 const grid=el(p,'div','','menuGrid')
 for(const [t,url] of [['学习地图','学程.html'],['第一课','学程.html#NB1'],['音乐基础','学程.html#part1'],['进阶学习','学程.html#part2'],['独立实践','学程.html#part3'],['创作室','创作室.html'],['音乐文化','文化.html'],['软件跟练','软件跟练.html']]){
 const a=link(grid,t,url);a.onclick=()=>close()
 }
 const old=document.querySelector('body>header,body>main>header')
 if(old){
 const group=row(p)
 for(const n of old.querySelectorAll('a,button')){
 if(!n.textContent.trim()||n.hidden||['学习地图','准备课','音乐文化','创作室','从零开始','一 · 基础','二 · 进阶','三 · 实践'].includes(n.textContent.trim())||n.classList.contains('brand'))continue
 if(n.tagName==='A'&&n.href){
  if([...p.querySelectorAll('a')].some(a=>a.href===n.href||a.textContent.trim()===n.textContent.trim()))continue
  link(group,n.textContent,n.href).onclick=()=>close()
 }
 else btn(group,n.textContent,()=>{close();n.click()})
 }
 }
 const v=document.querySelector('#vol,#volume')
 if(v){const line=row(p);el(line,'b','课堂音量');let x=el(line,'input');x.type='range';x.min=0;x.max=v.max||1;x.step=v.step||.01;x.value=v.value;x.oninput=()=>{v.value=x.value;v.dispatchEvent(new Event('input',{bubbles:true}));put('volume',x.value)}}
 libraryLevel(p)
 btn(row(p),'打开扒谱工作台',()=>show('音乐'),'main')
 if(pref('last'))btn(p,'继续上次的项目',()=>show('项目',pref('last')))
}
function bindVoice(input,question=false){
 return voiceInput(input,{api,question,settings:()=>{
  if(confirm('语音转文字尚未配置。打开语音 API 设置？'))show('设置',null,{voice:true})
 },cleanup:fn=>clean.push(fn)})
}
function voiceQuestion(p,model){
 const d=el(p,'details','','voiceQuestion')
 el(d,'summary','向 AI 老师提问')
 const prompt=field(d,'本课问题','','textarea')
 prompt.maxLength=1200;prompt.placeholder='输入文字或用语音提问'
 bindVoice(prompt,true)
 el(d,'small','语音输入只转文字。也可以选择音频或截图，先在本机预览，再决定是否发送。')
 const id=serial
 attachmentUI(d,prompt,{api,el,btn,row,field,show,valid:()=>id===serial&&d.isConnected,cleanup:fn=>clean.push(fn)},{context:()=>({title:model.title})})
}
async function voiceSettings(p,autoFocus){
 let config=await api('voice-settings')
 if(!p.isConnected)return
 const c=card(p);c.classList.add('voiceSettings')
 const head=el(c,'div','','between')
 el(head,'h3','语音转文字')
 const badge=el(head,'span','','pill')
 el(c,'small','阿里云百炼 · Qwen ASR Message。笔记与提问共用此接口，密钥独立于 AI 老师。')
 const address=field(c,'WebSocket 完整地址',config.endpoint)
 address.autocomplete='off';address.spellcheck=false
 const model=field(c,'语音模型',config.model)
 model.spellcheck=false
 const key=field(c,'语音 API Key','','password')
 key.autocomplete='off'
 const language=el(el(c,'label','识别语言','field'),'select')
 for(const [id,label] of [['auto','自动识别'],['zh','中文'],['ja','日语'],['zh-ja','中日混合'],['en','英语']])language.add(new Option(label,id))
 const info=el(c,'p','','hint')
 info.setAttribute('role','status')
 const controls=row(c)
 const sync=()=>{
  address.value=config.endpoint;model.value=config.model;language.value=config.language
  key.value='';key.placeholder=config.hasKey?'地址不变时留空沿用语音密钥':'填写百炼 API Key'
  badge.textContent=config.enabled?'已启用':'未配置'
  disable.hidden=!config.enabled
  info.textContent=config.enabled?'已保存。录音结束后需确认才能转写。':'已预填小偶像使用的接口和模型。若你的业务空间有专用地址，请替换完整地址。'
 }
 address.oninput=()=>{
  if(config.hasKey&&config.endpoint!==address.value.trim()){
   key.value='';key.placeholder='请填写新地址对应的密钥';info.textContent='更改地址后不会沿用原密钥。'
  }
 }
 async function apply(test,remove=false){
  const endpoint=address.value.trim()
  const b={endpoint,model:model.value.trim(),language:language.value,key:key.value,keep:!!config.hasKey&&!key.value&&endpoint===config.endpoint,test}
  if(remove&&!confirm('停用语音输入并清除语音接口配置？AI 老师的设置不受影响。'))return
  for(const node of c.querySelectorAll('button,input,select'))node.disabled=true
  info.textContent=test?'正在发送一秒合成静音…':'正在保存…'
  try{
   const d=await api('voice-settings',remove?{disable:true}:b)
   if(test)info.textContent='连接成功，测试没有保存设置。'
   else{config=d;sync();if(remove)info.textContent='已清除语音配置。'}
  }catch(e){info.textContent=e.message}
  finally{for(const node of c.querySelectorAll('button,input,select'))node.disabled=false}
 }
 btn(controls,'测试语音连接',()=>apply(true))
 btn(controls,'保存并启用语音',()=>apply(false),'main')
 const disable=btn(controls,'停用并清除语音密钥',()=>apply(false,true))
 el(c,'small','测试只发送一秒合成静音，服务商可能计费。密钥由当前 Windows 账户加密，录音不写文件。')
 sync()
 if(autoFocus)c.scrollIntoView({block:'start'})
}
const systemMotion=matchMedia('(prefers-reduced-motion:reduce)')
function applyMotion(){
 const on=pref('lessonMotion')==='reduce'||systemMotion.matches
 document.documentElement.toggleAttribute('data-low-motion',on)
 for(const panel of document.querySelectorAll('music-diagram')){
  const box=panel.q?.('input')
  if(!box||box.checked===on)continue
  box.checked=on;box.dispatchEvent(new Event('change'))
 }
}
applyMotion()
document.addEventListener('lessonready',applyMotion)
systemMotion.addEventListener('change',applyMotion)
window.addEventListener('storage',e=>{if(e.key==='sy6.lessonMotion')applyMotion()})
async function settings(p,options={},env){
 el(p,'h2','软件设置')
 const local=card(p)
 btn(row(local),pref('theme')==='dark'?'使用浅色':'使用深色',()=>{theme(pref('theme')!=='dark');show('设置')})
 const sound=btn(row(local),'',()=>{
   put('sfx',pref('sfx')==='0'?'1':'0')
   updateSound()
 })
 function updateSound(){
   const enabled=pref('sfx')!=='0'
   sound.textContent=enabled?'界面音：开':'界面音：关'
   sound.setAttribute('aria-pressed',String(enabled))
 }
 updateSound()
 const motion=btn(row(local),'',()=>{
  put('lessonMotion',pref('lessonMotion')==='reduce'?'system':'reduce')
  applyMotion();updateMotion()
 })
 function updateMotion(){
  const reduced=pref('lessonMotion')==='reduce'
  motion.textContent=reduced?'减少动态：开':'减少动态：跟随系统'
  motion.setAttribute('aria-pressed',String(reduced))
 }
 updateMotion()
 el(local,'small','减少演奏和切换动画，保留当前音符、拍位及练习结果。')
 el(local,'small','仅控制翻页与作答提示音，教学音仍由课堂音量控制。')
 btn(row(local),'恢复工具窗位置',()=>{put('button','null');put('panel','null');position();toast('已恢复位置')})
 el(local,'small','本机的分轨和参考谱不需要外部密钥。材料与笔记保存在 本地。')
 await modelCenter(p,env,options.models)
 if(env.valid())await voiceSettings(p,options.voice)
}

function autosave(p,env,out,commit,onConflict){
 let changed=0,stored=0,inFlight=false,timer
 const retry=btn(p,'重试保存',()=>flush());retry.hidden=true
 async function flush(){
 clearTimeout(timer);if(inFlight||changed===stored)return
 inFlight=true
 const revision=changed
 try{await commit();stored=revision;out.textContent=stored===changed?'已保存到本机':'新修改等待保存';retry.hidden=true}
 catch(e){out.textContent='未保存 · '+e.message;retry.hidden=false;onConflict?.(e);inFlight=false;return}
 inFlight=false;if(stored!==changed)flush()
 }
 const change=()=>{changed++;out.textContent='保存中…';clearTimeout(timer);timer=setTimeout(flush,270)}
 window.addEventListener('pagehide',flush);env.cleanup(()=>{window.removeEventListener('pagehide',flush);flush()})
 return change
}
// 本课记录沿用课程存档，通用笔记仍使用工具栏独立的笔记列表。
function courseRecord(p){
 const model=document.getElementById('lessonPage')?.courseRecord
 if(!model)return
 const {row:entry,save,refresh}=model
 const c=card(p);c.classList.add('lessonRecord')
 el(c,'h3','本课记录 · '+model.title)
 const input=field(c,'课堂笔记',entry.journal||'','textarea')
 bindVoice(input);input.id='journal';input.maxLength=1500;input.placeholder=model.prompt
 const line=el(c,'div','','between')
 const label=el(line,'label','','practiceMark')
 const done=el(label,'input');done.type='checkbox';done.id='done';done.checked=!!entry.task
 label.append('我已经完成这次实作（自己核对）')
 const status=el(line,'small','');status.setAttribute('role','status')
 const saved=document.getElementById('saved')
 const sync=()=>{status.textContent=saved?.textContent||'输入后自动保存'}
 if(saved){
  const observer=new MutationObserver(sync)
  observer.observe(saved,{childList:true,characterData:true,subtree:true})
  clean.push(()=>observer.disconnect())
 }
 sync()
 input.oninput=()=>{entry.journal=input.value;save()}
 const reflectTask=()=>{done.checked=!!entry.task}
 document.addEventListener('sy-task-state',reflectTask)
 clean.push(()=>document.removeEventListener('sy-task-state',reflectTask))
 done.onchange=()=>{entry.task=done.checked;save();refresh()}
 voiceQuestion(p,model)
}
document.addEventListener('lessonready',()=>{
 if(!opened)return
 syncDock()
 if(active==='导航')show('导航')
 if(active==='笔记'&&body.querySelector('[data-course-notes]'))show('笔记')
})
async function notes(p,id,opts,env){
 if(!id&&!opts.new){
  p.dataset.courseNotes=''
  if(document.getElementById('lessonPage')?.courseRecord){
    const wrap=p
    const bar=row(wrap),course=el(wrap,'div'),other=el(wrap,'div')
    bar.classList.add('noteMode')
    const choose=which=>{
     course.hidden=which!==0;other.hidden=which!==1
     Array.from(bar.children).forEach((n,i)=>n.setAttribute('aria-pressed',String(which===i)))
    }
    btn(bar,'本课笔记',()=>choose(0))
    btn(bar,'全部笔记',()=>choose(1))
    choose(opts.all?1:0)
    courseRecord(course)
    p=other
  }
 }
 const all=await api('notes')
 if(!env.valid())return
 if(id||opts.new){
 const n=id?all.find(x=>x.id===id):{title:opts.title||title(),body:opts.body||'',location:opts.location||at(),resource:opts.resource||null,time:opts.time||0}
 if(!n)throw Error('未找到笔记')
 const top=el(p,'div','','between');btn(top,'← 笔记列表',()=>show('笔记',null,{all:true}));const status=el(top,'small',id?'已保存到本机':'输入后自动保存')
 const a=field(p,'标题',n.title),b=field(p,'笔记',n.body,'textarea');b.style.minHeight='230px';b.maxLength=150000;bindVoice(b)
 const row1=row(p)
 if(n.resource)btn(row1,'回到项目 '+time(n.time),()=>show('项目',n.resource,{seek:n.time}),'main')
 if(n.location&&/^[^:/\\?#]+\.html([?#].*)?$/.test(n.location)){
 const back=link(row1,'回到来源页面',n.location);back.onclick=()=>close()
 }
 const copy=btn(row1,'另存为副本',()=>show('笔记',null,{new:true,title:a.value+' · 副本',body:b.value,location:n.location,resource:n.resource,time:n.time}))
 copy.hidden=true
 const change=autosave(row1,env,status,async()=>{
 const item=await api('note',{...n,title:a.value,body:b.value})
 Object.assign(n,item)
 },()=>copy.hidden=false)
 a.oninput=b.oninput=change
 if(!id&&(opts.body||opts.resource))change()
 btn(row1,'存为文章项目',async()=>{const d=await api('article',{name:a.value,text:b.value,source:n.location});show('项目',d.id)})
 if(id)btn(row1,n.deleted?'恢复笔记':'移入回收站',async()=>{
 const d=await api('note',{...n,title:a.value,body:b.value,deleted:!n.deleted});Object.assign(n,d);show('笔记')
 })
 return
 }
 const head=el(p,'div','','between')
 el(head,'h2','学习笔记');btn(head,'＋ 记当前页',()=>show('笔记',null,{new:true}),'main')
 const query=field(p,'查找笔记',pref('notesQuery')||'');query.placeholder='标题或正文'
 let trash=false,here=false
 const filters=row(p)
 btn(filters,'全部',()=>{trash=false;here=false;paint()})
 btn(filters,'当前页',()=>{trash=false;here=true;paint()})
 btn(filters,'回收站',()=>{trash=true;here=false;paint()})
 const list=el(p,'div','','list')
 function paint(){
 put('notesQuery',query.value);list.replaceChildren()
 for(const n of all.filter(n=>!!n.deleted===trash&&(!here||n.location===at())&&(n.title+' '+n.body).toLowerCase().includes(query.value.toLowerCase())).sort((a,b)=>b.updated-a.updated)){
 const item=btn(list,'',()=>show('笔记',n.id));el(item,'b',n.title);el(item,'small',(n.resource?time(n.time)+' · ':'')+pretty(n.updated)+'　'+n.body.slice(0,70))
 }
 if(!list.childElementCount)el(list,'small',trash?'回收站为空。':'没有匹配的笔记。你可以先写一条。')
 }
 query.oninput=paint;paint()
}
const audioTypes='.mid,.midi,.mp3,.wav,.flac,.m4a,.ogg'
function desktopFiles(w){
 const doc=w.document,root=doc.documentElement
 if(w!==window){
  // The detached about:blank tool does not run the desktop preload.
  doc.body.style.userSelect='none'
  w.addEventListener('pointerdown',e=>{
   if(e.button===0)doc.body.style.userSelect=e.altKey?'auto':'none'
  },true)
  const style=doc.createElement('style')
  style.textContent='html[data-file-hover]::after{content:"松开即可导入文件";position:fixed;inset:50px 10px 10px;z-index:2147483647;display:grid;place-items:center;pointer-events:none;color:#16483f;background:#e9faf4ed;border:2px dashed #197363;border-radius:14px;font:600 17px system-ui}'
  doc.head.append(style)
 }
 const fileDrag=e=>e.dataTransfer?.types.includes('Files')
 const reserved=e=>e.composedPath().some(n=>n.matches?.('.drop,input[type=file]'))
 const editing=e=>e.composedPath().some(n=>n.isContentEditable||n.matches?.('textarea,input,[role=textbox],.mcAttach'))
 const blocked=()=>doc.querySelector('dialog[open],:popover-open')||box.querySelector('dialog[open],:popover-open')
 function clearHover(){root.removeAttribute('data-file-hover')}
 function importFile(file){
  if(!file)return
  const backup=/\.json$/i.test(file.name)
  if(!backup&&!audioTypes.split(',').some(ext=>file.name.toLowerCase().endsWith(ext)))return toast('请拖入音频、MIDI 或声芽 JSON 试作。')
  if(!file.size)return toast('文件为空，请重新选择。')
  if(opened&&box.querySelector('.drop input:disabled'))return toast('正在导入，请等本次完成。')
  if(opened&&['设置','笔记','项目'].includes(active)){
   const form=box.querySelector('input:focus,textarea:focus,.mcPreview,.mcForm,.instDraft')||[...box.querySelectorAll('textarea')].some(n=>n.value.trim())
   if(form&&!w.confirm('导入会切换工具面板。请确认当前输入已保存。'))return
  }
  show(backup||(opened&&active==='试作')?'试作':'音乐',null,{file})
 }
 function pick(){
  if(blocked())return
  const input=doc.createElement('input')
  input.type='file';input.accept=audioTypes+',.json'
  input.onchange=()=>importFile(input.files[0]);input.click()
 }
 if(w===window)document.addEventListener('sy-import-file',pick)
 w.addEventListener('keydown',e=>{
  if(e.isComposing||e.keyCode===229||e.defaultPrevented||e.repeat)return
  if(e.key==='Escape'&&root.hasAttribute('data-file-hover')){clearHover();e.preventDefault();e.stopImmediatePropagation();return}
  if(!e.ctrlKey||e.altKey||e.shiftKey||e.metaKey||blocked())return
  if(e.code==='KeyO'||e.key===','){
   e.preventDefault();e.stopImmediatePropagation()
   if(e.key===',')document.dispatchEvent(new CustomEvent('sy-open-tool',{detail:'设置'}))
   else pick()
  }
 },true)
 w.addEventListener('dragover',e=>{
  if(!fileDrag(e))return
  if(e.defaultPrevented||reserved(e)){clearHover();return}
  e.preventDefault()
  if(blocked()||editing(e)){clearHover();e.dataTransfer.dropEffect='none';return}
  e.dataTransfer.dropEffect='copy';root.setAttribute('data-file-hover','')
 })
 for(const name of ['blur','dragend','pagehide'])w.addEventListener(name,clearHover)
 w.addEventListener('dragleave',e=>{if(!e.relatedTarget)clearHover()})
 w.addEventListener('drop',e=>{
  clearHover()
  if(e.defaultPrevented||!fileDrag(e)||reserved(e))return
  e.preventDefault()
  if(editing(e)||blocked())return
  if(e.dataTransfer.files.length!==1)return toast('请一次拖入一个文件。')
  importFile(e.dataTransfer.files[0])
 })
}
if(desktop)desktopFiles(window)
async function importer(p,trial,env,incoming){
 const kind=trial?'trial':'music'
 el(p,'h2',trial?'导入我的试作':'音乐导入 · 扒谱工作台')
 el(p,'p',trial?'保存自己的草稿、音频或 MIDI，方便复听、记下修改意见、继续编曲。':'选一首歌保存为项目。先看波形，再按需分离声部、生成参考谱。')
 btn(row(p),'我的素材库',()=>window.open('/lab/我的素材库.html','_blank'),'main')
 const drop=el(p,'div','','drop')
 el(drop,'b','将文件拖到这里，或点击下方选择')
 const input=el(drop,'input');input.type='file';input.accept=audioTypes+(trial?',.json':'')
 el(drop,'small','MIDI、WAV、MP3、FLAC、M4A、OGG'+(trial?'、声芽 JSON 备份':'')+' · 音频最长 15 分钟，最大 512 MB。')
 const progress=el(drop,'progress');progress.hidden=true
 const msg=el(drop,'small','只复制到本机项目目录，原文件保持不动。')
 function upload(f){
 if(!f||input.disabled)return
 if(!/\.(mid|midi|mp3|wav|flac|m4a|ogg|json)$/i.test(f.name)||(!trial&&/\.json$/i.test(f.name)))return toast('请选择支持的音频或 MIDI 文件。')
 if(f.size>512*1024*1024)return toast('音频太大，请先选一个短片段。')
 input.disabled=true;progress.hidden=false
 const xhr=new XMLHttpRequest()
 xhr.open('POST','/api/tool/import?kind='+kind+'&name='+encodeURIComponent(f.name))
 xhr.setRequestHeader('X-Shengya-Tool','1');xhr.responseType='json'
 xhr.upload.onprogress=e=>{if(e.lengthComputable){progress.value=e.loaded/e.total;msg.textContent='复制到 本地 '+Math.floor(progress.value*100)+'%'}}
 xhr.onload=()=>{input.disabled=false;progress.hidden=true;if(xhr.response?.id){window.dispatchEvent(new Event('sy-assets-changed'));if(env.valid())show('项目',xhr.response.id);else toast('已导入。可在「项目」中打开。')}else msg.textContent=xhr.response?.error||'导入未完成，请重试。'}
 xhr.onerror=()=>{msg.textContent='服务未连接，原件没有改变。';input.disabled=false;progress.hidden=true}
 xhr.send(f)
 }
 input.onchange=()=>upload(input.files[0]);drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');if(e.dataTransfer.files.length!==1)return toast('请一次拖入一个文件。');upload(e.dataTransfer.files[0])}
 if(incoming){upload(incoming);return}
 if(!trial){
 const section=card(p)
 el(section,'h3','我的本机曲库')
 const controls=row(section)
 const search=el(controls,'input','','grow');search.type='search';search.placeholder='搜索曲名、歌手或文件夹';search.value=pref('search')||''
 const scan=btn(controls,'刷新我的音乐库',async()=>{
 scan.disabled=true;summary.textContent='正在读取文件名…'
 try{catalog=await api('catalog');paint()}catch(err){summary.textContent=err.message}finally{scan.disabled=false}
 })
 const summary=el(section,'small','可直接导入文件，或把音频放入「公开版数据 / 我的学习 / 音乐库」后刷新。选中歌曲后才复制并分析。')
 const items=el(section,'div','','list scroll')
 function paint(){
 items.replaceChildren();put('search',search.value)
 if(!catalog)return
 const matches=catalog.filter(x=>(x.name+' '+x.album).toLowerCase().includes(search.value.trim().toLowerCase()))
 summary.textContent='共 '+catalog.length+' 首 · 匹配 '+matches.length+' 首'+(matches.length>60?'，显示前 60 首，请继续筛选':'')
 for(const t of matches.slice(0,60)){
 const b=btn(items,'',async()=>{
 b.disabled=true;b.textContent='正在保存项目…'
 try{const d=await api('song',{token:t.token});if(env.valid())show('项目',d.id);else toast('音乐已保存到项目库')}finally{if(b.isConnected)paint()}
 })
 el(b,'b',t.name);el(b,'small',(t.album||'音乐库')+' · 选用并建项目')
 }}
 search.oninput=paint;paint()
 }
 const latest=await api('list')
 const group=card(p);el(group,'h3',trial?'最近的试作':'最近的参考曲')
 rowsFor(group,latest.filter(x=>!x.archived&&x.kind===kind).slice(0,6))
}
function rowsFor(p,items){
 const list=el(p,'div','','list')
 for(const x of items){
 const b=btn(list,'',()=>show('项目',x.id))
 el(b,'b',x.name)
 el(b,'small',({trial:'试作',article:'文章',music:'参考曲'})[x.kind]+' · '+(x.duration?time(x.duration)+' · ':'')+x.stage+' · '+pretty(x.created))
 }
 if(!items.length)el(list,'small','暂无项目。')
}
async function list(p,env){
 const top=el(p,'div','','between');el(top,'h2','我的学习项目')
 btn(top,'我的素材库',()=>window.open('/lab/我的素材库.html','_blank'))
 btn(top,'＋ 保存文章为项目',()=>articleForm(p),'main')
 const controls=row(p),query=el(controls,'input','','grow');query.type='search';query.placeholder='搜索项目';query.value=pref('libraryFilter')||''
 const scope=el(controls,'select');for(const [v,t] of [['','全部'],['music','参考曲'],['trial','试作'],['article','文章'],['archived','已归档']])scope.add(new Option(t,v))
 scope.value=pref('scope')||''
 const container=el(p,'div')
 let items=await api('list')
 function paint(){
 container.replaceChildren();put('libraryFilter',query.value);put('scope',scope.value)
 rowsFor(container,items.filter(x=>(scope.value==='archived'?x.archived:!x.archived&&(!scope.value||x.kind===scope.value))&&x.name.toLowerCase().includes(query.value.toLowerCase())))
 }
 query.oninput=scope.onchange=paint;paint()
 const timer=setInterval(async()=>{if(env.valid()&&items.some(x=>['running','queued'].includes(x.status))){try{items=await api('list');paint()}catch{}}},2500)
 env.cleanup(()=>clearInterval(timer))
}
function articleForm(p){
 p.replaceChildren();el(p,'h2','文章 → 学习项目')
 const name=field(p,'标题'),src=field(p,'来源链接或出处（可选）'),text=field(p,'粘贴文章或学习资料','','textarea')
 text.maxLength=250000;text.style.minHeight='240px'
 const c=row(p);btn(c,'保存为项目',async b=>{b.disabled=true;try{const result=await api('article',{name:name.value||text.value.slice(0,26),text:text.value,source:src.value});show('项目',result.id)}finally{b.disabled=false}},'main')
 btn(c,'返回',()=>show('项目'))
}
async function project(p,id,env,opts){
 const item=await api('project?id='+id);if(!env.valid())return
 put('last',id);p.classList.add('workbench')
 const top=el(p,'div','','between');btn(top,'← 项目列表',()=>show('项目'))
 if(item.ext&&item.ext!=='.json')btn(top,'我的素材库',()=>window.open('/lab/我的素材库.html?id='+id,'_blank'))
 const kind=el(top,'small',item.kind==='trial'?'我的试作':item.kind==='music'?'参考曲':'文章项目','pill')
 const head=el(p,'div','','between');el(head,'h2',item.name)
 const state=el(p,'small','已保存在本机');const controls=row(p)
 let tail=Promise.resolve()
 function update(changes){
 const job=tail.then(async()=>{const rev=await api('update',{...changes,id,rev:item.rev});item.rev=rev.rev;Object.assign(item,changes);return rev})
 tail=job.catch(()=>{});return job
 }
 const change=autosave(controls,env,state,()=>update({annotations:item.annotations,...(item.kind==='article'?{text:item.text,source:item.source}:{})}))
 const ann=item.annotations??={}
 btn(controls,'重命名',async()=>{let name=prompt('输入新的项目名称',item.name)?.trim();if(name){await update({name:name.slice(0,240)});head.querySelector('h2').textContent=item.name}})
 btn(controls,item.archived?'恢复项目':'归档',async()=>{await update({archived:!item.archived});show('项目')})
 btn(controls,'记笔记',()=>show('笔记',null,{new:true,title:item.name,resource:id,time:ann.pos||0}))
 if(item.kind==='article'){
 const c=card(p),s=field(c,'来源',item.source),text=field(c,'原文',item.text,'textarea');text.style.minHeight='270px';text.maxLength=250000
 text.oninput=()=>{item.text=text.value;change()};s.oninput=()=>{item.source=s.value;change()}
 const q=field(c,'学习心得',ann.memo,'textarea');bindVoice(q)
 q.oninput=()=>{ann.memo=q.value;change()}
 btn(c,'把选中的文字摘录到笔记',()=>{const quote=text.value.slice(text.selectionStart,text.selectionEnd);if(!quote)return toast('先在原文里选一段。');show('笔记',null,{new:true,title:item.name,body:quote,resource:id})})
 }else await inspectMusic(p,item,ann,change,update,env,opts)
 if(!env.valid())return
 const related=(await api('notes')).filter(n=>n.resource===id&&!n.deleted)
 if(related.length){const c=card(p);el(c,'h3','项目笔记');for(const n of related)btn(row(c),(n.time?time(n.time)+'　':'')+n.title,()=>show('笔记',n.id))}
}
const v=document.querySelector('#vol,#volume')
if(v&&pref('volume')!=null){v.value=pref('volume');v.dispatchEvent(new Event('input'))}
document.documentElement.dataset.syTools='on'
close(pref('hidden')==='1')
window.addEventListener('hashchange',()=>{if(opened&&active==='导航'&&!document.getElementById('lessonPage'))show('导航')})
window.addEventListener('pagehide',()=>{if(floating)returnTools(false);clear()})
const lexicon=import('./术语词典.js').then(m=>m.install(shadow)).catch(err=>{console.error(err);return null})
for(const id of ['ask','memo']){
 const item=document.getElementById(id)
 if(item?.tagName==='TEXTAREA')voiceInput(item,{api,question:id==='ask',settings:()=>show('设置',null,{voice:true})})
}
const landing=new URLSearchParams(location.search)
if(landing.get('tools')==='music')show('音乐')
else if(landing.has('project'))show('项目',landing.get('project'))
else if(landing.get('tools')==='projects')show('项目')
else if(landing.get('tools')==='settings')show('设置')
window.addEventListener('pageshow',e=>{if(e.persisted)close(pref('hidden')==='1')})







