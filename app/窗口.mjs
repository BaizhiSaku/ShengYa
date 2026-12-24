import {BrowserWindow,app} from 'electron'
import path from 'node:path'
import fs from 'node:fs'
const palette=dark=>({height:63,color:dark?'#16273e':'#c2dfec',symbolColor:dark?'#edf6f3':'#20423c'})
const root=app.getAppPath()
const prefs={contextIsolation:true,sandbox:true,nodeIntegration:false,webviewTag:false,webSecurity:true,spellcheck:false,devTools:!app.isPackaged}
const active=new Set()
let zoom=100
const scroll=fs.readFileSync(path.join(root,'桌面.css'),'utf8')
export function makeWindow(actions,bounds={}){
 const zfile=path.join(app.getPath('userData'),'界面比例.txt')
 if(!active.size){try{const v=Number(fs.readFileSync(zfile));if(Number.isInteger(v)&&v>=70&&v<=180)zoom=v}catch{}}
 let dark=false,ready=false
 const win=new BrowserWindow({title:'声芽',width:1440,height:940,...bounds,minWidth:720,minHeight:540,show:false,titleBarStyle:'hidden',titleBarOverlay:palette(false),backgroundColor:'#f1f6f6',icon:path.join(root,'声芽.png'),webPreferences:{...prefs,preload:path.join(root,'课堂.cjs')}})
 const wc=win.course=win.webContents
 const status=()=>{if(ready&&!wc.isDestroyed())wc.send('status',zoom,win.isFullScreen())}
 const apply=()=>{if(!wc.isDestroyed()){wc.setZoomFactor(zoom/100);status()}}
 active.add(apply)
 const act=win.act=id=>{
  if(['in','out','reset'].includes(id)){
   zoom=id==='reset'?100:Math.min(180,Math.max(70,zoom+(id==='in'?10:-10)))
   for(const update of active)update()
   try{fs.writeFileSync(zfile,String(zoom))}catch{}
  }else if(id==='full')win.setFullScreen(!win.isFullScreen())
  else if(id==='ready'){ready=true;status()}
  else if(Object.hasOwn(actions,id))actions[id](win)
 }
 wc.ipc.on('bar',(event,id)=>{if(event.senderFrame===wc.mainFrame&&['in','out','reset','ready','full','menu','exports','home'].includes(id))act(id)})
 wc.ipc.on('menu-state',(event,open)=>{if(event.senderFrame===wc.mainFrame)win.menuShown=open===true})
 wc.on('did-start-navigation',(_e,_u,inPlace,main)=>{if(main&&!inPlace)win.menuShown=false})
 wc.ipc.on('theme',(event,value)=>{
  if(event.senderFrame!==wc.mainFrame||win.isDestroyed())return
  dark=value===true;win.setTitleBarOverlay(palette(dark));status()
 })
 wc.on('dom-ready',()=>{apply();wc.insertCSS(scroll).catch(()=>{})})
 for(const name of ['enter-full-screen','leave-full-screen'])win.on(name,status)
 win.on('closed',()=>active.delete(apply))
 wc.on('before-input-event',(event,k)=>{
  if(k.type!=='keyDown'||k.isComposing||k.keyCode===229)return
  if(k.alt&&k.key!=='Alt')wc.send('cancel-solo-alt')
  const key=k.key.toLowerCase()
  if(k.isAutoRepeat&&['f11','escape'].includes(key)){event.preventDefault();return}
  let id=null
  if(k.control&&!k.alt){
   if(['+','='].includes(key))id='in'
   if(key==='-')id='out'
   if(key==='0')id='reset'
   if(key==='r'){event.preventDefault();return}
   if(k.shift&&key==='m')id='studio'
   if(k.shift&&key==='e')id='exports'
   if(key==='w'){event.preventDefault();win.close();return}
  }
  if(key==='f5'){event.preventDefault();return}
  if(k.isAutoRepeat&&id&&id!=='in'&&id!=='out'){event.preventDefault();return}
  if(k.alt&&['arrowleft','arrowright'].includes(key)){
   event.preventDefault()
   const h=wc.navigationHistory
   if(key==='arrowleft'&&h.canGoBack())h.goBack()
   if(key==='arrowright'&&h.canGoForward())h.goForward()
  }
  if(id){event.preventDefault();act(id)}
 })
 return win
}

