// 只在换区、翻到下一屏和改变标记时绘制。平时让合成器移动三张复用的谱面。
window.rhythmView=(host,keys,name,tint,span)=>{
 const tiles=Array.from({length:3},()=>{const c=document.createElement('canvas');host.append(c);return c})
 const hint=document.createElement('span')
 hint.textContent='休止后切换音区';hint.hidden=true;host.append(hint)
 let motionStart=0,motionBeat=0,motionRate=0,motionAdjust=0,epoch=0
 let w=0,h=0,dpr=1,lastMap=null,unit,travel,revision=0,prevFirst=-1,items=new Map()
 function invalidate(){revision++}
 function resize(){
  w=host.clientWidth;h=host.clientHeight-4
  dpr=Math.min(devicePixelRatio||1,1.5,Math.sqrt(980000/Math.max(1,w*h)))
  invalidate();lastMap=null
 }
 function render({view,zone,groups,first,time,waiting,idx,target,style,beat,offset,adjust,rate}){
  if(!w||h<=0)resize()
  if(!w||h<=0)return
  if(view!==lastMap||prevFirst!==first){
   prevFirst=first
   lastMap=view;unit=w/view.white.length;travel=h/span
   // 缓存段内音符索引。长音跨屏时保留两端，避免翻屏断条。
   items=new Map()
   for(let i=Math.max(first,zone.from);i<zone.to;i++){
    for(const n of groups[i].ns){
     for(let k=Math.floor(n.t/span);k<=Math.floor((n.t+n.d)/span);k++){
      if(!items.has(k))items.set(k,[])
      items.get(k).push({n,i})
     }
    }
   }
   invalidate()
  }
  const base=Math.floor(time/span)
  const now=document.timeline?.currentTime??performance.now()
  const predicted=motionBeat+(now-motionStart)/1000*rate
  if(!rate||motionRate!==rate||motionAdjust!==adjust||Math.abs(predicted-time)>.018||now-motionStart>10000){
   motionStart=now;motionBeat=time;motionRate=rate;motionAdjust=adjust;epoch++
  }
  for(let k=base;k<=base+2;k++){
   const c=tiles[(k%3+3)%3]
   const y=(motionBeat-k*span)*travel
   const fresh=c.tile!==k||c.ver!==revision
   if(fresh){
    c.tile=k;c.ver=revision
    const cw=Math.round(w*dpr),ch=Math.round(h*dpr)
    if(c.width!==cw||c.height!==ch){c.width=cw;c.height=ch}
    const g=c.getContext('2d',{alpha:false})
    g.setTransform(cw/w,0,0,ch/h,0,0)
    g.fillStyle='#0d1c2e';g.fillRect(0,0,w,h)
    for(let j=0;j<view.white.length;j++){
     g.fillStyle=view.white[j]%12===0?'#20354a':'#172b3e'
     g.fillRect(j*unit+1,0,unit-1,h)
    }
    if(beat>0){
     for(let j=Math.ceil((k*span-offset)/beat);j*beat+offset<(k+1)*span;j++){
      const at=h-(j*beat+offset-k*span)*travel
      g.fillStyle='#d4edff35';g.fillRect(0,at-1,w,1.4)
     }
    }
    if(view.seam>0){
     g.fillStyle='#080f19';g.fillRect(view.seam*unit-3,0,6,h)
     g.fillStyle='#8fa5bb';g.fillRect(view.seam*unit-.5,0,1,h)
    }
    g.textBaseline='middle';g.textAlign='center'
    for(const {n,i} of items.get(k)||[]){
     const x=view.pos.get(n.p)*unit,bottom=h-(n.t-k*span)*travel,top=bottom-Math.max(5,n.d*travel-2)
     const width=Math.max(3,unit*(keys.get(n.p).sharp?.49:.73)-2)
     g.fillStyle=n.hit||waiting&&idx===i&&!target.has(n.p)?'#75e5b4':tint[n.h]
     g.beginPath()
     if(g.roundRect)g.roundRect(x-width/2,top,width,bottom-top,Math.min(6,width/4));else g.rect(x-width/2,top,width,bottom-top)
     g.fill()
     if(style!=='test'&&width>17&&bottom-top>=14){
      g.fillStyle='#122439';g.font='bold '+Math.min(15,width*.46,(bottom-top)*.62)+'px system-ui'
      g.fillText(name(n.p),x,bottom-Math.min(15,(bottom-top)/2),width-3)
     }
    }
   }
   const transform=z=>'translate3d(0,'+z+'px,0)'
   // 同一时钟驱动所有层，不因掉帧重启乐曲。暂停、等待或跳转时精确定位。
   const anim=c.motion
   if(anim&&rate&&c.epoch===epoch&&c.motionTile===k&&c.travel===travel)continue
   anim?.cancel();c.motion=null
   c.style.transform=transform(y)
   if(rate&&c.animate){
    c.epoch=epoch;c.travel=travel;c.motionTile=k
    c.motion=c.animate([{transform:transform(y)},{transform:transform(y+travel*rate*12)}],{duration:12000,easing:'linear'})
    if(document.timeline?.currentTime!=null)c.motion.startTime=motionStart
   }
  }
  const warn=!!(zone.next&&zone.next.switchAt-time<1.1)
  if(hint.hidden===warn)hint.hidden=!warn
 }
 function clear(){for(const c of tiles){c.motion?.cancel();c.motion=null;c.width=1;c.height=1}items=new Map();w=0;lastMap=null}
 return {render,invalidate,resize,clear}
}

