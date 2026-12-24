// 单一低电平噪声通道。只响应主动翻页和已判定的结果。
let ctx,source,timer
const volume=()=>Number(document.querySelector('#vol,#volume')?.value??0)
const blocked=()=>!volume()||document.hidden||localStorage.getItem('sy6.sfx')==='0'||
 [...document.querySelectorAll('audio,video,music-diagram')].some(e=>e.matches('music-diagram')?e.running:!e.paused)||
 document.querySelector('#sy-toolbox[separate]')||document.querySelector('#sy-toolbox')?.shadowRoot?.querySelector('#float.open')
function silence(){
 clearTimeout(timer)
 if(source){source.stop();source=null}
}
document.addEventListener('musicstop',silence)
document.addEventListener('visibilitychange',silence)
document.addEventListener('play',silence,true)
document.addEventListener('pointerdown',silence,true)
document.addEventListener('keydown',silence,true)
document.addEventListener('input',e=>{if(e.target.matches('#vol,#volume'))silence()})
function cue(kind){
 silence()
 if(blocked()||!navigator.userActivation.hasBeenActive||!window.AudioContext)return
 try{
   ctx??=new AudioContext()
   if(ctx.state==='suspended')ctx.resume().catch(()=>{})
 }catch{return}
 timer=setTimeout(()=>{
   if(blocked()||ctx.state!=='running')return
   const page=kind==='page',seconds=page?.093:kind==='ok'?.115:.061
   const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*seconds),ctx.sampleRate),samples=b.getChannelData(0)
   for(let i=0;i<samples.length;i++){
     const t=i/ctx.sampleRate,x=kind==='ok'&&t>=.065?t-.065:t
     const env=page?Math.sin(Math.PI*t/seconds)**2:Math.min(1,x*800)*Math.exp(-x*85)
     samples[i]=(Math.random()*2-1)*env
   }
   const filter=ctx.createBiquadFilter(),gain=ctx.createGain()
   filter.type=page?'highpass':'lowpass'
   filter.frequency.value=page?2400:kind==='ok'?1350:490
   gain.gain.value=volume()*(page?.017:.065)
   const s=ctx.createBufferSource()
   source=s;s.buffer=b;s.connect(filter).connect(gain).connect(ctx.destination)
   s.onended=()=>{if(source===s)source=null;s.disconnect();filter.disconnect();gain.disconnect()}
   s.start()
 },55)
}
document.addEventListener('sy-answer',e=>cue(e.detail?'ok':'retry'))
document.addEventListener('sy-page',e=>{
 const {stage,direction}=e.detail
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('music-diagram input:checked')
 if(!reduced)stage.animate([{transform:'translateX('+direction*24+'px)',opacity:.55},{transform:'translateX(0)',opacity:1}],{duration:180,easing:'ease-out'})
 if(e.detail.quiet||[...stage.querySelectorAll('#listen,[data-action=chooseA],#quiz,#think')].some(el=>el.getClientRects().length))return
 cue('page')
})

