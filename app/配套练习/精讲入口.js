// 旧链接仅作定位；精讲随原课加载，不另开路由。
import {byKey} from './课程导航.js'
import {mount} from './精讲.js'
const page=decodeURIComponent(location.pathname).split('/').pop()
if(page==='精讲.html'){
 const key=location.hash.slice(1)
 location.replace(/^B[1-7]$/.test(key)?'从零开始.html?p='+(+key[1]-1):byKey[key]?.url||'学程.html#unit1.1')
}else{
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('精讲.css',import.meta.url).href;document.head.append(css)
 if(!window.ABCJS&&!document.querySelector('script[src*="abcjs-basic"]')){
 const script=document.createElement('script');script.src=new URL('abcjs-basic-min.js',import.meta.url).href;document.head.append(script)
 }
 function show(c){try{mount(c)}catch(err){console.error('精讲载入失败',c?.key,err)}}
 document.addEventListener('lessonready',e=>show(e.detail.kind==='home'?null:e.detail.item),true)
 if(page==='从零开始.html'){
 const step=document.getElementById('step')
 const sync=()=>{
 const n=Number(step.textContent.match(/\d+/)?.[0])
 if(n>=1&&n<=7)show({key:'B'+n,j:n-1,title:window.introText[n-1][0]})
 }
 new MutationObserver(sync).observe(step,{childList:true,subtree:true,characterData:true});sync()
 }else{
 const c=byKey[(page==='练习册.html'?'L':'')+location.hash.slice(1)]
 if(c&&document.querySelector('.stage')&&!document.querySelector('.studyPart'))show(c)
 }
}
