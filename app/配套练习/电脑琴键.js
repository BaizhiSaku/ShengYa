// 沿用声芽 A=C4 的键位。低音用下排，右手高音延伸到标点键。
const keys=['Z','2','X','3','C','V','5','B','6','N','7','M',
 'A','W','S','E','D','F','T','G','Y','H','U','J','K','O','L','P',';',"'",
 '[',',',']','.','\\','/','=']
const codes={Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Comma:',',Period:'.',Slash:'/',Backslash:'\\',Equal:'='}
const seen=new WeakSet(),preferred=new WeakMap(),timers=new WeakMap()
function visible(el){
 if(!el?.isConnected||!el.getClientRects().length||el.closest('details:not([open]),[hidden],.offPage,[inert],[aria-hidden="true"]'))return false
 const w=el.ownerDocument.defaultView,r=el.getBoundingClientRect()
 return r.width>0&&r.height>0&&r.bottom>0&&r.top<w.innerHeight&&r.right>0&&r.left<w.innerWidth&&w.getComputedStyle(el).visibility==='visible'
}
function flash(button){
 if(!button)return
 button.classList.add('pcHit')
 clearTimeout(timers.get(button))
 timers.set(button,setTimeout(()=>button.classList.remove('pcHit'),320))
}
function keyboardEvent(e){
 if(e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return
 const path=e.composedPath()
 if(path.some(n=>n.isContentEditable||n.matches?.('textarea,input:not([type=checkbox],[type=radio],[type=button]),select,[role=textbox],[role=searchbox],[role=combobox],[contenteditable]:not([contenteditable=false])')))return
 const doc=e.currentTarget.document
 const inside=doc.querySelector('#sy-toolbox')?.shadowRoot
 if(inside?.querySelector('dialog[open]')||doc.querySelector('dialog[open],#appMenu:popover-open,#pageIndex:popover-open,.unitRail:not([hidden]),.navMenu[open]'))return
 const key=codes[e.code]||(/^(Key[A-Z]|Digit[0-9])$/.test(e.code)?e.code.at(-1):e.key?.toUpperCase())
 if(!keys.includes(key))return
 const layer=doc.querySelector('#syReading:popover-open')||(inside?.querySelector('#float.open')?inside:doc)
 const groups=[...layer.querySelectorAll('[data-pc-piano]')].filter(visible)
 const group=groups.find(g=>path.includes(g))||groups.find(g=>g===preferred.get(doc))||groups.find(g=>g.localName!=='svg')||groups[0]
 if(!group){
  if(layer===doc)for(const f of doc.querySelectorAll('iframe')){
   if(!visible(f)||!f.contentDocument?.querySelector('[data-pc-piano]'))continue
   const forwarded=new f.contentWindow.KeyboardEvent('keydown',{code:e.code,key:e.key,bubbles:true,cancelable:true})
   if(!f.contentDocument.body.dispatchEvent(forwarded)){e.preventDefault();break}
  }
  return
 }
 group.revealPianoKey?.(key)
 const b=[...group.querySelectorAll('button[data-pc],rect[data-pc]')].find(n=>n.dataset.pc===key&&n.getClientRects().length&&!n.disabled)
 if(!b)return
 e.preventDefault()
 e.stopPropagation()
 const scroller=b.closest('.keyPractice,#board')
 if(scroller){
  const keyBox=b.getBoundingClientRect(),bounds=scroller.getBoundingClientRect()
  if(keyBox.left<bounds.left)scroller.scrollLeft+=keyBox.left-bounds.left-6
  if(keyBox.right>bounds.right)scroller.scrollLeft+=keyBox.right-bounds.right+6
  if(keyBox.top<bounds.top)scroller.scrollTop+=keyBox.top-bounds.top-4
  if(keyBox.bottom>bounds.bottom)scroller.scrollTop+=keyBox.bottom-bounds.bottom+4
 }
 if(b.localName==='rect')b.dispatchEvent(new MouseEvent('click',{bubbles:true}))
 else b.click()
 if(!b.isConnected)flash([...group.querySelectorAll('[data-pc]')].find(n=>n.dataset.pc===key))
}
export function pianoWindow(w){
 if(seen.has(w))return
 seen.add(w)
 w.addEventListener('keydown',keyboardEvent,true)
}
export function pianoKey(b,pitch,base=60){
 const label=keys[pitch-base+12]
 if(!label)return b
 b.dataset.pc=label
 b.dataset.pcPitch=pitch
 b.title='电脑键盘 '+label+(b.title?' · '+b.title:'')
 b.setAttribute('aria-keyshortcuts',label)
 return b
}
export function pianoGroup(group){
 if(group.hasAttribute('data-pc-piano'))return
 group.dataset.pcPiano=''
 const select=()=>preferred.set(group.ownerDocument,group)
 group.addEventListener('focusin',select)
 group.addEventListener('pointerdown',select)
 group.addEventListener('click',e=>{const b=e.target.closest('button[data-pc]');if(b){select();flash(b)}},true)
}
pianoWindow(window)
const style=document.createElement('style')
style.textContent=`
svg[data-pc-piano] rect[data-pc]{cursor:pointer}svg[data-pc-piano] text{pointer-events:none}svg[data-pc-piano] rect.pcHit{fill:#ffbd55!important}
[data-pc-piano] button[data-pc]::after{content:attr(data-pc);display:inline-block;font:600 11px/1.3 "Segoe UI",sans-serif;opacity:.78;pointer-events:none;margin-left:4px}
:is(.ivories,.it-piano,#keys.keys) button[data-pc]::after{position:absolute;left:var(--pc-center,50%);top:9px;transform:translateX(-50%);margin:0;font-size:clamp(10px,1.05vw,14px);line-height:1}
.ivories button[data-pc]::after{font-size:clamp(10px,calc(23cqw / var(--count)),14px);font-weight:700;opacity:.94}
html[data-page=从零开始] #keys.keys button.black:not(.lit,.pcHit){background:#1b2938!important;color:white!important}
html[data-page=从零开始] #keys.keys button:not(.black,.lit,.pcHit){background:#fffcf4!important;color:#263444!important}
[data-pc-piano] button[data-pc].pcHit{outline:3px solid #d48525!important;outline-offset:-3px!important;background:linear-gradient(#efa740,#ffdf95)!important;color:#38230b!important;box-shadow:inset 0 3px 6px #58290933!important}
#roll button.key[data-pc]::after{font-size:10px;margin-left:3px}
`
document.head.append(style)




