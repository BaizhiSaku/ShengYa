import {chapters,lessons} from './课程.js'
const $=id=>document.getElementById(id)
const tasks=[
['同一短句，两种调性色彩','把 C 当作中心时，C 大调与 C 自然小调的第三、六、七级不同。同样从 C 出发，大调里是 E、A、B，小调是 E♭、A♭、B♭。只换一个音能改变颜色，却不一定让整首歌换调。','比较中间音降低半音前后的色彩。','给四音句写一份变体','在空白小节写 C、D、E、G，复制一节。显示黑键，把副本的 E 换成 E♭。保持时值，尝试让两段都以 C 收尾。','另选一首歌，哼出你觉得安稳的落点，别只靠“开心或伤感”判断调性。','能说出改动的音和保留的音','只弹 C、E 和 C、E♭ 两对，先听距离。','chord',20,3],
['让节奏照顾歌词','语言里有轻重和停顿，落在音乐里的位置会改变一句话的重点。弱起让字先于强拍出现，切分可以让声音从弱位置延续到强位置。','用长短两版理解同一句占满四拍的不同方式。','同一句歌词，两种重音','给短句选一句自己的四到六字歌词，先按自然语气念，再把一个重读字提前半拍。唱一唱，别挤掉下一个字。','在另一首歌里标一次歌词提前进入的位置，数出离下个强拍多远。','两版的下一小节都能按时进入','只写四个字，每字一拍。第二版只把最后一个字缩短。','time',11,2],
['让动机长成主歌和副歌','短小而能被认出的想法叫动机。模进把相似的节奏与音高轮廓放到新的高度。副歌不一定要更高，也可以更长、更疏。','先找前半句的方向，再听末音怎样改变。','用同一动机写十六小节','选一个能哼出来的三音开头。在八小节主歌中重复一次；再写八小节副歌，保留节奏，改变音区或末音。标出需要换气的位置。','找一首不同风格的歌，听副歌是否借用了主歌的一小段节奏。','关掉提示能指出动机在两段中出现在哪里','只写两个小节，复制第二次时换最后一个音。','roll',16,4],
['让低音带着和弦走','和弦转位可以让低音少跳一点。以 C 和 G 为例，原位低音从 C 到 G，换成 G/B 后，低音可从 C 向下走半音到 B。斜杠后写最低音。','听 C 和弦三个音，试着单独哼最低音。','做两版低音线','先回和弦转位课试听转位。在 Cubase 里写 C、G、Am、F，再将第二个和弦的 B 放到最低处。保留两版听区别。','换一首歌，只跟着贝斯哼，找出一次平滑走动和一次明显跳跃。','能说清根音与最低音的区别并保留两版','先只弹 C 和 B，不弹上面的和弦音。','chord',22,4],
['分轨后再修改','把演奏指令和音色分开，才能在不重写旋律时更换乐器。编组让多条相关轨道共享一个音量控制。先建立一听就能分辨的角色，再考虑复杂路由。','静音一层，试着继续哼那一层。','搭好主副歌工程','在创作室导出分轨 MIDI；到 Cubase 分配音色，依次命名主旋律、和弦、低音和鼓。保存工程和不含主唱的伴奏 WAV。','另选一首伴奏，记录四种角色里哪种最早出现。','能独奏每轨，关掉主旋律后仍可跟唱','先只用钢琴和贝斯，听两轨同时与各自独奏。','layers',29,6],
['字音、连唱和气口','音符的开始和人听清元音的时刻可能不同，辅音也需要时间。先把音符位置、语言和歌词核对清楚，一次只处理一个发音。','注意短空白出现在哪里，下一句是否依然准时。','做一段可听清歌词的主副歌','导出单旋律。给可用的虚拟歌手填入一小段歌词。用同一声音渲染一份连唱版与一份留气口版，回到伴奏里交替听。','再听一首同一歌手的作品，找一个长音和一个短停顿，描述字音落在哪一拍。','能指出至少一个清晰度改善的位置和原因','先用统一元音唱通两小节，之后只填一句歌词。','breath',35,7],
['决定谁在说话','相同音域里的密集伴奏容易盖住主唱。给主唱长音下面加活动，歌词密时减少起音，就能改变听众的注意对象。','比较低处静止与低处有旋律的不同。','在两段之间安排一次交接','主歌先只留下支撑节奏和和声的声部。副歌让一个新音色进入。把一小段乐器回应放在人声停顿处。','另一首歌的伴奏什么时候开始抢眼？说出它在主唱开口后有何变化。','能不看时间尺指出段落转换点','先只做静音实验。主歌拿掉一层，副歌再恢复。','texture',40,4],
['让别人听清主旋律','音量、声像和频率分配都会改变可辨度。比较版本时尽量保持相近的整体音量，避免只因为一个版本更响而选择它。','先体会音高相同时，仅改变响度的效果。','交付一段有主歌和副歌的作品','在 Cubase 先平衡主唱和节奏，再加其他声部。导出 WAV，换耳机与音箱各听一次。写下最不清楚的一个字或音。','把自己的段落和喜欢的作品交替听，指出下一版只改的一件事。','在小音量下听清主唱，首尾完整','只对比主唱和一件伴奏，先调推子，再决定是否需要均衡器。','volume',43,8],
['为最高音留出空间','最高音很容易吸引注意。如果主歌已经挤满高音，副歌就很难靠抬高音区取得对比。移调会影响全部伴奏和歌手的舒适音域。','听高低相差八度的声音，考虑哪一段更适合留在低处。','画一张全曲音域草图','把上轮旋律存为副本。在主歌、副歌和最后一次副歌标出最高、最低音。选择一次高点，试整体移调和只改局部两种办法。','听另一首歌，记下最高音第一次出现的大致时间。','每个高点都能说明作用，歌手能唱清','只比较副歌头两小节的两个调高。','pitch',37,1],
['过渡处的呼吸','鼓花是连接段落的小句。最后半拍空出来和最后半拍塞满会把听众带向不同的期待。变化要先服从下一段第一拍。','先听重音分组，再用脚保持稳定。','写两个不同的过渡','主歌进副歌前先做半拍空白；另一版在同一位置加入两个短鼓声。保持下一拍不动，比较哪一版更自然。细分可在 Cubase 完成。','找一个自然的段落过渡，模仿它的密度变化，换成自己的节奏。','不用看屏幕也能跟准进入点','先用拍手替代鼓花，最后一拍停一下。','meter',41,2],
['写一条会让路的副旋律','副旋律要有自己的走向，还要给主唱留位置。可以在主唱停顿时模仿前一个短动机，或在主唱延长时反向移动。','第二条声音进入时，第一条还在做什么？','让两个声音接话','在 Cubase 新建一条乐器轨。挑两个人声留白处，各写一个短回应，再把其中一句删掉比较。','选另一首歌，听一遍主唱，再全程只跟一件回应乐器。','两个声部可以分开哼，合起来不遮掉歌词','回应只用两个音，限制在主唱停顿里。','texture',17,4],
['为一个落点增加期待','在 C 大调里，D 大三和弦包含 F♯。它可以向 G 解决，暂时让 G 成为局部的中心音。这是副属和弦的一种用法，不一定代表整段换调。','先听中间音升降造成的颜色变化。然后在真实工程中试 F 与 F♯。','为副歌前写一次和声变化','在 Cubase 试 Dm 到 G 再回 C，另存一版把 Dm 的 F 升成 F♯。旋律不变，听是否和主唱冲突。','换一首歌找一处让你觉得趋于收束的和声，不确定和弦名时先记录听感。','能指出被改的音及它接下来走向哪里','只在键盘弹 F♯ 到 G，再补上和弦的其他音。','chord',23,4],
['用自动化记录声音变化','自动化把某个参数随时间的变化写下来。推子适合整轨平衡，自动化能让一句结尾在需要时单独浮出来。','同一声改变轻重，听距离感是否改变。','建立可修改的全曲工程','在 Cubase 按段落做标记，给一条伴奏轨画一段人声进入时轻微降低的音量变化。对照关闭自动化的副本，保留可独奏的轨道。','听另一首歌里最轻的一句，判断伴奏是否跟着让开。','能找到所有段落并复现自动化前后的区别','只做两小节、两个音量位置。','volume',28,8],
['让两次副歌有不同的表情','同一段歌词的重音、连断和长音尾部可以不同。颤音是音高的小幅周期性变化。不同歌手和引擎可编辑的参数不同，先用时值和停顿表达。','听完句尾再决定要不要延长。','精修全曲人声','同一句副歌复制两版。第二遍先只改变一个字的长度，再视歌手支持情况调整长音尾部。导出从同一起点开始的独立人声，放回编曲工程。','对比另一位创作者使用的同一声库，记录一种你能重现的处理。','能指出改动的具体字和时刻，伴奏里仍然听得清','先拿掉所有额外表现，只核对音高和歌词。','breath',36,7],
['前奏和尾奏为什么存在','前奏可以预告一个动机，间奏可以给人声留出休息，尾奏可以回收开头材料。段落的长度取决于主题旋律到哪里结束。','静音一层，体会一段音乐如何收束。','把两个段落扩成整首','用副歌的一小片做前奏。在两次人声段落之间留一段器乐回应，给末尾安排明确的最后一声。试听一版去掉四小节的剪辑。','给一首陌生歌画段落时间线，再给自己的作品画一张。','能解释每一段的作用，删除多余的重复','先做前奏、主歌、副歌、结尾四段。','layers',42,6],
['听完以后再作决定','成品是固定的声音，工程则保留创作选择。导出范围、实际使用的声部和版本信息都需要复核。最后一次听应离开编辑器，像普通听众那样听完整首。','比较声音按住与结束的差别，留意文件结尾。','完成一首可回头修改的歌','保存工程、主唱 MIDI、伴奏、人声和混合 WAV。隔天关掉画面从头听到尾，记录三个时间点。按优先级只改一个问题，再重新导出。','用音乐文化里的七个问题给自己的歌做档案。下一首换一个风格或限制条件。','成品可以独立播放，工程能重新打开，能说明三次选择','先导出最满意的 30 秒，检查尾音与歌词。','time',48,8]]

