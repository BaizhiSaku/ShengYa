import {score} from './谱例.js'
import {ev,sequence} from './engine/music.js'
import {createAudioEngine} from './engine/audio.js'
import {units} from './单元教案.js'
const engine=createAudioEngine()
let ticket=0
export function halt(){ticket++;engine.stopAll()}
document.addEventListener('musicstop',halt)
const lessons=[
 ['首尾同高','只哼第一声，等最后一声与它重合。','哪段的第 4 声和第 1 声一样高？','第 4 声和第 1 声相同','末音换到了另一个高度'],
 ['乐器长短','听一次按键后，声音是很快收住还是占满一拍。','哪段每个音后都有明显的空隙？','音符在下一拍之前就结束','音符一直按到下一拍'],
 ['和弦起音','注意音刚出来的瞬间，是一起响还是轮流响。','哪段三个音同时按下？','三个音在同一刻开始','三个音分三次进入'],
 ['留出气口','轻数到第四拍，再数下一句的第一拍。','哪段第四个音提前收住，给后一句留了半拍？','第四音提前半拍结束','第四音占满一拍'],
 ['节奏密度','保持稳定不变的拍速，手指只跟着细碎的高频节奏敲击。','哪段的四拍里有八次起音？','每拍有两次起音','每拍只有一次起音'],
 ['让出主线','先跟哼高处的四声。第二遍把注意力移向下面的和弦。','哪段把下方和弦调轻了？','和弦更轻，主线响度不变','下方的和弦更响'],
 ['重音分组','从重音开始数一，数到下一次重音前为止。','哪段每四拍重新出现一次重音？','重音落在第 1、5 拍','重音落在第 1、4、7 拍'],
 ['同一动机换音区','先听前面四声，后四声的走向相同。','哪段后半句整体升高了八度？','后四音都提高了十二个半音','后四音在原来的音区重复'],
 ['结尾留空','只听最后两拍。时间还在走时，声音是否先停了？','哪段给最后一拍留了空白？','第三拍的音在第四拍前结束','第三拍的音延续到第四拍结束']
]
export function casePair(index,round,yes){
 const motif=[[60,62,64,60],[62,65,67,62],[64,67,69,64],[65,69,67,65],[67,64,62,67]][round%5]
 const opts={bpm:72+round*3,timbre:'piano',endBeat:4,reverb:0}
 let notes=sequence(motif)
 switch(index){
 case 0:if(!yes)notes[3].pitch+=round%2?2:5;break
 case 1:notes.forEach(n=>{n.dur=yes?.28:1;n.instrument=round%2?'keys':'piano'});break
 case 2:notes=[0,4,7].map((n,i)=>ev(motif[0]+n,yes?0:i,yes?3:1,.45));opts.endBeat=3;break
 case 3:notes.push(...sequence(motif,{start:4}));notes[3].dur=yes?.5:1;opts.endBeat=8;break
 case 4:notes=sequence(Array(yes?8:4).fill(motif[0]),{dur:yes?.5:1});break
 case 5:notes.push(...[0,4,7].map(n=>ev(motif[0]-12+n,0,4,.48,'chord')));opts.trackGain={chord:yes?.2:1.4,melody:.65};break
 case 6:notes=Array.from({length:8},(_,i)=>ev(motif[0],i,.25,i%(yes?4:3)===0?.9:.28));opts.endBeat=8;break
 case 7:notes.push(...sequence(motif.map(n=>n+(yes?12:0)),{start:4}));opts.endBeat=8;break
 case 8:notes=notes.slice(0,3);notes[2].dur=yes?1:2;break
 }
 return {notes,opts}
}
export function bridge(root,unit,row,save){
 const index=units.indexOf(unit),[name,hint,question,good,bad]=lessons[index]
 const q=(k)=>root.querySelector('[data-action="'+k+'"]')
 const session=row.drill??={trials:[],cycles:[]}
 root.innerHTML='<div class="between"><h2>过渡练习 · '+name+'</h2><small data-action="count"></small></div><p>'+hint+'</p><div class="row"><button data-action="model">听正确示范</button><button data-action="other">听对照</button></div><h3>'+question+'</h3><div class="row"><button data-action="a" class="go">听 A</button><button data-action="b" class="go">听 B</button><button data-action="stop">停止</button><label><input data-action="slow" type="checkbox">慢放</label></div><div class="row"><button data-action="chooseA">我选 A</button><button data-action="chooseB">我选 B</button><button data-action="tip">给我提示</button><button data-action="continue" hidden>下一题 →</button></div><div class="feedback" role="status" data-action="feedback"></div>'
 const message=t=>q('feedback').textContent=t
 let heard=[false,false],step
 function refresh(){
 const total=session.trials.length,independent=session.trials.filter(t=>t.first&&!t.guided).length
 q('count').textContent='已练 '+total+' / 10　独立首答 '+independent+' 次'
 q('chooseA').disabled=q('chooseB').disabled=!heard.every(Boolean)||total===10||step?.complete
 q('a').textContent=(heard[0]?'✓ ':'')+'听 A';q('b').textContent=(heard[1]?'✓ ':'')+'听 B'
 if(total===10){
 q('continue').hidden=false;q('continue').textContent='再练一组'
 message((independent>=8?'可以尝试下面的独立任务。':'先放慢速度，单独练最不确定的地方。')+' 首答只记录听辨，作品仍由你核对。')
 }
 }
 function fresh(){
 halt();heard=[false,false]
 step=session.current??={n:session.trials.length,order:Math.random()<.5?0:1,guided:false,complete:false}
 q('continue').hidden=!step.complete;q('continue').textContent='下一题 →'
 message(step.complete?'已经找对了。'+good+'。':step.first===false?'接着上次的错题。'+hint:'先把两段听到底，再做选择。')
 refresh()
 }
 async function play(j,preview=false){
 document.dispatchEvent(new Event('musicstop'));const token=ticket
 const d=casePair(index,step.n,preview?j===0:j===step.order)
 const volume=+document.getElementById('vol').value
 if(!volume)return message('先调高音量，再试听。')
 if(preview&&!step.complete){step.guided=true;save();message('这一题只算跟练。'+(j?bad:good)+'。')}
 engine.setVolume(volume)
 await engine.play(d.notes,{...d.opts,speed:q('slow').checked?.72:1},{onEnd:()=>{if(token!==ticket||preview||!root.isConnected||document.hidden||!+document.getElementById('vol').value)return;heard[j]=true;refresh()}})
 }
 function guess(j){
 if(step.complete||!heard.every(Boolean)||session.trials.length>=10)return
 halt();const ok=j===step.order;step.first??=ok;document.dispatchEvent(new CustomEvent('sy-answer',{detail:ok}))
 if(!ok){step.guided=true;message('你选的这段'+bad+'。'+hint+' 慢放后再选一次。')}
 else {step.complete=true;session.trials.push({...step});message('对了。'+good+'。下一题换一组声音。');q('continue').hidden=false}
 refresh();save()
 }
 q('a').onclick=()=>play(0);q('b').onclick=()=>play(1);q('stop').onclick=halt
 q('chooseA').onclick=()=>guess(0);q('chooseB').onclick=()=>guess(1)
 q('tip').onclick=()=>{step.guided=true;message(hint+' 目标版本中，'+good+'。');save()}
 q('model').onclick=()=>play(0,true);q('other').onclick=()=>play(1,true)
 q('continue').onclick=()=>{if(session.trials.length===10){session.cycles.push(session.trials);session.trials=[]}session.current=null;fresh();save()}
 fresh()
}
