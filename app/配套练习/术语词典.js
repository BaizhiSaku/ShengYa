import {entries} from './术语表.js'
const clean=s=>s.normalize('NFKC').toLowerCase().replace(/[\s_-]/g,'')
const expanded={DAW:'Digital Audio Workstation 宿主 编曲软件',BPM:'Beats Per Minute 拍速 速度',MIDI:'Musical Instrument Digital Interface',EQ:'Equalizer 均衡',ADSR:'Attack Decay Sustain Release',Envelope:'振幅包络',VST:'Virtual Studio Technology',Pan:'声像定位',Track:'轨道',Reverb:'混响',Velocity:'力度', 'Piano Roll':'钢琴卷帘窗 钢琴卷帘 卷帘窗 键盘编辑器 按键编辑器'}
// 搜索别名与行内标注分开。先收录完整名称，再分配别名，避免简称覆盖专有名词。
const aliases={
 '宫商角徵羽':['宫、商、角、徵、羽'],'升降记号':['升降号'],
 '关系大小调':['Relative Major and Minor Keys','关系大小调式'],
 '同主音大小调':['同名大小调'],'高音谱号':['G 谱号','G谱号'],'低音谱号':['F 谱号','F谱号'],
 '固定唱名':['固定唱名法'],'首调唱名':['首调唱名法'],'临时记号':['临时变音记号'],
 '升号':['升记号'],'降号':['降记号'],'小节第一拍':['小节的第一拍'],
 '属和弦':['属三和弦'],'下属和弦':['下属三和弦'],
 '小三和弦':['小和弦'],'大三和弦':['大和弦'],'单声部':['单声部音乐'],'多声部':['多声部音乐'],
 '音频轨':['音频轨道'],'乐器轨':['乐器轨道'],'人声轨':['人声轨道','人声音轨'],'分解和弦':['和弦分解'],'八分三连音':['八分音符三连音'],'音频延迟':['音频延时'],'中央C':['中央 C'],'延音线':['连结线'],'音轨':['轨道'],
 '声部分离':['音轨分离'],'混音器':['调音台'],
 '音乐织体':['织体'],'大调音阶':['自然大调音阶'],'自然小调':['自然小调音阶'],
 '和声小调':['和声小调音阶'],'旋律小调':['旋律小调音阶'],'五声音阶':['Pentatonic'],
 '声卡驱动':['音频驱动'],'拨弦':['拨弦奏法'],'踩镲':['闭合踩镲'],
 '钢琴卷帘':['钢琴卷帘窗'],'节拍':['拍子'],'混响':['混响效果'],'包络':['振幅包络线']
}
const terms=entries.map(([en,cn,desc])=>{
 const labels=[en,cn,...en.split(' / '),...(aliases[cn]||[]),...(expanded[en]||'').split(' ').filter(x=>/[\u4e00-\u9fff]/.test(x))]
 return {en,cn,desc,labels,names:[...labels,expanded[en]||''].map(clean)}
})
// 这些简称在普通叙述中歧义大，仍保留手动检索。
const searchOnly=new Set(['片段','区域片段','样式','取样'])
const map=new Map()
function register(name,term){
 const k=name.toLowerCase()
 if(k.length>1&&!searchOnly.has(name)&&!map.has(k))map.set(k,term)
}
for(const t of terms){register(t.cn,t);register(t.en,t)}
for(const t of terms)for(const name of t.labels)register(name,t)
const termSource=[...map.keys()].sort((a,b)=>b.length-a.length).map(k=>{
 const literal=k.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&')
 return (/^[a-z]/.test(k)?'(?<![a-z])':'')+literal+(/[a-z]$/.test(k)?'(?![a-z])':'')
}).join('|')
// 仅跳过跨词、同形异义的语境。连接词只消耗一个字，后续完整术语仍会匹配。
const context=[
 '相邻(?=音)','单独(?=唱)','适合(?=唱)','(?:提高|降低|越高|越低)(?=音[高量色域区越])',
 '发声(?=部件|部分|部位|器官)','(?:歌声|乐声|琴声|鼓声|声音)(?=像)',
 '和(?=声音(?!程)|声部|声线|弦乐(?:器|组|的|与|、|[，。]|$))',
 '主(?=音高(?![ ]*(?:Do|Re|Mi|Fa|Sol|La|Si)))',
 '(?:让|对应的)音高(?=[一两二三四五六七八九十]+(?:个)?(?:八度|半音|全音))',
 
 '(?:另一个|同一个|三个|回到|回到了|比)起音(?!时间)','让起音(?=回来)','起音(?=常会整体)','保留了起音时间',
 '声调(?=[轻得大小高低])','(?<=仍在|保持|相对|复)原位','(?<=在 )Arrangement(?= 中)'
]
const pattern=new RegExp('(?:'+context.join('|')+')|('+termSource+')','gi')
export function* termMatches(text){
 for(const m of text.matchAll(pattern))if(m[1])yield m
}