const get=async name=>await(await fetch('/api/'+name)).json()
const [db,book,prep]=await Promise.all(['path','book','intro'].map(get))
db.units??={}
let tail=Promise.resolve(),num=0,unit,round
function save(){
 const body=JSON.stringify(db);$('saved').textContent='保存中'
 tail=tail.then(async()=>{let r=await fetch('/api/path',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:body.length<15000});if(!r.ok)throw Error();$('saved').textContent='已保存到本机'}).catch(()=>$('saved').textContent='保存失败，请保留此页')
}
const done=n=>db.units[n]?.checks?.every(Boolean)&&db.units[n]?.checks?.length===3
const hash=n=>'#'+(n<8?2:3)+'-'+(n%8+1)
function remind(){
 const first=unit.first
 if(!first){$('when').textContent='先保存一个版本。记录由你核对，软件不会读取外部工程。';return}
 const days=Math.floor((Date.now()-first)/86400000)
 const prompts=[[1,'隔天复听，关掉画面写下最想改的一处。'],[3,'换一首歌，找出今天学的特征。'],[7,'重开上周的版本，只改一个地方，保留修改前后两版。'],[21,'三周回顾。给作品做一次分类，选一个薄弱点补练。']]
 const now=prompts.filter(x=>x[0]<=days).at(-1)||prompts[0]
 $('when').textContent=(days?'第 '+(days+1)+' 天 · ':'明天再听 · ')+now[1]
}
function render(){
 document.dispatchEvent(new Event('musicstop'));scrollTo(0,0)
 const [phase,part]=location.hash.slice(1).split('-').map(Number)
 round=[1,2,3,4].includes(phase)?phase:db.round||1
 num=(round-2)*8+([1,2,3,4,5,6,7,8].includes(part)?part-1:db.previous?.[round]||0)
 $('base').hidden=round!==1;$('projects').hidden=round===1||round===4;$('finish').hidden=round!==4
 document.querySelectorAll('.phases a').forEach((a,i)=>a.classList.toggle('active',i+2===round))
 if(round===1){location.replace('学程.html');return}
 const entries=book.entries||{},completed=Object.values(entries).filter(x=>x.task).length
 if(round===1){
 const next=lessons.find(l=>!entries[l.id]?.task)
 const notReady=Array.from({length:7},(_,i)=>i).find(i=>!prep.done?.includes(i))
 $('basetitle').textContent=notReady!=null?'准备课 · 第 '+(notReady+1)+' 步':next?'第 '+next.id+' 课 · '+next.title:'开始第二轮创作'
 $('basewhy').textContent=notReady!=null?'先熟悉琴键与四拍，每一步都可以试错。':next?textbook[next.id-1][0]:'基础任务已经自查。带上你最满意的旋律，开始 16 小节练习。'
 $('baseGo').href=notReady!=null?'从零开始.html?p='+notReady:next?'练习册.html#'+next.id:'#2-1'
 $('baseChapters').innerHTML=chapters.map((c,j)=>'<a href="练习册.html#'+(j*6+1)+'"><b>0'+(j+1)+'　'+c+'</b><small>第 '+(j*6+1)+' 至 '+(j*6+6)+' 课 · 已实作 '+lessons.slice(j*6,j*6+6).filter(l=>entries[l.id]?.task).length+' / 6</small></a>').join('')
 return
 }
 if(round===4){
 $('finalstat').textContent='旧版练习自查 '+completed+' 项，作品研习 '+tasks.filter((_,i)=>done(i)).length+' / 16。未完成的任务可随时补做。'
 $('portfolio').replaceChildren(...tasks.map((t,i)=>{const p=document.createElement('p'),a=document.createElement('a');a.href=hash(i);a.textContent=(done(i)?'✓ ':'○ ')+t[0]+' ↗';p.append(a,document.createTextNode('　'+(db.units[i]?.draft||'未记录作品')+'\n'+(db.units[i]?.journal||'')));return p}))
 return
 }
 const offset=(round-2)*8
 db.previous??={};db.previous[round]=num%8;db.round=round
 unit=db.units[num]??={checks:[false,false,false]}
 const t=tasks[num]
 $('units').innerHTML=chapters.map((n,j)=>'<a class="btn '+(j===num%8?'active':'')+'" href="'+hash(j+offset)+'">'+(done(j+offset)?'✓ ':j+1+' ')+n+'</a>').join('')
 $('k').textContent='项目 '+(round-1)+'　/　第 '+(num%8+1)+' 项'
 $('status').textContent='项目自评 '+tasks.slice(offset,offset+8).filter((_,j)=>done(offset+j)).length+' / 8 · 进度可随时修改'
 ;['title','theory','listen','task','do','transfer'].forEach((id,j)=>$(id).textContent=t[j])
 $('fallback').textContent=t[7];document.querySelector('details').open=false
 document.querySelector('music-diagram').set(t[8])
 $('review').href='练习册.html#'+t[9];$('review').textContent='回看对应课程'
 $('story').href='文化.html#'+t[10]
 $('related').href=[4,5,12,13,15].includes(num)?'软件跟练.html#'+(num===5||num===13?35:num===15?30:29)+'-1':num===1||num===9?'复刻台.html#1':'三首歌.html'
 $('related').textContent=$('related').href.includes(encodeURIComponent('软件跟练'))?'软件跟练':'听一首参考曲'
 for(const key of ['draft','journal']){$(key).value=unit[key]||'';$(key).oninput=()=>{unit[key]=$(key).value;save()}}
 $('criteria').replaceChildren(...['我已保存一个能重听的版本',t[6],'隔天重听过，能说清下一版要保留或修改什么'].map((line,j)=>{
 const label=document.createElement('label'),box=document.createElement('input');box.type='checkbox';box.checked=unit.checks[j]
 box.onchange=()=>{unit.checks[j]=box.checked;if(j===0&&box.checked)unit.first??=Date.now();remind();save();$('status').textContent='本轮自评 '+tasks.slice(offset,offset+8).filter((_,k)=>done(offset+k)).length+' / 8';$('units').children[num%8].textContent=(done(num)?'✓ ':num%8+1+' ')+chapters[num%8]}
 label.append(box,document.createTextNode(' '+line));return label}))
 $('prev').hidden=num===0
 $('prev').href=num===0?'学程.html':hash(num-1);$('prev').textContent=num===0?'← 基础课':'← 上一项'
 $('next').href=num===15?'#4':hash(num+1);$('next').textContent=num===15?'查看作品记录 →':num===7?'开始第二个项目 →':'下一项 →'
 $('goTitle').textContent=tasks[num+1]?.[0]||'整理所有版本';$('transition').textContent=tasks[num+1]?.[3]||'比较最初的四个音和完成的作品。'
 remind();save()
}
window.onhashchange=render;render()

