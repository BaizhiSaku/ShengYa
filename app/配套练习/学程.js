import {installReview} from './复习中心.js'
import {guide} from './精讲教案.js'
import {explainTags} from './分类练习.js'
import {home as legacyHome} from './九节首页.js'
import {home} from './编曲首页.js'
import {teachNew,byKey as newKeys,units as newUnits} from './新学程.js'
import {project,unmount} from './单元实践.js'
import {heading,groupFor} from './课程导航.js'
import {dictionary} from './听歌词典.js'
import {catalog,byKey,parts,snapshot,read,menuFor,storeRoute,stateOf,onward,before,nextLabel} from './课程导航.js'
import {material} from './课本.js'
import {decode} from './课堂音色.js'
import {createAudioEngine} from './engine/audio.js'
import {practice} from './课堂实作.js'
const $=k=>document.getElementById(k),engine=createAudioEngine()
const [db,old]=await snapshot(),intro=await read('intro')
db.entries??={}
installReview(db)
const complete=t=>!!stateOf(t,db,old).task
const save=()=>storeRoute(db,db.at,$('saved'))
const source=(t)=>material[t.key]?.body||window.textbook[t.legacy-1][0]
const nudge={
 T1:'同一首歌可以用在不同的地方。',
 T10:'把同样六下分成三对和两组三连。手敲六下，脚只在每一组的第一下踩下。',
 T20:'先唱前面三声。接到第四声时，听它直接到 Sol，还是先经过 Fa？',
 I3:'把速度减半。注意最先碰到的是低弦还是高弦，别用响度猜。',
 P1:'先跟着两段数拍。采样率请读文件参数，不能只凭两次点击的快慢判断。'
}
const recovery={
 T1:'摇滚、爵士是风格。动画片头告诉你歌曲用在什么地方。',
 T10:'每组六下只跟重音。第二版在第 1 和第 4 下重新用力，所以是两大组。试试念“一二三、一二三”。',
 T20:'把相同音换成另一件乐器再想一次。音阶能提示选音，不能单独证明音乐来自哪里。',
 I3:'先只听刚开始的瞬间。想象手指从最粗的弦划向最细的弦，再反过来。',
 P1:'只计算一拍有多长。每分钟 60 拍时一秒一拍，120 拍时一秒两拍。录音格式另查文件属性。'
}
let item
// 通知排版.js 内容已就绪。页面分组与显隐都在那里处理。
const ready=kind=>document.dispatchEvent(new CustomEvent('lessonready',{detail:{kind,item,section:item&&groupFor(item).name}}))
function render(){
 $('lessonPage').courseRecord=null
 document.getElementById('musicHistory')?.remove()
 const extra=document.getElementById('workedExample');if(extra)extra.hidden=true
 const graph=document.querySelector('#lessonPage music-diagram');if(graph){graph.noTerms=false;graph.noSpeed=false;graph.sharedPitch=false;graph.coverScore=false;graph.querySelector('[data-cover]')?.remove();graph.q('[data-one]').disabled=false;document.getElementById('scorecard').hidden=false}
 unmount()
 document.dispatchEvent(new Event('musicstop'))
 const key=location.hash.slice(1)
 if(key==='review'){
  window.history.replaceState(null,'',location.pathname+location.search+'#home')
  queueMicrotask(()=>document.dispatchEvent(new Event('sy-review')))
 }
 item=newKeys[key]||byKey[key]
 if(item?.legacy){location.replace(item.url);return}
 $('home').hidden=!!item;$('lessonPage').hidden=!item||!!item.project;$('mission').hidden=!item?.project
 document.querySelectorAll('.top nav a').forEach((a,i)=>a.classList.toggle('current',i===(item?item.p+1:Number(key.match(/^(?:part|unit)(\d)/)?.[1])||0)))
 scrollTo(0,0)
 if(!item){
 document.title='声芽'
 if(key.startsWith('old'))legacyHome(key.slice(3)||'part1',db,old,intro)
 else home(key,db,old,intro)
 ready('home');return
 }
 if(newKeys[key]){
  teachNew(item,db,()=>storeRoute(db,key,$('saved')),engine)
  document.dispatchEvent(new CustomEvent('lessonready',{detail:{kind:'lesson',item,section:newUnits[item.p*3+item.g].name}}))
  if(sessionStorage.getItem('sy-work-resume')===key){
   sessionStorage.removeItem('sy-work-resume')
   document.dispatchEvent(new CustomEvent('sy-flow-tab',{detail:'do'}))
   $('lessonPage').courseRecord?.focusWork()
  }
  return
 }
 if(item.project){project($('mission'),item,db);ready('project');return}
 const t=material[key],p=parts[item.p],next=onward(item)
 $('dictionary').hidden=true
 if(key.startsWith('T')&&[20,37,38,39,40,41,42,45].includes(+key.slice(1)))dictionary($('dictionary'),+key.slice(1))
 db.at=key
 const row=db.entries[key]??={}
 row.firstVisit??=Date.now()
 const pair=[decode(t.a),decode(t.b)]
 explainTags(key,pair)
 const refreshMenu=()=>menuFor(item,db,old,$('nav'))
 refreshMenu();$('lessonPage').classList.remove('expanded')
 $('toggle').onclick=()=>$('lessonPage').classList.toggle('expanded')
 $('tag').textContent=heading(item)
 
 $('title').textContent=t.title;$('body').textContent=t.body;$('story').textContent=t.story
 $('mainGoal').textContent=item.goal

 $('storyLabel').textContent=key==='T1'?'学完怎么用':key.startsWith('T')?'举个例子':key.startsWith('I')?'写进编曲时':'实际应用'
 $('refs').innerHTML=readingLinks(t.refs)
 const first=key==='T2'
 $('workLabel').hidden=true
 $('cue').textContent=first?'先点“播放示范”听钢琴，再点“对照”听人声元音。两次都能哼出同一句吗？':nudge[key]||t.question
 const panel=document.querySelector('music-diagram')
 panel.setPair(engine,pair,pair.map(a=>a.name),'')
 panel.querySelector('.lineInfo').hidden=true
 $('audioNote').textContent=first?'一个方块代表一声。越往上，声音越高。':key.startsWith('I')?'这里用乐器录音示范。留意每个音怎样开始和结束。':key.startsWith('P')?'这里只演示声音结果，软件操作请按练习说明核对。':''
 $('audioNote').hidden=!$('audioNote').textContent
 $('question').textContent=t.question
 // T1 更换了题意，旧题的通过状态不替新题作答，原记录继续保留。
 const attempt=['T1','T3','T4','T13','T2'].includes(key)?(row.usageQuiz??={}):row
 attempt.side??=Math.floor(Math.random()*2)
 function feedback(correct){
 $('feedback').className='hint'+(correct?' ok':'')
 $('feedback').textContent=correct?(attempt.misses?'已改正。':'判断正确。')+t.why:correct===false?'再试一次。回到题目里，找出要比较的那一处。':'结合本课的示范和说明作答。'
 }
 $('choices').replaceChildren(...[0,1].map(i=>{
 const b=document.createElement('button')
 b.textContent=i===attempt.side?t.yes:t.no

 b.onclick=()=>{
 for(const a of $('choices').children)a.classList.remove('mistake','chosen')
 const correct=i===attempt.side
 attempt.firstCorrect??=correct
 if(!correct){attempt.misses=(attempt.misses||0)+1;b.className='mistake';attempt.passed=false}
 else attempt.passed=true
 Array.from($('choices').children).forEach((n,j)=>n.classList.toggle('chosen',correct&&j===i))
 if(attempt!==row&&correct)row.passed=true;feedback(correct);save();refreshMenu();document.dispatchEvent(new CustomEvent('sy-answer',{detail:correct}))
 };return b}))
 feedback()
 $('task').textContent=key==='T2'?'把同一句旋律换成示范里的声音。':t.task;$('check').textContent='先试一遍。你可以修改、重听，再写下判断理由。';$('check').className='hint'
 $('retry').open=false;$('repair').textContent=recovery[key]||t.why
 $('lessonPage').courseRecord={title:item.title,row,save,refresh:refreshMenu,prompt:key==='T1'?'用一句话描述歌曲的用途和风格。':guide[key].check}
 practice(item,row,save,pair)
 for(const id of ['tools','check','retry'])$(id).hidden=key==='T2'||key==='I2'
 if(key!=='T1'){$('repair').textContent=guide[key].check+' '+(recovery[key]||t.why)}
 $('prev').removeAttribute('data-no-previous')
 $('prev').href=before(item)?.url||'从零开始.html#start'
 $('prev').textContent=before(item)?'← 上一课':'← 准备课'
 $('stage').textContent=next?'下一步 · '+nextLabel(item):'三部分小结'
 $('bridge').textContent=key==='T1'?'下一课换一个问题：同一段旋律，是谁在唱或演奏？':!next?p.proof:next.project?groupFor(item).proof:next.label!==item.label?item.goal:source(next).split('。')[0]+'。'
 $('next').textContent=!next?'查看学习地图 →':next.project?'进入单元实践 →':'下一课 →'
 $('next').href=next?.url||'学程.html#end'
 save()
 ready('lesson')
}
window.addEventListener('hashchange',render);render()