// 区分音频图的处理时间和声音真正到达输出设备的时间。
window.rhythmClock=()=>{
 const stats=document.getElementById('fallStats'),tune=document.getElementById('fallTune'),panel=document.getElementById('fallAdjust')
 const value=document.getElementById('fallDelay')
 let correction=0,lag=0,hasLag=false,lastFrame,base=0,frames=0,slow=0,clockBase=null,mode=''
 try{correction=Number(localStorage.getItem('sy-fall-delay'))||0}catch{}
 function set(ms){
  correction=Math.max(-350,Math.min(350,ms))
  value.textContent=(correction>0?'+':'')+correction+' ms'
  try{localStorage.setItem('sy-fall-delay',String(correction))}catch{}
 }
 set(correction)
 tune.onclick=()=>{panel.hidden=!panel.hidden;tune.setAttribute('aria-expanded',String(!panel.hidden))}
 for(const b of panel.querySelectorAll('[data-ms]'))b.onclick=()=>set(+b.dataset.ms?correction+Number(b.dataset.ms):0)
 function reset(){hasLag=false;clockBase=null;lastFrame=0;base=0;frames=0;slow=0;mode='';stats.textContent='播放时测量帧率'}
 function track(now,on){
  if(!on){base=0;return}
  if(!base){base=lastFrame=now;frames=slow=0;return}
  frames++;if(now-lastFrame>25)slow++;lastFrame=now
  if(now-base>=1000){
   stats.textContent=Math.round(frames*1000/(now-base))+' FPS · '+(hasLag?mode+' '+Math.round(lag*1000)+' ms':'无原曲')+(slow?' · 慢帧 '+slow:'')
   base=now;frames=slow=0
  }
 }
 function position(ctx,at){
  const now=performance.now(),engine=ctx.currentTime,stamp=ctx.getOutputTimestamp?.()
  let delta=Number(ctx.outputLatency||0)+Number(ctx.baseLatency||0)
  mode='估算'
  if(stamp?.contextTime>0&&stamp.performanceTime>0&&Math.abs(now-stamp.performanceTime)<700){
   const device=stamp.contextTime+(now-stamp.performanceTime)/1000
   if(engine-device>=-.01&&engine-device<.7){delta=Math.max(0,engine-device);mode='输出'}
  }
  // 动态压缩器另有约 6ms 前视。平滑浏览器音频块造成的量化抖动。
  delta+=.006
  if(!hasLag||Math.abs(delta-lag)>.08)lag=delta
  else lag+=(delta-lag)*.065
  hasLag=true
  const b=engine-lag-now/1000
  if(clockBase===null||Math.abs(b-clockBase)>.07)clockBase=b
  else clockBase+=(b-clockBase)*.1
  return Math.min(engine,clockBase+now/1000)-at-correction/1000
 }
 return {track,position,reset,adjust:()=>correction/1000}
}
