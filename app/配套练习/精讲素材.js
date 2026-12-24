import {guide} from './精讲教案.js'
import {material} from './课本.js'
import {lessons} from './课程.js'
import {decode} from './课堂音色.js'
import {score} from './谱例.js'
import {demoFor} from './示范.js'
export function examples(item){
 const key=item.key,g=guide[key]
 if(g.pair)return g.pair.map(decode)
 if(material[key])return [material[key].a,material[key].b].map(decode)
 return [0,1].map(i=>{
  const d=demoFor(item.legacy,i)
  if(d)return {name:d.name,notes:d.notes,opts:{endBeat:d.end,bpm:d.bpm,timbre:'piano',chordTimbre:'piano'}}
  const l=lessons[item.legacy-1]
  return {name:i?'第二版':'第一版',...score(i?l.b:l.a)}
 })
}
