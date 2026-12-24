import {el,button,play,say} from './工具箱.js'
const $=id=>document.getElementById(id)
export function targeted(key,root,row,save,pair){
 const bar=el(root,'div','','row')
 const stop=()=>button(root,'停止播放',()=>document.dispatchEvent(new Event('musicstop')),'textBtn')
 if(key==='T13'){
  const goals=[1,4,7],box=el(root,'div'),label=el(bar,'b')
  box.style.cssText='max-width:420px;margin:10px auto;display:grid;gap:0'
  let j=0
  const pos=i=>'第'+['一','二','三','四','五'][Math.floor(i/2)]+(i%2?'间':'线')
  function draw(){
   label.textContent='请点'+pos(goals[j])+'（'+(j+1)+'/3）'
   box.replaceChildren()
   for(let i=8;i>=0;i--){
    const b=button(box,'',()=>{
     if(i!==goals[j]){say('刚才点的是'+pos(i)+'。从最下面一条线开始，线和间交替往上数。');return}
     if(j===2){say('三次都找到了。下一课再学这些位置代表什么音。',true);label.textContent='已完成 3/3';row.staffLocated=true;save();for(const x of box.children)x.disabled=true}
     else{say('找到了'+pos(i)+'，接着找下一处。',true);j++;draw()}
    })
    b.setAttribute('aria-label',pos(i))
    b.style.cssText='width:100%;min-height:20px;height:20px;margin:0;border:none;border-radius:0;padding:0;background:'+(i%2?'transparent':'linear-gradient(transparent 44%,var(--pg-ink,#16483d) 44% 56%,transparent 56%)')
    b.onmouseenter=()=>b.style.boxShadow='inset 0 0 0 2px #d89e42'
    b.onmouseleave=()=>b.style.boxShadow=''
   }
  }
  draw();button(root,'重新练习',()=>{j=0;draw();say('从最下面的线开始数。')})
  say('点在线条上，或者点两条线之间的空白处。现在不用认音名。')
  return
 }
 if(key==='P6'){
  const state=row.signal??={sound:false,out:false}
  el(root,'p','信号路径模拟 · MIDI 音符 → 贝斯音源 → 主输出')
  for(const [k,title] of [['sound','加载贝斯音源'],['out','接通主输出']]){
   const b=button(bar,'',()=>{state[k]=!state[k];mark();save()})
   function mark(){b.textContent=(state[k]?'✓ ':'○ ')+title;b.setAttribute('aria-pressed',String(state[k]))}mark()
  }
  button(root,'播放 MIDI 并检查',()=>{
   document.dispatchEvent(new Event('musicstop'))
   if(!state.sound)return say('MIDI 只记录演奏指令。先给这条轨加载贝斯音源。')
   if(!state.out)return say('音源已加载，但声音还没送到主输出。检查路由。')
   play(pair[1].notes,pair[1].opts);say('音源和主输出都已接通。到 REAPER 中再核对 FX 和路由。',true)
  },'go')
  stop();return
 }
 for(const s of pair)button(bar,'▶ '+s.name,()=>play(s.notes,s.opts),'go')
 if(key==='T3'){
  el(root,'p','同一首曲子被用于学校运动会的入场环节。哪条证据最能确定它这次的用途？')
  const options=el(root,'div','','row')
  for(const [text,ok] of [['听到两拍一组',false],['看到运动员跟着音乐入场',true]])button(options,text,()=>{
   say(ok?'对。现场正在做什么，直接说明这次的用途。':'两拍一组可能适合踏步，也可能适合跳舞。还要看使用场合。',ok)
   if(ok){row.sceneEvidence=true;save()}
  })
 }else if(key==='T6'){
  for(const [k,p] of [['fact','观察 · 可以数出几声？'],['feeling','感受 · 听起来怎么样？']]){
   const label=el(root,'label',p,'case'),input=el(label,'input')
   input.type='text';input.maxLength=160;input.value=row[k]||'';input.oninput=()=>{row[k]=input.value;save()}
  }
  button(root,'看看示例',()=>say('观察：相同时间内，第一版响四声，第二版响八声。感受：我觉得第二版更活泼。感受可以和示例不同。'))
 }
 stop()
}
