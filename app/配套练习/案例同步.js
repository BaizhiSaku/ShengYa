// 只给存在两份可播放小样的基础课案例创建独立谱面，盲听继续使用遮罩。
// 主讲、正式练习和复习题仍使用各自的原始谱。返回案例时重建两版，避免上次编辑串入。
import {lessonActions} from './分步对照.js'
const types={
 sound:'B1 R1 T2',
 keys:'B2 B3 L1 B6 L3 L4 R2 L5 R3 R4 R5 L15 T25 T26 T27 R15 L14 T19 T20 T21 R16 L21 L20 L19 R17 L23',
 rhythm:'B4 L2 T7 L6 L8 L7 R6 L9 R7 R8 L10 R9 T3 T5 T6',
 number:'T17 R11',
 score:'T13 T14 T15 T16 R12 R13 R14',
 tracks:'B5 L13 R18 L16 L17 T43 T44 L18 T48 T1 T4'
}
const byCode=Object.fromEntries(Object.entries(types).flatMap(([type,list])=>list.split(' ').map(k=>[k,type])))
export function alignExample(c,page,initial,own){
 if(c.unit!=='1.1'||!byCode[c.code]||page.kind!=='case')return null
 const actions=lessonActions(c,page,own?.versions||initial)
 if(actions.length!==2||actions.some(x=>!x.s?.notes?.length))return null
 const versions=actions.map(({s},i)=>({...s,name:'AB'[i]}))
 return {type:byCode[c.code],versions,title:page.title,linked:actions.map((a,i)=>({...a,s:versions[i]}))}
}
