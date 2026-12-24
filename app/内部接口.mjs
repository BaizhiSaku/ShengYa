import {PassThrough,Readable} from 'node:stream'

// 在进程内适配原有异步请求处理器。音频按需流式读取，支持 Range 及取消。
export function localHandler(api,origin){
 const host=new URL(origin).host
 return async request=>{
  const u=new URL(request.url)
  if(u.protocol!=='shengya:'||u.host!==host||u.username||u.password||!['GET','POST'].includes(request.method))return new Response(null,{status:403})
  const headers=Object.fromEntries(request.headers)
  if(headers.origin&&headers.origin!==origin)return new Response(null,{status:403})
  headers.host=host
  if(request.body&&headers['content-type']?.includes('application/json')){
   const len=Number(headers['content-length'])
   if(len>100*1024*1024)return new Response(null,{status:413})
  }
  const req=request.body?Readable.fromWeb(request.body):Readable.from([])
  req.headers=headers;req.method=request.method;req.url=u.pathname+u.search
  const res=new PassThrough(),out=new Headers()
  return new Promise(resolve=>{
   let sent=false
   res.setHeader=(k,v)=>out.set(k,String(v))
   res.getHeader=k=>out.get(k)
   res.writeHead=(status,h={})=>{
    if(sent)return res
    for(const [k,v]of Object.entries(h))out.set(k,String(v))
    const result=new Response(status===204?null:Readable.toWeb(res),{status,headers:out})
    sent=true;resolve(result);return res
   }
   const end=res.end.bind(res)
   res.end=(...args)=>{if(!sent)res.writeHead(200);return end(...args)}
   const cancel=()=>{if(!req.destroyed)req.destroy();res.destroy()}
   request.signal.addEventListener('abort',cancel,{once:true})
   res.once('close',()=>{request.signal.removeEventListener('abort',cancel);if(!sent)resolve(new Response(null,{status:499}))})
   Promise.resolve(api.handle(req,res)).catch(err=>{
    console.error('课堂接口错误',err.message)
    if(!sent){res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'本地操作未完成'}))}
    else res.destroy()
   })
  })
 }
}


