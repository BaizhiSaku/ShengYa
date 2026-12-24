// 三个阶段的节奏图形与教学区复用音符、波形和播放线。
const series=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const wrap=(s,v)=>'<svg viewBox="0 0 '+v+'" fill="none" aria-hidden="true">'+s+'</svg>'
export function emblem(p){
 const ink='#423b43',gold='#f3bc67',white='#f7e7c5',coral='#da8661'
 const art=[
  '<path d="M35 68Q32 61 23 57C11 52 7 46 10 38Q6 26 19 24Q21 13 34 15Q44 4 54 14Q68 10 72 24Q86 29 81 42Q84 51 65 57L54 68Z" fill="'+white+'"/><path d="M10 38Q21 35 40 62Q26 28 19 24M34 15Q39 22 44 62Q50 20 54 14M72 24Q59 35 48 62Q67 39 81 42M35 68L28 74Q45 78 62 73L54 68" fill="'+coral+'" stroke="#ad6648"/><path d="M30 51Q42 43 56 50M32 58Q45 50 55 57M34 65Q45 60 55 65" opacity=".5" fill="none" stroke="#a75841"/>',
  '<path d="M10 56L83 49 70 66 27 70Z" fill="'+coral+'"/><path d="M46 10V55M43 15Q30 32 12 50L43 48Z" fill="'+white+'"/><path d="M50 22L73 45 50 47Z" fill="'+gold+'"/><path d="M46 9l20 3-20 6Z" fill="'+coral+'"/><path d="M16 60L77 55" stroke="'+white+'"/><path d="M6 69q8-5 17 0t17 0t17 0t17 0t13 0M21 76q8-5 17 0t17 0t17 0" stroke="#6caaa7" fill="none" stroke-width="4"/>',
  '<path d="M31 29Q16-1 45 5Q72 4 60 28" fill="none"/><rect x="23" y="26" width="44" height="42" rx="18" fill="'+gold+'"/><path d="M45 57Q31 58 44 34Q45 45 50 42Q58 57 45 57" fill="#fff5bb" stroke="#d98935"/><path d="M18 29L36 17V12H54V17L72 29ZM24 65H66L70 74H20ZM29 30L33 65M61 30L57 65M25 48H65" fill="#669599"/><path d="M9 39l7 4M11 59l5-4M78 34l-5 6M81 54l-6-2" stroke="'+gold+'" stroke-width="3"/>'
 ]
 return wrap('<g stroke="'+ink+'" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">'+art[p]+'</g>','90 86')
}
export function staffArt(){
 const waves=series(9,i=>'<path d="M-20 '+(88+i*10)+' C145 '+(180+i*8)+' 182 '+(-42+i*11)+' 355 '+(48+i*10)+' S540 '+(120+i*10)+' 702 '+(24+i*9)+'" stroke="#bff6dc" opacity="'+(.14+i*.024)+'" stroke-width="1.3"/>')
 const notes=[[90,102,48],[150,80,39],[201,61,62],[266,71,49],[324,92,72],[402,110,40],[461,118,76],[548,91,42],[602,73,68]]
 const marks=notes.map(([x,y,w],i)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="12" rx="6" fill="'+(i===4?'#ffd489':i>4?'#c5c1ff':'#96efcb')+'" opacity="'+(i===0?.45:.95)+'"/>').join('')
 return wrap(waves+marks+'<path stroke="#ffe0a6" stroke-width="2" d="M344 27v141"/><path fill="#ffe0a6" d="M344 30q-18 0-18-16 16 1 18 16m0-5Q345 7 365 6q-2 19-21 19"/>','680 186')
}
