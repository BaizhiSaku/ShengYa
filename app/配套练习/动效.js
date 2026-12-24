// 三个讲解样板共用 music-diagram 的拍时钟，不影响答题音频。
;(()=>{
 const mint ='#92e8c8',gold='#ffd084',blue='#a8ccff',white='#e4f5ef',ink='#103532',grid='#46716e'
 const text=(x,y,s,c=white,z=16)=>'<text x="'+x+'" y="'+y+'" style="font-size:'+z+'px;fill:'+c+';font-weight:600;text-anchor:middle">'+s+'</text>'
 const rect=(x,y,w,h,c,r=6)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
 const line=(x,y,a,b,c=grid,w=1)=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>'
 const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
 const clamp=x=>Math.min(1,Math.max(0,x))
 function rhythm(panel,t,moving,reduced){
   const x=b=>24+b*108
   let out=''
   for(let i=0;i<4;i++){
     out+=text(x(i+.5),25,'第 '+(i+1)+' 拍',white,16)+line(x(i),36,x(i),135)
     out+=line(x(i+.5),45,x(i+.5),51)
   }
   out+=line(x(4),36,x(4),135)
   panel.events.forEach((e,i)=>{
     const len=e.d*108-5,left=x(e.t)+2,active=moving&&t>=e.t&&t<e.t+e.d
     const progress=active?(reduced?1:clamp((t-e.t)/e.d)):0
     out+=rect(left,58,len,46,i===2?blue:mint)
     if(progress>0)out+=rect(left,58,len*progress,46,gold)
     if(i===0&&panel.alt){
       out+=line(x(1),59,x(1),103,ink,2)+text(x(.5),87,'1 拍',ink,18)+text(x(1.25),87,'+½',ink,18)
     }else out+=text(left+len/2,87,e.d===.5?'½':e.d+' 拍',ink,18)
     out+=text(left+len/2,129,['Do','Re','Mi'][i],active?gold:white)
   })
   if(moving&&!reduced)out+=line(x(t),42,x(t),108,gold,3)
   return out+text(240,166,panel.alt?'Do 多半拍，Re 少半拍，Mi 仍在第 3 拍开始':'Do 和 Re 各占一拍，Mi 占两拍',mint,17)
 }
 function guitar(panel,t,moving,reduced){
   const notes=panel.events,ordered=[...notes].sort((a,b)=>a.p-b.p)
   const y=i=>42+i*33,travel=clamp(t/notes[3].t)*3
   const index=Math.max(0,notes.findLastIndex(e=>t>=e.t))
   let out=rect(83,15,308,149,'#67472f',18)+rect(92,22,290,135,'#936237',12)
   out+=dot(244,90,65,'#e5b773')+dot(244,90,59,'#342c26')+dot(244,90,53,'#13292b')
   for(const x of [107,366])out+=rect(x,28,8,119,'#372d26',2)
   ordered.forEach((e,i)=>{
     const n=notes.indexOf(e),age=t-e.t,on=moving&&age>=0&&age<e.d
     const c=on?gold:n===0?mint:white
     const amp=on&&!reduced?Math.sin(age*38)*Math.exp(-age*3)*11:0
     out+='<path d="M111 '+y(i)+' Q239 '+(y(i)+amp*2)+' 370 '+y(i)+'" stroke="'+c+'" stroke-width="'+(4.2-i*.8)+'" fill="none"/>'
     out+=text(43,y(i)+6,['C3','G3','C4','E4'][i],c,17)+dot(423,y(i),13,c)+text(423,y(i)+5,n+1,ink)
   })
   const pos=panel.alt?3:0
   const row=moving?(reduced?ordered.indexOf(notes[index]):panel.alt?3-travel:travel):t>0?3-pos:pos
   out+='<path d="M0 0 L19 -10 Q29 -12 25 0 Q29 12 19 10Z" fill="'+gold+'" stroke="#52331c" transform="translate(273 '+y(row)+')"/>'
   return out+text(240,179,panel.alt?'上扫 ↑　从高弦开始，数字表示顺序':'下扫 ↓　从低弦开始，数字表示顺序',mint)
 }
 function triad(panel,t,moving,reduced){
   const inversion=panel.alt
   const change=moving&&!reduced?clamp((t-2)/.35):1
   let out=text(102,22,'C',moving&&t<2?gold:white,20)+text(376,22,inversion?'C/E':'Cm',moving&&t>=2?gold:white,20)
   const y=[122,90,58],end=inversion?[58,122,90]:[122,98,58]
   ;['C', 'E', 'G'].forEach((label,i)=>{
     const changed=i===(inversion?0:1),c=changed?blue:mint
     const dy=end[i]
     out+=rect(48,y[i],108,24,moving&&t<2?gold:c)+text(102,y[i]+18,label,ink,18)
     out+=line(159,y[i]+12,319,dy+12,changed?blue:grid,changed?3:1.5)
     if(moving&&t>=2&&!reduced&&changed)out+=dot(159+160*change,y[i]+12+(dy-y[i])*change,6,gold)
     out+=rect(322,dy,108,24,moving&&t>=2?gold:c)+text(376,dy+18,!inversion&&i===1?'E♭':label,ink,18)
   })
   out+=text(240,44,inversion?'C 上移八度':'E 降 1 个半音',blue,17)
   return out+text(240,175,inversion?'组成音不变，最低音由 C 变成 E':'最低音仍是 C，中间音由 E 变成 E♭',mint,17)
 }
 const render={T8:rhythm,I3:guitar,T31:triad}
 const tips={T8:'左右拖动分界，或用对照键，比较第二声何时进入。',I3:'上下划过四根弦，或用对照键换方向。动作示意，非实录。',T31:'上下拖动切换转位与降音，也可用对照键。蓝色标出变化音。'}
 const previous=window.shengyaDiagram
 window.shengyaDiagram=(panel,t,still)=>{
   const key=location.hash.slice(1),draw=render[key]
   if(!draw||!panel.pair)return previous?.(panel,t,still)||''
   const reduced=panel.q('input').checked
   return draw(panel,t,panel.running||panel.paused||still,reduced)
 }
 document.addEventListener('lessonready',({detail})=>{
   const key=detail.item?.key
   const panel=document.querySelector('#lessonPage music-diagram')
   const svg=panel.q('svg')
   svg.style.touchAction=tips[key]?(key==='T8'?'pan-y':'pan-x'):''
   svg.style.cursor=tips[key]?(key==='T8'?'ew-resize':'ns-resize'):''
   svg.onpointerdown=null
   svg.onpointerup=null
   if(!tips[key])return
   // 只在课程已有的两组谱例间切换，拖动不改原谱或学生答案。
   let gesture=null
   svg.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0)return
     gesture={id:e.pointerId,x:e.clientX,y:e.clientY}
     svg.setPointerCapture(e.pointerId)
   }
   svg.onpointerup=e=>{
     if(!gesture||gesture.id!==e.pointerId)return
     const delta=key==='T8'?e.clientX-gesture.x:gesture.y-e.clientY
     gesture=null
     if(Math.abs(delta)<14)return
     if(panel.alt!==(delta>0))panel.q('[data-switch]').click()
     panel.q('[data-re]').click()
   }
   document.getElementById('audioNote').textContent=tips[key]
   const explain=()=>panel.q('svg').setAttribute('aria-label',panel.q('strong').textContent+'。'+tips[key])
   explain()
   if(!panel.dataset.described){
     panel.dataset.described='1'
     panel.q('[data-switch]').addEventListener('click',()=>{
       const desc=tips[location.hash.slice(1)]
       if(desc)panel.q('svg').setAttribute('aria-label',panel.q('strong').textContent+'。'+desc)
     })
   }
 })
})()
