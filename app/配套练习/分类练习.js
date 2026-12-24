import {el,button,say,play} from './工具箱.js'
const $=k=>document.getElementById(k)
const style=document.createElement('style')
style.textContent=`
#lessonPage[data-topic="tags"] .showRow music-diagram{display:none!important}
#lessonPage[data-topic="tags"] #quiz .sy-word{display:inline!important;min-width:0!important;width:auto!important;margin:0!important;padding:0!important;min-height:0!important}
#lessonPage[data-topic="tags"] .showRow{justify-content:center}
#tagExample{margin:auto;width:min(900px,100%);text-align:center}
#tagExample .tagPair,#tools .tagPair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:10px 0}
#tagExample .tagSide,#tools .tagSide{background:var(--pg-card);border:1px solid var(--pg-line);padding:14px;border-radius:12px;text-align:center}
#tagExample strong,#tools .tagSide strong{display:block;font-size:18px;color:var(--pg-green)}
#tagExample .tagSide p,#tools .tagSide p{margin:4px auto}
#tagExample .scene,#tools .songCard{margin:6px auto 10px;padding:10px 14px;border-radius:12px;background:var(--pg-soft);color:var(--pg-ink);line-height:1.65}
#tools .tagSide select{width:100%;max-width:100%;min-width:0;border:1px solid var(--pg-line);border-radius:8px;background:var(--pg-card);color:var(--pg-ink);font:inherit;padding:8px;margin:6px 0}
#tools .tagSide select[aria-invalid=true]{border-color:#c38432}
#tools .tagSide small{display:block;font-size:14px;color:var(--pg-dim)}
#tools .tagPair+.row button[hidden]{display:none!important}
@media(max-width:660px){#tagExample .tagPair,#tools .tagPair{grid-template-columns:1fr;gap:6px}#tagExample .tagSide,#tools .tagSide{padding:8px}}
`
document.head.append(style)
export function explainTags(key,pair){
 $('tagExample')?.remove()
 const page=$('lessonPage')
 if(key!=='T1'){delete page.dataset.topic;return}
 page.dataset.topic='tags'
 const root=el(page.querySelector('.showRow'),'div');root.id='tagExample'
 el(root,'h3','先看一个例子')
 const scene=el(root,'p','','scene')
 const grid=el(root,'div','','tagPair')
 const cells=[['用途','用在什么地方？'],['风格','属于哪种音乐？']].map(([word,prompt])=>{
 const box=el(grid,'div','','tagSide');el(box,'strong',word);el(box,'p',prompt);return el(box,'b')
 })
 const controls=el(root,'div','','row')
 const explain=el(root,'p');explain.setAttribute('aria-live','polite')
 const show=(i,sound)=>{
 const use=i?'游戏开场曲':'动画片头曲'
 scene.textContent='同一首流行歌曲，被选作'+use+'。'
 cells[0].textContent=use;cells[1].textContent='流行'
 explain.textContent=i?'旋律和录音没变。播放场合换了，所以只改“用途”标签。':'资料已经告诉你风格是流行。换个场合，看看哪个标签会变。'
 if(sound)play(pair[0].notes,pair[0].opts)
 }
 button(controls,'▶ 用在动画片头',()=>show(0,true),'go')
 button(controls,'▶ 换到游戏开场',()=>show(1,true),'go')
 button(controls,'停止',()=>document.dispatchEvent(new Event('musicstop')),'textBtn')
 show(0,false)
}
const songs=[
 {text:'音乐游戏选了一首摇滚歌曲，作为玩家过关时的配乐。',use:'游戏通关配乐',genre:'摇滚'},
 {text:'一首爵士歌曲被用在动画的结尾，播放演职员名单时响起。',use:'动画片尾曲',genre:'爵士'}
]
export function classify(root,row,commit){
 const s=row.tagPractice??={index:0,answers:[[],[]],checked:[false,false]}
 const old=Object.entries(row.tags||{}).filter(([,v])=>v)
 const brief=el(root,'p','','songCard')
 const grid=el(root,'div','','tagPair'),actions=el(root,'div','','row')
 const fields=[]
 const check=button(actions,'核对答案',()=>{s.checked[s.index]=true;grade();commit()},'go')
 const swap=button(actions,'再练一首（选做）',()=>{s.index=1-s.index;draw();commit()})
 if(old.length){
 const history=el(root,'details');el(history,'summary','查看之前填写的标签')
 for(const [k,v] of old)el(history,'p',k+' · '+v)
 }
 function grade(){
 const i=s.index,c=songs[i],ans=s.answers[i],checked=s.checked[i]
 const good=['use','genre'].map((key,j)=>ans[j]===key)
 fields.forEach(({select,mark},j)=>{
 select.setAttribute('aria-invalid',String(checked&&!good[j]))
 mark.textContent=!checked?'':good[j]?'✓ 正确':ans[j]?'再想想':'还没选'
 })
 const pass=checked&&good.every(Boolean)
 swap.hidden=!pass&&!s.checked[1-i]
 swap.textContent=i?'回到第一首':'再练一首（选做）'
 if(!checked)say('两个标签都在介绍里。各选一次，再点「核对答案」。')
 else if(pass)say('都对了。它既是'+c.use+'，也是'+c.genre+'歌曲。你已完成本课，可以进入下一课。',true)
 else if(!good[0])say((ans[0]?'“'+c.genre+'”是音乐风格。':'')+'再找用途：这首歌是在什么时候播放的？')
 else say('用途选对了。再看介绍里用哪个词形容歌曲的音乐类型。')
 }
 function draw(){
 const i=s.index,c=songs[i]
 brief.textContent=c.text;grid.replaceChildren();fields.length=0
 for(const [j,word] of ['用途','风格'].entries()){
 const label=el(grid,'label','','tagSide')
 el(label,'strong',word);el(label,'p',j?'属于哪种音乐？':'用在什么地方？')
 const select=el(label,'select');select.setAttribute('aria-label',word)
 select.add(new Option('请选择',''))
 for(const k of (i?['use','genre']:['genre','use']))select.add(new Option(c[k],k))
 select.value=s.answers[i][j]||''
 select.onchange=()=>{s.answers[i][j]=select.value;grade();commit()}
 fields.push({select,mark:el(label,'small')})
 }
 $('repair').textContent='找出介绍里播放音乐的场合，就是用途（'+c.use+'）。再找曲风名称（'+c.genre+'）。'
 $('retry').open=false;grade()
 }
 draw()
}
