import {priorText} from './复习旧题干.js'
import {bank,byId} from './复习题库.js'
const delays=[1,3,7,14,30,60]
export function day(date=new Date()){
 return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000)
}
export function record(data,id,correct,source,now=day()){
 const a=data.items[id]??={}
 a.attempts=(a.attempts||0)+1
 a.right=(a.right||0)+Number(correct)
 a.source=source
 if(!correct){
  a.lastWrong=now;a.wrong=true;a.level=0;a.due=now
 }else if(a.lastWrong===now){
  a.due=now+1
 }else if(!(a.due>now)){
  a.level=Math.min(delays.length,(a.level||0)+1)
  a.due=now+delays[a.level-1]
  if(a.level>=2)a.wrong=false
 }
 a.last=now
 return a
}
export const due=(a,t=day())=>a?.due!=null&&a.due<=t
export const studied=r=>!!(r&&(r.attempt||r.passed||r.task||r.misses||r.played?.length||r.reading?.checks&&Object.values(r.reading.checks).some(Boolean)||Array.isArray(r.answers)&&r.answers.some(Boolean)))
export const mix=xs=>{
 const a=[...xs]
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
export function pick(list,data,db,limit,smart,now=day()){
 const items=data.items
 const rank=q=>{
  const a=items[q.id]
  if(due(a,now))return a.wrong?0:1
  if(!a?.attempts)return db.entries[q.c.key]?.misses?2:3
  return 4
 }
 // 在同一优先级里轮换课程，避免一轮练习全是同一道题的变体。
 const pool=mix(list),out=[]
 if(!smart)return pool.slice(0,limit)
 const todo=pool.filter(q=>rank(q)<4)
 const sorted=todo.sort((a,b)=>rank(a)-rank(b))
 const used=new Map()
 while(sorted.length&&out.length<limit){
  const best=rank(sorted[0]);let index=0
  for(let j=1;j<sorted.length&&rank(sorted[j])===best;j++){
   if((used.get(sorted[j].c.key)||0)<(used.get(sorted[index].c.key)||0))index=j
  }
  const [q]=sorted.splice(index,1)
  used.set(q.c.key,1+(used.get(q.c.key)||0));out.push(q)
 }
 return out
}
export function plan(list,label){
 return {label,questions:list.map(q=>({id:q.id,order:q.choices.length===2&&q.choices.includes('A')&&q.choices.includes('B')?[q.choices.indexOf('A'),q.choices.indexOf('B')]:mix(q.choices.map((_,i)=>i)),text:q.text})),at:0,started:Date.now()}
}
export function valid(run){
 return run?.questions?.length>0&&Number.isInteger(run.at)&&run.at>=0&&run.at<run.questions.length&&run.questions.every(x=>{
  const q=byId.get(x.id)
  return q&&(q.text===x.text||(typeof x.text==='string'&&[priorText[q.id]].flat().includes(x.text)))&&x.order.length===q.choices.length&&x.order.every(n=>Number.isInteger(n)&&n>=0&&n<q.choices.length)
 })
}
export function stats(items){
 const t=day()
 return {wrong:bank.filter(q=>items[q.id]?.wrong),due:bank.filter(q=>due(items[q.id],t)),stars:bank.filter(q=>items[q.id]?.star),done:bank.filter(q=>items[q.id]?.attempts),stable:bank.filter(q=>items[q.id]?.level>=3)}
}

