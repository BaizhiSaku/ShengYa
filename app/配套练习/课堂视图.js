import {mountFocus} from './分步对照.js'
import {pageController} from './逐页实例.js'
import {mountGuided} from './课堂跟练.js'
import {mountProduction} from './制作演示.js'
import {mountInstrument} from './乐器演奏.js'
import {displayPage} from './课内翻页.js'
import {mountAccompaniment,pianoInstructions} from './钢琴伴奏.js'
// 在原播放器上组合控制条。数据、遮罩和播放均由原组件维护。
import {mountLens} from './随课图.js'
import {mountKeys} from './教学键盘.js'
const $=id=>document.getElementById(id)
const make=(tag,cls,txt='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=txt;return el}
const reduced=panel=>panel.q('input').checked||matchMedia('(prefers-reduced-motion:reduce)').matches
let current
export function showLecture(book){current?.render(book)}
export function prepareView(c){
 const panel=document.querySelector('#lessonPage music-diagram')
 const isNew=c?.key?.startsWith('N')
 if(!isNew){
   $('practiceGate')?.remove();$('task').closest('.homework').classList.remove('workShown')
   current?.restore()
   current=null
   return
 }
 if(!current)current=build(panel)
 current.load(c)
}
function build(panel){
 const fig=panel.q('.figBox'),ctl=panel.q('.ctlBox'),line=panel.q('.lineInfo'),player=panel.q('.playerBar')
 const toggle=panel.q('[data-switch]'),play=panel.q('[data-play]'),step=panel.q('[data-one]'),replay=panel.q('[data-re]')
 const anim=toggle.parentElement,toolbar=make('div','syTransport'),caption=make('div','syFigInfo')
 const title=make('span','listenTag'),prompt=make('p','listenOrder'),detail=make('details','syExample')
 const showExample=make('summary','','举个例子')
 detail.append(showExample)
 // 补充阅读放到顶层，始终保持讲解网格和播放器的尺寸。
 const stage=$('lessonPage')
 function fitScore(){
   if(stage.dataset.layout==='score'){
     for(const svg of $('scorecard').querySelectorAll('.abcjs-container svg:not([data-framed])')){
       const {x,y,width,height}=svg.getBBox()
       if(!width||!height)continue
       svg.setAttribute('viewBox',[x-7,y-6,width+14,height+12].join(' '))
       svg.setAttribute('preserveAspectRatio','xMidYMid meet')
       svg.dataset.framed='true'
     }
     return
   }
 }
 const resize=new ResizeObserver(fitScore)
 resize.observe(stage)
 const pageChange=new MutationObserver(fitScore)
 pageChange.observe(stage,{attributes:true,attributeFilter:['data-layout']})
 const hero=$('mainGoal'),body=$('body')
 const modes=make('div','syModes')
 const active=make('span','selectedVersion','A')
 modes.append(active,toggle)
 const mainHead=make('div','theoryLabel','学习目标')
 hero.before(mainHead)
 const hint=make('span','tryMark','先听再判断')
 $('question').before(hint)
 const questionPlay=make('div','sySample')
 const graphic=make('div','syChart')
 const control=make('div','syReadControls')
 const audioNote=$('audioNote')
 const help=make('details','readHelp')
 help.append(make('summary','','操作提示'))
 const motion=panel.q('input').closest('label')
 const motionHidden=motion.hidden
 
 const versionName=()=>panel.alt?'B':'A'
 const instruction=()=>panel.coverScore?(lastBook?.pages?.[lastBook.index]?.blindCue||({
  B7:'先听再弹。用琴键记下每一声，也可以拖动圆点描出高低。最后点「看图核对」。',
  R10:'跟着数四拍。在每格点出这一拍的起音次数，没响就留空。记完再点「看图核对」。',
  T18:'先听节奏，再哼出走向，最后按琴键记音。点「听我的记录」，再看图核对。',
  S11:'一格一拍。新音用琴键记，按住不重弹就点「延续上一拍」。先回听，再看图核对。'
 }[panel.eventLesson]||'先听一遍，记住位置，再看图核对。')):'先听 A，再切换到 B，比较同一处。'
 function audioLabel(v){
   const g=panel.guideAudio
   if(panel.running||g?.playing&&!g.paused)return 'Ⅱ  暂停'
   if(panel.paused||g?.paused)return '▶  继续'
   if(g)return '▶  '+g.label
   if(modes.classList.contains('psSingle'))return '▶  听示范'
   if(panel.pgCount&&panel.pgCount!==2)return '▶  播放'
   return '▶  听 '+v+' 版'
 }
 panel.refreshTransport=sync
 function sync(){
   const v=versionName()
   play.textContent=audioLabel(v)
   active.textContent=v
   toggle.textContent=panel.alt?'A':'B'
   toggle.setAttribute('aria-label','切换到 '+toggle.textContent+' 版')
   active.setAttribute('aria-label','当前 '+v+' 版')
   modes.classList.toggle('isB',panel.alt)
   panel.classList.toggle('playing',!!(panel.running||panel.guideAudio?.playing&&!panel.guideAudio.paused))
   panel.classList.toggle('covered',!!panel.coverScore)
   const t=panel.q('[data-cover]')
   if(t&&t.parentElement!==control)control.prepend(t)
   if(t)prompt.textContent=panel.coverScore?instruction():'对照刚才听到的声音，核对每个落点。'
 }
 const syncPlayback=new MutationObserver(()=>{
   const v=versionName(),label=audioLabel(v)
   if(play.textContent!==label||toggle.textContent!==(panel.alt?'A':'B'))sync()
 })
 syncPlayback.observe(play,{childList:true});syncPlayback.observe(toggle,{childList:true})
 function reveal(e){
   if(!e.target.closest('[data-cover],[data-switch]'))return
   sync()
   if(e.target.closest('[data-switch]'))panel.compareText?.()
   if(!reduced(panel)&&!panel.coverScore){
     const svg=panel.q('svg')
     if(e.target.closest('[data-cover]'))svg.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:300,easing:'ease-out'})
     else svg.animate([{opacity:.6},{opacity:1}],{duration:190})
   }
 }
 // 两版轨道数量可能不同。仅在播放栏可见时保持点击点，不干扰上方换例或翻页。
 let anchor
 function rememberMode(e){
  anchor=null
  if(e.target.closest('[data-switch]')!==toggle||stage.dataset.layout!=='read')return
  const rect=toggle.getBoundingClientRect(),view=stage.getBoundingClientRect()
  if(rect.height&&rect.bottom>view.top&&rect.top<view.bottom)anchor=rect.top
 }
 function holdMode(e){
  if(anchor==null||e.target.closest('[data-switch]')!==toggle)return
  const dy=toggle.getBoundingClientRect().top-anchor
  anchor=null
  if(Math.abs(dy)>1)stage.scrollTop+=dy
 }
 stage.addEventListener('click',rememberMode,true)
 stage.addEventListener('click',holdMode)
 panel.addEventListener('click',reveal)
 let extras,unmountKeys,unmountLens,lastBook,lastId,controller,lesson,dropFocus
 function release(){
   dropFocus?.();dropFocus=null
   if(controller)controller.release();else{unmountLens?.();unmountKeys?.()}
   controller=null;unmountLens=null;unmountKeys=null
 }
 return {
  render(book){
   const id=book.pages[book.index].id
   if(lastBook===book&&lastId===id)return
   lastBook=book;lastId=id
   dropFocus?.();dropFocus=null
   const currentPage=controller?.prepare(book.pages[book.index])
   displayPage(book,{body,hero,detail,mainHead,title,prompt,panel,control,component:currentPage?.component||unmountKeys||unmountLens,presentation:currentPage?.page,sync})
   dropFocus=mountFocus(panel,graphic,lesson,book.pages[book.index])
  },
  load(c){
   lastBook=null;lastId=null;delete panel.compareText
   stage.querySelectorAll('[data-lecture-only]').forEach(n=>n.remove())
   delete stage.dataset.pageId;delete stage.dataset.stepKind
   detail.hidden=false
   showExample.textContent='举个例子'
   mainHead.textContent='学习目标'
   $('audioNote').hidden=false
   release()

   const ex=$('workedExample')
   if(ex){detail.append(ex);body.after(detail);detail.open=false;queueMicrotask(fitScore)}
   const history=$('musicHistory')
   if(history){
     const summary=make('summary','','音乐制作史')
     history.firstElementChild?.remove()
     const fold=make('details','syHistory')
     fold.append(summary,...history.childNodes)
     history.append(fold)
   }
   const needsScreen=!c.test.audio[0]
   hero.textContent=({NB1:'声音变轻时，音高也变了吗？',NT2:'换一种音色，还是同一句旋律吗？',NT3:'怎样让脚步正好踩在重音上？'})[c.key]||c.skill.replace(/[。.]$/,'')
   title.textContent=needsScreen?'本课问题':panel.coverScore?'盲听任务':'听辨目标'
   $('cue').textContent=c.question.replace(/[？?]+$/,'')+'？'
   prompt.textContent=needsScreen?'先读说明，再按题目中的条件判断。':panel.coverScore?instruction():c.test.audio[0]==='AB'?instruction():'重点听 '+c.test.audio[0]+' 版。另一版可作对照。'
   graphic.append(panel.q('svg'))
   caption.append(line)
   fig.append(graphic,caption)
   const first=fig.querySelector('.animTop')
   first.querySelector('strong').setAttribute('aria-label','当前示范')
   toolbar.append(play,modes,step,replay,player.querySelector('select')||toolbar.querySelector('select'))
   fig.append(toolbar);control.append(anim)
   ctl.prepend(title,$('cue'),prompt,control)
   motion.hidden=true
   help.append(audioNote)
   ctl.append(help)
   lesson=c;panel.dataset.course=c.key
   const mount=()=>{
   unmountKeys=mountInstrument(panel,graphic,c)||mountProduction(panel,graphic,c)||mountGuided(panel,graphic,c)||mountAccompaniment(panel,graphic,c)||mountKeys(panel,graphic,c)
   unmountLens=unmountKeys?null:mountLens(panel,graphic,c,audioNote)
   return unmountKeys||unmountLens
   }
   const firstView=mount()
   controller=pageController(panel,graphic,c,firstView,mount,sync)
   const piano=pianoInstructions(c)
   if(piano){
    title.textContent='跟着弹'
    $('cue').textContent=piano[0]
    prompt.textContent=piano[1]
    audioNote.textContent=c.code==='I1'?'键顶是电脑按键，键底是音名。可逐个选音，选齐后会一起响。':'每格一拍。和弦可逐音点选，选齐后一起响。这里只核对音和顺序，时值跟着示范听。'
    panel.q('.figBox .animTop small').textContent='按琴键上的字母试听'
   }else if(unmountKeys?.hint){audioNote.textContent=unmountKeys.hint
   }else if(unmountKeys){
    audioNote.textContent='金色标出示范弹到的键。点琴键可试听，也可以用左右方向键选键，按回车弹奏。'
    if(c.code==='B2'){
     prompt.textContent='先听 A，再听 B。留意第二声按的是原来的键，还是右边另一个 C。'
    }
   }
   panel.q('svg').setAttribute('aria-label',c.title+'，'+(panel.coverScore?'盲听图示已隐藏':audioNote.textContent))
   extras=$('tools').querySelector('.compareVersions')
   if(extras)questionPlay.replaceChildren(extras)
   $('question').after(questionPlay)
   hint.textContent=$('quiz').dataset.quizLabel
   const support=$('tools').querySelectorAll(':scope > details[open], :scope > :is(.workMain,.workMore) > details[open]')
   if(support.length>1)for(const d of [...support].slice(1))d.open=false
   const inputs=$('tools').querySelectorAll('input[aria-label$="声歌词"]')
   for(const input of inputs)input.closest('.row')?.classList.add('lyricLine')
   sync()
  },
  restore(){
   delete panel.compareText
   release()

   delete panel.refreshTransport;resize.disconnect();pageChange.disconnect();syncPlayback.disconnect();panel.removeEventListener('click',reveal);stage.removeEventListener('click',rememberMode,true);stage.removeEventListener('click',holdMode)
   fig.append(panel.q('svg'))
   player.append(play,step,replay,toolbar.querySelector('select'))
   anim.append(toggle)
   motion.hidden=motionHidden;$('cue').hidden=false
   // 先归还课件共用的提示节点，否则移除折叠框后下一课找不到 audioNote。
   ctl.append($('workLabel'),$('cue'),line,player,anim,audioNote)
   help.remove()
   if(detail.contains($('workedExample')))body.after($('workedExample'))
   for(const el of [detail,mainHead,title,prompt,control,graphic,caption,toolbar,questionPlay,hint])el.remove()
   delete panel.dataset.course
   panel.classList.remove('covered','playing')
  }
 }
}






