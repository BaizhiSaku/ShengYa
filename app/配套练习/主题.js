// 夜间模式与页面标记。须在样式表之前同步执行，避免先闪一下浅色。
// 开关和存储键沿用悬浮工具「设置」里的 sy6.theme，这里只负责提前套用，不另设开关。
;(()=>{
 const root=document.documentElement,key='sy6.theme',query=new URLSearchParams(location.search)
 root.dataset.page=decodeURIComponent(location.pathname.split('/').pop()).replace(/\.html$/,'')||'学程'
 if(query.get('inline')==='1')root.dataset.inline=location.hash.slice(1)
 const apply=()=>{let v;try{v=localStorage.getItem(key)}catch{}root.dataset.theme=v==='dark'?'dark':'light'}
 apply()
 // 其他标签页和课内嵌入的创作室、操作卡一起切换。
 addEventListener('storage',e=>{if(e.key===key)apply()})
})()
