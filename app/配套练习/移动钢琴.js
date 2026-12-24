// 只在桌面课堂启用。手机传来的事件只能进入当前可见的琴键。
if(window.syPiano)install(window.syPiano)
function install(api){
 const $=id=>document.getElementById(id)
 const dialog=document.createElement('dialog')
 dialog.id='pianoPair'
 dialog.innerHTML=`<style>
 #pianoPair{width:min(410px,90vw);box-sizing:border-box;max-height:90vh;overflow:auto;border:1px solid var(--line);background:var(--sheet,#fff);color:var(--text);padding:22px;border-radius:18px;box-shadow:0 15px 70px #001b3760}
 #pianoPair::backdrop{background:#06193288}
 #pianoPair h2{font-size:21px;margin:0}#pianoPair p{font-size:14px;line-height:1.65;margin:10px 0}
 #pianoPair img{display:block;margin:10px auto;max-width:72%;max-height:34vh;border-radius:10px;image-rendering:pixelated}
 #pianoPair select{width:100%;min-width:0}
 #pianoPair [hidden],#pianoStatus[hidden]{display:none!important}
 #pianoPair footer{display:flex;justify-content:space-between;gap:12px;margin-top:16px}
 #pianoPair button,#pianoStatus{font:inherit;font-size:14px;padding:8px 14px;cursor:pointer;border-radius:10px;border:1px solid var(--line);background:var(--mist);color:inherit}
 #pianoPair #pDone,#pianoStatus{background:#176961;color:white}
 #pianoStatus{position:fixed;z-index:300;right:18px;bottom:82px;max-width:80vw;box-shadow:0 3px 18px #00132142}
 [data-pc-pitch].mobileHit{box-shadow:inset 0 0 0 4px #f69b2e!important;background:#ffcf7b!important;color:#173948!important;fill:#ffcf7b!important}
 #pianoPair #pInstall{background:#166a62;color:white}
 #pianoPair .pMode{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}
 #pianoPair .pMode button{flex:auto;font-size:13px}
 #pianoPair #pKey{font:12px/1.6 monospace;overflow-wrap:anywhere;user-select:text;display:block}
 #pianoPair #pCode{font:bold 26px monospace;letter-spacing:.18em;user-select:text;color:var(--green)}
 #pianoPair #pAddress{font:13px monospace;overflow-wrap:anywhere;user-select:text}
 #pianoPair #pSteps{border-top:1px solid var(--line);padding-top:10px}
 #pianoPair #pSteps button{font-size:13px;padding:6px}
 </style><h2>手机 / iPad 钢琴</h2>
 <p id="pInfo" role="status"></p><select aria-label="电脑所在的局域网" id="pNet" hidden></select>
 <div class="pMode"><button id="pInstall">安装演奏台</button><button id="pOne">临时扫码</button><button id="pForget" hidden>解除配对</button></div>
 <div id="pSteps" hidden><strong id="pStepTitle"></strong><p id="pTip"></p><code id="pKey"></code><div id="pAddress"></div><div id="pCode"></div></div>
 <img hidden id="pQr" alt="手机钢琴配对二维码">
 <div class="pMode" id="pChoice" hidden><button id="pBack">上一步</button><button id="pAlt">改用 IP 地址</button><button id="pNext">下一步</button></div>
 <p id="pGuide">在可信的同一局域网内，用手机或 iPad 相机扫码，打开后点「开启声音」。演奏在移动设备上发声。请勿分享二维码。</p>
 <footer><button id="pStop">停止连接</button><button id="pDone">返回课堂</button></footer>`
 const badge=document.createElement('button')
 badge.id='pianoStatus';badge.hidden=true;badge.title='管理钢琴连接'
 document.body.append(dialog,badge)
 let active=false,online=false,manual=false,job=0,flash,poll,last='',raw='',steps=[],index=0,part=new Set(),pressed=new Set(),pedal=false
 const demos=new Map(),info=$('pInfo'),net=$('pNet'),qr=$('pQr')
 const name=n=>['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'][n%12]+(Math.floor(n/12)-1)
 const send=m=>{if(online)api.send(m)}
 function message(text,ok=true){
  badge.textContent='♫  '+text;badge.hidden=false
  clearTimeout(flash);flash=setTimeout(()=>badge.hidden=true,2200)
  send({type:'feedback',text,ok})
 }
 function clear(){
  document.querySelectorAll('.mobileHit').forEach(b=>b.classList.remove('mobileHit'))
  pressed.clear();pedal=false;part.clear();index=0;demos.clear()
 }
 function disconnect(){
  online=false;delete document.documentElement.dataset.pianoOnline;window.pianoConnected=false;clearInterval(poll);clear();badge.hidden=true;last='';raw='';manual=false
 }
 let persistent=false,saved=false,enrollment=null,step=0,alternate=false
 function showStep(){
  const r=enrollment
  if(!r)return
  $('pSteps').hidden=$('pChoice').hidden=false
  $('pStepTitle').textContent=['1 / 3　核对电脑证书','2 / 3　添加到主屏幕','3 / 3　记住这台电脑'][step]
  $('pTip').textContent=[
   '仅在可信网络操作。iPad 用 Safari 扫码下载证书。设置 → 已下载描述文件 → 更多详细信息，核对下方名称和 SHA-256 指纹，完全一致才安装。随后在「通用 → 关于本机 → 证书信任设置」信任该项。已有同名有效证书可直接下一步。不想安装证书可用临时扫码。',
   '用 Safari 扫码。看到「离线钢琴已就绪」后点分享 → 添加到主屏幕 → 作为网页 App 打开。安卓可用安装应用。若出现证书警告请返回核对，勿忽略。打不开 .local 地址可换 IP，地址变化后需重装入口。',
   '从主屏幕打开声芽钢琴，输入下方六位码。以后启动桌面声芽会自动在所选网络接口开启连接。新配对替换旧设备。电脑离线也可弹琴。'
  ][step]
  $('pKey').textContent=step===0?r.title+' · 有效至 '+r.expires+'\n'+r.fingerprint:''
  $('pAddress').textContent=step===1?(alternate?r.alternate:r.url):''
  $('pCode').textContent=step===2?r.pin:''
  qr.hidden=step===2;qr.src=step===0?r.certQR:alternate?r.altQR:r.appQR
  $('pBack').hidden=!step;$('pAlt').hidden=step!==1||!r.alternate
  $('pAlt').textContent=alternate?'恢复自动发现':'改用 IP 地址'
  $('pNext').textContent=step<2?'下一步':'刷新配对码'
  info.textContent='配对 · '+new Date(r.until).toLocaleTimeString()+' 前有效，请勿分享'
  dialog.scrollTop=0
 }
 function status(){
  $('pSteps').hidden=$('pChoice').hidden=true
  $('pForget').hidden=!saved
  $('pInstall').disabled=$('pOne').disabled=online
  $('pInstall').textContent=saved?'管理配对码':'安装演奏台'
  $('pInstall').disabled=false
  $('pOne').hidden=!persistent
  if(persistent){
   net.disabled=online;qr.hidden=$('pGuide').hidden=true;$('pStop').hidden=false
   info.textContent=online?'演奏台已连接。点「返回课堂」即可跟练。':saved?'已记住设备，等待主屏幕上的声芽钢琴连接。点「停止连接」可暂停自动连接。':'准备安装演奏台…'
   if(enrollment)showStep()
   return
  }
  qr.hidden=!active||online;net.disabled=online
  $('pGuide').hidden=online;$('pStop').hidden=!active
  info.textContent=online?'已连接。翻页和切换 A/B 会同步琴键。跟着示范弹，电脑会核对音高顺序，和弦请同时按。练习页隐藏提示。':'等待扫码 · 最多一台设备，空闲五分钟后二维码失效。'
 }
 async function start(ip){
  const id=++job
  enrollment=null;persistent=false
  disconnect();active=false;qr.hidden=true;info.textContent='正在准备配对…'
  const r=await api.request(ip).catch(()=>null)
  if(id!==job)return
  if(!r?.image){info.textContent='无法在此网络开启钢琴。请检查本机网络，关闭后重试。';return}
  qr.src=r.image;active=true;status()
 }
 async function open(){
  if(!dialog.open)dialog.showModal()
  if(active){if(enrollment?.until<Date.now())return enroll();return status()}
  const id=++job
  $('pStop').hidden=true
  const r=await api.request().catch(()=>null)
  if(id!==job)return
  saved=!!r?.paired
  net.replaceChildren()
  for(const {ip,name} of r?.list||[])net.add(new Option(name+' · '+ip,ip))
  net.hidden=net.length<2
  if(!net.length){info.textContent='没有找到局域网地址。请将电脑和移动设备连到同一个家庭网络，再重新打开。';return}
  if(r.secure){active=persistent=true;net.value=r.ip;return status()}
  if(saved){
   persistent=true;active=false;status();$('pStop').hidden=true;info.textContent='已暂停。点「恢复自动连接」使用已配对的演奏台。';$('pInstall').textContent='恢复自动连接';return
  }
  start(net.value)
 }
 async function enroll(){
  if(online&&!persistent&&!confirm('切换到主屏幕安装会断开本次临时扫码。继续吗？'))return
  const id=++job,wasOnline=online&&persistent
  if(!wasOnline)disconnect()
  qr.hidden=true;info.textContent='正在准备本机证书…'
  $('pInstall').disabled=true
  const r=await api.request({mode:'app',ip:net.value}).catch(()=>null)
  if(id!==job)return
  $('pInstall').disabled=false
  if(!r?.appQR){active=false;info.textContent=r?.busy?'端口被占用，请关闭其他声芽副本后重试。':'无法准备证书或网络，请关闭后重试。';return}
  enrollment=r;step=0;alternate=false;saved=r.paired;active=persistent=true
  if(r.paired&&!wasOnline&&$('pInstall').textContent==='恢复自动连接')enrollment=null
  status()
 }
 $('pInstall').onclick=enroll
 $('pNext').onclick=()=>{if(step===2)return enroll();step++;showStep()}
 $('pBack').onclick=()=>{step--;showStep()}
 $('pAlt').onclick=()=>{alternate=!alternate;showStep()}
 $('pOne').onclick=()=>start(net.value)
 $('pForget').onclick=async()=>{
  if(!confirm('解除已保存的钢琴配对并停止自动连接？如不再使用，请在平板设置中移除对应的声芽证书。'))return
  job++;await api.request('forget');saved=active=persistent=false;enrollment=null;disconnect();dialog.close()
 }
 badge.onclick=open;net.onchange=()=>persistent?enroll():start(net.value)
 $('pDone').onclick=()=>dialog.close()
 $('pStop').onclick=()=>{job++;api.request('stop');active=false;enrollment=null;disconnect();qr.removeAttribute('src');qr.hidden=true;dialog.close()}
 function snapshot(){
  const stage=$('lessonPage'),panel=stage?.querySelector('music-diagram')
  const lesson=stage&&!stage.hidden&&stage.getClientRects().length&&stage.courseRecord
  const p=lesson?stage.mobilePage:null
  const read=stage?.dataset.layout==='read'
  const hidden=!!lesson&&(!read||!p||p.kind==='recall'||!!stage.querySelector('.keyStudy.unmarked')||!!panel?.coverScore||/^#N(R10|B7|S11|T18|WA09)$/.test(location.hash))
  const alt=!!panel?.alt
  const notes=lesson&&panel?.pair?.[+alt]?.notes||[]
  const groups=new Map()
  for(const n of notes){
   if(!Number.isInteger(n.pitch)||n.pitch<21||n.pitch>108||n.track==='drum'||n.dur<=0)continue
   if(!groups.has(n.start))groups.set(n.start,new Set())
   groups.get(n.start).add(n.pitch)
  }
  const seq=[...groups].sort((a,b)=>a[0]-b[0]).map(x=>[...x[1]])
  const split=/^#N(I1|R21)$/.test(location.hash)
  const keys=hidden?[]:[...new Set(seq.flat())].sort((a,b)=>a-b)
  if(!hidden&&lesson&&location.hash==='#NB2'&&stage.querySelector('.keyStudy[data-topic=B2]'))keys.splice(0,keys.length,60,72)
  const state={title:lesson?.title||'自由演奏',page:!lesson?'打开电脑上的课程，琴键将随页同步':hidden?'独立练习 · 已隐藏提示':(p.index+' · '+p.page+' · '+(alt?'B':'A')),hidden,keys,focus:keys.length?Math.round((keys[0]+keys.at(-1))/2):60,left:split?keys.filter(k=>k<60):[],right:split?keys.filter(k=>k>=60):[]}
  // 只把公开讲解页的钢琴化谱例送到本机配对设备。测验、听写及遮罩页不含谱。
  if(!hidden&&lesson&&notes.length&&notes.length<=512){
   const opts=panel.pair[+alt].opts||{},sec=60/(Number(opts.bpm)||90)
   state.score=notes.filter(n=>n.track!=='drum'&&n.dur>0).map(n=>[n.pitch+Number(opts.transpose||0),+(n.start*sec).toFixed(4),+(n.dur*sec).toFixed(4),split?(n.pitch<60?'left':'right'):''])
  }
  const id=JSON.stringify([location.hash,stage?.dataset.pageId,stage?.dataset.layout,alt,state,seq])
  if(id===last)return
  last=id;clear();steps=seq
  raw=state
  send({type:'clear'});send({type:'state',state})
 }
 function play(m){
  const n=m.midi
  const keys=[...document.querySelectorAll('#lessonPage [data-pc-pitch="'+n+'"]')].filter(b=>b.getClientRects().length&&!b.closest('[hidden],.offPage'))
  for(const b of keys)b.classList.toggle('mobileHit',m.on)
  if(!m.on){pressed.delete(n);return}
  if(pressed.has(n))return
  pressed.add(n)
  const b=keys.find(b=>b.closest('#tools .exerciseKeys,.pianoLab'))
  const label=[...pressed].map(name).join(' + ')
  if(dialog.open)return message(label)
  if(raw.hidden&&$('lessonPage').dataset.layout==='practice'&&document.querySelector('#practiceGate button[aria-expanded=false]'))return message(label+' · 展开实作后可录入')
  if(!b&&raw.hidden&&document.querySelector('#tools .exerciseKeys [data-pc-pitch],#tools .pianoLab')?.getClientRects().length)return message(name(n)+' · 超出练习音区',false)
  if(b&&!dialog.open&&!b.disabled){b.mobilePlaying=true;try{b.click()}finally{delete b.mobilePlaying}}
  if(raw.hidden&&b){
   const lab=b.closest('.pianoLab')
   if(lab){
    const text=lab.querySelector('.pianoResult')?.textContent||''
    const failed=text.includes('请找')
    return message(label+(failed?' · 请再试一次':/合奏完成|顺序正确/.test(text)?' · 完成':' · 已记录'),!failed)
   }
   if(location.hash==='#NB2')return message(n%12===0?'找到了 C':'再看两个黑键的左侧',n%12===0)
   const result=$('tools').querySelector('.syTry[data-challenge]')?.mobileCheck?.()
   return message(result||label,!/差异|请选择/.test(result))
  }
  if(manual||!steps.length||raw.hidden&&($('lessonPage').dataset.layout!=='read'||$('lessonPage').dataset.stepKind!=='recall'))return message(label+(pedal?' · 延音':''))
  if(location.hash==='#NB2')return message(n%12===0?'找到了 C':'再看两个黑键的左侧',n%12===0)
  const step=steps[index]
  if(!step.includes(n)||part.has(n))return message(name(n)+' · 再听第 '+(index+1)+' 组',false)
  part.add(n)
  if(part.size<step.length)return message(label+' · 还差 '+(step.length-part.size)+' 个音')
  part.clear();index++
  if(index===steps.length){index=0;return message(label+' · 音高顺序正确')}
  message(label+' · '+index+' / '+steps.length)
 }
 window.pianoFrame=(session,events,t)=>{
  if(!online||manual||raw.hidden||!raw||!$('lessonPage')||$('lessonPage').dataset.layout!=='read'||$('lessonPage').hidden)return
  if($('lessonPage').dataset.stepKind==='recall'||document.querySelector('#lessonPage music-diagram')?.coverScore)return
  const old=demos.get(session)||new Map(),now=new Map()
  if(t!==null)for(const e of events){
   const pitch=e.pitch+Number(session.opts.transpose||0)
   if(e.track!=='drum'&&pitch>=21&&pitch<=108&&t>=e.start&&t<e.start+e.dur)now.set(pitch,e.start)
  }
  for(const [midi,start] of old)if(now.get(midi)!==start)send({type:'demo',midi,on:false})
  for(const [midi,start] of now)if(old.get(midi)!==start)send({type:'demo',midi,on:true})
  if(now.size)demos.set(session,now);else demos.delete(session)
 }
 api.listen(m=>{
  if(m.type==='open')return open()
  if(m.type==='restored'){active=persistent=saved=true;disconnect();net.replaceChildren(new Option(m.ip,m.ip));enrollment=null;status();return}
  if(m.type==='expired'){enrollment=null;$('pInstall').disabled=false;$('pSteps').hidden=$('pChoice').hidden=true;active=false;disconnect();qr.hidden=true;$('pStop').hidden=true;info.textContent='配对已失效或本机地址不可用。请连接家庭网络，关闭后重新打开。';return}
  if(m.type==='connected'){
   disconnect();online=m.value;if(online&&persistent){saved=true;enrollment=null}status()
   if(online){document.documentElement.dataset.pianoOnline='yes';window.pianoConnected=true;snapshot();poll=setInterval(snapshot,120);message('钢琴已连接')}
   else message('钢琴已断开')
   return
  }
  if(!online)return
  if(m.type==='hide'){manual=m.on;demos.clear();index=0;part.clear()}
  if(m.type==='clear')clear()
  if(m.type==='pedal'){pedal=m.on;message(pedal?'延音踏板已踩下':'延音踏板已松开')}
  if(m.type==='note'){snapshot();play(m)}
 })
 api.request('restore').then(r=>{
  if(!r?.secure||job)return
  active=persistent=saved=true
  net.replaceChildren(new Option(r.ip,r.ip));status()
  if(r.connected&&!online){online=true;window.pianoConnected=true;snapshot();poll=setInterval(snapshot,120)}
 }).catch(()=>{})
}
