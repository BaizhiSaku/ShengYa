// 两行只改变事件的音高与振幅。时间范围固定为基准音的四个周期。
const hz=n=>440*2**((n.pitch-69)/12)
const line=(x1,y1,x2,y2,cls='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`
function graph(n,reference,maximum){
 const w=504,left=43,mid=73
 const cycles=4*hz(n)/hz(reference),period=w/cycles,amp=42*n.vel/maximum
 const peak=left+period*.25,peak2=peak+period,base=mid-amp
 const dots=Array.from({length:601},(_,i)=>[left+i*w/600,(mid-amp*Math.sin(2*Math.PI*i*cycles/600)).toFixed(3)].join(',')).join(' ')
 let content=line(left,mid,left+w,mid,'baseline')
 for(let i=0;i<=4;i++)content+=line(left+i*w/4,24,left+i*w/4,119,'guide')
 content+='<polyline points="'+dots+'" class="sinus"/>'
 content+=line(peak,base,peak,17,'project')+line(peak2,base,peak2,17,'project')
 content+=line(peak,15,peak2,15,'period')
 for(const [x,s] of [[peak,1],[peak2,-1]])content+=`<path d="M${x+6*s} 11L${x} 15L${x+6*s} 19" class="period"/>`
 content+='<text x="'+(peak2+30)+'" y="20" class="periodText">周期</text>'
 content+=line(peak,base,peak,mid,'height')+line(peak,base,39,base,'project')
 content+=`<path class="height" d="M${peak-4} ${base+5}L${peak} ${base}L${peak+4} ${base+5}"/><text class="ampText" x="21" y="${mid-amp/2+4}">振幅</text><text class="axisText" x="574" y="78">中线</text>`
 content+='<g class="waveProbe" aria-hidden="true"><path d="M0 25V121"/><circle r="5"/></g>'
 return `<svg role="img" viewBox="0 0 600 124" aria-label="同样时间内约 ${cycles.toFixed(2)} 个周期" data-cycles="${cycles}" data-amplitude="${amp}">${content}</svg>`
}
export function drawWaves(container,notes,hear,blind=false){
 container.replaceChildren();container.classList.add('soundStudy')
 const first=notes[0],other=notes[1]
 const loud=other.vel===first.vel?'振幅相同':other.vel<first.vel?'振幅变小':'振幅变大'
 const high=other.pitch===first.pitch?'周期相同':other.pitch>first.pitch?'周期变短':'周期变长'
 const hide=document.createElement('button')
 hide.type='button';hide.className='waveMask';hide.textContent='遮住图先听'
 const description=document.createElement('div');description.className='waveCaption'
 const note=document.createElement('span')
 note.textContent='慢放示意 · 同一时间窗约 '+(4000/hz(first)).toFixed(1)+' 毫秒'
 description.append(note,hide);container.append(description)
 const caption=note.textContent
 const mask=on=>{
  container.classList.toggle('waveHide',on)
  hide.textContent=on?'看图核对':'遮住图先听'
  hide.setAttribute('aria-pressed',String(on))
  note.textContent=on?'先听两声，试着跟唱':blind?'这里起伏越小越轻，同样长的一段里波纹越密，音越高':caption
  for(const el of container.querySelectorAll('.wavePlot,.waveName small'))el.setAttribute('aria-hidden',String(on))
 }
 hide.onclick=()=>{
  mask(!container.classList.contains('waveHide'))
 }
 const buttons=notes.map((n,i)=>{
  const b=document.createElement('button');b.type='button';b.className='waveRow'
  const title=document.createElement('span');title.className='waveName'
  title.textContent=i?'第二声':'第一声'
  const sub=document.createElement('small')
  sub.textContent=i?loud+' · '+high:'基准 · 4 个周期'
  if(blind)sub.textContent=i?(other.vel<first.vel?'更轻':'一样响')+'，'+(other.pitch>first.pitch?'音更高':'音高相同'):'记住这一声'
  title.append(sub)
  const plot=document.createElement('span');plot.className='wavePlot';plot.innerHTML=graph(n,first,Math.max(.68,...notes.map(v=>v.vel)))
  if(blind){
   plot.querySelectorAll('.height,.period,.project,.periodText,.ampText,.axisText').forEach(el=>el.remove())
   plot.querySelector('svg').setAttribute('aria-label',sub.textContent)
  }
  b.append(title,plot);b.onclick=()=>hear(i);container.append(b)
  return b
 })
 mask(blind)
 // 播放进度只用来慢扫同一个取样窗，纵坐标取自示范波形。
 const probes=buttons.map(b=>{
  const svg=b.querySelector('.wavePlot svg'),g=svg.querySelector('.waveProbe')
  return {g,dot:g.querySelector('circle'),cycles:+svg.dataset.cycles,amp:+svg.dataset.amplitude}
 })
 const panel=container.closest('music-diagram')
 return t=>{
  const reduced=document.documentElement.hasAttribute('data-low-motion')||panel?.q?.('input')?.checked
  const hidden=container.classList.contains('waveHide')
  for(const [i,b] of buttons.entries()){
   const n=notes[i],phase=(t-n.start)/n.dur
   const active=phase>=0&&phase<1
   b.classList.toggle('waveLive',active)
   b.classList.toggle('waveScan',active&&!reduced&&!hidden)
   if(!active||reduced||hidden)continue
   const {g,dot,cycles,amp}=probes[i]
   g.setAttribute('transform','translate('+(43+504*phase).toFixed(2)+' 0)')
   dot.setAttribute('cy',(73-amp*Math.sin(2*Math.PI*cycles*phase)).toFixed(2))
  }
 }
}
export function waveComparison({root,panel,play,report,page}){
 const box=document.createElement('div')
 root.append(box)
 let frame
 const load=s=>{
  frame=drawWaves(box,s.notes,i=>{const n=s.notes[i];play([{...n,start:0}],{...s.opts,endBeat:n.dur},n.start);report(i?'第二声':'第一声')},page?.kind==='intro')
 }
 panel.wavePreview=load
 return {load,frame(t,on){frame?.(on?t:-1)},dispose(){if(panel.wavePreview===load)delete panel.wavePreview}}
}


