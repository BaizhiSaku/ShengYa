// 分开记录跟练、独立作答、到期复习和本人实作。保留旧版笔记和历史完成状态。
export const day=86400000
export function due(row,now=Date.now()){return !!(row?.needsReview||(row?.due&&row.due<=now))}
export function start(row){
 row.history??=[]
 if(row.passed&&!row.history.length&&!row.attempt&&!row.independent)row.legacy=true
 const last=row.attempt
 if(last&&!last.finished&&!last.abandoned)return last
 const a={start:Date.now(),order:Math.floor(Math.random()*2),option:Math.floor(Math.random()*2),variant:row.history.length%3,
 stage:0,heard:[false,false],hints:0,miss:0,answers:[],guided:false}
 row.attempt=a
 return a
}
export function repeat(row){
 const a=row.attempt
 if(a&&!a.finished&&!a.abandoned){a.abandoned=true;row.history.push(structuredClone(a))}
 return start(row)
}
export function assist(row,type){
 const a=row.attempt
 if(a.finished)return
 a.hints++;a.guided=true;a.tools??=[];if(!a.tools.includes(type))a.tools.push(type)
}
export function record(row,part,value,ok){
 const a=row.attempt
 if(a.finished)return
 a.answers.push({part,value,ok,at:Date.now()})
 if(part==='ear')a.firstEar??=ok
 if(part==='idea')a.firstIdea??=ok
 if(!ok){
 row.miss=(row.miss||0)+1;a.miss++;a.guided=true;row.needsReview=true
 row.lastError=Date.now()
 if(!row.due||row.due<=Date.now())row.due=Date.now()
 }
}
export function finish(row,now=Date.now()){
 const a=row.attempt
 if(a.finished)return
 const independent=a.heard.every(Boolean)&&a.firstEar&&a.firstIdea&&!a.guided
 a.finished=now;a.independent=!!independent;a.stage=2;row.passed=true
 row.history.push(structuredClone(a))
 if(independent){
  const elapsed=now-(row.lastCredit||0)
  if(!row.independent||(!row.lastCredit||elapsed>=day)&&(!row.due||now>=row.due)){
   row.round=row.independent?(row.round||0)+1:1
   row.lastCredit=now;row.due=now+[1,3,7,14][Math.min(3,row.round-1)]*day
  }
  row.independent=true;row.needsReview=false
 }else{
  row.needsReview=true
  if(!row.due||row.due<=now)row.due=now
 }
 return !!independent
}
export function status(r){
 if(due(r))return '待复习'
 if(r?.attempt&&!r.attempt.finished)return '练习中'
 return r?.independent?'独立通过':r?.passed?'已跟练':'未开始'
}
import {lessons} from './课程.js'
export const clues=lessons.map(l=>l.cue)
export function variation(id,index,code,example,score){
 if(index===0)return example
 const {notes,opts}=example
 // 同一概念换材料；需要固定音名、拍数、速度的练习保留这些条件。
 const patterns={3:[['12345671^','12346671^'],['12345671^','12355671^']],4:[['71^','56'],['34','23']],5:[['2342^3^4^','234345'],['3453^4^5^','345456']],13:[['1235','1234'],['1235','1236']],14:[['5671^','5676'],['345671^','345677']],15:[['15','13'],['15','14']],1:[['1351','1353'],['1531','1532']],2:[['532-','5322'],['321-','3211']],6:[['1235321-','12351235'],['1356321-','13561356']],10:[['3.53','3-53'],['5.15','5-15']],16:[['135132','135531'],['432435','432123']],17:[['15321531','15321532'],['34523451','34523452']],27:[['1351','1353'],['1531','1532']],33:[['1353','.1353'],['5321','.5321']]}
 if(patterns[id])return score(patterns[id][index-1][code])
 if(id===25)for(const n of notes)n.pitch+=index===1?2:-3
 if([35,37,41].includes(id))opts.timbre=index===1?'keys':'pop'
 if(id===35)for(const n of notes)n.pitch+=index===1?2:-2
 if([8,9,11,12,18,19,20,21,22,23,24,26,28,29,30,32,36,38,39,40,42,43,44,45,46,47,48].includes(id))opts.bpm=Math.round(opts.bpm*(index===1?.88:1.08))
 if([7,9,10,11,18,26,28,30,31,34,42,44,45,46,47].includes(id))for(const n of notes)if(n.track!=='drum'&&n.track!=='bass')n.pitch+=index===1?2:-2
 return example
}
