import {ev,NOTE_NAMES} from './engine/music.js'

const note=p=>NOTE_NAMES[p%12]+(Math.floor(p/12)-1)
function put(parent,tag,text='',cls=''){
 const n=document.createElement(tag)
 if(cls)n.className=cls
 n.textContent=text
 parent.append(n)
 return n
}
const line=p=>put(p,'div','','row')
function button(p,text,fn){
 const b=put(p,'button',text)
 b.type='button'
 b.onclick=fn
 return b
}
function status(p,text=''){
 const n=put(p,'p',text,'hint')
 n.setAttribute('role','status')
 return n
}
const stop=()=>document.dispatchEvent(new Event('musicstop'))

export function guide(c,box,pair,{play,r,save}){
 if(!['R3','T30','R36','S31'].includes(c.code))return
 const area=put(box,'section','','syTry')
 area.dataset.guide=c.code
 if(c.code==='S31')return record(area,r,save)
 if(c.code==='R3')return range(area,pair,play,r,save)
 voices(area,c.code,pair,play)
}

function range(area,pair,play,r,save){
 put(area,'strong','同一个起音，第二声离得有多远？')
 put(area,'p','先听，再选两声之间的距离。听不准就点「重听」，试着把第二声哼在心里。')
 const row=line(area)
 let current=null
 const listen=()=>play(current.notes,current.opts)
 button(row,'听一组',()=>{
  current=pair[Math.floor(Math.random()*pair.length)]
  feedback.textContent='选出这一组的距离。再点「听一组」会重新抽取。'
  for(const b of answers)b.disabled=false
  again.disabled=false
  listen()
 })
 const again=button(row,'重听',listen)
 const answers=[['两个半音',2],['一个八度',12]].map(([name,span])=>button(row,name,()=>{
  const [a,b]=current.notes
  const distance=Math.abs(a.pitch-b.pitch)
  const correct=span===distance
  feedback.textContent=(correct?'听对了。':'再听一遍，注意第二声跳得有多远。')+note(a.pitch)+' 到 '+note(b.pitch)+(distance===2?' 相隔两个半音，也就是一个全音。':' 相隔十二个半音，也就是一个八度。')
  for(const b of answers)b.disabled=true
 }))
 for(const b of [again,...answers])b.disabled=true
 const feedback=status(area,'两组都从 A4 开始。')
 put(area,'strong','对照自己的舒适音域')
 put(area,'p','选两个能轻松哼出的音，或者选乐器的最低音和最高音。先从熟悉的音开始，觉得吃力就停下。初始值仅作示例，不用追着示例唱。这里不录音，按你选的两个音计算范围。')
 const controls=line(area)
 const ends=['最低音','最高音'].map((text,i)=>{
  const label=put(controls,'label',text+' ')
  const sel=put(label,'select')
  for(let p=21;p<=108;p++)sel.add(new Option(note(p),p))
  sel.value=String(r.guideRange?.[i]??(i?81:69))
  sel.onchange=()=>{stop();r.guideRange=ends.map(s=>+s.value);save();update()}
  button(controls,i?'听高端':'听低端',()=>play([ev(+sel.value,0,1,.5,'melody',{instrument:'piano'})],{bpm:84,endBeat:1}))
  return sel
 })
 const both=button(controls,'连听两端',()=>play(ends.map((s,i)=>ev(+s.value,i,1,.5,'melody',{instrument:'piano'})),{bpm:84,endBeat:2}))
 const info=status(area)
 function update(){
  const [a,b]=ends.map(s=>+s.value)
  const d=b-a
  both.disabled=d<0
  info.textContent=d<0?'最低音比最高音高，请重新选择其中一个。':note(a)+' 到 '+note(b)+' 相隔 '+d+' 个半音。'+(d===0?'两端是同一个音。':d>=12?'其中包含 '+Math.floor(d/12)+' 个完整八度。':'还不到一个八度。')
 }
 update()
}