const el=(p,tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;p.append(e);return e}
export function lookup(modal){
 const input=el(modal,'input');input.type='search';input.placeholder='查中文、英文或缩写，例如 混响、Reverb、BPM';input.setAttribute('aria-label','查术语')
 const status=el(modal,'small');status.setAttribute('role','status')
 const results=el(modal,'section')
 function update(){
 const q=clean(input.value)
 const hits=terms.filter(t=>t.names.some(n=>n.includes(q)))
 if(q)hits.sort((a,b)=>Number(b.names.includes(q))-Number(a.names.includes(q)))
 status.textContent=hits.length?'共 '+hits.length+' 条':'没找到这个术语。试试缩写或更短的关键词。'
 results.replaceChildren()
 for(const t of hits){
 const card=el(results,'div')
 el(card,'b',t.en+'（'+t.cn+'）');el(card,'p',t.desc)
 }
 results.scrollTop=0
 }
 input.oninput=update
 return {input,update}
}
export function install(root){
 const modal=el(root,'dialog');modal.id='sy-lex';modal.setAttribute('aria-label','术语词典')
 const head=el(modal,'header')
 el(head,'strong','术语词典')
 const done=el(head,'button','关闭');done.onclick=()=>modal.close()
 const {input,update}=lookup(modal)
 modal.onkeydown=e=>{if(e.key==='Escape'&&!e.isComposing){e.preventDefault();modal.close()}}

 function open(t){
 input.value=t?.cn||'';update()
 if(!modal.open)modal.showModal()
 input.focus();input.select()
 }
 const style=el(root,'style')
 style.textContent='#sy-lex{box-sizing:border-box;width:min(510px,94vw);height:min(560px,85dvh);padding:18px;border:1px solid var(--border);background:var(--surface);color:var(--ink);border-radius:18px;box-shadow:0 18px 70px #0003}#sy-lex[open]{display:flex;flex-direction:column;gap:10px}#sy-lex::backdrop{background:#102c294a}#sy-lex header{display:flex;align-items:center;justify-content:space-between;font-size:19px}#sy-lex input{box-sizing:border-box;width:100%;font-size:16px;padding:10px}#sy-lex section{overflow:auto;overscroll-behavior:contain}#sy-lex section div{padding:12px 0;border-top:1px solid var(--border)}#sy-lex b{color:var(--green)}#sy-lex p{margin:4px 0 0;line-height:1.7}#sy-lex small{color:var(--muted)}'
 const sheet=el(document.head,'style')
 sheet.textContent='body button.sy-word{display:inline;min-width:0;min-height:0;width:auto;height:auto;line-height:inherit;color:inherit;background:transparent;padding:0;border:0;margin:0;box-shadow:none;white-space:normal;font:inherit;text-decoration:underline dotted #358574;text-underline-offset:.22em;cursor:help}body button.sy-word:is(:hover,:focus-visible){color:#126750;background:#dff2e9}body button.sy-word small{font-size:.88em;color:inherit}'
 const selector='.deepTheory p,.deepText,#lessonPage #body,#lessonPage #story,#lesson #theory,#lesson #depth,#reading #intro,#reading #detailText,#reading #contextNote,#reading #lessonCase,#mission p,#lessonPage #task,#lessonPage #feedback,#apply #assignment,#listen #preText'
 function mark(){
 const seen=new Set()
 for(const p of document.querySelectorAll(selector)){
 if(p.closest('[hidden]')||p.querySelector('a,input,textarea,button:not(.sy-word)'))continue
 if(p.querySelector('.sy-word')){for(const b of p.querySelectorAll('.sy-word'))seen.add(b.dataset.en);continue}
 for(const node of [...p.childNodes]){
 if(node.nodeType!==3)continue
 const s=node.data,frag=document.createDocumentFragment();let last=0
 for(const m of termMatches(s)){
 const t=map.get(m[0].toLowerCase());if(seen.has(t.en))continue
 seen.add(t.en)
 frag.append(s.slice(last,m.index))
 const b=el(frag,'button',m[0]);b.type='button';b.className='sy-word';b.dataset.en=t.en
 b.title=t.en+'（'+t.cn+'） · '+t.desc;b.setAttribute('aria-label',b.title);b.setAttribute('aria-haspopup','dialog')
 last=m.index+m[0].length
 // 术语按钮依旧提供解释，避免把括注插进课程中的控件名和软件版本。
 const lead=s.slice(0,m.index),quoted=lead.lastIndexOf('「')>lead.lastIndexOf('」')||lead.lastIndexOf('“')>lead.lastIndexOf('”')
 const embedded=quoted||/^\s*(?:\d|[:：]|[A-Z])/.test(s.slice(last))||p.closest('#lessonPage .listenOrder,#lessonPage #cue')||/^(?:VOCALOID|Cubase|MIDI|Part|Track|Voice|Add)$/i.test(m[0])&&p.closest('#lessonPage')
 if(!embedded&&/^[A-Za-z]/.test(m[0])&&!/[\u4e00-\u9fff]/.test(m[0])&&!/^[（(][^）)]{1,16}[）)]/.test(s.slice(last))&&!s.slice(last,last+15).includes(t.cn)&&!s.slice(Math.max(0,m.index-12),m.index).includes(t.cn))el(b,'small','（'+t.cn+'）')
 b.onclick=()=>open(t)
 }
 if(last){frag.append(s.slice(last));node.replaceWith(frag)}
 }
 }
 }
 const watch=new MutationObserver(changes=>{if(changes.some(c=>c.target.matches?.(selector)||c.target.closest?.('#mission')||c.target.closest?.('.studyPart')||c.type==='attributes'&&c.target.matches('#reading,#lesson,#lessonPage,#mission,#practice,#apply,#listen,#prelude')))mark()})
 watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']})
 mark()
 window.addEventListener('hashchange',()=>{if(modal.open)modal.close();requestAnimationFrame(mark)})
 return open
}

