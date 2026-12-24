import {articles} from './指南正文.js'

// Each public edition can omit unsupported entries simply by omitting the matching article.
const contents=[
 ['开始学习',[
 ['start','第一课','入门 新手 从零开始 学习地图 第一次','打开第一课','学程.html#NB1'],
 ['lesson','课堂示范','跟做 演示 钢琴 逐步 播放 讲解 A/B 翻页','查看学习地图','学程.html#home'],
 ['progress','学习进度','自评 实作 答题 续学 未完成 进度','查看学习地图','学程.html#home'],
 ['review','复习题库','重练 组卷 刷题 错题 收藏 续练','打开复习题库','review'],
 ['notes','笔记与词典','术语 单词 保存 记录 笔记本','打开笔记','tool:笔记','查术语','tool:词典']]],
 ['听辨与创作',[
 ['lab','听觉实验室','听力 练耳 练听力 节奏 旋律 音高 练习','打开听觉实验室','听觉实验室.html'],
 ['songs','歌曲拆解与跟歌','自选录音 原曲 对比 复刻 自由改编','歌曲拆解','三首歌.html','跟歌练习','复刻台.html'],
 ['studio','创作室与导出','作品 备份 还原 混音 歌词 MIDI WAV','打开创作室','创作室.html'],
 ['software','软件跟练','cubase vocaloid 歌声编辑 音源 宿主 编曲 工程','打开软件跟练','软件跟练.html'],
 ['library','文化与资料','历史 教材 乐理 旧版 作品记录','音乐文化与笔记','文化.html','教材与资料','书架.html']]],
 ['文件与项目',[
 ['files','我的素材库与导入','本地 音乐库 曲库 刷新 导入歌曲 上传 参考曲 音频 打开 拖入 文件 试作 MIDI MP3','我的素材库','我的素材库.html','导入音乐','tool:音乐','导入试作','tool:试作'],
 ['project','项目与文章','文章 保存 项目 资料整理','打开项目','tool:项目'],
 ['score','选段与扒谱','自动扒谱 钢琴跟弹 整轨 参考谱 拆轨 分离 音轨 提取 人声 分轨 识谱 转谱 波形 减速','导入音乐','tool:音乐','打开项目','tool:项目']]],
 ['设备与设置',[
 ['piano','手机与平板','iPad 安卓 移动端 配对 钢琴 瀑布流 跟弹 全曲 分句 分练 配套音频 手机 平板','前往学习地图','学程.html#home'],
 ['teacher','模型管理中心','AI 服务商 API 配置 密钥 接口 Gemini 本地','打开设置','tool:设置'],
 ['listen','AI 听音乐','AI 音频 听选段 识别 分析 提问 上传 模型 多模态','打开项目','tool:项目','模型设置','tool:设置'],
 ['desktop','快捷键与排查','没声音 无声 音量 热键 缩放 全屏 F1 F11 故障 快捷键','打开设置','tool:设置']]]
]
const all=contents.flatMap(([section,rows])=>rows.filter(([id])=>articles[id]).map(([id,label,aliases,...actions])=>({id,label,section,aliases,actions,...articles[id]})))
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s，。？、·+]/g,'')
const make=(parent,tag,label='',cls='')=>{
 const n=document.createElement(tag)
 if(cls)n.className=cls
 n.textContent=label;parent.append(n);return n
}
// 原生线性图标只标识分组，朗读时使用分组名称。
const icons=[
 "M9 4C7 2.5 4 2.5 1 3v11c3-.5 6-.5 8 1 2-1.5 5-1.5 8-1V3c-3-.5-6-.5-8 1zM9 4v11",
 "M1 7v4M5 4v10M9 1v16M13 4v10M17 7v4",
 "M1 15V3h5l2 2h9v10zM1 8h16",
 "M1 5h8M13 5h4M1 13h4M9 13h8M9 5a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5 13a2 2 0 1 0 4 0a2 2 0 1 0-4 0"
]
function icon(i){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 const path=document.createElementNS(svg.namespaceURI,'path')
 svg.setAttribute('viewBox','0 0 18 18')
 svg.setAttribute('aria-hidden','true')
 path.setAttribute('d',icons[i])
 svg.append(path)
 return svg
}

