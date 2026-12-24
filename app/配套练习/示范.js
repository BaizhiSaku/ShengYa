import {ev,chordBlockEvents,midiToSolfege,midiToName} from './engine/music.js'
import {line} from './谱例.js'
// 单独的启蒙素材，不泄露随后 A/B 两题的顺序。
const note=(pitch,t=0,d=1)=>ev(pitch,t,d)
const seq=(...p)=>p.map((n,i)=>note(n,i))
const chord=(name,inv=0)=>chordBlockEvents(name,0,3,{octave:4,inversion:inv})
const pulse=(accent=4,count=8)=>Array.from({length:count},(_,i)=>ev(i%accent===0?79:72,i,.18,i%accent===0?.96:.42))
const drum=(dense=false)=>[...Array.from({length:4},(_,i)=>ev(i%2?38:36,i,.16,.8,'drum')),...Array.from({length:dense?8:4},(_,i)=>ev(42,dense?i/2:i,.12,.48,'drum'))]
const stage=[
 ['试着用手画一条线。手先抬高，再看看它最后停在哪儿。','回到原处','353','停在高处','355'],
 ['把食指放在桌上。长条按住不松，两条短的就抬起再按。','按住两拍','5-','重新弹两次','55'],
 ['第一遍沿白键逐个走。第二遍中间少了一个台阶，你能指出在哪儿吗？','一级一级走','3456','跨过一个白键','346'],
 ['从同一个 E 出发。到 F 一步就到，到 F♯ 要经过 F。','半音',seq(64,65),'全音',seq(64,66)],
 ['同一个音名也分高低。分别跟着哼，不需要勉强唱到实际音高。','低处的 Re','2','高八度的 Re','2^'],
 ['每组四拍就是这里的一个小节。听第二组怎样逐级回到开头的主音。','前四拍','1235','后四拍','4321'],
 ['把手当钟摆。旋律不变，只调整钟摆来回的快慢。','每秒一步','5321','每秒两步','5321',60,120],
 ['听到更响的一下就说“一”。中间轻声数，直到下一次重拍。','四拍一组',pulse(4,8),'三拍一组',pulse(3,6)],
 ['第一遍数两拍，每拍听到一声。第二遍保持拍速不变，每拍均分成两声。两遍各有几声？','两拍两声','33','两拍四声',Array.from({length:4},(_,i)=>note(64,i/2,.5))],
 ['两句都占四拍。第一遍拖住第一个音，第二遍在第二拍把手松开。','连着响','3-53','中间空一拍','3.53'],
 ['跟着第一声点两下头。第二遍，后一个音在你第二次点头之前响起。','落在拍上','15','提前半拍',[note(60,0,.5),note(67,.5,1.5)]],
 ['先找低沉的咚和清脆的啪。第二遍脚保持不动，听细小的沙声。','每拍一次沙声',drum(),'每拍两次沙声',drum(true)],
 ['先唱一遍 1、2、3。再听第三个音变高。简谱数字与卷帘高度一起变化。','1 2 3','123','1 2 5','125'],
 ['听最后两声。Si 到高 Do 只隔一个半音，上行回到主音高 Do 后会产生明显的结束感。','停在 Si','567','走到高 Do','5671^'],
 ['先哼同一个起音。两个音的距离叫音程。第二组像一步跳得更远。','相邻两个音','23','隔开一大步','26'],
 ['闭眼听，前两个音不变。短短三个音也能成为别人认得出的想法。','原来的想法','356','只换尾音','353'],
 ['试着在第一句后继续哼，再试试第二句。哪一个更像说完了？','像一个逗号','5432','像一个句号','5431'],
 ['句子末尾安静一拍时吸一口气，感受停顿给下一句话留出的空间。','拖长','321-','留空','321.'],
 ['像按住三根手指，再像轮流点桌子。相同的三个音有两种弹法。','一起弹',chord('F'),'轮流弹',seq(65,69,72)],
 ['先把两边的音拿掉，只比较中间一个。E 往左紧邻的黑键是 E♭。','中间是 E',seq(64),'降低到 E♭',seq(63)],
 ['找到最低音 F，再听上方加入 A 和 C。练习时先用最低音做参照。','先听 F',seq(65),'加上 A 和 C',chord('F')],
 ['先看最低音。第二次把最底下的 Do 挪到最高处，留下 Mi 在最下面。','Do 在最低处',chord('C'),'Mi 在最低处',chord('C',1)],
 ['先听 C 和弦，再听 G 和弦。停在 G 和弦时，你觉得这一句结束了吗？再听一次 C 和弦，比较两种结尾。','出发点',chord('C'),'等待回去',chord('G')],
 ['上面的短句不变。第二遍在它下面放一条更低的长音。','单独一条旋律','1353','加一条低音',[...line('1353'),ev(36,0,4,.8,'bass')]]
]
export function demoFor(id,part){
 const row=stage[id-1]
 if(!row)return null
 const data=row[part?4:2],notes=typeof data==='string'?line(data):data
 const end=id===18?4:Math.ceil(Math.max(...notes.map(n=>n.start+n.dur)))
 return {text:row[0],name:row[part?3:1],notes,end,bpm:row[part?6:5]||76}
}
export function demoView(el,d,id){
 el.replaceChildren()
 // 低音和底鼓可能都用 MIDI 36，两者各占一行。
 const lane=n=>(n.track==='drum'?'drum':'pitch')+n.pitch
 const levels=[...new Set([...d.notes].sort((a,b)=>Number(a.track==='drum')-Number(b.track==='drum')||b.pitch-a.pitch).map(lane))]
 const length=Math.max(Math.ceil(d.end),1),h=levels.length*27+24
 const area=document.createElement('div');area.className='demoArea';area.style.height=h+'px'
 // Keep a full beat at the end. Repeated short hits must fit between onsets.
 area.style.minWidth=Math.ceil(length*46)+'px'
 for(let j=0;j<length;j++){
 const n=document.createElement('small');n.textContent=j+1;n.style.left=j/length*100+'%';area.append(n)
 }
 for(const n of d.notes){
 let dot=document.createElement('b')
 const next=Math.min(length,...d.notes.filter(m=>lane(m)===lane(n)&&m.start>n.start).map(m=>m.start))
 const span=Math.min(next-n.start,Math.max(n.dur,.5))
 dot.style.left=n.start/length*100+'%';dot.style.width='calc('+span/length*100+'% - 3px)';dot.style.top=levels.indexOf(lane(n))*27+2+'px'
 dot.textContent=n.track==='drum'?({36:'咚',38:'啪',42:'沙'}[n.pitch]):id===8?(n.vel>.6?'重':'轻'):id===13?String([60,62,64,65,67].indexOf(n.pitch)+1)+' '+midiToSolfege(n.pitch):id<4?midiToSolfege(n.pitch):midiToName(n.pitch,id===20)
 dot.dataset.from=n.start;dot.dataset.to=n.start+Math.max(n.dur,.28);area.append(dot)
 }
 el.append(area);el.scrollLeft=0
}
