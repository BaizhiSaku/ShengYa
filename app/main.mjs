import {windowMemory,bindEditing} from './桌面交互.mjs'
import {attachPiano} from './piano.mjs'
import {makeWindow} from './窗口.mjs'
import {safeStorage,app,BrowserWindow,screen,session,protocol,Menu,dialog,shell} from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import {createClassroom} from './classroom.mjs'
import {localHandler} from './内部接口.mjs'

const debug=process.argv.includes('--verify-hidden')
if(debug)dialog.showErrorBox=(title,detail)=>console.error(title,detail)
const origin='shengya://studio', home=origin+'/lab/学程.html'
const root=app.getAppPath()
const folder=app.isPackaged?path.dirname(process.execPath):path.dirname(root)
const localRoot=fs.realpathSync.native(folder)
const workspace=path.join(localRoot,'公开版数据')
for(const key of Object.keys(process.env))if(/^SHENGYA_/i.test(key))delete process.env[key]
const data=path.join(workspace,'我的学习'),exportsDir=path.join(data,'导出')
function dir(p){
 fs.mkdirSync(p,{recursive:true})
 const real=fs.realpathSync.native(p)
 if(/^c:/i.test(real)||real.toLowerCase()!==path.resolve(p).toLowerCase())throw Error('数据目录需要是非系统盘的真实目录。')
 return p
}
let hasLock=false
try{
 const profile=dir(path.join(workspace,'.work','桌面配置'))
 const tmp=dir(path.join(workspace,'.work','临时文件'))
 process.env.TEMP=process.env.TMP=process.env.TMPDIR=tmp
 for(const [name,p]of Object.entries({userData:profile,sessionData:profile,temp:tmp,crashDumps:dir(path.join(tmp,'故障记录')),logs:dir(path.join(profile,'日志')),downloads:dir(exportsDir)}))app.setPath(name,p)
 app.setAppUserModelId('Shengya.PublicStudio')
 app.commandLine.appendSwitch('disk-cache-dir',dir(path.join(workspace,'.work','媒体缓存')))
 app.commandLine.appendSwitch('disable-background-networking')
 app.commandLine.appendSwitch('disable-sync')
 hasLock=app.requestSingleInstanceLock()
}catch(e){
 dialog.showErrorBox('声芽无法打开数据目录','请将完整的声芽文件夹放到有写入权限的非系统盘，再打开声芽.exe。\n'+e.message)
}
if(!hasLock)app.quit()
else{
 protocol.registerSchemesAsPrivileged([{scheme:'shengya',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}])
 let primary,api,sendScore
 const internal=url=>{try{const u=new URL(url);return u.protocol==='shengya:'&&u.host==='studio'&&!u.username&&!u.password&&(u.pathname.startsWith('/lab/')||u.pathname==='/index.html')&&u.pathname.endsWith('.html')}catch{return false}}
 const external=url=>{
  try{
   const u=new URL(url)
   if(u.protocol==='https:'&&!u.username&&!u.password)shell.openExternal(u.href).catch(()=>dialog.showErrorBox('无法打开参考资料','请检查系统默认浏览器设置。'))
  }catch{}
 }
 function focus(w){if(w){if(w.isMinimized())w.restore();w.show();w.focus()}}
 app.on('second-instance',()=>focus(primary||BrowserWindow.getAllWindows()[0]))
 const windows=new Map()
 function open(url,main=false){
  url=new URL(url).href
  const key=main?'main':new URL(url).pathname
  if(windows.has(key)){const w=windows.get(key);if(w.course.getURL()!==url)w.course.loadURL(url);focus(w);return w}
  const area=screen.getPrimaryDisplay().workArea
  const width=Math.min(1440,area.width),height=Math.min(940,area.height)
  const id=main?'主窗口':'窗口-'+Buffer.from(key).toString('hex').slice(0,110)
  const memory=windowMemory(app,screen,id,{x:area.x+Math.floor((area.width-width)/2),y:area.y+Math.floor((area.height-height)/2),width,height})
  const win=makeWindow({menu:w=>w.course.send('toggle-menu'),home:nav('#home'),studio:page('创作室'),exports:()=>shell.openPath(exportsDir)},memory.bounds)
  memory.bind(win);bindEditing(win,Menu)
  windows.set(key,win)
  const wc=win.course
  if(main)sendScore=attachPiano(wc,path.join(app.getPath('userData'),'piano-pair.bin'),safeStorage,null)
  wc.ipc.on('app-command',(e,id)=>{
   if(e.senderFrame!==wc.mainFrame||!internal(wc.getURL())||win.isDestroyed())return
   const history=wc.navigationHistory
   // 不接受页面传来的路径、网址、脚本或任意方法名。
   const actions={
    home:nav('#home'),first:nav('#NB1'),part1:nav('#part1'),part2:nav('#part2'),part3:nav('#part3'),
    studio:page('创作室'),ear:page('听觉实验室'),
    data:()=>shell.openPath(data),exports:()=>shell.openPath(exportsDir),
    help:()=>dialog.showMessageBox(win,{title:'关于声芽',message:'声芽',detail:'桌面版 '+app.getVersion()+'\n学习资料保存在 '+data+'\nCtrl + O 导入文件，Ctrl + , 打开设置。\n按 Alt 显示菜单，Alt + Shift + M 呼出课堂工具。'}),
    back:()=>{if(history.canGoBack())history.goBack()},forward:()=>{if(history.canGoForward())history.goForward()},
    quit:()=>app.quit(),close:()=>win.close(),
    undo:()=>wc.undo(),redo:()=>wc.redo(),cut:()=>wc.cut(),copy:()=>wc.copy(),paste:()=>wc.paste(),selectAll:()=>wc.selectAll()
   }
   if(typeof id==='string'&&Object.hasOwn(actions,id))actions[id]()
  })
  let utility,toolMemory
  function utilityOptions(){
   const main=win.getBounds(),area=screen.getDisplayMatching(main).workArea
   const initial={width:Math.min(496,area.width),height:Math.min(786,area.height-24)}
   initial.x=Math.max(area.x,Math.min(main.x+main.width-initial.width-18,area.x+area.width-initial.width))
   if(area.x+area.width-main.x-main.width>=initial.width+8)initial.x=main.x+main.width+8
   else if(main.x-area.x>=initial.width+8)initial.x=main.x-initial.width-8
   initial.y=Math.max(area.y,Math.min(main.y+64,area.y+area.height-initial.height))
   toolMemory=windowMemory(app,screen,'工具窗口',initial,true)
   return {...toolMemory.bounds,parent:win,modal:false,show:!debug,minWidth:380,minHeight:420,autoHideMenuBar:true,title:'声芽',icon:path.join(root,'声芽.png'),titleBarStyle:'hidden',titleBarOverlay:{height:46,color:'#c2dfec',symbolColor:'#20423c'},backgroundColor:'#c2dfec',webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,webviewTag:false,devTools:false}}
  }
  wc.on('did-create-window',child=>{
   utility=child
   child.setTitle('声芽')
   child.on('page-title-updated',e=>e.preventDefault())
   child.setMenu(null)
   const contents=child.webContents
   contents.on('will-navigate',e=>{e.preventDefault();if(internal(e.url))open(e.url,new URL(e.url).pathname===new URL(home).pathname);else external(e.url)})
   contents.setWindowOpenHandler(({url})=>{if(internal(url))open(url,new URL(url).pathname===new URL(home).pathname);else external(url);return {action:'deny'}})
   toolMemory.bind(child);bindEditing(child,Menu)
   child.on('closed',()=>{if(utility===child)utility=null})
  })
  wc.ipc.on('tool-focus',e=>{if(!debug&&e.senderFrame===wc.mainFrame&&utility&&!utility.isDestroyed())focus(utility)})
  wc.ipc.on('tool-theme',(e,dark)=>{
   if(e.senderFrame!==wc.mainFrame||!utility||utility.isDestroyed())return
   utility.setTitleBarOverlay({height:46,color:dark?'#16273e':'#c2dfec',symbolColor:dark?'#edf6f3':'#20423c'})
  })
  wc.setWindowOpenHandler(({url,frameName})=>{
   if(url==='about:blank'&&frameName==='shengya-tools'&&internal(wc.getURL())&&!utility)
    return {action:'allow',overrideBrowserWindowOptions:utilityOptions()}
   if(internal(url)){
    if(new URL(url).pathname===new URL(home).pathname)open(url,true)
    else open(url)
   }else external(url)
   return {action:'deny'}
  })
  wc.on('will-navigate',e=>{if(!internal(e.url)){e.preventDefault();external(e.url)}})
  wc.on('will-frame-navigate',e=>{if(!e.isMainFrame&&!internal(e.url))e.preventDefault()})
  wc.on('will-attach-webview',e=>e.preventDefault())
  win.on('page-title-updated',e=>e.preventDefault())
  wc.on('did-fail-load',(_,code,description,failed,frame)=>{
   if(frame&&code!==-3)dialog.showErrorBox('声芽页面加载失败',description+'\n请确认已完整解压全部文件。')
  })
  wc.once('did-finish-load',()=>{if(!debug&&!win.isDestroyed())win.show()})
  win.on('closed',()=>{windows.delete(key);if(primary===win)primary=null})
  wc.loadURL(url).catch(e=>{if(e.code!=='ERR_ABORTED')console.error(e.message)})
  if(main)primary=win
  return win
 }
 const nav=hash=>()=>open(home+hash,true)
 const page=name=>()=>open(origin+'/lab/'+name+'.html')
 function download(_event,item){
  let name=path.basename(item.getFilename()).replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')
  const ext=path.extname(name)
  if(!/^\.(wav|flac|mp3|m4a|ogg|mid|midi|musicxml|xml|json|csv|txt|png|pdf)$/i.test(ext)){item.cancel();return}
  const stem=path.basename(name,ext).slice(0,110).replace(/^(con|prn|aux|nul|com\d|lpt\d)\b/i,'_$1')||'声芽'
  let target=path.join(exportsDir,stem+ext)
  for(let i=2;fs.existsSync(target)||busy.has(target);i++)target=path.join(exportsDir,stem+' ('+i+')'+ext)
  busy.add(target);item.setSavePath(target)
  item.once('done',(_,state)=>{
   busy.delete(target)
   if(state==='completed'){if(!debug)shell.showItemInFolder(target)}
   else if(state!=='cancelled')dialog.showErrorBox('未完成导出','请检查文件夹权限和磁盘空间。')
  })
 }
 const busy=new Set()
 app.whenReady().then(()=>{
  const s=session.defaultSession
  // 录音由主课堂页面发起，独立工具窗通过原页面的回调调用。其他权限继续拒绝。
  const trustedPage=wc=>wc&&!wc.isDestroyed()&&internal(wc.getURL())&&[...windows.values()].some(win=>win.course===wc)
  s.setPermissionCheckHandler((wc,perm,requested,details)=>perm==='media'&&trustedPage(wc)
    &&[origin,origin+'/'].includes(requested)&&details.mediaType==='audio'&&!details.embeddingOrigin)
  s.setPermissionRequestHandler((wc,perm,cb,details)=>cb(!!(perm==='media'&&trustedPage(wc)
    &&details.isMainFrame&&internal(details.requestingUrl)&&details.mediaTypes?.length===1&&details.mediaTypes[0]==='audio')))
  s.on('will-download',download)
  s.webRequest.onBeforeRequest({urls:['https://*/*','http://*/*','file://*/*']},(_d,cb)=>cb({cancel:true}))
  api=createClassroom({sendScore:score=>sendScore?.(score),root,workspace:localRoot,data,origin,scratchRoot:workspace})
  s.protocol.handle('shengya',localHandler(api,origin))
  Menu.setApplicationMenu(null)
  open(home,true)
 }).catch(err=>{dialog.showErrorBox('声芽启动失败',err.message);app.quit()})
 app.on('before-quit',()=>api?.shutdown())
 app.on('window-all-closed',()=>app.quit())
}










