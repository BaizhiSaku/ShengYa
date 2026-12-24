// 输入只与已有演奏时钟对齐，延音、空拍和同拍叠音都不增加目标数。
export function mountTapping({host,explanation,cells,times,notes,endBeat,start,paused}){
 const eps=.00001,hits=[...new Set(notes.map(n=>n.start))].sort((a,b)=>a-b)
 const targets=hits.map(at=>times.findIndex(t=>Math.abs(t-at)<eps))
 const seen=new Set(),extra=[]
 let t=-4,live=false
 const set=(el,s)=>{if(el.textContent!==s)el.textContent=s}
 host.classList.add('tapPanel')
 const tap=document.createElement('button')
 tap.type='button';tap.className='tapKey';tap.setAttribute('aria-keyshortcuts','Space')
 const hint=document.createElement('span')
 hint.className='tapHint';hint.textContent='也可按空格键'
 const explain=document.createElement('button')
 explain.type='button';explain.className='tapHelp';explain.textContent='?'
 explain.title='跟拍按起音时间判断。蓝牙耳机和设备延迟可能影响结果。'
 explain.setAttribute('aria-label',explain.title)
 explain.onclick=()=>{set(explanation,explain.title);tap.focus({preventScroll:true})}
 host.append(tap,hint,explain)
 explanation.setAttribute('aria-live','polite')
 const base=explanation.textContent
 const count=t=>times.findLastIndex(x=>x<=t+eps)
 const label=i=>cells[i]?.querySelector('small')?.textContent||String(i+1)
 cells.forEach((b,i)=>{
  const attacks=notes.filter(n=>Math.abs(n.start-times[i])<eps)
  const hold=notes.some(n=>n.start<times[i]&&n.start+n.dur>times[i]+eps)
  b.dataset.beatRole=attacks.length?'start':hold?'hold':'rest'
  b.classList.add('tapCell')
  if(hold&&!attacks.length)cells[i-1]?.classList.add('intoHold')
  const trail=document.createElement('i')
  trail.className='beatTrail';trail.setAttribute('aria-hidden','true')
  b.append(trail)
  const m=document.createElement('em');m.className='tapMark';m.setAttribute('aria-hidden','true');b.append(m)
 })
 function mark(i,kind){
  if(i<0||!cells[i])return
  const b=cells[i]
  b.dataset.result=kind
  set(b.querySelector('.tapMark'),({match:'✓',extra:'○',miss:'·'})[kind])
 }
 const panel=host.closest('music-diagram')
 const lastEnd=endBeat??Math.max(...notes.map(n=>n.start+n.dur))
 // 四拍同排时跨格绘制完整音长，只有起音处保留按下刻度。
 const bar=cells[0]?.parentElement
 const heldBar=bar?.closest('.pgExample[data-instrument="B4"][data-kind="case"]')&&cells.length===4
 if(heldBar)bar.classList.add('fourCounts')
 let moving,origin,priorCell
 function sweep(time){
  const i=count(time),el=cells[i]
  const reduced=document.documentElement.hasAttribute('data-low-motion')||panel?.q?.('input')?.checked
  if(moving&&(moving!==el||reduced||time>=lastEnd))moving.classList.remove('beatLive')
  if(el!==priorCell||time<0||time>=lastEnd){
   priorCell=time<0||time>=lastEnd?null:el
   origin?.classList.remove('heldOrigin')
   origin?.style.removeProperty('--sustain')
   origin=null
   if(el?.dataset.beatRole==='hold'&&time>=0&&time<lastEnd){
    let k=i-1
    while(k>=0&&cells[k].dataset.beatRole==='hold')k--
    if(cells[k]?.dataset.beatRole==='start'){
     origin=cells[k]
     origin.classList.add('heldOrigin')
    }
   }
  }
  if(!el||reduced||time<0||time>=lastEnd){moving=null;return}
  if(moving!==el){moving=el;el.classList.add('beatLive')}
  if(heldBar){
   const start=origin||el
   if(start.dataset.beatRole==='start'){
    const j=origin?i-1:i
    const finish=times[j+(start.classList.contains('intoHold')?2:1)]??lastEnd
    start.style.setProperty('--sustain',Math.max(0,Math.min(1,(time-times[j])/(finish-times[j]))).toFixed(4))
   }
  }
  const end=times[i+1]??lastEnd
  el.style.setProperty('--played',Math.max(0,Math.min(1,(time-times[i])/(end-times[i]))).toFixed(4))
 }
 function tick(time){
  sweep(time)
  t=time
  if(!live)return
  if(t<0){set(tap,'预备　'+Math.min(4,Math.max(1,Math.ceil(-t))));return}
  if(host.dataset.state!=='play'){
   host.dataset.state='play';set(tap,'敲一下')
   set(explanation,'跟着亮起的拍位，只在起音时敲。')
  }
  for(let j=0;j<hits.length;j++){
   if(t>hits[j]+.25&&!seen.has(j)&&!cells[targets[j]]?.dataset.result)mark(targets[j],'miss')
  }
 }
 function reset(){
  seen.clear();extra.length=0
  for(const b of cells){delete b.dataset.result;set(b.querySelector('.tapMark'),'')}
  t=-4;live=true;host.dataset.state='ready';set(tap,'预备　4')
  set(explanation,'先听四下预备拍，倒数结束再敲。')
  tap.focus({preventScroll:true})
 }
 function press(){
  if(!live){start();reset();return}
  if(paused()||t<-.12)return
  const near=hits.reduce((a,b)=>Math.abs(t-a)<Math.abs(t-b)?a:b)
  const j=hits.indexOf(near),i=count(t)
  const limit=Math.min(.24,((hits[j+1]-near)||1)*.49,((near-hits[j-1])||1)*.49)
  if(Math.abs(near-t)<=limit&&!seen.has(j)){
   seen.add(j);mark(targets[j],'match')
   set(explanation,'敲对了　'+seen.size+' / '+hits.length+' 次起音')
  }else{
   extra.push(i)
   if(cells[i]?.dataset.result!=='match')mark(i,'extra')
   const role=cells[i]?.dataset.beatRole
   set(explanation,role==='hold'?'这里是延续，保持就好。':role==='rest'?'这里是休止，心里继续数。':'等下一次起音再敲。')
  }
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches)tap.animate([{transform:'scale(.97)'},{transform:'scale(1)'}],{duration:120})
 }
 tap.onclick=press
 tap.onkeydown=e=>{if(e.key===' '){e.preventDefault();e.stopPropagation();if(!e.repeat)press()}}
 set(tap,'开始跟拍')
 function end(done){
  sweep(-1)
  if(!live)return
  live=false
  if(!done){set(tap,'开始跟拍');set(explanation,base);host.dataset.state='idle';return}
  host.dataset.state='ended';set(tap,'再试一次')
  const missed=targets.filter((i,j)=>!seen.has(j))
  for(const i of missed)mark(i,'miss')
  const held=[...new Set(extra.filter(i=>cells[i]?.dataset.beatRole==='hold'))]
  const onlyHold=held.length===extra.length&&held.length>0&&!missed.length&&cells.length<=8&&times.every(Number.isInteger)
  const result=onlyHold&&hits.length===1?'第 '+label(targets[0])+' 拍敲对了。第 '+held.map(label).join('、')+' 拍是延续，按住就好。':!missed.length&&!extra.length?'全部敲对了，共 '+hits.length+' 次起音。':'对齐 '+seen.size+' / '+hits.length+' 次起音。'+(missed.length?'漏了 '+missed.length+' 次。':'')+(extra.length?'另有 '+extra.length+' 次没对准。':'')
  set(explanation,result)
  host.dataset.matches=seen.size;host.dataset.missed=missed.length;host.dataset.extra=extra.length
 }
 return {tick,end,sweep}
}