let launch
export function openGuide(){
 if(!launch)launch=createGuide()
 launch()
}
function createGuide(){
 const dialog=make(document.body,'dialog')
 dialog.id='syUserGuide'
 dialog.setAttribute('aria-label','声芽使用指南')
 dialog.style.cssText='padding:0;border:0;width:min(1000px,95vw);height:min(735px,92dvh);max-width:none;max-height:none;overflow:hidden;border-radius:16px;box-shadow:0 22px 90px #00162855;background:var(--sheet,#f9faf7);color:inherit'
 make(document.head,'style','#syUserGuide::backdrop{background:#061827a8}#syUserGuide:not([open]){display:none!important}')
 const anchor=make(dialog,'div')
 anchor.style.cssText='display:block;height:100%;margin:0;padding:0;width:100%'
 const root=anchor.attachShadow({mode:'open'})
 const style=make(root,'link')
 style.rel='stylesheet';style.href=new URL('./使用指南.css',import.meta.url).href
 const button=(p,label,fn,cls='')=>{const n=make(p,'button',label,cls);n.type='button';n.onclick=fn;return n}
 const shell=make(root,'section','','guide')
 const header=make(shell,'header')
 const toc=button(header,'目录',()=>{shell.classList.remove('reading');const link=links[index];if(link){link.focus({preventScroll:true});link.scrollIntoView({block:'nearest'})}else filter.focus()},'toc')
 make(header,'h1','使用指南')
 const finder=make(header,'div','','finder')
 const filter=make(finder,'input')
 filter.type='search';filter.placeholder='搜索功能，如「扒谱」「跟弹」';filter.setAttribute('aria-label','搜索指南')
 const clear=button(finder,'×',()=>{filter.value='';search();filter.focus()},'clear');clear.setAttribute('aria-label','清空搜索')
 const close=button(header,'×',()=>dialog.close(),'close');close.setAttribute('aria-label','关闭使用指南');close.title='关闭 (Esc)'
 const body=make(shell,'div','','columns'),nav=make(body,'nav'),pane=make(body,'div','','pane'),detail=make(pane,'article'),footer=make(pane,'footer')
 nav.setAttribute('aria-label','指南目录')
 const announce=make(root,'span','','sr');announce.setAttribute('role','status')
 let index=0,last,rows=all,links=[]
 const narrow=()=>shell.clientWidth<=620
 const go=dest=>{
  dialog.close()
  if(dest==='review')document.dispatchEvent(new Event('sy-review'))
  else if(dest.startsWith('tool:'))document.dispatchEvent(new CustomEvent('sy-open-tool',{detail:dest.slice(5)}))
  else if(dest.startsWith('学程.html')&&document.documentElement.dataset.page==='学程')location.hash=dest.split('#')[1]
  else if(location.protocol==='shengya:')window.open(dest,'_blank')
  else location.assign(dest)
 }
 function select(i,read=false){
  index=i
  if(read)shell.classList.add('reading')
  detail.replaceChildren();footer.replaceChildren();footer.hidden=!rows.length
  links.forEach((l,j)=>l.setAttribute('aria-current',i===j?'page':'false'))
  const item=rows[i]
  if(!item)return
  const top=make(detail,'div','','meta')
  make(top,'span',item.section)
  make(top,'span',(i+1)+' / '+rows.length)
  const title=make(detail,'h2',item.title);title.tabIndex=-1
  make(detail,'p',item.lead,'lead')
  const list=make(detail,'ol')
  item.steps.forEach(s=>make(list,'li',s))
  const note=make(detail,'aside')
  make(note,'b','提示');make(note,'span',item.tip)
  const tools=make(footer,'div','','tools')
  for(let j=0;j<item.actions.length;j+=2){
   const dest=item.actions[j+1]
   const a=button(tools,item.actions[j],()=>go(dest),j?'secondary':'primary')
   a.dataset.destination=dest
  }
  const prev=button(footer,'‹ 上一项',()=>select(index-1,true));prev.disabled=i===0
  footer.insertBefore(prev,tools)
  const next=button(footer,i===rows.length-1?'回到第一项':'下一项 ›',()=>select((index+1)%rows.length,true));next.disabled=rows.length===1
  detail.scrollTop=0
  if(read){
   title.focus({preventScroll:true})
   if(!narrow())links[i].scrollIntoView({block:'nearest'})
  }
 }
 function search(){
  const words=filter.value.trim().replace(/^(我想要?|如何|怎么|在哪里|在哪儿|怎样|我需要)/,'').split(/\s+/).map(normalize).filter(Boolean)
  const ranked=all.map(item=>{
   const name=normalize(item.label+item.title),aliases=normalize(item.aliases+item.section),rest=normalize([item.lead,...item.steps,item.tip].join(' '))
   const scores=words.map(word=>name.includes(word)?4:aliases.includes(word)?3:rest.includes(word)?1:0)
   return {item,score:scores.includes(0)?-1:scores.reduce((a,b)=>a+b,0)}
  })
  rows=ranked.filter(t=>t.score>=0).sort((a,b)=>b.score-a.score).map(t=>t.item)
  clear.hidden=!filter.value;nav.replaceChildren();links=[];shell.classList.remove('reading')
  announce.textContent=rows.length+' 个结果'
  const searching=words.length>0
  nav.classList.toggle('searching',searching)
  let section,items
  if(searching)make(nav,'h3',announce.textContent,'resultTitle')
  const fast=searching?null:make(nav,'div','','shortcuts')
  rows.forEach((item,i)=>{
   if(!searching&&section!==item.section){
    section=item.section
    const group=make(nav,'section','','category')
    const k=contents.findIndex(([name])=>name===section)
    const title=make(group,'h3')
    title.id='category-'+k
    group.setAttribute('aria-labelledby',title.id)
    title.append(icon(k),document.createTextNode(section))
    const count=make(title,'span',String(rows.filter(x=>x.section===item.section).length),'count')
    count.setAttribute('aria-hidden','true')
    items=make(group,'div','','topics')
    const jump=button(fast,['学习','创作','项目','设置'][k],()=>{
     group.scrollIntoView({block:'start'})
     group.querySelector('.entry').focus({preventScroll:true})
    },'jump')
    jump.prepend(icon(k))
    jump.setAttribute('aria-label','跳到'+section)
   }
   const b=button(searching?nav:items,item.label,()=>select(i,true),'entry')
   if(searching)make(b,'small',item.section)
   b.dataset.topic=item.id;links.push(b)
  })

  nav.scrollTop=0;select(0)
  if(!rows.length){
   for(let box of [nav,detail]){
    make(box,'p','没有匹配的功能。试试「导入」「复习」或「音量」。')
    button(box,'显示全部',()=>clear.click(),'secondary')
   }
  }
 }
 filter.oninput=search
 filter.onfocus=()=>{if(narrow())shell.classList.remove('reading')}
 dialog.addEventListener('keydown',e=>{
  e.stopPropagation()
  if(e.isComposing||e.keyCode===229)return
  if(e.key==='Escape'){e.preventDefault();dialog.close();return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'){e.preventDefault();filter.focus();filter.select();return}
  const focused=root.activeElement
  if(focused===filter&&e.key==='Enter'&&rows.length){e.preventDefault();select(0,true)}
  if((focused===filter||links.includes(focused))&&['ArrowDown','ArrowUp'].includes(e.key)&&rows.length){
   e.preventDefault()
   const n=links.indexOf(focused)
   const j=n<0?(e.key==='ArrowDown'?0:rows.length-1):(n+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length
   links[j].focus()
   if(!narrow())select(j)
  }
 })
 dialog.addEventListener('close',()=>{if(!dialog.open&&last?.isConnected&&!document.querySelector('dialog[open]'))last.focus({preventScroll:true})})
 window.addEventListener('hashchange',()=>{if(dialog.open)dialog.close()})
 search()
 return ()=>{
  if(dialog.open||document.querySelector('dialog[open]'))return
  last=document.activeElement
  document.dispatchEvent(new Event('musicstop'))
  document.querySelectorAll('audio,video').forEach(a=>{if(!a.paused)a.pause()})
  dialog.showModal()
  close.focus({preventScroll:true})
 }
}
