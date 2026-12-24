import {modelStore} from './语音服务/模型中心.mjs'
import {defaults,publicVoice,voiceParams,transcribe,parsePCM} from './语音服务/百炼.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {randomUUID,createHash} from 'node:crypto'
import {spawn,spawnSync} from 'node:child_process'
import {Transform} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {createInterface} from 'node:readline'
const read=(p,empty)=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')):empty
function write(p,v){
 const tmp=p+'.'+randomUUID()+'.tmp'
 fs.writeFileSync(tmp,JSON.stringify(v),{flush:true})
 if(!p.endsWith('AI配置.json')&&fs.existsSync(p))fs.copyFileSync(p,p+'.bak')
 fs.renameSync(tmp,p)
}
const allowed=['.mp3','.flac','.wav','.ogg','.m4a','.mid','.midi','.json']
const media={'.wav':'audio/wav','.flac':'audio/flac','.mp3':'audio/mpeg','.ogg':'audio/ogg','.m4a':'audio/mp4','.mid':'audio/midi','.midi':'audio/midi','.json':'application/json'}
const valid=id=>/^[a-f0-9-]{36}$/.test(id||'')
export function createWorkbench(root,data,test,scratchRoot=root,sendScore){
 const scores=new Map()
 const library=path.join(data,'扒谱项目'),ai=path.join(root,'本地分析'),py=path.join(ai,'runtime','python.exe')
 const scratch=path.join(scratchRoot,'.work','model-temp'),notePath=path.join(data,'笔记本.json'),configPath=path.join(data,'AI配置.json'),voicePath=path.join(data,'语音AI配置.json')
 for(const p of [scratch,library])fs.mkdirSync(p,{recursive:true})
 const env={...process.env,TEMP:scratch,TMP:scratch,PYTHONDONTWRITEBYTECODE:'1',PYTHONUTF8:'1',OPENBLAS_NUM_THREADS:'1'}
 delete env.SHENGYA_KEY
 const processOpts={cwd:ai,windowsHide:true,env}
 const protect=(v,mode)=>{
 if(!v)return ''
 const result=spawnSync(py,['-B',path.join(ai,'credential.py'),mode],{...processOpts,input:v,encoding:'utf8',timeout:6000})
 if(result.status!==0)throw Error('密钥保护失败，请检查本地运行环境。')
 return result.stdout
 }
 const voiceSettings=()=>read(voicePath,defaults)
 const voiceJobs=new Set()
 async function convert(c,pcm,res){
  const job=new AbortController()
  const cancel=()=>job.abort()
  voiceJobs.add(job);res.once('close',cancel)
  try{return await transcribe(c,pcm,job.signal)}
  finally{voiceJobs.delete(job);res.removeListener('close',cancel)}
 }
 function settings(){return read(configPath,{endpoint:process.env.SHENGYA_ENDPOINT||'',model:process.env.SHENGYA_MODEL||'',session:true})}
 const keyOf=c=>c.session?(process.env.SHENGYA_KEY||''):protect(c.secret,'read')
 const visible=c=>({endpoint:c.endpoint,model:c.model,enabled:!!(c.endpoint&&c.model),hasKey:!!(c.session?process.env.SHENGYA_KEY:c.secret),session:!!c.session})
 const center=modelStore({read:settings,write:v=>write(configPath,v),protect,keyOf,legacy:()=>visible(settings())})
 function params(b){
 const url=new URL(String(b.endpoint||'').trim())
 if(url.username||url.password||url.search||url.hash||url.protocol!=='https:'&&!(url.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(url.hostname)))throw Error('请填写 HTTPS 或本机完整地址，密钥应单独填写。')
 const model=String(b.model||'').trim().slice(0,180)
 if(!model)throw Error('请填写模型名称')
 const old=settings()
 if(b.keep&&visible(old).hasKey&&old.endpoint!==url.href)throw Error('服务地址已改变，请重新输入该服务的密钥。')
 return {endpoint:url.href,model,key:b.keep&&old.endpoint===url.href?keyOf(old):String(b.key||'')}
 }
 const dir=id=>{if(!valid(id))throw Error('无效的项目');return path.join(library,id)}
 const meta=id=>path.join(dir(id),'project.json')
 const get=id=>{const o=read(meta(id));if(!o)throw Error('未找到项目');return o}
 const patch=(id,change)=>{let d=get(id);Object.assign(d,change);write(meta(id),d);return d}
 const all=()=>fs.readdirSync(library).filter(valid).map(id=>read(meta(id))).filter(Boolean)
 const jobs=[],live=new Map()
 let running=null
 for(const p of all())if(['queued','running'].includes(p.status))patch(p.id,{status:'interrupted',stage:'上次任务中断，可重新分析'})
 function next(){
 if(running||!jobs.length)return
 const job=jobs.shift(),{id,mode}=job,p=get(id)
 if(p.status!=='queued'){queueMicrotask(next);return}
 const input=dir(id),temp=path.join(input,'job-'+job.token)
 fs.mkdirSync(temp,{recursive:true})
 running=job
 patch(id,{status:'running',stage:'启动本地模型'})
 const child=spawn(py,['-B',path.join(ai,'study.py'),temp,path.join(input,'original'+p.ext),mode],processOpts)
 job.child=child
 let log=''
 child.stderr.on('data',d=>log=(log+d.toString()).slice(-1200))
 child.on('error',e=>log=e.code||'运行环境错误')
 createInterface({input:child.stdout}).on('line',s=>{try{if(!job.cancelled)live.set(id,JSON.parse(s))}catch{}})
 child.once('close',code=>{
 live.delete(id)
 try{
 if(!job.cancelled){
 if(code===0&&fs.existsSync(path.join(temp,'result.json'))){
 const r=read(path.join(temp,'result.json'))
 const originalKey=mode==='stems'&&p.mode==='pitch'?p.originalKey||p.result:job.token
 patch(id,{originalKey,status:'ready',stage:mode==='info'?'已导入':'分析完成',result:job.token,mode,duration:r.duration,bpm:r.bpm,trackCount:r.tracks.length})
 }else patch(id,{status:'failed',stage:log.includes('LIMIT')?'音频超过 15 分钟或声道数过多，请导入短片段。':log.includes('EMPTY_MIDI')?'MIDI 里没有可读的音符。':'读取或分析失败。请检查源文件并重试，或改用 WAV、标准 MIDI。'})
 }
 }catch{try{patch(id,{status:'failed',stage:'无法保存分析，请检查可用空间'})}catch{}}
 finally{running=null;next()}
 })
 }
 function add(id,mode){
 const p=get(id)
 if(p.ext==='.json'||!p.ext)throw Error('该项目没有可分析的音频')
 if(['queued','running'].includes(p.status))return p
 if(!['info','pitch','stems'].includes(mode))throw Error('分析方式无效')
 if(p.mode==='stems'&&mode!=='stems')throw Error('四声部结果已包含原曲音高')
 const d=patch(id,{status:'queued',stage:'排队中',request:mode,attempts:(p.attempts||0)+1})
 jobs.push({id,mode,token:randomUUID()});next();return d
 }
 function cancel(id){
 const p=get(id)
 if(!['queued','running'].includes(p.status))return p
 const d=patch(id,{status:'cancelled',stage:'分析已取消，已保留原文件'})
 const pos=jobs.findIndex(j=>j.id===id);if(pos>=0)jobs.splice(pos,1)
 if(running?.id===id){running.cancelled=true;live.delete(id);running.child?.kill()}
 return d
 }
 const catalog=new Map()
 const base=path.join(data,'音乐库')
 async function scan(){
 catalog.clear();fs.mkdirSync(base,{recursive:true})
 if(fs.realpathSync.native(base)!==base)throw Error('请使用普通音乐目录。')
 const items=[]
 async function walk(folder){
 for(const f of await fs.promises.readdir(folder,{withFileTypes:true})){
 if(f.isSymbolicLink())continue
 const file=path.join(folder,f.name)
 if(f.isDirectory()){await walk(file);continue}
 const ext=path.extname(f.name).toLowerCase()
 if(!f.isFile()||!allowed.includes(ext)||ext==='.json')continue
 const token=createHash('sha256').update(file).digest('hex')
 catalog.set(token,file);items.push({token,name:f.name,album:path.relative(base,folder)})
 }}
 await walk(base);return items
 }
 function create(name,kind,ext,id=randomUUID()){
 fs.mkdirSync(dir(id),{recursive:true})
 const p={id,name:String(name||'新项目').trim().slice(0,240),kind,ext,created:Date.now(),status:'ready',stage:'已保存',rev:0}
 write(meta(id),p);return p
 }
 async function upload(stream,name,kind){
 const ext=path.extname(name).toLowerCase()
 if(!allowed.includes(ext))throw Error('请使用 MIDI、声芽 JSON、WAV、MP3、FLAC、OGG 或 M4A')
 let bytes=0
 const cap=ext==='.json'||ext.startsWith('.mid')?6*1024**2:512*1024**2
 const id=randomUUID();fs.mkdirSync(dir(id))
 const dest=path.join(dir(id),'original'+ext)
 try{
 await pipeline(stream,new Transform({transform(d,enc,cb){bytes+=d.length;cb(bytes>cap?Error('文件过大'):null,d)}}),fs.createWriteStream(dest,{flags:'wx'}))
 if(!bytes)throw Error('空文件')
 if(ext==='.json'){const s=read(dest);if(!s||!Array.isArray(s.bars)||!s.bars.length||s.bars.length>96||!s.mix||!s.bars.every(b=>Array.isArray(b.mel)&&Array.isArray(b.drums)))throw Error('请选择声芽创作室导出的 JSON 作品备份。')}
 }catch(e){try{fs.unlinkSync(dest)}catch{};throw Error(ext==='.json'?'请检查声芽 JSON 备份。':'导入中断或文件过大。音频最多 512 MB，MIDI 和备份最多 6 MB。')}
 const p=create(name,kind==='trial'?'trial':'music',ext,id)
 return ext==='.json'?p:add(id,'info')
 }
 function file(p,k){
 if(!k||k==='original')return path.join(dir(p.id),'original'+p.ext)
 if(!p.result||!valid(p.result)||!['drums','vocals','bass','other','result'].includes(k))throw Error('暂无此声部')
 return path.join(dir(p.id),'job-'+p.result,k==='result'?'result.json':k+'.wav')
 }
 function stream(req,res,json,p,k){
 const f=file(p,k)
 if(!fs.existsSync(f))return json({error:'素材缺失'},404)
 const size=fs.statSync(f).size
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
 const start=range?+range[1]:0,end=range?.[2]?Math.min(+range[2],size-1):size-1
 if(start>end||start>=size){res.writeHead(416);res.end();return}
 res.setHeader('Content-Type',media[path.extname(f)]||'application/octet-stream')
 res.setHeader('Accept-Ranges','bytes');res.setHeader('Content-Length',end-start+1)
 if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
 res.writeHead(range?206:200)
 const r=fs.createReadStream(f,{start,end});res.on('close',()=>r.destroy());r.on('error',()=>res.destroy());r.pipe(res)
 }
 async function handle(req,res,url,json,ask){
 const action=url.pathname.split('/').at(-1),q=url.searchParams
 try{
 if(req.method==='GET'){
 if(action==='settings')return json(center.summary())
 if(action==='models')return json(center.visible())
 if(action==='voice-settings')return json(publicVoice(voiceSettings()))
 if(action==='notes')return json(read(notePath,[]))
 if(action==='practice'){const score=scores.get(q.get('key'));return score?json(score):json({error:'跟弹窗口已过期'},404)}
 if(action==='catalog')return json(await scan())
 if(action==='list')return json(all().map(p=>({...p,...(live.get(p.id)||{}),text:undefined,annotations:undefined,report:undefined})).sort((a,b)=>b.created-a.created))
 const p=get(q.get('id'))
 if(action==='file')return stream(req,res,json,p,q.get('part'))
 if(action==='project')return json({...p,...(live.get(p.id)||{})})
 return json({error:'未知操作'},404)
 }
 if(req.method!=='POST'||req.headers['x-shengya-tool']!=='1')return json({error:'仅支持声芽内操作'},403)
 if(action==='import')return json(await upload(req,q.get('name')||'',q.get('kind')))
 let size=0,parts=[]
 for await(const d of req){size+=d.length;if(size>4*1024**2)throw Error('内容过长');parts.push(d)}
 if(action==='voice-transcribe'){
  const c=voiceSettings()
  if(!c.revision||req.headers['x-voice-revision']!==c.revision)throw Error('语音配置已改变，请重新录音。')
  const pcm=parsePCM(Buffer.concat(parts))
  const result=await convert({...c,key:protect(c.secret,'read')},pcm,res)
  return json(result)
 }
 const b=JSON.parse(Buffer.concat(parts).toString())
 if(action==='practice'){
  if(!Array.isArray(b.rows)||!b.rows.length||b.rows.length>20000||!b.rows.every(r=>Array.isArray(r)&&r.length===3&&Number.isInteger(r[0])&&r[0]>=21&&r[0]<=108&&r.slice(1).every(Number.isFinite)&&r[1]>=0&&r[2]>0&&r[1]+r[2]<=86400))throw Error('参考谱数据不完整，请重新选择声部。')
  const key=randomUUID()
  if(scores.size>=6)scores.delete(scores.keys().next().value)
  scores.set(key,{label:String(b.label||'参考谱').slice(0,150),bpm:Number.isFinite(b.bpm)?Math.min(500,Math.max(1,b.bpm)):90,rows:b.rows})
  return json({key})
 }
 if(action==='send-score'){
  const score=scores.get(b.key)
  if(!score)throw Error('请从素材库重新打开参考谱。')
  if(!sendScore?.({rows:score.rows,bpm:score.bpm}))return json({error:'请先从学习地图连接手机或平板，保持琴键页打开后再试。'})
  return json({ok:true})
 }

 if(action==='voice-settings'){
  if(b.disable){
   for(const job of voiceJobs)job.abort()
   write(voicePath,defaults)
   return json(publicVoice(defaults))
  }
  const old=voiceSettings()
  const c=voiceParams(b,old,protect)
  if(b.test){
   await convert(c,Buffer.alloc(32000),res)
   return json({ok:true})
  }
  const saved={endpoint:c.endpoint,model:c.model,language:c.language,secret:protect(c.key,'protect'),revision:randomUUID()}
  write(voicePath,saved)
  return json(publicVoice(saved))
 }
 if(action==='models')return json(await center.manage(b,res))
 if(action==='settings'){
 if(settings().version===2)throw Error('请在新版模型管理中心修改配置。')
 if(b.disable){write(configPath,{endpoint:'',model:'',secret:''});return json(visible(settings()))}
 const c=params(b)
 if(b.test)return json(await ask({question:'请只回复“连接正常”。',context:{}},c))
 write(configPath,{endpoint:c.endpoint,model:c.model,secret:protect(c.key,'protect')})
 return json(visible(settings()))
 }
 if(action==='note'){
 let notes=read(notePath,[]),i=notes.findIndex(n=>n.id===b.id)
 if(i>=0&&notes[i].rev!==b.rev)return json({error:'笔记在其他窗口有新版本。请另存一份保留本次修改。'},409)
 const n={id:i>=0?b.id:randomUUID(),rev:(i>=0?notes[i].rev:0)+1,title:String(b.title||'未命名').slice(0,140),body:String(b.body||'').slice(0,150000),location:String(b.location||'').slice(0,380),resource:valid(b.resource)?b.resource:null,time:Math.max(0,+b.time||0),deleted:!!b.deleted,updated:Date.now()}
 if(i<0)notes.unshift(n);else notes[i]=n
 write(notePath,notes);return json(n)
 }
 if(action==='song'){
 const f=catalog.get(b.token)
 if(!f||!fs.existsSync(f)||fs.realpathSync.native(f)!==f||!f.startsWith(base+path.sep))throw Error('请重新扫描曲库。')
 return json(await upload(fs.createReadStream(f),path.basename(f),'music'))
 }
 if(action==='article'){
 if(!b.text?.trim())throw Error('请填写正文')
 const p=create(b.name,'article','')
 return json(patch(p.id,{text:b.text.slice(0,250000),source:String(b.source||'').slice(0,500)}))
 }
 if(action==='export-stem'){
 const p=get(b.id)
 if(!['drums','bass','other','vocals'].includes(b.stem))throw Error('请选择一个估算声部')
 const filename=file(p,b.stem)
 const dest=path.join(data,'导出',p.name.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').slice(0,58)+' · '+b.stem+'-'+randomUUID().slice(0,6)+'.wav')
 fs.copyFileSync(filename,dest,fs.constants.COPYFILE_EXCL)
 return json({path:dest})
 }
 if(action==='analyze')return json(add(b.id,b.mode))
 if(action==='cancel')return json(cancel(b.id))
 if(action==='update'){
 const p=get(b.id)
 if(b.rev!==p.rev)return json({error:'项目已在其他窗口修改，请重新打开。'},409)
 const updates={rev:p.rev+1}
 for(const key of ['text','source','name','report'])if(typeof b[key]==='string')updates[key]=b[key].slice(0,key==='name'?240:250000)
 if(b.archived!=null)updates.archived=!!b.archived
 if(b.annotations&&typeof b.annotations==='object')updates.annotations=b.annotations
 return json(patch(p.id,updates))
 }
 return json({error:'未知请求'},404)
 }catch(e){return json({error:e.code?'文件或配置不可用，原记录已保留。':String(e.message).slice(0,180)},400)}
 }
 return {handle,visible:center.summary,auth:center.get,shutdown:()=>{center.stop();for(const job of voiceJobs)job.abort();jobs.length=0;if(running)cancel(running.id)}}
}

