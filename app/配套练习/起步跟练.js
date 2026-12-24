// 起步课只让学生改变这次要听的那一个因素。与旧自由草稿分开保存。
const tasks={
 T2:['换一种声音','同样四个音，换成另一种声音来演奏。试着跟两版各哼一次。','用哪种声音演奏？','钢琴','人声元音','四个音的高低和长短都没动。换了演奏的声音，你依然能哼出同一句旋律。'],
 T3:['跟着重音走','听哪几声比较响。每次听到较响的一声，就轻轻点一下手指。','隔几下点一次？','两下一组','三下一组','能跟着数重音，就能比较哪一版更适合左右脚交替。实际用途还要看场合。'],
 T4:['给旋律加一层声音','先记住开头那条旋律，再听下面有没有另一条旋律加入。','要保留几条旋律？','只留一条','加入第二条','两条声音可以由同一个人用双手弹出来。只凭声音的层数不能数出演奏者。'],
 T5:['移动第二声','跟着数一、二、三、四。只听第二声是准时响起，还是晚了一点。','第二声什么时候响？','数到二就响','数到二后再等半拍','声音的高低和顺序没变，变的是第二声进入的时间。'],
 T6:['数出听见的声音','每响一下就点一次手指。听完再选和示范次数相同的版本。','一共响几下？','四下','八下','响了几次可以重新数出来。听起来是否轻快，是你自己的感受。'],
 L1:['让最后一声回到开头','跟着第一声轻哼，记住它的高度。听最后一声有没有回来。','最后一声放在哪儿？','和第一声一样高','比第一声高','首尾一样高，就是回到了开头的音。'],
 L2:['按住还是再弹一次','边听边数两下。注意第二下有没有重新发声。','让这段声音持续两拍','按住不松','再弹一次','时值就是一个音持续多久。按住两拍只响一次，每拍重新按就响两次。'],
 L7:['把速度调回来','跟着示范拍手。再听自己的版本，选择更接近的速度。','每分钟拍几下？','60 下 · 每秒一下','120 下 · 每秒两下','每分钟拍数写作 BPM。数字翻倍，同一串音就只用一半的时间。'],
 L8:['找每组的第一拍','每次听到重音就从一开始数。听到下一个重音前，你数到了几？','让重音按哪种方式重复？','四拍一组','三拍一组','重音让你听出一组有几拍。试试闭眼跟着数两组。'],
 T7:['用不同方法弹满四拍','以四分音符为一拍。数完四拍，听清按键几次。','选一种弹法','一个音保持四拍','每拍重新弹一次','总时间一样。一个全音符和四个四分音符在这里都占四拍。'],
 L9:['把一拍分成两半','保持数拍速度不变。第二版每拍中间还多响了一下。','每一拍里弹几次？','一次','均匀弹两次','把一拍对半分，声音更密，拍速并没有加快。'],
 L10:['留出一拍空白','听第二拍时，第一个音还在持续吗？第三拍要准时接上。','第二拍怎么做？','继续按住','松手，空一拍','休止就是这一段时间不发声，心里仍要数拍。'],
 B1:['听第二声','先听第一声，再听第二声。是只变轻了，还是变高了？','选出相同的变化','变轻','变高','轻重和高低是两件事。试着用同一个高度轻哼，再哼响一点。'],
 B4:['跟着数四拍','用手指均匀点四下，听示范里的声音分别持续几下。','你要怎样弹？','每拍按一次','按住两拍再换','两种弹法都用四拍，按键次数不同。'],
 B6:['只换最后一个音','先记住第一声，再听最后一声停在哪里。','最后一声弹什么？','Re','Do','停在 Do 时，最后一个音和开头一样高。']
}
export function beginner(k){return !!tasks[k]||['B2','B3','B5','B7'].includes(k)}
export function starter(grid,item,state,pair,ui){
 const {make,row,section,button,info,play,stop,save,ev}=ui
 const k=item.key,l=section(grid),r=section(grid)
 const model=state.startLab??={round:0}
 const task=tasks[k]
 const target=task?(model.round%2?0:1):0
 const original=k==='B2'?{notes:[ev(60,0,1)],opts:{bpm:80,endBeat:1}}:pair[target]
 let choice=null,heard=false,heardMine=false
 make(l,'small','第一步　听示范')
 make(l,'h2',task?.[0]||item.title)
 make(l,'p',task?.[1]||({B2:'找到并排的两个黑键。试着按它们左边紧挨着的白键。',B3:'听三个音，按 Do、Re、Mi 的顺序把它们弹出来。',B5:'用下面三个音弹出 Do、Re、Mi、Do。',B7:'先听完整的一句，再凭记忆弹出这四个音。'})[k])
 const trace=make(l,'div')
 function track(s){
 trace.replaceChildren()
 ui.diagram(trace,s)
 }
 track(original)
 if(k==='T2')make(l,'p','从左往右看，每个方块是一声。换声音时，方块的位置和长短不变。','hint')
 const ctrl=row(l)
 const listen=button(ctrl,'▶ 听示范',()=>{
 track(original);message.textContent='先听完整的一遍。'
 play(original,true,()=>{heard=true;listen.textContent='▶ 再听示范';hint()})
 },'primary')
 button(ctrl,'停止',()=>{stop();hint()})
 make(r,'small','第二步　动手试')
 make(r,'h2',task?.[2]||'弹出示范')
 const choices=row(r),selected=make(r,'p','','hint'),attempt=[]
 const message=make(r,'div','','callout');message.setAttribute('role','status')
 const controls=row(r)
 const mine=()=>task?pair[choice]:{notes:attempt.map((n,i)=>ev(n,i,1,.65,'melody',{instrument:'piano'})),opts:{bpm:84,endBeat:attempt.length}}
 button(controls,'▶ 听我的版本',()=>preview())
 function hint(){
 message.textContent=!heard?'先点「听示范」，听完再试。':choice==null?(task?'点一个选项，就能听到你选的版本。':'请按琴键。'):!heardMine?'再听一遍自己的版本。':'听起来一样了吗？点「核对复刻」试试。'
 }
 function preview(){
 if(choice==null){hint();return}
 const clip=mine();heardMine=false;track(clip)
 message.textContent='正在播放你的版本。'
 play(clip,true,()=>{heardMine=true;hint()})
 }
 if(task){
 for(const i of [0,1])button(choices,task[3+i],()=>{
 choice=i
 for(const [j,b] of [...choices.children].entries())b.setAttribute('aria-pressed',String(i===j))
 selected.textContent='我的选择：'+task[i+3];preview()
 })
 selected.textContent='点击选项即可试听，随时可以换。'
 }else{
 const letters=['C','D','E','F','G','A','B'],names=['Do','Re','Mi','Fa','Sol','La','Si']
 const keys=[60,62,64,65,67,69,71]
 const count=k==='B2'?1:original.notes.length
 const text=n=>k==='B2'?letters[keys.indexOf(n)]:names[keys.indexOf(n)]
 function refresh(){selected.textContent=attempt.length?attempt.map(text).join('　'):'还没有按键';choice=attempt.length?0:null;heardMine=false;hint()}
 function press(n){
 if(attempt.length===count)attempt.length=0
 attempt.push(n);refresh()
 if(attempt.length===count)preview()
 else play({notes:[ev(n,0,.5)],opts:{bpm:90,endBeat:.5}},false)
 }
 if(k==='B2'){
 choices.className='rack'
 keys.forEach((n,i)=>{const b=button(choices,'',()=>press(n),'natural');b.style.left=i*100/7+'%';b.style.width=100/7+'%';b.setAttribute('aria-label','第 '+(i+1)+' 个白键')})
 for(const i of [1,2,4,5,6]){const b=button(choices,'',()=>{message.textContent='这是黑键。请找两个一组的黑键左边的白键。'},'sharp');b.style.left=(i-.3)*100/7+'%';b.style.width=60/7+'%';b.setAttribute('aria-label','黑键')}
 }else keys.slice(0,3).forEach(n=>button(choices,text(n),()=>press(n)))
 button(controls,'清空重弹',()=>{stop();attempt.length=0;refresh()})
 refresh()
 }
 const next=button(controls,'换一版再试',()=>{model.round++;save();stop();grid.replaceChildren();starter(grid,item,state,pair,ui)})
 next.hidden=true
 const check=button(controls,'核对复刻',()=>{
 if(!heard||choice==null){hint();return}
 const expected=k==='B2'?[60]:original.notes.map(n=>n.pitch)
 if(!task&&attempt.length<expected.length){message.textContent='还差 '+(expected.length-attempt.length)+' 个音。';return}
 if(!heardMine){hint();return}
 const ok=task?choice===target:attempt.join()===expected.join()
 if(!ok){
 if(task)message.textContent='再对照一次。'+task[1]
 else if(k==='B2')message.textContent='找到两个一组的黑键，按它们左边紧挨着的白键。'
 else message.textContent='第 '+(expected.findIndex((n,i)=>attempt[i]!==n)+1)+' 声不同。可以清空重弹。'
 return
 }
 state.copy=true;save();message.textContent='复刻成功。'+(task?task[5]:k==='B2'?'这个键叫 C。':'顺序对上了。试着不看提示再弹一遍。')
 next.hidden=!task
 },'primary')
 controls.prepend(check)
 if(k==='T2')info(l,'听的时候','钢琴和人声元音都能演奏这四个音。听音色，也就是声音本身的特点，不用猜音名。')
 if(k==='L2'||k==='T7')info(l,'时值','时值指一个音持续多久。手指按住一拍就松开，和按住两拍再松开，时值不同。')
 hint()
}
