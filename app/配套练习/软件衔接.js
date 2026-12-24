import {hostTakes,hostMidi,extraFiles,loadExtra} from './软件课谱.js'
import {workflow} from './工程接力.js'
import {hostScripts} from './软件跟做文案.js'
import {renderWav} from './engine/audio.js'
import {parseSMF} from './engine/midi.js'

const put=(p,tag,value='',cl='')=>{
 const x=document.createElement(tag)
 x.className=cl
 x.textContent=value
 p.append(x)
 return x
}
const row=p=>put(p,'div','','row')
const button=(p,t,run,cl='')=>{
 const b=put(p,'button',t,cl)
 b.type='button'
 b.onclick=run
 return b
}
const seconds=(t,beat=t.opts.endBeat)=>Number((beat*60/t.opts.bpm).toFixed(3))+' 秒'
const stop=()=>document.dispatchEvent(new Event('musicstop'))
const alternatives={P3:'Live',P4:'FL Studio',P5:'Logic',P6:'REAPER',P7:'Pro Tools',P8:'Sonar'}
const prep=new Set(['V01','V02','L31'])
function heading(c){
 if(c.unit==='1.1')return '跟着做 · 先用耳朵和手'
 if(c.unit==='1.2')return '分开听与选音色'
 if(c.unit==='2.3')return '跟做 · VOCALOID 7'
 if(/^WC(06|09|10|11|12)$/.test(c.code))return '把这一段交给歌手试唱'
 if(/^W/.test(c.code))return '把本课选段带进工程'
 return '跟做 · '+(alternatives[c.code]||'Cubase')
}
function instructions(c,t,voice,hasBacking){
 const {code,unit}=c
 const {bpm,timeSig}=t.opts
 const meter=bpm+' BPM、'+timeSig.join('/')
 if(voice){
  const steps=[
   code==='V12'||code==='V13'?'已有主唱就只取伴唱 MIDI。用 File → Import → MIDI File 导入到单独歌声轨，保留 '+meter+' 和开头的空白。有旧伴唱时只留一条发声。':
   code==='L33'?'在「手画双句」副本用 File → Import → MIDI File 导入主唱 MIDI，保持 80 BPM、4/4。把旧轨静音，不另补空白。':
   unit==='2.3'?'本段 MIDI 用来单独重建练习。若已有歌声工程，按「工程步骤」继续，不用重复导入。要另练时用 File → Import → MIDI File 读取「主唱 MIDI」，核对 '+meter+'。':
   '在 VOCALOID 7 中用独立副本，设为 '+meter+'。用 File → Import → MIDI File 导入「主唱 MIDI」，从文件起点放置，不另外补空白。',
   code==='V04'?'选传统 VOCALOID 轨和可用的 V4 中文示例音源，核对 VOICE，再填中文歌词。':'查看轨头歌手名。若是 默认歌手，点名字旁的箭头，在 V4 页选已安装的自选歌手。填词前先听默认元音。每位歌手单独一条轨。'
  ]
  if(!['V12','V13'].includes(code)&&t.lines.some(l=>l.role==='HarmonyVoice'))steps.push('把「伴唱 MIDI」放进另一条歌声轨，两份文件左端对齐。不要剪掉伴唱开头的空白。')
  if(hasBacking)steps.push('把「伴奏 WAV」拖到音频轨开头，单独听时不应再听见主唱代奏。')
  return steps
 }

 if(alternatives[code])return ['在 '+alternatives[code]+' 中新开练习工程，设为 '+meter+'，把 MIDI 放到开头。若没装这款软件，也可以在 Cubase 做相同的编辑。','先给音符指定能发声的乐器。对比时保持两个片段的起点一致，轮流播放。']
 const steps=[
  code==='P2'?'先保存同名的 72 BPM 文件。此处选中的演示用 '+meter+'。请先在声芽听，等建立钢琴轨以后再试导入。':
  code==='L26'?'第一次四拍的配套文件用 72 BPM。接着「四拍_v01」做，已有钢琴轨就直接把 MID 拖到它的第一拍。此处选中的文件是 '+meter+'。':
  (unit==='1.3'||unit.startsWith('3.'))?'继续已有工程时，先按「工程步骤」核对文件。这里的文件是单独示范。要另练才用 File → Import → MIDI File 导入空工程，示范用 '+meter+'。':
  '把 MIDI 保存到自己的练习文件夹。打开 Cubase，用 File → Import → MIDI File 导入新工程。检查速度和拍号是否为 '+meter+'。',
  '如果导入后没有声音，用 Add Track → Instrument 添加乐器轨。加载已安装的音源，比如 HALion Sonic，先试听音色，再把对应片段移到乐器轨，左右位置不变。'
 ]
 if(t.lines.length>1)steps.push('每条分轨分别选音色，片段的相对位置不要动。先用 S（独奏）只听一轨，再取消独奏合听。')
 else steps.push('双击片段看音符。另存一版，按刚才的练法改一处，再回听。')
 if(unit==='1.1'||unit==='1.2')steps.unshift('这些步骤可以学到 1.3 再做。WAV 是能直接回听的录音，MIDI 留给软件改音。')
 return steps
}
function download(bytes,file,mime){
 const a=document.createElement('a')
 const url=URL.createObjectURL(new Blob([bytes],{type:mime}))
 a.download=file
 a.href=url
 a.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
// 只替换歌声对应的事件。MIDI 与纯伴奏始终使用原始分轨。
export function cueNotes(t,notes,tone){
 if(tone!=='vocal')return notes
 const vocal=new Set(t.lines.filter(line=>line.voices).flatMap(line=>line.notes))
 return notes.map(n=>vocal.has(n)?{...n,instrument:'vocal'}:n)
}
function launchCard(holder,c,t,status,alive,tone){
 const inform=txt=>{status.hidden=false;status.textContent=txt}
 const {opts,lines}=t
 const voice=lines.filter(l=>l.voices)
 const backing=lines.filter(l=>!l.voices)
 const title=['声芽',c.code,t.title,opts.bpm+'bpm'].join('-').replace(/[\\/:*?"<>|]/g,'_')
 const name=s=>title+'-'+s
 const how=put(holder,'div','','hostGuide')
 const info=put(how,'ol')
 for(const step of instructions(c,t,voice.length,backing.length))put(info,'li',step)

 const files=put(holder,'div','','hostFiles')
 const what=voice.length?'每条歌声轨单独导入一份 MIDI，填词和唱法到 V7 里调。参考 WAV 用来核对位置。':'WAV 可直接听。MIDI 记录弹法，打开后要配音色。在乐器库按下方英文名搜索。找不到完全一样的音色时，先选同类乐器。'
 put(files,'p',what,'body')
 const map=put(files,'ul','', 'hostLines')
 for(const line of lines){
  const n=line.notes[0]
  const label=line.voices?'单旋律':line.preset
  put(map,'li',line.role+' · '+line.title+' · '+label+'。共 '+line.notes.length+' 个音，首音在 '+seconds(t,n.start)+'。')
 }
 const actions=row(files)
 const toggle=holder.firstElementChild
 let guideOn=false
 function toggleGuide(){
  guideOn=!guideOn
  how.hidden=!guideOn
  files.hidden=guideOn
  status.hidden=true
  step.textContent=guideOn?'查看文件':'怎么导入？'
  step.setAttribute('aria-expanded',String(guideOn))
  const scroll=holder.closest('.syReadingText')
  if(scroll)scroll.scrollTop=0
 }
 how.hidden=true
 const step=button(toggle,'怎么导入？',toggleGuide,'hostSteps')
 step.setAttribute('aria-expanded','false')
 files.insertBefore(actions,map)
 function midi(line){
  try{
   const bytes=hostMidi(t,line)
   const verify=parseSMF(bytes)
   const noteCount=line?line.notes.length:t.notes.length
   if(verify.noteCount!==noteCount||verify.trackNames.length!==(line?1:lines.length))throw Error('分轨回读数量不符。')
   download(bytes,name(line?.role||'Cubase')+'.mid','audio/midi')
   inform('已生成 '+verify.trackNames.length+' 轨、'+noteCount+' 个音的 MIDI。从文件开头算，第一个音在 '+seconds(t,verify.startBeat)+'。')
  }catch(e){inform('导出未完成。'+e.message)}
 }
 if(!voice.length||backing.length)button(actions,(voice.length?'Cubase 合奏':lines.length>1?'分轨':'导出')+' MIDI',()=>midi(null),'hostMidi')
 for(const line of voice)button(actions,line.title+' MIDI',()=>midi(line),'hostVoice')
 async function wave(b,notes,suffix){
  b.disabled=true
  inform('正在准备「'+suffix+'」。')
  try{
   const {bytes}=await renderWav(notes,opts)
   if(!alive()||holder.hidden||!b.isConnected)return
   download(bytes,name(suffix)+'.wav','audio/wav')
   inform('已生成「'+suffix+'」。录音尾部留有余响，对齐时请用开头。')
  }catch(e){if(alive())inform('录音未生成。'+e.message)}
  finally{b.disabled=false}
 }
 const wav=voice.length?(tone==='vocal'?'元音参考':'代奏参考'):'参考'
 button(actions,wav+' WAV',e=>wave(e.currentTarget,cueNotes(t,t.notes,tone),wav),'hostWav')
 if(voice.length&&backing.length)button(actions,'伴奏 WAV',e=>wave(e.currentTarget,backing.flatMap(l=>l.notes),'伴奏'),'hostBacking')
 if(lines.length>1&&backing.length){
  const stems=row(files);files.insertBefore(stems,map)
  const label=put(stems,'label','单独取一轨 ')
  const select=put(label,'select')
  for(const l of backing)select.add(new Option(l.title,l.role))
  const chosen=()=>backing.find(l=>l.role===select.value)
  button(stems,'单轨 MIDI',()=>midi(chosen()),'hostStemMidi')
  button(stems,'单轨 WAV',e=>wave(e.currentTarget,chosen().notes,chosen().title),'hostStemWav')
 }
}
function addRoad(body,practice,inspect,c,r,save,stopKey,status){
 const path=workflow(c.code)
 if(!path)return
 const panel=put(body,'div','','hostRoad')
 panel.hidden=true
 const toggle=(show)=>{
  if(show)stopKey()
  practice.hidden=show
  panel.hidden=!show
  status.hidden=true
  entry.setAttribute('aria-expanded',String(show))
  // 阅读浮层监听内容更新来测量可用高度，切换到长步骤时同步刷新进度文字。
  refresh()
  const scroll=body.closest('.syReadingText')
  if(scroll)scroll.scrollTop=0
  const target=show?back:entry
  target.focus({preventScroll:true})
 }
 const entry=button(inspect,'工程步骤',()=>toggle(true),'hostRoadOpen')
 if(prep.has(c.code))entry.classList.add('hostOpen')
 entry.setAttribute('aria-expanded','false')
 const title=row(panel)
 const back=button(title,'← 返回试听',()=>toggle(false),'hostRoadBack')
 const progress=put(title,'strong','')
 progress.setAttribute('role','status')
 put(panel,'p',path.from,'body')
 const items=put(panel,'ol')
 const checked=[]
 function refresh(){
  const done=checked.filter(x=>x.checked).length,total=path.steps.length
  entry.textContent='工程步骤'+(done?' · '+done+'/'+total:'')
  progress.textContent='自己核对 · '+done+' / '+total
 }
 for(const [i,t] of path.steps.entries()){
  const li=put(items,'li')
  const label=put(li,'label')
  const tick=put(label,'input')
  tick.type='checkbox'
  tick.checked=r?.hostSteps?.[i]===true
  checked.push(tick)
  label.append(' '+t)
  tick.onchange=()=>{
   if(r){
    if(!Array.isArray(r.hostSteps))r.hostSteps=[]
    r.hostSteps[i]=tick.checked
    save?.()
   }
   refresh()
  }
 }
 refresh()
 if(path.option){
  const more=button(row(panel),path.option.title,()=>{
   detail.hidden=!detail.hidden
   more.setAttribute('aria-expanded',String(!detail.hidden))
   more.textContent=detail.hidden?path.option.title:'收起录入提示'
  },'hostBranch')
  more.setAttribute('aria-expanded','false')
  const detail=put(panel,'div','','hostBranchBody')
  detail.hidden=true
  const list=put(detail,'ol')
  for(const t of path.option.steps)put(list,'li',t)
 }
 put(panel,'p',path.keep,'hint')
 put(panel,'small','勾选只记录本课做到了哪步。声芽不会读取外部工程，完成整课仍请在实作末尾自评。')
}

export function hostPractice({root,c,pair,play,r,save}){
 const copy=hostScripts[c.code]
 if(!copy)return
 const details=put(root,'details','','hostPractice')
 details.dataset.centerPanel='true'
 put(details,'summary',heading(c))
 // 首次展开再准备项目谱。先放一个按钮，供统一的阅读面板识别为交互区。
 const body=put(details,'div','','hostLesson')
 const practice=put(body,'div','','hostListen')
 put(practice,'p',copy.act,'body')
 const controls=row(practice)
 const display=put(practice,'div','','hostCompare')
 const inspect=row(practice)
 const answer=put(practice,'p',copy.check,'hint')
 answer.hidden=true
 const outer=put(body,'div','','hostTransfer')
 const status=put(body,'p','','hint')
 status.hidden=true
 status.setAttribute('role','status')
 const show=(txt)=>{status.hidden=false;status.textContent=txt}
 const buttons=[],cache=new Map()
 let ready=false,current,rev=0,rendered=false,tone='score'
 const stopKey=()=>{rev++;stop()}
 const first=c.unit==='1.1'||c.unit==='1.2'
 addRoad(body,practice,inspect,c,r,save,stopKey,status)
 const check=button(inspect,'做完再核对',()=>{
  answer.hidden=!answer.hidden
  check.textContent=answer.hidden?'做完再核对':'收起核对'
  check.setAttribute('aria-expanded',String(!answer.hidden))
 },'hostCheck')
 check.setAttribute('aria-expanded','false')
 if(!prep.has(c.code))button(inspect,first?'以后带到软件里做':'取文件与导入',()=>{
  if(!current)build()
  stopKey()
  outer.hidden=false
  practice.hidden=true
  status.hidden=true
  drawTransfer()
  outer.querySelector('.hostBack').focus({preventScroll:true})
  const scroll=body.closest('.syReadingText')
  if(scroll)scroll.scrollTop=0
 },'hostOpen')
 outer.hidden=true

 function drawTransfer(){
  if(rendered)return
  const t=current
  const header=row(outer)
  button(header,'← 返回试听',()=>{
   outer.hidden=true
   practice.hidden=false
   status.hidden=true
   inspect.querySelector('.hostOpen')?.focus({preventScroll:true})
   // 重新进入文件页时重新测量高度，也清除过期的下载提示。
   outer.replaceChildren()
   rendered=false
   const scroll=body.closest('.syReadingText')
   if(scroll)scroll.scrollTop=0
  },'hostBack')
  put(header,'strong',t.title+' · '+t.opts.bpm+' BPM · '+t.opts.timeSig.join('/')+' · '+seconds(t))
  if(c.code==='S23')put(outer,'p','这里取的是两句短练。长版材料请关闭面板，在「十六小节试唱」取用。','hint')
  launchCard(outer,c,t,status,()=>details.open&&details.isConnected&&t===current,tone)
  rendered=true
 }
 function listen(notes,part){
  const t=current
  const n=++rev
  show('正在听 '+t.title+' · '+part+(notes[0].start?'。开头保留 '+seconds(t,notes[0].start)+' 安静。':'。'))
  play(cueNotes(t,notes,tone),{...t.opts},{onEnd:info=>{
   if(n===rev&&details.open&&details.isConnected)show(info?.reason==='ended'?t.title+' · '+part+' 已听完。':'已停止。')
  }})
 }
 function choose(t,b,audition){
  current=t
  for(const x of buttons)x.setAttribute('aria-pressed',String(x===b))
  display.replaceChildren()
  outer.replaceChildren()
  rendered=false
  if(!outer.hidden)drawTransfer()
  if(!first)put(display,'small',t.origin+' · '+t.opts.bpm+' BPM · '+t.opts.timeSig.join('/')+' · '+seconds(t))
  const vocals=t.lines.filter(l=>l.voices)
  if(vocals.length&&['2.3','3.3'].includes(c.unit)){
   const choose=put(display,'label','旋律提示','hostGuideSound row')
   const sel=put(choose,'select')
   sel.add(new Option(vocals.length>1?'键盘带唱':'钢琴带唱','score'))
   sel.add(new Option('人声元音','vocal'))
   sel.value=tone
   sel.onchange=()=>{
    tone=sel.value;rendered=false;outer.replaceChildren()
    listen(t.notes,t.lines.length>1?'合听':'完整短句')
   }
   put(display,'p','切换后试听同一句，参考 WAV 也会跟着换。元音录音不会唱词，实际发音请在 VOCALOID 7 里听。','body')
  }else if(vocals.length)put(display,'p','先核对音高和节奏。填词后的发音请在 VOCALOID 7 里听。','body')
  if(t.lines.length>1){
   const solos=row(display)
   for(const l of t.lines)button(solos,'听'+l.title,()=>listen(l.notes,l.title),'hostSolo')
  }
  if(audition)listen(t.notes,t.lines.length>1?'合听':'完整短句')
 }
 function build(){
  const takes=hostTakes(c,pair)
  const files=extraFiles(c)
  for(const t of takes){
   const b=button(controls,'听'+(takes.length===1?'本段':' '+t.title),()=>choose(t,b,true),'hostVersion')
   buttons.push(b)
  }
  for(const title of files){
   const b=button(controls,'听 '+title,async()=>{
    stopKey()
    const n=rev
    show('正在读配套文件。')
    try{
     if(!cache.has(title))cache.set(title,await loadExtra(c,title))
     if(n===rev&&details.open&&details.isConnected)choose(cache.get(title),b,true)
    }catch(e){if(n===rev)show(e.message)}
   },'hostFile')
   buttons.push(b)
  }
  button(controls,'停止',()=>{stopKey();show('已停止。')},'hostStop')
  const initial=['B5','I9','L24','S11','V13','WC12','R43'].includes(c.code)?1:0
  choose(takes[initial],buttons[initial],false)
  ready=true
 }
 details.addEventListener('toggle',()=>{
  if(!details.open){if(ready)stopKey();status.hidden=true;return}
  if(!ready)build()
 })
}

