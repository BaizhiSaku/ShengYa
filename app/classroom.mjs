import {askModel} from './语音服务/模型中心.mjs'
import {createWorkbench} from './workbench.mjs'

import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
// 网页和 Windows 客户端共用相同的课程接口，只有网页启动器监听端口。
export function createClassroom({sendScore,root,data,workspace=root,scratchRoot=workspace,port=null,origin,testing=false,stopServer}){
const pub=path.join(root,'public')
const works=path.join(data,'导出')
const books={'/api/review':path.join(data,'复习记录.json'),'/api/curriculum':path.join(data,'三部课程.json'),'/api/path':path.join(data,'作品研习.json'),'/api/culture':path.join(data,'听歌笔记.json'),'/api/book':path.join(data,'练习册.json'),'/api/studio':path.join(data,'创作室.json')}
const intro=path.join(data,'准备课.json')
const practice=path.join(data,'复刻草稿.json')
const save=path.join(data,'进度.json')
const backup=path.join(data,'备份')
for(const dir of [works,backup])fs.mkdirSync(dir,{recursive:true})
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.wav':'audio/wav','.mp3':'audio/mpeg','.webp':'image/webp','.jpg':'image/jpeg','.mid':'audio/midi'}
function load(){
  if(!fs.existsSync(save))return {}
  return JSON.parse(fs.readFileSync(save,'utf8').replace(/^\uFEFF/,''))
}
let snapshot=0
function persist(state){
  if(!state||typeof state!=='object'||Array.isArray(state))throw Error('无效的学习记录')
  if(fs.existsSync(save)&&Date.now()-snapshot>600000){
    const stamp=new Date().toISOString().replace(/[:.]/g,'-')
    fs.copyFileSync(save,path.join(backup,stamp+'.json'))
    snapshot=Date.now()
    const old=fs.readdirSync(backup).filter(n=>/^\d{4}-[\dT-]+Z\.json$/.test(n)).sort().slice(0,-40)
    for(const file of old)fs.unlinkSync(path.join(backup,file))
  }
  const tmp=save+'.'+randomUUID()+'.tmp'
  fs.writeFileSync(tmp,JSON.stringify(state,null,2),{flush:true})
  fs.renameSync(tmp,save)
}
function exportFile({name,data}){
  let base=path.basename(String(name)).replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')
  const ext=path.extname(base)
  if(!/^\.(mid|midi|wav|json|txt|musicxml|csv|mp3|xml)$/i.test(ext))throw Error('不支持的导出格式')
  base=path.basename(base,ext).slice(0,90).replace(/^(con|prn|aux|nul|com\d|lpt\d)\b/i,'_$1')||'作品'
  const buf=Buffer.from(String(data).replace(/^data:.*?base64,/,''),'base64')
  if(!buf.length)throw Error('没有可导出的内容')
  for(let i=0;i<10000;i++){
    const file=path.join(works,base+(i?' ('+i+')':'')+ext)
    try{fs.writeFileSync(file,buf,{flag:'wx'});return {path:file,ok:true}}
    catch(e){if(e.code!=='EEXIST')throw e}
  }
  throw Error('请换一个作品名')
}
const bench=createWorkbench(workspace,data,testing,scratchRoot,sendScore)
async function ask(body,conf,signal){
 try{
  if(body.attachment&&!body.confirmed)throw Error('需要先确认附件。')
  return await askModel(body,conf?{type:'compat',...conf}:bench.auth(body),signal)
 }catch(e){return {error:e.message}}
}
const handle=async(req,res)=>{
  const json=(body,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(body))}
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'")
  try{
    if(req.headers.host!==new URL(origin).host||req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site')return json({error:'仅限本机课堂'},403)
    const parsedUrl=new URL(req.url,origin)
    const route=decodeURIComponent(parsedUrl.pathname)
    if(req.method==='GET' && parsedUrl.searchParams.get('inline')==='1' && ['/lab/创作室.html','/lab/软件跟练.html','/lab/琴台/index.html'].includes(route)){
      res.setHeader('X-Frame-Options','SAMEORIGIN')
      res.setHeader('Content-Security-Policy',res.getHeader('Content-Security-Policy')+"; frame-ancestors 'self'")
    }
    if(route.startsWith('/api/tool/'))return await bench.handle(req,res,parsedUrl,json,ask)
    if(req.method==='GET'){

      if(route==='/'){res.writeHead(302,{Location:'/lab/'+encodeURIComponent('学程')+'.html'});return res.end()}
      if(route==='/favicon.ico'){res.writeHead(204);return res.end()}
      if(route==='/api/health')return json({app:'shengya',port,version:6,course:fs.existsSync(path.join(pub,'js/app.js'))&&fs.existsSync(path.join(pub,'css/app.css')),ai:bench.visible().enabled})
      if(books[route])return json(fs.existsSync(books[route])?JSON.parse(fs.readFileSync(books[route],'utf8')):{})
      if(route==='/api/intro')return json(fs.existsSync(intro)?JSON.parse(fs.readFileSync(intro,'utf8')):{})
      if(route==='/api/practice')return json(fs.existsSync(practice)?JSON.parse(fs.readFileSync(practice,'utf8')):{})
      if(route==='/api/state')return json(load())
      if(route.startsWith('/lab/琴台/')){
       const name=route.slice('/lab/琴台/'.length)
       if(!['index.html','grand.js','concert.mp3','soft.mp3','rhythm.js','solo.js','waterfall.js','piano.js','piano.css','install.css','192.png','180.png','Midi.js','midi-worker.js'].includes(name))return json({error:'未找到'},404)
       const dir=['grand.js','concert.mp3','soft.mp3'].includes(name)?path.join(root,'配套练习','engine'):path.join(root,'piano')
       res.setHeader('Content-Type',mime[path.extname(name)])
       const bytes=fs.readFileSync(path.join(dir,name))
       if(name!=='index.html')return res.end(bytes)
       const html=bytes.toString('utf8').replace(/<script defer src="\/(?:app|link)\.js"><\/script>/g,'').replaceAll('href="/','href="./').replaceAll('src="/','src="./')
       return res.end(html.replace('</head>','<style>#freeMode,#doubleMode,#hints,.fallFile{display:none!important}</style></head>'))
      }

      const lab=route.startsWith('/lab/')
      const folder=lab?path.join(root,'配套练习'):pub
      const file=path.resolve(folder,'.'+(lab?(route==='/lab/'?'/听觉实验室.html':route.slice(4)):route==='/'?'/index.html':route))
      const type=mime[path.extname(file).toLowerCase()]
      if(!type||!file.startsWith(folder+path.sep)||!fs.existsSync(file)||!fs.realpathSync(file).startsWith(folder+path.sep))return json({error:'未找到'},404)
      res.setHeader('Content-Type',type)
      // 课程 WAV 要给出真实长度，否则桌面自定义协议会被播放器当成无终点的直播流。
      if(lab&&type==='audio/wav'){
        const bytes=fs.readFileSync(file),size=bytes.length
        res.setHeader('Accept-Ranges','bytes')
        const range=/^bytes=(\d*)-(\d*)$/i.exec(req.headers.range||'')
        if(range&&(range[1]||range[2])){
          const start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]))
          const end=range[1]&&range[2]?Math.min(size-1,Number(range[2])):size-1
          if(start>end||start>=size){
            res.writeHead(416,{'Content-Range':'bytes */'+size,'Content-Length':'0'})
            return res.end()
          }
          res.writeHead(206,{'Content-Range':'bytes '+start+'-'+end+'/'+size,'Content-Length':String(end-start+1)})
          return res.end(bytes.subarray(start,end+1))
        }
        res.setHeader('Content-Length',String(size))
        return res.end(bytes)
      }

      if(lab&&file.endsWith('.html')&&parsedUrl.searchParams.get('inline')!=='1'){
        const html=fs.readFileSync(file,'utf8')
        const hook='<link rel="stylesheet" href="/lab/悬浮入口.css"><script type="module" src="/lab/悬浮工具.js"></script>'
        return res.end(html.replace(/<title>/i,hook+'<title>'))
      }
      return res.end(fs.readFileSync(file))
    }
    if(req.method!=='POST'||!req.headers['content-type']?.includes('application/json'))return json({error:'请求格式不符'},415)
    let size=0,chunks=[]
    for await(const chunk of req){size+=chunk.length;if(size>100*1024*1024)return json({error:'文件太大'},413);chunks.push(chunk)}
    const body=JSON.parse(Buffer.concat(chunks).toString())
    if(stopServer&&route==='/api/stop'&&req.headers['x-shengya-stop']==='local'){bench.shutdown();json({ok:true});stopServer();return}
    if(books[route]){if(!body||Array.isArray(body)||typeof body!=="object")return json({error:"无效内容"},400);const file=books[route],tmp=file+'.tmp';fs.writeFileSync(tmp,JSON.stringify(body),{flush:true});if(fs.existsSync(file))fs.copyFileSync(file,file+'.bak');fs.renameSync(tmp,file);return json({ok:true})}
    if(route==='/api/intro'){const tmp=intro+'.tmp';fs.writeFileSync(tmp,JSON.stringify(body));fs.renameSync(tmp,intro);return json({ok:true})}
    if(route==='/api/practice'){const tmp=practice+'.tmp';fs.writeFileSync(tmp,JSON.stringify(body));fs.renameSync(tmp,practice);return json({ok:true})}
    if(route==='/api/state'){persist(body);return json({ok:true})}
    if(route==='/api/export')return json(exportFile(body))
    if(route==='/api/ask'){if((body.attachment||body.profile)&&req.headers['x-shengya-tool']!=='1')return json({error:'请从声芽预览后发送。'},403);const abort=new AbortController();res.on('close',()=>{if(!res.writableEnded)abort.abort()});return json(await ask(body,undefined,abort.signal))}
    return json({error:'未知操作'},404)
  }catch(e){return json({error:'操作失败，请检查文件和存储空间',code:e.code||'INVALID'},400)}
}
return {handle,shutdown:()=>bench.shutdown()}
}


