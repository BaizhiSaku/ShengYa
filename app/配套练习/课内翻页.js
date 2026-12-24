// 讲解页共用课堂视图和当前声音引擎，练习、谱例与原有进度字段保持独立。
import {chapters} from './逐页教案.js'
const $=id=>document.getElementById(id)
const el=(tag,t,cls='')=>{const e=document.createElement(tag);e.textContent=t;e.className=cls;return e}
const labels={intro:'先听一个问题',explain:'理解原理',demo:'观察示范',follow:'跟着做',experiment:'动手比较',mistake:'发现错误',case:'作品与课堂',transfer:'换个例子',recall:'独立检查'}
let menu,trigger
function closeMenu(){
 if(menu?.matches(':popover-open'))menu.hidePopover()
 trigger?.setAttribute('aria-expanded','false')
 menu?.remove();menu=trigger=null
}
function openMenu(book,button,jump){
 closeMenu()
 trigger=button
 menu=el('div','','pageIndex')
 menu.popover='auto';menu.id='pageIndex';menu.setAttribute('role','dialog');menu.setAttribute('aria-label','本课讲解目录')
 const holder=menu
 menu.append(el('strong',book.title))
 for(const [i,page] of book.pages.entries()){
  const b=el('button','')
  b.append(el('span',String(i+1).padStart(2,'0')),el('span',page.title));if(book.record?.row.reading?.checks?.[page.id])b.append(el('span','✓','passedCheck'))
  b.type='button';b.dataset.index=i
  if(i===book.index)b.setAttribute('aria-current','step')
  b.onclick=()=>{closeMenu();jump(i)}
  menu.append(b)
 }
 document.body.append(menu)
 button.setAttribute('aria-expanded','true')
 menu.addEventListener('toggle',e=>{if(e.newState==='closed'&&holder===menu)closeMenu()})
 menu.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closeMenu();button.focus({preventScroll:true})}}
 menu.showPopover()
 const r=button.getBoundingClientRect()
 menu.style.left=Math.max(8,Math.min(innerWidth-8-menu.offsetWidth,r.left+r.width/2-menu.offsetWidth/2))+'px'
 menu.style.bottom=Math.max(6,innerHeight-r.top+10)+'px'
 const now=menu.querySelector('[aria-current]')
 now.focus({preventScroll:true});menu.scrollTop=now.offsetTop-menu.clientHeight*.4
}
export function lecture(c){
 closeMenu()
 const pages=chapters(c)
 if(!pages?.length)return null
 const record=$('lessonPage').courseRecord
 const saved=record?.row?.reading?.page
 const index=Math.max(0,pages.findIndex(p=>p.id===saved))
 const book={pages,index,title:c.title,record}
 book.move=(i,layout)=>{
  if(i>=0&&i<pages.length)book.index=i
  if(!record)return
  const page=pages[book.index].id
  const old=record.row.reading
  if(old?.page===page&&old.layout===layout)return
  record.row.reading={...old,page,layout}
  record.save()
 }
 book.select=(b,active,jump)=>{
  book.jump=jump
  b.replaceChildren(el('span','讲解'),el('small',(book.index+1)+' / '+pages.length))
  b.classList.add('readPages')
  b.title=active?'选择讲解页':'回到讲解'
  b.setAttribute('aria-label',b.title+'，当前第 '+(book.index+1)+' 页，共 '+pages.length+' 页')
  if(active){
   b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false')
   b.onclick=()=>{if(menu?.matches(':popover-open'))closeMenu();else openMenu(book,b,jump)}
  }
 }
 book.close=closeMenu
 return book
}

