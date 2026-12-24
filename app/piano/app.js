(()=>{
 if(location.protocol!=='https:')return
 document.body.classList.add('appMode')
 const $=id=>document.getElementById(id)
 const box=document.createElement('dialog')
 box.id='install'
 box.innerHTML=`<h2>声芽钢琴</h2>
 <p id="offlineState">正在准备离线琴键…</p>
 <p id="installHow">iPad 请用 Safari 打开，轻点「分享 → 添加到主屏幕」，开启「作为网页 App 打开」。安卓使用浏览器菜单中的「安装应用」。添加后从主屏幕图标打开并输入电脑显示的配对码。</p>
 <p id="pairHow">在电脑的声芽菜单里打开「连接手机 / iPad」，选择「安装演奏台」。输入配对码后，这台设备会记住电脑。</p>
 <form><input id="pairCode" aria-label="六位配对码" type="text" inputmode="numeric" autocomplete="off" maxlength="6" pattern="[0-9]{6}" required placeholder="配对码"><button id="submitCode">连接</button></form>
 <p style="font-size:12px">钢琴采样 · Salamander Grand Piano v3<br>Alexander Holm · CC BY 3.0<br>声芽选取两层力度，裁剪、调音并压缩。</p>
 <p id="appNote" role="status"></p><button id="backKeys">先弹琴</button>`
 document.body.append(box)
 const standalone=()=>navigator.standalone||matchMedia('(display-mode: standalone)').matches
 const brand=document.querySelector('.brand')
 brand.tabIndex=0;brand.role='button';brand.setAttribute('aria-label','安装与配对')
 function open(){
  $('installHow').hidden=!!standalone()
  const locked=!standalone()&&!window.pianoLink.saved()
  box.querySelector('form').hidden=locked
  $('pairHow').hidden=locked
  $('backKeys').textContent=locked?'先试弹':'返回琴键'
  if(!box.open){$('backKeys').autofocus=true;box.showModal()}
 }
 brand.onclick=$('status').onclick=open
 brand.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();open()}}
 $('backKeys').onclick=()=>box.close()
 box.querySelector('form').onsubmit=e=>{
  e.preventDefault();$('appNote').textContent='正在连接…'
  window.pianoLink.pair($('pairCode').value);$('pairCode').value=''
 }
 window.pianoApp=(msg,ok)=>{
  $('appNote').textContent=msg
  if(ok)box.close()
  else if(standalone()&&msg.includes('失效'))open()
 }
 if(!window.pianoLink.saved()||!standalone())open()
 if(!navigator.serviceWorker){$('offlineState').textContent='当前浏览器无法离线保存，请检查证书信任设置。';return}
 navigator.serviceWorker.ready.then(reg=>{
  $('offlineState').textContent='离线钢琴已就绪 · 以后点左上角声芽可重新配对'
  const update=()=>{if(reg.waiting)$('offlineState').textContent='新版本已下载，关闭所有演奏台窗口再打开即可更新。'}
  update();reg.onupdatefound=()=>reg.installing?.addEventListener('statechange',update)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)reg.update().catch(()=>{})})
 })
 navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'}).catch(async()=>{
  if(!await navigator.serviceWorker.getRegistration().catch(()=>null))$('offlineState').textContent='未保存离线版本。请联网后再次打开，确认设备信任证书。'
 })
})()
