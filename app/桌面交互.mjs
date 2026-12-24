import fs from 'node:fs'
import path from 'node:path'

const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
const usable=b=>b&&[b.x,b.y,b.width,b.height].every(Number.isSafeInteger)&&b.width>0&&b.height>0
export function placeWindow(saved,areas,fallback,small=false){
 const minW=small?380:720,minH=small?420:540
 const valid=usable(saved)&&saved.width>=minW&&saved.height>=minH
 const preferred=valid?saved:fallback
 const overlap=a=>Math.max(0,Math.min(a.x+a.width,preferred.x+preferred.width)-Math.max(a.x,preferred.x))*Math.max(0,Math.min(a.y+a.height,preferred.y+preferred.height)-Math.max(a.y,preferred.y))
 const area=areas.reduce((a,b)=>overlap(b)>overlap(a)?b:a)
 const visible=overlap(area)>0
 const width=Math.min(preferred.width,area.width),height=Math.min(preferred.height,area.height)
 return {width,height,x:visible?clamp(preferred.x,area.x,area.x+area.width-width):area.x+Math.floor((area.width-width)/2),
  y:visible?clamp(preferred.y,area.y,area.y+area.height-height):area.y+Math.floor((area.height-height)/2)}
}
export function windowMemory(app,screen,key,initial,small=false){
 const filename=path.join(app.getPath('userData'),key+'.json')
 const areas=()=>screen.getAllDisplays().map(d=>d.workArea)
 let last
 try{last=JSON.parse(fs.readFileSync(filename,'utf8'))}catch{}
 let maximized=usable(last)&&last.maximized===true
 let normal=placeWindow(last,areas(),initial,small)
 return {bounds:normal,bind(win){
  let timer,repair
  function persist(){
   clearTimeout(timer)
   try{fs.writeFileSync(filename,JSON.stringify({...normal,maximized}))}catch{}
  }
  function remember(){
   if(win.isDestroyed()||win.isMinimized()||win.isFullScreen()||win.isMaximized())return
   normal=win.getNormalBounds()
   clearTimeout(timer);timer=setTimeout(persist,350)
  }
  function fit(){
   if(win.isDestroyed()||win.isMinimized()||win.isFullScreen()||win.isMaximized())return
   const box=win.getBounds(),next=placeWindow(box,areas(),initial,small)
   if(Object.keys(next).some(k=>next[k]!==box[k]))win.setBounds(next)
   remember()
  }
  function changed(){clearTimeout(repair);repair=setTimeout(fit,240)}
  for(const event of ['display-removed','display-metrics-changed'])screen.on(event,changed)
  for(const event of ['resize','move'])win.on(event,remember)
  win.on('maximize',()=>{maximized=true;normal=win.getNormalBounds();persist()})
  win.on('unmaximize',()=>{maximized=false;changed()})
  win.on('restore',changed);win.on('leave-full-screen',changed)
  win.on('close',()=>{remember();persist()})
  win.on('closed',()=>{
   persist();clearTimeout(timer);clearTimeout(repair)
   for(const event of ['display-removed','display-metrics-changed'])screen.removeListener(event,changed)
  })
  if(maximized){
   const restoreMax=()=>{if(!win.isDestroyed())win.maximize()}
   if(win.isVisible())restoreMax()
   else win.once('show',restoreMax)
  }
 }}
}
export function editItems(p){
 const f=p.editFlags||{},secret=p.inputFieldType==='password'
 const item=(role,label,flag)=>({role,label,enabled:!!f[flag]})
 const sep={type:'separator'}
 if(!p.isEditable)return p.selectionText&&!secret?[item('copy','复制','canCopy')]:[]
 return [item('undo','撤销','canUndo'),item('redo','重做','canRedo'),sep,
  ...secret?[]:[item('cut','剪切','canCut'),item('copy','复制','canCopy')],
  item('paste','粘贴','canPaste'),item('delete','删除','canDelete'),sep,item('selectAll','全选','canSelectAll')]
}
export function bindEditing(win,Menu){
 win.webContents.on('context-menu',(event,params)=>{
  const items=editItems(params)
  if(!items.length||win.isDestroyed())return
  event.preventDefault()
  Menu.buildFromTemplate(items).popup({window:win})
 })
}