export function displayPage(book,ctx){
 const {body,hero,detail,mainHead,title,prompt,panel,control,component,sync}=ctx
 const p=ctx.presentation||book.pages[book.index]
 if(!p)return
 const stage=$('lessonPage')
 stage.mobilePage={title:book.title,page:p.title,index:book.index+1,kind:p.kind};stage.dataset.pageId=p.id;stage.dataset.stepKind=p.kind
 const index=book.index
 const help=stage.querySelector('.readHelp')
 const cue=$('cue')
 function reading(data){
  hero.textContent=data.title
  body.textContent=data.body
  const count=data.body.trim().length
  stage.dataset.readSize=count>185?'long':count<120?'brief':'regular'
  cue.textContent=data.ask
  cue.hidden=/^(现在自己操作|现在试试|先听一遍|先做，再核对|跟着新例子做|分开听，再自己试|听完自己核对|选出你的判断)[。！]?$/.test(data.ask||'')
  prompt.textContent=data.action
  if(help){
   help.open=false
   const note=$('audioNote')
   note.textContent=data.hint||component?.hint||''
   help.hidden=note.hidden=!note.textContent.trim()||note.textContent===data.action
  }
  $('storyLabel').textContent=data.tipLabel||'核对方法'
  $('story').textContent=data.tip
  detail.open=false
  detail.hidden=!data.extra
  if(data.extra){
   detail.querySelector('summary').textContent=data.extraLabel||'再看一个例子'
   $('workedExample').textContent=data.extra
  }
 }
 delete panel.compareText
 if(p.version==='A'||p.version==='B'){
  const b=p.version==='B'
  if(!!panel.alt!==b)panel.q('[data-switch]').click()
 }
 component?.setPage?.(p)
 mainHead.textContent=labels[p.kind]||'讲解'
 // 先量另一版的文字，当前位置留足两版空间。窄窗换版时不推走下面的示范。
 const theory=hero.closest('.theory')
 theory.style.removeProperty('--pair-space')
 const story=$('story')
 story.style.removeProperty('--story-space')
 const pair=p.kind==='demo'&&book.pages.filter(x=>x.kind==='demo'&&/^[AB]$/.test(x.version))
 if(pair?.length===2&&pair[0].version!==pair[1].version){
  const other=pair.find(x=>x.version!==p.version)
  reading(other)
  const h=theory.getBoundingClientRect().height,sh=story.getBoundingClientRect().height
  reading(p)
  story.style.setProperty('--story-space',Math.max(sh,story.getBoundingClientRect().height)+'px')
  theory.style.setProperty('--pair-space',Math.max(h,theory.getBoundingClientRect().height)+'px')
 }else reading(p)
 title.textContent=p.tag||(p.kind==='mistake'?'排查步骤':p.kind==='recall'?'自己试试':'现在试试')
 if(!help){
  $('audioNote').textContent=p.hint||component?.hint||''
  $('audioNote').hidden=!$('audioNote').textContent
 }
 const source=stage.querySelector('.source')
 if(source)source.open=false
 const history=$('musicHistory')
 if(history)history.hidden=p.kind!=='case'
 stage.querySelectorAll('[data-lecture-only]').forEach(n=>n.remove())
 const figure=stage.querySelector('.figBox')
 if(figure){
  const jump=el('button','看示范 ↓','jumpToExample')
  jump.type='button';jump.dataset.lectureOnly=''
  mainHead.after(jump)
  jump.onclick=()=>{
   const box=figure.getBoundingClientRect(),top=stage.getBoundingClientRect().top
   // 窄窗也保留示范标题和换例入口。
   const origin=box.top
   stage.scrollTop+=origin-top-5
   figure.tabIndex=-1;figure.focus({preventScroll:true})
  }
 }
 // 手动切换示范时让说明跟着版本走，但不改用户的阅读位置。
 if(p.kind==='demo'&&book.pages.filter(x=>x.kind==='demo'&&x.version==='B').length===1){
  panel.compareText=()=>{
   const letter=panel.alt?'B':'A'
   const match=book.pages.find(x=>x.kind==='demo'&&x.version===letter)
   if(!match)return
   mainHead.textContent=p===match?'观察示范':'对照试听 · '+letter+' 版'
   reading(match)
  }
 }
 if(book.pages[0].id.startsWith('NI1-')&&p.kind==='experiment'){
  panel.compareText=()=>{
   document.getElementById('cue').textContent=panel.alt?'听一遍移高后的双手合奏':p.ask
   prompt.textContent=panel.alt?'现在左手仍在 C3，右手换到了 E5 和 G5。先单听左手，再听右手，最后点「双手」核对。':p.action
  }
 }
 if(p.source){
  const a=el('a',p.source[0],'lectureLink')
  a.href=p.source[1];a.target='_blank';a.rel='noopener noreferrer';a.dataset.lectureOnly=''
  $('story').append(' ',a)
 }
 if(book.reviewFrom!=null){
  const from=book.reviewFrom
  if(book.reviewTarget===index){
   const back=el('button','返回刚才的题目','reviewBack')
   back.type='button';back.dataset.lectureOnly=''
   back.onclick=()=>{book.reviewFrom=null;book.jump(from);stage.querySelector('.microCheck button')?.focus({preventScroll:true})}
   control.before(back)
  }else book.reviewFrom=null
 }
 if(p.check){
  const [yes,no,reason]=p.check,block=el('div','','microCheck')
  block.dataset.lectureOnly=''
  const fb=el('p','')
  const review=el('button','回看操作','reviewStep')
  const target=book.pages.map(x=>x.kind).lastIndexOf('follow',index)
  review.type='button';review.hidden=true
  review.onclick=()=>{book.reviewFrom=index;book.reviewTarget=target;book.jump(target)}
  const explain=el('button','看解析','explainCheck')
  explain.type='button';explain.hidden=true
  explain.onclick=()=>{fb.textContent=reason;explain.hidden=true;fb.dataset.result='explain'}
  const bottom=$('story'),label=$('storyLabel')
  const hint=el('button','给我提示','clueCheck')
  hint.type='button';hint.hidden=!p.clue
  hint.onclick=()=>{fb.textContent=p.clue;fb.dataset.result='hint';hint.hidden=true;review.hidden=target<0}
  fb.setAttribute('role','status')
  const choices=(index+book.title.length)%2?[yes,no]:[no,yes]
  for(const choice of choices){
   const b=el('button',choice,'checkChoice');b.type='button'
   b.onclick=()=>{
    const good=choice===yes
    for(const x of block.querySelectorAll('.checkChoice')){
     x.setAttribute('aria-pressed',String(b===x))
     if(x===b)x.dataset.verdict=good?'ok':'retry'
     else delete x.dataset.verdict
    }
    review.hidden=good||target<0
    hint.hidden=true;explain.hidden=good
    fb.textContent=good?'答对了。'+reason:'再试一次。'+(p.clue||book.pages[target]?.action||p.action)
    label.textContent=good?'下一步':'回看操作'
    bottom.textContent=good?(book.pages[index+1]?'接下来，'+book.pages[index+1].title+'。':'进入练习，独立完成本课听辨和实作。'):(target<0?'先看本题解析。':'回到「'+book.pages[target].title+'」试一次，再点「返回刚才的题目」。')
    fb.dataset.result=good?'ok':'retry'
    if(good&&book.record){
     const reading=book.record.row.reading??={page:p.id,layout:'read'}
     reading.checks??={}
     if(!reading.checks[p.id]){reading.checks[p.id]=true;book.record.save()}
    }
   }
   block.append(b)
  }
  block.append(hint,fb,explain,review);control.before(block)
 }
 sync()
}




