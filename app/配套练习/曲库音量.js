// 本地录音与合成示范分别保存。媒体开始播放前就应用增益，避免第一声过响。
const key='sy6.libraryVolume',fallback=8
function percent(raw){
 if(raw==null||String(raw).trim()==='')return fallback
 const n=Number(raw)
 return Number.isFinite(n)&&n>=0&&n<=100?Math.round(n):fallback
}
function read(){try{return percent(localStorage.getItem(key))}catch{return fallback}}
let level=read(),last=level||fallback
const listeners=new Set()
function change(next,persist=true){
 const n=percent(next)
 if(n===level)return
 level=n
 if(n)last=n
 if(persist)try{localStorage.setItem(key,String(n))}catch{}
 for(const fn of listeners)fn(n)
}
function subscribe(fn){
 listeners.add(fn);fn(level)
 return ()=>listeners.delete(fn)
}
window.addEventListener('storage',e=>{if(e.key===key||e.key===null)change(read(),false)})
window.addEventListener('pageshow',e=>{if(e.persisted)change(read(),false)})

export function bindRecording(audio){
 const release=subscribe(n=>{
  if(Math.abs(audio.volume-n/100)>.00001)audio.volume=n/100
 })
 // 有系统原生播放条的曲库录音也可用它直接调节音量。
 const update=()=>{if(audio.controls)change(Math.round(audio.volume*100))}
 audio.addEventListener('volumechange',update)
 return ()=>{release();audio.removeEventListener('volumechange',update)}
}

class LibraryLevel extends HTMLElement{
 connectedCallback(){
  if(this.release)return
  if(!this.slider){
   this.style.cssText='display:flex;align-items:center;gap:10px;flex-wrap:wrap;width:100%;margin:8px 0;min-width:0;font-size:14px;color:inherit'
   this.innerHTML='<label style="display:flex;align-items:center;gap:10px;flex:1 1 196px;min-width:0;margin:0;font:inherit;white-space:nowrap">曲库音量<input aria-label="曲库音量" type="range" min="0" max="100" step="1" style="flex:1;min-width:50px;width:100px;max-width:260px;accent-color:var(--green);padding:0;margin:0"></label><output style="min-width:4ch;text-align:right;font-variant-numeric:tabular-nums"></output><button type="button" style="font-size:14px;min-height:34px;padding:4px 10px;min-width:5.6em"></button>'
   this.slider=this.querySelector('input')
   this.slider.oninput=()=>change(this.slider.value)
   this.mute=this.querySelector('button')
   this.mute.onclick=()=>change(level?0:last)
  }
  this.release=subscribe(n=>{
   this.slider.value=String(n)
   this.slider.setAttribute('aria-valuetext',n+'%')
   this.querySelector('output').value=n+'%'
   this.mute.textContent=n?'静音':'恢复声音'
   this.mute.title=n?'只将曲库录音静音':'恢复到 '+last+'%'
  })
 }
 disconnectedCallback(){this.release?.();this.release=null}
}
customElements.define('sy-library-volume',LibraryLevel)
export function libraryLevel(parent){
 const level=document.createElement('sy-library-volume')
 parent.append(level)
 return level
}
