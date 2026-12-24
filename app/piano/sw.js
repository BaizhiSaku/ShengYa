// 更新在所有演奏窗口退出后接管，避免演奏中替换资源。
const version='public-123-assets-1'
const shell=['/','/grand.js','/concert.mp3','/soft.mp3','/piano.js','/rhythm.js','/waterfall.js','/solo.js','/Midi.js','/midi-worker.js','/piano.css','/app.js','/link.js','/install.css','/app.webmanifest','/180.png','/192.png','/512.png']
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(shell))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('sy-')&&k!==version)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(url.origin!==location.origin||e.request.method!=='GET'||!shell.includes(url.pathname))return
 e.respondWith(caches.open(version).then(async c=>await c.match(url.pathname)||fetch(e.request)))
})