// 两个声部都写在 melody 轨。以同一起音的两音为一组，保持课谱中的时值、速度和力度。
function voices(area,code,pair,play){
 const motion=code==='T30'
 put(area,'strong',motion?'跟住上下两条线':'两声怎样靠近？')
 put(area,'p',motion?'先听低音，再听高音，最后合听。换一版，留意下面那条线的方向。第三版沿用 A 的上方声部，每拍重弹同一个低音。':'分别听低音和高音。合听时用两根手指比出它们之间的距离，再切换版本。')
 const versions=pair.map(({notes,opts})=>{
  const groups=new Map()
  for(const n of notes){
   if(!groups.has(n.start))groups.set(n.start,[])
   groups.get(n.start).push(n)
  }
  const chords=[...groups.values()].map(g=>g.sort((a,b)=>a.pitch-b.pitch))
  return {low:chords.map(g=>g[0]),high:chords.map(g=>g.at(-1)),opts}
 })
 if(motion){
  const a=versions[0],root=a.low[0]
  versions.push({...a,low:a.low.map(n=>({...n,pitch:root.pitch,spelling:root.spelling}))})
 }
 let current=0
 const choices=line(area)
 const buttons=versions.map((v,i)=>button(choices,['A 版','B 版','低音不动'][i],()=>{
  stop();current=i;reset()
 }))
 const listen=line(area)
 for(const [key,label] of [['low','低音'],['high','高音'],['all','合听']]){
  button(listen,label,()=>{
   const v=versions[current]
   const ns=key==='all'?v.low.flatMap((n,i)=>[n,v.high[i]]):v[key]
   play(ns,v.opts)
   out.textContent=buttons[current].textContent+' · '+label+'。'+(key==='all'?'两条线相互之间是怎样移动的？':'试着用手画出这条线的走向。')
  })
 }
 const out=status(area)
 put(area,'p',motion?'这两条线的走向是哪一种？':'从第一拍到第二拍，两个音的距离怎样变化？')
 const pick=line(area)
 const names=motion?['同向','反向','斜向']:['不变','靠近']
 const desc=motion?['上下两条线都往上。','低音往下，高音往上。','低音留在原来的音高，只有高音往上。']:['上下两个音都停在原来的高度。','低音上行半音，高音下行半音，相距从六个半音缩到四个半音。']
 const answer=status(area)
 const show=ns=>ns.map(n=>n.spelling||note(n.pitch)).join(' → ')
 names.forEach((name,i)=>button(pick,name,()=>{
  const v=versions[current]
  answer.textContent=(i===current?'听对了。':'再分开听一次。')+desc[current]+'低音 '+show(v.low)+'，高音 '+show(v.high)+'。'+(motion?'这叫'+names[current]+'进行。':'')
 }))
 function reset(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current)))
  out.textContent=buttons[current].textContent+' · 先点「低音」。'
  answer.textContent=''
 }
 reset()
}

function record(area,r,save){
 put(area,'strong','听析对照记录')
 put(area,'p','上方 A、B 只示范速度偏差。这里记录你自己选的十六小节。把第一拍对齐，每四小节停一次，从最早听出差别的地方开始改。')
 const fields=[
  ['参考曲与起止时间','曲名、版本、从几分几秒到几分几秒'],
  ['拍号、速度与依据','例如每组四拍，数完十六拍用了八秒，约 120 BPM。'],
  ['第 1–4 小节','鼓和低音在哪一拍同时进入？'],
  ['第 5–8 小节','和弦在什么位置换了？'],
  ['第 9–12 小节','主线从哪一拍进入、停在哪里？'],
  ['第 13–16 小节','到最后一拍时，两版还对得齐吗？'],
  ['吻合一','小节、拍、轨道，两版共同的声音'],
  ['吻合二','再找一处具体位置或换一条轨道'],
  ['最早的差别','第几小节第几拍，参考曲和自己的版本分别怎样？'],
  ['下一次修改与复听','只改哪一项？回到同一拍，结果如何？']
 ]
 const entries=fields.map(([name,hint],i)=>{
  const label=put(area,'label',name)
  const input=put(label,'textarea')
  input.rows=2
  input.maxLength=500
  input.placeholder=hint
  input.value=r.analysisLog?.[i]??''
  input.style.cssText='display:block;width:100%;max-width:100%;box-sizing:border-box;resize:vertical'
  input.oninput=()=>{
   r.analysisLog??=[]
   r.analysisLog[i]=input.value
   fallback.hidden=true
   result.textContent='记录随本课进度保存。'
   save()
  }
  return input
 })
 button(line(area),'复制记录',async()=>{
  const text=fields.map(([name],i)=>name+'　'+(entries[i].value.trim()||'（未填写）')).join('\n')
  try{
   await navigator.clipboard.writeText(text)
   fallback.hidden=true
   result.textContent='已复制，可以粘贴到笔记或工程说明里。'
  }catch{
   fallback.hidden=false
   fallback.value=text
   fallback.focus()
   fallback.select()
   result.textContent='已选中下方记录，按 Ctrl+C 或长按复制。'
  }
 })
 const result=status(area,'记录随本课进度保存。未填写的部分可以下次继续。')
 const fallback=put(area,'textarea')
 fallback.setAttribute('aria-label','完整记录')
 fallback.readOnly=fallback.hidden=true
 fallback.rows=8
 fallback.style.width='100%'
}
