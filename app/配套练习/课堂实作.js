import {lab} from './分项实验.js'
import {guide} from './精讲教案.js'
import {classify} from './分类练习.js'
import {targeted} from './对题练习.js'
import {ev} from './engine/music.js'
import {el,button,say,keyboard,kit,commonProject,staff,play} from './工具箱.js'
import {createAudioEngine} from './engine/audio.js'
const $=k=>document.getElementById(k)
export function practice(item,row,commit,pair){
 const root=$('tools'),key=item.key,num=+key.slice(1)
 const select=(values,initial,callback)=>{const s=el(root,'select');s.setAttribute('aria-label','选择练习材料');values.forEach((v,j)=>s.append(new Option(v,j,false,j===initial)));s.onchange=()=>callback(+s.value);return s}
 root.replaceChildren();$('scorecard').replaceChildren()
 if(key.startsWith('X')){
 // 填写与弹奏各成一组，窗口较矮时由排版.js 分成两屏。
 const write=el(root,'div','','partWrite'),sing=num<5?el(root,'div','','partPlay'):root
 const bar=el(write,'div','','row');pair.forEach(d=>button(bar,d.name,()=>play(d.notes,d.opts),'go'))
 const prompts=[['场景 A 与依据','场景 B 与依据'],['四个音节','词义和重复规则'],['最低与最高音','哪处换气，为什么'],['我的四个字','重读第几个字，语气怎样变'],['主音的起音','铺底需要怎样变化'],['可核对的时间和事实','推测一','推测二','怎样验证']][num-1]
 row.response??={};for(const title of prompts){const l=el(write,'label',title,'case'),f=el(l,'input');f.type='text';f.maxLength=300;f.value=row.response[title]||'';f.oninput=()=>{row.response[title]=f.value;commit()}}
 if(num===2||num===4)el(sing,'p','这里的元音录音只示意音长和轻重，填入的音节请自己试唱，或在 VOCALOID 里合成。','muted')
 if(num===1||num===2||num===3||num===4)keyboard(sing,row,commit,key,pair[0]);button(root,'停止播放',()=>document.dispatchEvent(new Event('musicstop')),'textBtn');return
 }
 if(['T14','T15','T16','T17'].includes(key)){
 const holder=el($('scorecard'),'div','','notation')
 function draw(j){
 const notes=pair[j].notes
 if(key==='T17'){holder.textContent=j?'1 —　1̇ —　（第二个 1 上方有点）':'1 —　1 —'}
 else holder.innerHTML=staff(notes,key==='T15'&&j===0)
 }
 draw(0)
 const row=el($('scorecard'),'div','','row')
 pair.forEach((p,j)=>button(row,p.name,()=>{draw(j);play(p.notes,p.opts)}))
 }
 if(lab(key,root,row,commit,pair,guide[key].check))return
 if(key==='T1')return classify(root,row,commit)
 if(['T3','T6','T13','P6'].includes(key))return targeted(key,root,row,commit,pair)
 if(key==='T37'){
 const changes=el(root,'div','','row')
 pair.forEach(p=>button(changes,p.name,()=>play(p.notes,p.opts),'go'))
 const labels=['人声与乐器','用途与场景','风格线索','还需查证的背景']
 row.tags??={}
 for(const l of labels){
 const a=el(root,'label',l,'case'),i=el(a,'input');i.type='text';i.placeholder='听到什么就记什么，不确定可留空';i.value=row.tags[l]||'';i.maxLength=160;i.oninput=()=>{row.tags[l]=i.value;commit()}
 }
 el(root,'a','对照七个分类角度 →','extraLinks').href='文化.html#9'
 }else if(key==='T3'||key==='T10'||key==='T38'||key==='T40'||key==='T39'||key==='T42'||key==='T41'||key==='T11'||key==='T12'||key==='T7'||key==='T8'||key==='T9'){
 const trip=key==='T3'||key==='T10'||key==='T38'||key==='T11'||key==='T39'
 const size=trip?6:8
 row.steps??=Array(size).fill(1)
 el(root,'p','点一下改变一格的轻重。再点一次留空，继续点可恢复。','muted')
 const strip=el(root,'div','','row beatTools')
 const render=(b,j)=>{b.textContent=(j+1)+' '+['空','轻','重'][row.steps[j]];b.className=row.steps[j]===2?'on':''}
 row.steps.forEach((v,j)=>{const b=button(strip,'',()=>{row.steps[j]=(row.steps[j]+1)%3;render(b,j);commit()});render(b,j)})
 const bar=el(root,'div','','row')
 button(bar,'听我的分组',()=>play(row.steps.flatMap((v,j)=>v?[ev(64,j/2,.18,v===2?.92:.35)]:[]),{endBeat:size/2,bpm:66},t=>[...strip.children].forEach((b,j)=>b.classList.toggle('sound',j===Math.floor(t*2)))),'go')
 for(const n of trip?[2,3]:[2,4])button(bar,'每 '+n+' 格重一次',()=>{row.steps=row.steps.map((v,j)=>j%n===0?2:1);[...strip.children].forEach(render);commit()})
 for(const p of pair)button(bar,'听例子 · '+p.name,()=>play(p.notes,p.opts))
 }else if(key.startsWith('T')&&[31,32,33,34,35,36,30,44,45,46,47].includes(num)){
 const bar=el(root,'div','','row'),timeline=el(root,'div','','scoreline')
 row.order??=[0,1]
 function draw(){timeline.replaceChildren();row.order.forEach((x,i)=>button(timeline,(i+1)+' · '+pair[x].name,()=>{row.order[i]=1-x;draw();commit()}))}
 draw()
 button(bar,'听我的排列',()=>{
 let end=0,arr=[]
 for(const j of row.order){arr.push(...pair[j].notes.map(n=>({...n,start:n.start+end})));end+=pair[j].opts.endBeat}
 play(arr,{bpm:90,endBeat:end})},'go')
 button(bar,'再加一组',()=>{if(row.order.length<4){row.order.push(0);draw();commit()}})
 button(bar,'恢复两组',()=>{row.order=[0,1];draw();commit()})
 el(root,'small','点击带序号的按钮可换成另一组材料。先只改变一组，再重听整个排列。')
 if(num<40){const low=el(root,'div','','row')
 pair.forEach(p=>button(low,'拆开听 · '+p.name,()=>play([...p.notes].sort((a,b)=>a.start-b.start||a.pitch-b.pitch).map((n,i)=>({...n,start:i*.6,dur:.5})))))}
 }else if(key.startsWith('T')){
 const listen=el(root,'div','','row')
 for(const [j,d] of pair.entries())button(listen,'重听第'+(j+1)+'版',()=>play(d.notes,d.opts))
 keyboard(root,row,commit,key,pair[0])
 }
 else if(key.startsWith('I')){
 if(num>=7&&num<=10)kit(root,row,commit)
 else{
 row.sound??=0;row.long??=100
 const sample=pair[0].notes
 const timbres=['piano','keys','down','guitar','bass','pluck','cello','violin','flute','clarinet','oboe','brass','horn','lead','pad']
 const labels=['钢琴','电钢琴','吉他','电吉他','贝斯','低音拨奏','大提琴','小提琴','长笛','单簧管','双簧管','小号','圆号','合成主音','铺底']
 const init=Math.max(0,timbres.indexOf(sample[0].instrument))
 const list=select(labels,row.instrument??init,v=>{row.instrument=v;commit()})
 const box=el(root,'label','每个音保留原来长度的 ','case'),len=el(box,'input');len.type='range';len.min=20;len.max=100;len.step=5;len.value=row.long
 const val=el(box,'output',len.value+'%');len.oninput=()=>{row.long=+len.value;val.textContent=len.value+'%';commit()}
 const bar=el(root,'div','','row')
 button(bar,'播放我的演法',()=>{const p=pair[row.sound];let inst=timbres[+list.value];play(p.notes.map(n=>({...n,instrument:inst==='down'?'guitar':inst,dur:n.dur*row.long/100})),p.opts)},'go')
 button(bar,'换另一句',()=>{row.sound=1-row.sound;commit();say('现在用「'+pair[row.sound].name+'」这句。保持音色不变，再听一次。')})
 button(bar,'听原来的演法',()=>play(pair[row.sound].notes,pair[row.sound].opts))
 el(root,'p','合成示范突出起音、延续和音高。要辨认真实乐器，请结合本课资料里的演奏和构造。','muted')
 }
 }else if(key==='P1'){
 const rateBar=el(root,'div','','row');pair.forEach(p=>button(rateBar,p.name,()=>play(p.notes,p.opts)))
 const rates=select(['44.1 kHz','48 kHz','96 kHz'],1,calc),bits=select(['16 位','24 位'],1,calc)
 const output=el(root,'p')
 function calc(){let sr=[44100,48000,96000][rates.value],bit=[16,24][bits.value]
 output.textContent='两秒单声道 PCM 有 '+(2*sr).toLocaleString()+' 个样本，占 '+(2*sr*bit/8).toLocaleString()+' 字节（不含文件头）。音乐走几拍仍由 BPM 决定。'}
 calc()
 }else if((num>=3&&num<=8)||num===11)commonProject(root,row,commit,key)
 else {
 const demos=el(root,'div','','row');pair.forEach(p=>button(demos,p.name,()=>play(p.notes,p.opts)))
 row.answers??={}
 const fields=({2:['要保留的原始波形','可更换音色的指令'],9:['用途与时长','参考与不能遮住的内容','交付规格与确认日期'],10:['时间点和声音','准备用的办法','我会改动的地方'],12:['调、拍号与速度','进入位置与预备拍','文件名和歌手反馈'],13:['原稿版本','修改位置与要求','新稿及验收意见'],14:['文件名与版本','起止范围和采样格式','回导结果与待补项']})[num]
 for(const title of fields){const l=el(root,'label',title,'case'),input=el(l,'input');input.type='text';input.value=row.answers[title]||'';input.maxLength=240;input.oninput=()=>{row.answers[title]=input.value;commit()}}
 button(root,'核对是否填齐',()=>{const missing=fields.find(t=>!row.answers[t]?.trim());say(missing?'还需要补「'+missing+'」。':'各项都已填写。对照真实工程和约定逐项核对内容。',!missing)})
 }
 button(root,'停止播放',()=>document.dispatchEvent(new Event('musicstop')),'textBtn')
}
