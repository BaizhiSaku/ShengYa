import {attachmentUI} from './模型附件.js'
const services={
 gemini:['Gemini 原生','https://generativelanguage.googleapis.com/v1beta','语音和音乐请选支持音频理解的模型。'],
 openai:['OpenAI','https://api.openai.com/v1/chat/completions','选择支持音频输入的 Chat Completions 模型。'],
 compat:['OpenAI 兼容 / 中转','', '建议填到 /chat/completions。音频需支持 input_audio 格式。'],
 claude:['Claude 原生','https://api.anthropic.com/v1/messages','可传图片，不发送音频。'],
 deepseek:['DeepSeek','https://api.deepseek.com/chat/completions','这里使用文字对话。'],
 qwen:['通义千问 / 百炼','https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions','按你的区域填写地址。音频请用支持音频输入的 Omni 模型。'],
 ollama:['Ollama 本机','http://127.0.0.1:11434/api/chat','先启动本地服务。图片请选视觉模型。']
}
const routes={lesson:'课堂答疑',practice:'选段分析 · 文字与统计',audio:'直接听音频',image:'看图片'}
function choices(el,parent,label,options,value){
 const select=el(el(parent,'label',label,'field'),'select')
 select.setAttribute('aria-label',label)
 for(const [val,name] of options)el(select,'option',name).value=val
 select.value=value
 return select
}
export async function modelCenter(parent,env,focus=false){
 const {api,el,btn,row,field,valid,cleanup,toast}=env
 const center=el(parent,'section','','modelCenter card')
 const ctrl=new AbortController()
 let disposeTry,cancelForm,selected=''
 cleanup(()=>{ctrl.abort();disposeTry?.();cancelForm?.()})
 const load=()=>api('models',undefined,ctrl.signal)
 const label=c=>c.name===c.model?c.model:c.name+' · '+c.model
 const pick=(c,k)=>!['audio','image'].includes(k)||c[k]
 const state=(area,message='')=>{const s=el(area,'div',message,'mcStatus');s.setAttribute('role','status');return s}
 function paint(s,notice=''){
  if(!valid())return
  disposeTry?.();cancelForm?.()
  center.replaceChildren()
  const head=el(center,'div','','mcHead')
  el(head,'h3','模型管理中心')
  btn(head,'添加连接',()=>form(null),'mcAdd main')
  const routeName=c=>label(c)+' · '+new URL(c.endpoint).host
  const tip=state(center,notice||(!s.profiles.length?'先添加一个连接。密钥在本机使用 Windows 账户加密保存。':'已保存 '+s.profiles.length+' 个连接。点选连接可在下方试用。'))
  el(center,'small','想让模型听音乐？选支持音频输入的模型，勾选「可听音频」。测试连接后，再用短录音试问。')
  const list=el(center,'div','','mcList'),slot=el(center,'div')
  const call=b=>api('models',{...b,revision:s.revision},ctrl.signal)
  let preview,question
  if(!s.profiles.some(c=>c.id===selected))selected=s.routes.lesson||s.profiles[0]?.id||''
  function mark(){
   for(const b of list.querySelectorAll('.mcSelect'))b.setAttribute('aria-pressed',String(b.dataset.id===selected))
   if(question)question.textContent='试用 · '+label(s.profiles.find(c=>c.id===selected))
  }
  for(const c of s.profiles){
   const line=el(list,'div','','mcProfile')
   const b=btn(line,'',()=>{preview?.reset();selected=c.id;mark()},'mcSelect')
   b.dataset.id=c.id
   el(b,'strong',label(c))
   el(b,'small',[services[c.type][0],new URL(c.endpoint).host,'文本',c.audio?'音频':'',c.image?'图片':''].filter(Boolean).join(' · '))
   btn(line,'编辑',()=>form(c),'mcEdit')
  }
  mark()
  function form(old){
   cancelForm?.();slot.replaceChildren()
   const control=new AbortController();cancelForm=()=>control.abort()
   const f=el(slot,'div','','mcForm')
   el(f,'h4',old?'编辑连接':'新建连接')
   const name=field(f,'连接名称',old?.name||'');name.maxLength=60;name.placeholder='例如 我的听音老师'
   const type=choices(el,f,'服务协议',Object.entries(services).map(([k,v])=>[k,v[0]]),old?.type||'gemini')
   const url=field(f,'接口地址',old?.endpoint||services[type.value][1]);url.placeholder='https://…/v1/chat/completions'
   const key=field(f,'API 密钥','','password');key.autocomplete='off'
   const clearBox=el(f,'label','','mcCaps'),forget=el(clearBox,'input');forget.type='checkbox'
   el(clearBox,'span','移除已存密钥');clearBox.hidden=!old?.hasKey
   const model=field(f,'模型名称',old?.model||'')
   model.placeholder='输入模型 ID 或获取列表';model.maxLength=180
   const get=btn(f,'获取模型列表',()=>perform('list'))
   const options=el(f,'div')
   const caps=el(f,'div','','mcCaps')
   function checkbox(text,v){
    const l=el(caps,'label'),b=el(l,'input');b.type='checkbox';b.checked=!!v;el(l,'span',text);return b
   }
   const audio=checkbox('可听音频',old?.audio),image=checkbox('可看图片',old?.image)
   const info=el(f,'small'),status=state(f)
   const buttons=row(f)
   const test=btn(buttons,'测试连接',()=>perform('test'))
   const save=btn(buttons,'保存连接',()=>perform('save'),'main')
   btn(buttons,'取消',()=>{control.abort();slot.replaceChildren()})
   if(old)btn(buttons,'删除连接',async()=>{
    if(!confirm('删除「'+old.name+'」及保存的密钥？使用该连接的任务将会停用。'))return
    paint(await call({op:'delete',id:old.id}),'连接已删除。')
   },'mcDelete')
   const same=()=>old?.endpoint===url.value.trim()&&old?.type===type.value
   const keep=()=>!!(same()&&old?.hasKey&&!forget.checked&&!key.value)
   function describe(){
    const t=type.value
    audio.disabled=['deepseek','claude','ollama'].includes(t)
    image.disabled=t==='deepseek'
    if(audio.disabled)audio.checked=false
    if(image.disabled)image.checked=false
    key.placeholder=keep()?'留空沿用原密钥':'本机免密服务可留空'
    info.textContent=services[t][2]+' 请按模型实际能力勾选。测试只发送一句文字，可能计费。'+(!s.profiles.length?' 首个连接自动用于已勾选的任务和文字问答。':'')
    clearBox.hidden=!(same()&&old.hasKey)
   }
   function addressChanged(){
    key.value='';forget.checked=false;options.replaceChildren()
    status.textContent='新地址不会沿用其他连接的密钥。';describe()
   }
   type.onchange=()=>{url.value=services[type.value][1];model.value='';audio.checked=image.checked=false;addressChanged()}
   url.oninput=addressChanged
   key.oninput=()=>{forget.checked=false;describe()}
   forget.onchange=()=>{key.value='';describe()}
   describe()
   async function perform(op){
    if(!url.value.trim()||op!=='list'&&!model.value.trim()){status.textContent='请先填写地址'+(op==='list'?'。':'和模型名称。');return}
    const data={op,revision:s.revision,id:old?.id,name:name.value,endpoint:url.value.trim(),model:model.value.trim(),type:type.value,key:key.value,keep:keep(),audio:audio.checked,image:image.checked}
    const locks=[get,test,save,name,type,url,key,model,audio,image,forget,...options.querySelectorAll('select')]
    locks.forEach(n=>n.disabled=true)
    status.textContent=op==='list'?'正在获取模型…':op==='test'?'正在测试文字连接…':'正在保存…'
    try{
     const result=await api('models',data,control.signal)
     if(control.signal.aborted||!valid())return
     if(op==='save'){
      selected=old?.id||result.profiles.at(-1).id
      key.value='';paint(result,'已保存。请检查任务分配，再用下方试用区核对媒体能力。');return
     }
     if(op==='test'){status.textContent='文字连接成功 · '+result.answer.slice(0,80);return}
     options.replaceChildren()
     const l=choices(el,options,'可用模型',[['','请选择'],...result.models.map(n=>[n,n])],'')
     l.onchange=()=>{if(l.value)model.value=l.value}
     status.textContent='读取到 '+result.models.length+' 个模型。列表不代表支持全部输入。'
    }catch(e){status.textContent=e.message}
    finally{locks.forEach(n=>n.disabled=false);describe()}
   }
   if(old||s.profiles.length){name.focus({preventScroll:true});f.scrollIntoView({block:'start'})}
  }
  if(!s.profiles.length)form(null)
  if(s.profiles.length){
   const map=el(center,'section','','mcRoutes')
   el(map,'h4','不同任务用哪个模型')
   const controls={}
   for(const [k,title] of Object.entries(routes)){
    controls[k]=choices(el,map,title,[['','停用'],...s.profiles.filter(c=>pick(c,k)).map(c=>[c.id,routeName(c)])],s.routes[k]||'')
   }
   const bar=row(map)
   btn(bar,'保存任务分配',async b=>{
    b.disabled=true
    try{const next=await call({op:'route',routes:Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,v.value]))});paint(next,'任务分配已保存。');toast('任务分配已保存。')}
    catch(e){tip.textContent=e.message;toast(e.message)}
    finally{b.disabled=false}
   },'main')
   el(map,'small','只有勾选了相应能力的连接会出现在音频、图片列表中。停用不删除密钥。')
   const demo=el(center,'section','','mcTry')
   question=el(demo,'h4');mark()
   el(demo,'small','试用使用上方选中的连接，不改变任务分配。')
   const prompt=field(demo,'试着提问','请指出一处值得留意的细节，并告诉我怎么练。','textarea')
   prompt.maxLength=1200
   preview=attachmentUI(demo,prompt,{...env,cleanup:fn=>disposeTry=fn},{config:()=>selected})
  }
  el(center,'small','分轨、参考谱继续在本机处理。下方语音输入只做转写，独立配置。')
  if(focus)center.scrollIntoView({block:'start'})
 }
 try{paint(await load())}catch(e){if(valid())state(center,e.message)}
}
