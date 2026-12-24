import {decode} from './课堂音色.js'
const names=['C','^C','D','_E','E','F','^F','G','_A','A','_B','B']
function abcPitch(n){
 const parsed=/^([A-G])([♯♭]?)(-?\d+)$/.exec(n.spelling||'')
 const pc=parsed?({'♯':'^','♭':'_','':''}[parsed[2]]+parsed[1]):names[n.pitch%12],oct=parsed?+parsed[3]-4:Math.floor(n.pitch/12)-5
 return (oct>0?pc.toLowerCase():pc)+(oct<0?','.repeat(-oct):"'".repeat(Math.max(0,oct-1)))
}
export function staff(box,s,clef='treble'){
 if(!window.ABCJS)return
 let ticks=0,content='',prev=new Set()
 const beats=Math.round(s.opts.endBeat*4)
 while(ticks<beats){
 const active=s.notes.filter(n=>Math.round(n.start*4)===ticks)
 const n=active[0],dur=n?Math.round(n.dur*4):Math.min(4,beats-ticks)
 if(dur<=0||active.some(x=>Math.round(x.dur*4)!==dur))return
 if(ticks&&ticks%16===0){content+=' | ';prev.clear()}
 const tone=x=>{const sym=abcPitch(x),key=sym.replace(/[_^]/,'')
 if(sym!==key){prev.add(key);return sym}
 if(prev.delete(key))return '='+key
 return key}
 const sym=n?(active.length===1?tone(n):'['+active.map(tone).join('')+']'):'z'
 content+=' '+sym+(dur===1?'':dur);ticks+=dur
 }
 window.ABCJS.renderAbc(box,'X:1\nL:1/16\nK:C clef='+clef+'\n'+content+' |]',{responsive:'resize',staffwidth:Math.max(350,s.opts.endBeat*52),paddingtop:0,paddingbottom:0,paddingleft:4,paddingright:4})
}
const pieces=[
 ['《小星星》','1 1 5 5 6 6 5:2','1+1_ 1 5+3_ 5 6+4_ 6 5+1_:2','先哼最上面的一行。第二版加入低音，第一句的七个旋律音没有变。'],
 ['《欢乐颂》','3 3 4 5 5 4 3 2','3 3 4 5 5 4 3 2~violin','同一段主题先用钢琴，再用小提琴音色。每次换音色时，检查第三个音的高低和进入时间有没有变化。'],
 ['《两只老虎》','1 2 3 1 1 2 3 1','1 2 3 1 1 2 3 5','前四拍完全相同。第二遍试听的第八拍改了一个音，听听结尾还像不像回到了出发点。'],
 ['《小星星》','1 1 5 5 6 6 5:2','1 1 5 5 6 6 5 5','最后两拍先按住一次，再弹两次。总拍数相同，数一数分别弹了几下。'],
 ['《两只老虎》','1 2 3 1 1 2 3 1~piano~72','1 2 3 1 1 2 3 1~piano~120','试着每个音拍一次手。加快拍速后，音符顺序和总拍数都没有变。'],
 ['《欢乐颂》','3 3 4 5 5 4 3 2','3 3 4 5 5 4 3 2~piano~60','先只看前四个音。两个 Mi 在同一位置，接着是 Fa 和 Sol。放慢速度，跟着谱表从线数到间。'],
 ['《小星星》','1 1 5 5 6 6 5:2','1 1 4 4 6 6 5:2','从 C 到 G 是纯五度。把第三、四个音改成 F，就能比较 C 到 F 的纯四度。'],
 ['《欢乐颂》','3 3 4 5 5 4 3 2','3+1_ 3 4+4_ 5 5+1_ 4 3+5_ 2','一遍只听主旋律，一遍听第 1、3、5、7 拍的低音。低音改了，主旋律仍能跟着唱。']
]
export function example(i){
 const pick=[0,1,4,7,3,0,2,3,5,6,1,2,4,4,3,3,3,5,5,5,5,5,5,2,6,5,5,6,5,5,0,2,7,7,7,7,2,2,3,2,2,7][i]
 const [title,a,b,tip]=pieces[pick]
 return {title,tip,pair:[decode('原句@'+a),decode('对比@'+b)]}
}
