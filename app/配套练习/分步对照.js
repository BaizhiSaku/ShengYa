import {assignTones} from './示范声部.js'
// 每行对应一门课的原理、案例、辨错。A/B 为原课音源，其余片段用课堂音色单独解码。
// 对照只在当前讲解页演奏，不改变题目或保存记录。
import {readSpec} from './实例谱库.js'
const plans={}
function assign(lines){
 for(const line of lines.trim().split('\n')){
  const [code,explain,example,mistake]=line.trim().split('|')
  if(!mistake||plans[code])throw Error('检查分步素材 '+code)
  plans[code]={explain,case:example,mistake}
 }
}
assign(`
B1|同高变轻@A/变轻又升高@B|只变轻重@3? 3!/只变高低@3 5|加重@3 3!/抬高@3 5
R1|同音短响@A/同音长响@B|短短两次@1:.5 0:.5 1:.5 0:.5/保持一声@1:2|响而短@1!:.5 0:1.5/轻而长@1?:2
T2|钢琴的第一声@1/人声元音@1~vocal|同音换音色@1 2 3~flute/换成拨弦@1 2 3~pluck|换音色@B/改第三声@1 2 5 1~vocal
B2|左边的 C@1/右边的 C@1^|相隔一组@1 1^/从高处找回@1^ 1|两个黑键中间的 D@2/左边的 C@1
B3|音名 C D E@1 2 3/唱名 Do Re Mi@1 2 3~vocal|正向唱@1 2 3~vocal/倒过来@3 2 1~vocal|正序唱@1 2 3~vocal/交换后两声@1 3 2~vocal
L1|只听首尾@1 0:2 1/补齐中间@A|从 Do 回 Do@1 5 1/换中间音@1 3 1|尾音相同@1 1/尾音较高@1 2
B4|四拍四声@A/四拍两声@B|左手数拍@1 1 1 1/右手唱两次@1:2 1:2~vocal|按一次占一拍@1 0:3/按一次占四拍@1:4
L2|保持两拍@A/第二拍重弹@B|一口气@3:2~vocal/再起一次@3 3~vocal|只听交界@3:.5 3:.5/不中断@3
B5|中间同高@2 2/第三格升高@2 3|按原图@A/抬高第三格@B|音长改变@2 2:2/音高改变@2 3
B6|共同前三声@1 2 3/两种结尾@1 2|收尾再接开头@1 2 3 1 1/换尾音再接@1 2 3 2 1|只动末音@B/整句改写@3 2 1 2
L3|C 到 G@1 2 3 4 5/G 后接 A@5 6 7 1^|白键上行@1 2 3 4 5 6 7 1^/倒序核对@1^ 7 6 5 4 3 2 1|G 后到 A@5 6/B 后回 C@7 1^
L4|隔着黑键@1 1# 2/没有黑键@3 4|B 到 C@7_ 1/C 到黑键@1 1#|相邻白键全音@1 2/相邻白键半音@3 4
R2|从 C 往右@A/从 D 往左@B|两端白键@1 2/加入黑键@1 1# 2|升 C@1#/降 D@2b
L5|C3 和 C4@1_ 1/C4 和 C5@1 1^|中央 C@1/三个音区@1_ 1 1^|一个八度@A/两个八度@B
R3|中央 C4@1/标准音 A4@6|C 的八度@1 1^/A 的八度@6 6^|A4 到 B4@A/A4 到 A5@B
R4|先听间隔@1 2/起点上移@2 3|相同走向@1 2 3/起点换成 G@5 6 7|最后半音@2 3 4/最后全音@2 3 4#
R5|固定音名 C D E@A/换主音 D@B|C 作 Do@1 2 3/D 作 Do@2 3 4#|把 C 当起点@1 2 3/以 D 为 1@2 3 4#
T7|四拍只起一次@1:4/四拍起两次@1:2 1:2|四分作一拍@1 1 1 1/一拍均分两声@1:.5 1:.5 1:.5 1:.5 1:.5 1:.5 1:.5 1:.5|二分音符@1:2/两个八分音符@1:.5 1:.5
L6|第一小节@1 2 3 4/第二小节@3 2 1:2|两拍一组@A/四拍一组@B|末拍重弹@3 2 1 1/末音保持@3 2 1:2
L8|数一小节@1! 1? 1? 1?/连数两小节@B|两拍重读@1! 1? 1! 1?/四拍重读@1! 1? 1? 1?|只有开头重@1! 1 1 1 1 1 1 1/第五拍重读@B
L7|每拍 1 秒@A/每拍半秒@B|60 BPM 两拍@1 1~piano~60/120 BPM 四拍@1 1 1 1~piano~120|60 BPM 四拍@A/120 BPM 四拍@B
R6|有提示@A/提示留空@B|三拍一组@1! 1? 1? 1! 1? 1?/四拍一组@1! 1? 1? 1? 1! 1? 1? 1?|漏掉空拍@1! 1 1! 1/保持间隔@1! 1 0 0 1! 1
L9|四下拍头@A/八下半拍@B|向下和向上@1!:.5 1?:.5 1!:.5 1?:.5/只留向下@1 1|不等长@1:.75 1:.25 1:.75 1:.25/均分@1:.5 1:.5 1:.5 1:.5
R7|一拍两声@A/一拍四声@B|细分第一拍@1:.25 1:.25 1:.25 1:.25/接下一拍@B|多占一拍@1:.5 1:.5 1:.5 1:.5 5/四下占一拍@B
R8|后半两声@A/前半两声@B|先慢念@1:.5 1:.25 1:.25~piano~60/换到前半@1:.25 1:.25 1:.5~piano~60|重听长短短@A/重听短短长@B
L10|四拍都有声@A/第二拍休止@B|给休止留位置@1 0 3/补上尾音@1 0 3 1|漏数一拍@1 3 1/默数第二拍@B
R9|每两下重读@A/每三下重读@B|只听组头@1! 0 1! 0 1! 0/组头换位@1! 0 0 1! 0 0|六声等强@1 1 1 1 1 1/三拍一组@B
T17|同音的两个 1@A/上方加点@B|低音点@1_ 1/高音点@1 1^|升半音@1 1#/升八度@1 1^
R11|第一拍两声@1:.5 2:.5/再接休止@B|停一拍@1 0 1/停两拍@1 0:2 1|把 0 弹成音@A/第三拍留空@B
T13|线上到间里@3 4/隔线走@3 5|第一线到第五线@3 5 7 2^ 4^/第一间到第四间@4 6 1^ 3^|从底线向上@3 4 5/从顶线向下@4^ 3^ 2^
T14|第二线 G@5/上移到 A@5 6|向上找间@5 6/向下找间@5 4|只走一格@5 6/跨到下一线@5 7
T15|第四线 F3@4_/上加一线 C4@1|低音谱到中央 C@A/高音谱到中央 C@B|低音谱第四线@4_/高音谱第四线@2^
T16|本位 F@4/升 F@4#|升号持续@A/第三声还原@B|误还原第二声@4# 4 4/升号保留到末音@A
R12|不同音连奏@A/同音延续@B|连接两个不同音@1 2/同音只起一次@1:2|误重弹@1 1/保持两拍@1:2
R13|弱 p@1?/强 f@1!|渐弱@A/渐强@B|只变轻重@B/改了速度@1 1 1 1~piano~124
R14|共同部分@1 2/两个结尾@3 1|重复原结尾@A/第二遍跳过@B|回到第一结尾@A/改用第二结尾@B
L13|第三拍短音@3 0/第三拍延续@3:2|末拍留白@A/末拍延长@B|只加力度@3! 0/只加时值@3:2
L15|数四个字母@1 2 3 4/数五个字母@1 2 3 4 5|同字母不同音高@1 4 4#/数半音@1 1# 2 2# 3 4|只数移动@2 3 4 5/连起点一起数@1 2 3 4 5
T25|两个半音@1 1# 2/一个半音@1 2b|从 A 比较@6 7/上音降低@6 7b|大二度@A/小二度@B
T26|相隔四个半音@A/相隔三个半音@B|逐键数@4 4# 5 6b/直接听@4 6b|降 E 距离@1 3b/还原 E 距离@1 3
T27|上方 F@4/上方 G@5|从 D 到 G@2 5/从 C 到 F@1 4|四个半音@1 3/纯四度@1 4
R15|按顺序弹@A/合在一起@B|低声部@1/高声部@5|再拆开@A/同一对合音@B
L14|到导音 B@6 7/回到主音 C@7 1^|唱上行@B/反向确认@1^ 7 6 5 4 3 2 1|停在 B@A/补 C@B
T19|G 大调尾部@3 4# 5/升号单听@4 4#|七级到主音@4# 5/上行全阶@B|全白键@A/第七级升高@B
T20|宫商角@1 2 3/徵羽@5 6|C 宫@1 2 3 5 6/E 宫@3 4# 5# 7 1#^|连续五键@B/跳过 F 和 B@A
T21|低音 C@1_:3/低音 A@6_:3|D 大调@2 4# 6 2/B 小调@7_ 2 4# 7_|只听白键@1 2 3 4/对照主音@1 6_
R16|只听第三声@3 3b/相同主音@1 1|大调前五音@A/小调前五音@B|主音不变@1 2 3b 4 5/主音也变@6_ 7_ 1 2 3
L21|隔键取音@A/同时按下@B|从 C 起@1 3 5/从 D 起@2 4 6|三个相邻键@1+2+3:2/叠两个三度@A
L20|两端 C G@1+5:2/比较两个三音@3 3b|大三拆听@1 3 5/小三拆听@1 3b 5|整体降低@7_+3b+5b:2/只降三音@B
L19|保持四拍@A/依次弹响@B|先听根音@1:4/加入上方两声@A|逐音核对@1 3 5/原和弦@1+3+5:3
R17|单听长音 E@3:4/两个低音@1_ 6_|用 C 和弦托住@A/用 Am 托住@B|只换根音@1_ 6_/相同旋律音@3 3
R18|一小节一次@A/第三拍换@B|旋律每拍移动@1^ 7 6 5/和弦保持@1^ 7 6 5&1+3+5:4|每拍都换@1+3+5 4+6+1^ 1+3+5 4+6+1^/只在中间换@B
L23|听根音@1 4 5 1/听和弦@B|第三、四组@7_+2+5 1+3+5/完整收束@B|只弹单音@1 4 5 1/补齐和弦@B
L16|前三音@1 2 3/只改第三音@1 2 5|完整重复@A/变化重复@B|全换材料@1 2 3 5 3 1/保留前两音@B
L17|上句@1 3 5 2/下句@1 3 5 1|重复问句@A/换作答句@B|两次都结束@1 3 5 1 1 3 5 1/一问一答@B
T43|原动机@1 2 3/改尾音@1 2 1|重复 A@A/变化 A′@B|完全不同@1 2 3 6 4 5/只换结尾@B
T44|A 段@1 2 3/B 段@5 4 3|两段@A/再现开头@B|新材料结尾@1 2 3 5 4 3 6 7 1^/回到 A@B
L18|前四拍@1 2 3 4/后四拍@3 2 1:2|收在 Do@A/停在 Re@B|两句同尾@1 2 3 1 1 2 3 1/换第二句末音@1 2 3 1 1 2 3 2
T48|第三声长度@3:2/改成一拍@3 0|填满@A/留白@B|漏掉时间@1 2 3 1 2 3:2/保留空拍@B
T1|钢琴独奏@1 2 3 1/多人合奏示意@1 2 3 1&1_ 5_ 1_ 5_~bass|开场配乐@A/片尾同曲@A|同曲换音色@1 2 3 1~guitar/用途未指定@A
T3|每两步强调@A/每三步强调@B|只听重拍@1! 0 1! 0 1! 0/加回弱拍@A|一样响@1 1 1 1 1 1/按组强调@B
T4|上方旋律@A/加入低音@B|同音齐奏@1 2 3 1&1 2 3 1~guitar/两条声部@B|两件同奏@1 2 3 1&1 2 3 1~flute/独立两线@B
T5|固定音高@A/改变起点@B|只听节奏@1:1.5 1:.5 1 1/加回音高@B|只换音色@1 2 3 1~guitar/只移起点@B
T6|四个起音@A/八个起音@B|原速@A/同速加密@B|加快拍速@1 2 3 1~piano~126/拍内加密@B
`)

assign(`
I1|左手低音@1_:2/右手双音@3+5:2|先听右手@3+5:2/再放回左手@A|整体升高@1+3^+5^:2/只升右手@1_+3^+5^:2
R19|一次按齐@A/四次按齐@B|低音单听@1:4/上方重弹@1:4&3+5 3+5 3+5 3+5|同拍三声@1+3+5:3/分三拍弹@1 3 5
R20|根音到五音@1 3 5/回中间@5 3|C 上练@A/移到 F@B|末拍继续上行@1 3 5 1^/末拍回落@A
R21|只听左手@1_ 0 1_ 0/右手回应@0 3+5 0 3+5|四个单音@A/交替双音@B|把双音拆散@1_ 3 5 3/同拍回应@B
R22|听旧和弦@1+3+5:2/新和弦@1+4+6:2|提前松@A/及时换@B|晚松延音@B/干净换和弦@A
R23|比较顶音@5 1^/共同音 C@1:2 1:2|移动上方两声@3+5 4+6/加回共同音@B|C5 与 C4@1^ 1/同一位置@1 1
I2|歌声位置@3 0 3 0~vocal/电钢琴空隙@B|单听电钢琴@B/加入歌声@3 0 3 0~vocal&0 1+3+5 0 1+3+5~keys|同拍调轻@3 0 3 0~vocal&1+3+5? 0 1+3+5? 0~keys/错开拍子@3 0 3 0~vocal&0 1+3+5 0 1+3+5~keys
I3|低音先响@A/高音先响@B|同时落弦@1_+5_+1+3:2~guitar/错开起点@A|先听两端@1_ 3~guitar/反向拨弦@3 1_~guitar
R24|拨双音@A/换拍弦@B|只听低音@1_ 0 5_ 0~guitar/加回拍弦@B|低音延长@1_:2 5_:2~guitar&0 S? 0 S?/拍前收音@B
I4|整拍延音@A/半拍收音@B|只弹根音@1 1 1 1~electric/叠五音@1+5 1+5 1+5 1+5~electric|下一音抢早@1:.5 1:.5 1:.5 1:.5~electric/留出后半拍@B
R25|根音 C@1_:2~bass/换根音 F@4_:2~bass|低音单听@B/加入上方和弦@1_:2 4_:2~bass&1+3+5:2 4+6+1^:2|每拍换根@1_ 4_ 1_ 4_~bass/两拍一换@B
R26|根音 C@1_:2~bass/五音 G@5_:2~bass|只留强拍@1_ 0 1_ 0~bass/补入五音@B|五音抢强拍@5_ 1_ 5_ 1_~bass/根音在强拍@B
I5|直接连接@A/加入经过音@B|E 到 F@3_ 4_~bass/放回四拍@B|多出半拍@1_:2 3_:.5 4_:2~bass/第三拍落稳@B
I6|听拨奏衰减@1_:2~pizz/听弓持续@1_:2~upright|相同两音拨奏@A/相同两音拉奏@B|长时值拨奏@1_:4~pizz/短时值拉奏@1_ 0~upright
I7|第一、三拍@A/四拍齐全@B|末拍照打@B/末拍停住@K K K 0|加快速度@K 0 K 0~drum~120/同速加密@B
I8|军鼓在二四拍@0 S 0 S/只在第三拍@0 0 S 0|只听军鼓@0 S 0 S/加回底鼓@A|少敲第四拍@K S K 0/移到第三拍@B
I9|两拍等强@A/两拍强弱交替@B|先听踩镲@B/加同拍钢琴@H!:.5 H?:.5 H!:.5 H?:.5&1 3|间隔也变@H!:.75 H?:.25 H!:.75 H?:.25/间隔不变@B
I10|高通鼓@T/低通鼓@L|高到低@T:.5 L:.5/接下一拍@T:.5 L:.5 K|占了两拍@T L K/合占一拍@T:.5 L:.5 K
R27|只听提示@T:.5 L:.5/听进入@T:.5 L:.5 K S|直接进@A/提前提示@B|挤掉第一拍@0:4 T:.5 L:.5 S/前一拍提示@0:3 T:.5 L:.5 K S
L12|底鼓和军鼓@A/加八下踩镲@B|放慢分听@K+H:.5 H:.5 S+H:.5 H:.5~drum~55/原速合听@B|接头空半拍@K S K S 0:.5 K/第一拍准入@K S K S K
I11|紧密连接@A/音间留空@B|拉满一拍@1 2~violin/收弓半拍@1:.5 0:.5 2:.5 0:.5~violin|缩短后抢早@1:.5 2:.5 3:.5 5:.5~violin/起点不动@B
I12|上方 E F G@3 4 5~viola/低音 C D E@1_ 2_ 3_~cello|两线同走@A/低音固定@B|同高重拉@1_ 1_ 1_~cello/逐拍升高@1_ 2_ 3_~cello
I13|第二拍吹满@A/后半换气@B|只看换气处@2:.5 0:.5 3~flute/回到整句@B|整句推迟@1 2 0:.5 3 5~flute/只收短第二声@B
I14|单簧管起音@1:2~clarinet/双簧管起音@1:2~oboe|同句单簧管@A/同句双簧管@B|连旋律也换@5 3 2 1~oboe/只换音色@B
I15|短音回应@A/长音连接@B|小号长音@1+3+5:2~brass/圆号长音@B|圆号也能短奏@1+3+5:.5 0:1.5~horn/小号也能长奏@1+3+5:2~brass
R28|谱面 C@A/实际降 B@B|向下走两步@1 7_ 7b_~clarinet/只听首尾@1 7b_~clarinet|重复移调@5#_:2~clarinet/只移一次@B
I18|单听高音@1 2 3 5/第三拍加低音@B|同步进入@A/错开进入@B|拖长两拍@1 2 3 5&0:2 1_ 1_ 1_ 1_/同时结束@B
L24|双音骨架@A/补低音@B|低音单听@1_ 1_ 4_ 4_~bass/放回和声@B|换早一拍@1_ 4_ 4_ 4_~bass/第三拍换@1_ 1_ 4_ 4_~bass
R29|只听旋律@A/下面加长音@B|长弓一声@1_:4~cello/旋律四声@A|四次起音@1_ 1_ 1_ 1_~cello/保持四拍@1_:4~cello
S12|听低音位置@1_ 0 1_ 0/双音回应@0 3+5 0 3+5|单听钢琴@0 3+5 0 3+5/合奏@B|旋律也改变@1_ 4+6 1_ 4+6~guitar/只变音色@1_ 3+5 1_ 3+5~guitar
`)

assign(`
T8|四分音符@1/加附点@1:1.5|均分两拍@1 2/三加一@1:1.5 2:.5|拖满两拍@1:2 2:.5/留半拍给 D@1:1.5 2:.5
T9|跨线再按@5 5/跨线保持@5:2|去掉连线@A/恢复连线@B|第五拍重弹@3 5 5 3/不重复落键@3 5:2 3
T10|三组各两下@A/两组各三下@B|只敲大拍@1!:1.5 1!:1.5/加回细分@B|每两下重读@A/每三下重读@B
T11|一拍两下@A/一拍三下@B|两下接下一拍@1:.5 1:.5 5/三下接下一拍@1:.333333 1:.333333 1:.333334 5|拖长了半拍@1:.5 1:.5 1:.5 5/下一拍准入@1:.333333 1:.333333 1:.333334 5
T12|只听落点@0 1!/提前半拍进入@0:.5 7_:.5 1!|从完整小节起@1! 2 3 4/加上弱起@0:.5 7_:.5 1! 2 3 4|重读低音 B@7_!:.5 1?/重读主音 C@7_?:.5 1!
L11|第三拍起音@A/提前半拍@B|切分前@1 2 5:2/横跨第三拍@B|重拍再次弹@1 2:.5 5:.5 5:2/跨过重拍@B
R35|先二后三@A/先三后二@B|只听两次重音@1! 0 1! 0:2/换组头@1! 0:2 1! 0|多停一拍@1! 1 1! 1 1 0 1!/五拍接回@1! 1 1! 1 1 1!
T28|C 到 E@1 3/E 到高 C@3 1^|先弹原位@1+3:2/再听转位@3+1^:2|四个半音@1 3/八个半音@3 1^
T29|大七度@1 7/小七度@1 7b|相差半音@7 1^/相差全音@7b 1^|对照八度@1 1^/缩小半音@1 7
R36|紧张的六个半音@7_+4:2/向内解决@7_+4 1+3|先看字母@7_ 1 2 3 4/只听两端@7_ 4|两个声部同向@7_+4 1+5/相反方向@7_+4 1+3
T30|上下同向@A/上下反向@B|只听上行@3 4 5/只听下行@1 7_ 6_|两声部同动@A/下声部保持@1:3&3 4 5
T22|自然小调尾声@5 6/升高导音@5# 6|第七级对比@5 5#/接回 A@5# 6|主音不动@3 5# 6/末音也抬高@3 5# 6#
T23|C 到 G@1 5/G 到 D@5 2^|G 调的 F♯@3 4# 5/D 调的 C♯@7 1#^ 2^|漏掉升号@6 7 1^ 2^/保留升号@B
T24|原调@A/整句上移@B|从 C 起@1 3 5 1^/转向 F@1 3 5 1^ 7b 6 5 4|中途换中心@1 3 5 1^ 7b 6 5 4/整段统一移高@2 4# 6 2^
R37|降六级@6 7b 6/还原六级@6 7 6|固定 D 比较@A/多利亚@B|以 C 收尾@2 4 6 7 6 1/以 D 收尾@B
R38|自然四级@3 4 5/升高四级@3 4# 5|保持低音 C@1_:4/叠上升四级@1_:4&1 3 4# 5|落在 G@1 3 4# 5/落回 C@1 3 4# 5 1
L22|最低音 C@1/最低音 E@3|根音在下面@1+3+5:2/根音提高八度@3+5+1^:2|按低音猜 Em@3+5+7:2/核对顶音 C@3+5+1^:2
T31|原位 C@1+3+5:2/斜线 C E@3+5+1^:2|最低音 E@3+5+1^:2/最低音 G@5+1^+3^:2|只弹 C 和 E@1+3:2/补 G 并换低音@3+5+1^:2
T32|减三叠法@1 3b 5b/增三叠法@1 3 5#|减五度@1 5b/增五度@1 5#|普通五度@1 5/扩展五度@1 5#
T33|大七音 B@1 7/小七音 B♭@1 7b|最高音对比@7 7b/补齐下面三音@1+3+5+7 1+3+5+7b|Cmaj7@A/C7@B
R39|去掉 E 换 D@A/保留 E 加 D@B|挂四@1+4+5:2/挂二@1+2+5:2|三音缺席@1+2+5:2/三音仍在@1+3+5+2^:2
T34|C 调的根音@1 4 5 1/G 调的根音@5_ 1 2 5_|C 调和弦@A/G 调和弦@B|漏掉升 F@2+4+6:2/属和弦 D@2+4#+6:2
T35|停在属和弦@A/落回主和弦@B|只听结尾 G@7_+2+5:2/接 C@7_+2+5 1+3+5|同样两拍停在 G@4+6+1^ 5+7+2^/同样两拍回到 C@5+7+2^ 1+3+5
T36|经过音@1 2 3/邻音@1 2 1|向上经过@A/绕回起点@B|只听中间 D@2/放回前后文@1 2 3 1 2 1
T37|同曲换音色@A/另一种编配@B|前奏弦乐@1 2 3 5~violin/人声元音@1 2 3 5~vocal|只换乐器@1 2 3 5~guitar/旋律也换@5 3 2 1~guitar
T38|三下重读@A/两下重读@B|只敲组头@1! 0 0 1! 0 0/补弱拍@A|三拍等强@1 1 1 1 1 1/三拍强弱弱@1! 1? 1? 1! 1? 1?
T39|均分八分音符@A/延后第二声@B|均分三份@1:.333333 1:.333333 3:.333334/合并前两份@1:.666667 3:.333333|整段放慢@1:.5 3:.5 1:.5 3:.5~piano~60/拍速不变@B
T40|底鼓单听@K 0 K 0/反拍军鼓@0 S 0 S|慢速定位@K S K S~drum~60/原速@B|同鼓点加吉他@K S K S&1 5 3 5~guitar/换电钢琴@K S K S&1 5 3 5~keys
T41|第一轮@K S K 0/第二轮@K S K S|末拍替换@K S K T:.5 L:.5/保持总长@K S K S|机械重复@A/末拍变化@B
T42|只踩脚@1 1/只听拍间@B|把一拍分开@1:.5 3:.5 1:.5 3:.5/拍间和弦@B|和弦压拍头@1+3+5:.5 0:.5 1+3+5:.5 0:.5/移到后半拍@B
T45|原音区@A/高八度@B|只引前两声@1 3 0 0/呈现整句@A|只加重@1! 3! 2! 1!/只移高@B
T46|先听甲@1 2/再听乙@5 3|甲甲乙甲@A/甲乙甲乙@B|第二组就换@B/第三组才换@A
T47|原动机@1 2 3/反向@3 2 1|同向模进@A/换方向@B|方向不变@2 3 4/方向反转@3 2 1
X1|低音区@A/高音区@B|器乐陈述@1 2 5 3~flute/人声接替@1 2 5 3~vocal|音区改变@1^ 2^ 5^ 3^~flute/只换音色@1 2 5 3~guitar
X2|同音保持@A/元音换音高@B|前两声连接@1 2~vocal/四声连唱@B|一个持续音@1:4~vocal/同音起四次@1 1 1 1~vocal
X3|唱满四拍@A/尾字留气口@B|第四拍单听@2:.5 0:.5~vocal/接下句@2:.5 0:.5 1~vocal|后句推迟@1 2 3 2 0:.5 1~vocal/收短前一句@B
X4|重读「今」@A/重读「回」@B|只听强弱@1! 1? 1? 1?~vocal/放回旋律@A|字字都重@1! 2! 3! 1!~vocal/只突出关键词@B
S21|保留 E 配 C@A/保留 E 配 Am@B|拆开 C 和弦@1 3 5/改为 Am@6_ 1 3|主线也变@6_+1+6:2/保留原主线@B
`)

assign(`
P10|底鼓与军鼓@A/补后半拍@B|抽掉踩镲@K S K S/恢复小节@B|只听目标两拍@K:.5 H:.5 S:.5 H:.5/带回整句@B
WA01|弱起的两声@5:.5 6:.5/落在第一拍@K+1 3 5|先抓鼓点@0 K 0 0/再填旋律@A|从引子循环@5:.5 6:.5 K+1 3 5/从底鼓循环@K+1 3 5 0
R42|一拍 0.75 秒@1~piano~80/四拍三秒@1 1 1 1~piano~80|两个间隔@1 1 1~piano~80/四个间隔@1 1 1 1 1~piano~80|对齐第一拍@1 1 1 1~piano~80/换速度再对尾拍@1 1 1 1~piano~90
WA02|固定晚半拍@K K K K&0:.5 1:.5 1 1 1/逐渐偏离@K K K K&1:1.1 1:1.1 1:1.1 1|先定底鼓@K K K K/叠钢琴@A|整体推迟@A/对齐起点@B
WA03|单听底鼓@K 0 K 0/单听军鼓@0 S 0 S|先听骨架@K S K S/加回踩镲@A|单听高频@H:.5 H:.5 H:.5 H:.5/分离底鼓@B
WA04|第三拍加一击@K:.5 K:.5/保留下一拍@K:.5 K:.5 S|基础型@K S K S/加花@B|多占一拍@K S K K S/拍内细分@K S K:.5 K:.5 S
R43|只听底鼓@K 0 K 0/只听贝斯@1_:2 5_:2~bass|同拍叠加@K 0 K 0&1_:2 5_:2~bass/取走贝斯@K 0 K 0|短促撞击@K K/持续有音高@5_ 3_~bass
WA05|低音原位@A/移高八度@B|先听轮廓@B/移回去核对@A|先重复再下行@5 5 4 3/提前下行@5 4 3 3
R44|只听低音@5_/还原完整和弦@A|G 原位@5_+7_+2:2/G 的三音在低处@7_+2+5:2|G 大三和弦@5_+7_+2:2/C 的第二转位@5_+1+3:2
WA06|最低 E@3/上方两声@5+1^|E G 上补 C@3+5+1^:2/换 B@3+5+7:2|听顶音@1^ 7/只听相同两声@3+5:2
WA07|两短一长@1:.5 1:.5 1:2/带回音高@1:.5 2:.5 5:2|单音定节奏@A/按音高补回@B|两声各半拍@1:.5 2:.5 5:2/误写两拍@1 2 5:2
WA08|单听装饰音@2:.75 4:.25 3/留下骨干@2 3|先简化@B/补装饰音@A|装饰音拉长@2 4 3/第三拍准入@2:.75 4:.25 3
X6|按键时间缩短@A/延长音符@B|干声@1 2 3~keys/加入混响@1 2 3~keys%wet|音符拉长@1 2 3:2~keys/只加空间@1 2 3~keys%wet
S31|原曲 90@1! 1 1 1~piano~90/工程 84@1! 1 1 1~piano~84|只点组头@1! 0:3 1!~piano~90/补中间拍@1! 1 1 1 1!~piano~90|只听主线@1 2 3 1/逐层加回@1 2 3 1&1_:2 5_:2~bass&K S K S
P9|60 BPM 四秒@A/120 BPM 两秒@B|每拍半秒@1~piano~120/每小节两秒@1 1 1 1~piano~120|切点前留白@1 2 3 0~piano~120/末音超过边界@1 2 3:3~piano~120
WB01|第一秒落点@B/延后一拍@A|四拍两秒@1 1 1 1~piano~120/两小节四秒@1! 1 1 1 1! 1 1 1~piano~120|每次都重@1! 2! 5! 3!~piano~120/只突出第三拍@1? 2? 5! 3?~piano~120
WB02|三秒四拍@B/两秒四拍@A|三小节八秒@1!:4 1!:4 1!:4~piano~90/四小节八秒@1!:4 1!:4 1!:4 1!:4~piano~120|80 BPM 一小节@B/90 BPM 一小节@1 2 3 5~piano~90
P11|长笛旋律@A/电子主音@B|先听两声@1 2~flute/完整样句@A|同时换音高@5 3 2 1~lead/只换音色@B
WB03|紧凑起音@A/舒展起音@B|保留四音@1 2 5 3/缩短前两声@1:.5 2:.5 5 3:2|完全换旋律@5 4 2 1/只换节奏@1:.5 2:.5 5 3:2
WB04|低音 C@1_:4~bass/低音 A@6_:4~bass|同一条主线@1 2 5 3/叠入贝斯@1 2 5 3&6_:4~bass|只换低音@B/主线也换@5 3 2 1&6_:4~bass
WB05|四拍骨架@A/保持速度加密@B|把踩镲拿掉@K S K S/只听后半拍@0:.5 H:.5 0:.5 H:.5 0:.5 H:.5 0:.5 H:.5|提高速度@K S K S~drum~150/拍速不动@B
R45|引用两声@1 2 0:2/完整主题@1 2 5 3|弦乐前奏@3 5 6 5~violin/人声主题@3 5 6 5~vocal|整句搬来@3 5 6 5/只露开头@3 5 0:2
R46|停在 D@1 2 3 2/回到 C@1 2 3 1|停在属和弦@1+4+6 7_+2+5/收回主和弦@7_+2+5 1+3+5|悬念后接句@1 2 3 2 1 2/结束后空两拍@1 2 3 1 0:2
R47|吉他短短长@A/主音短短长@B|同音闷奏@1:.5 0:.5 1:.5 0:.5~guitar/自然延长@1 1~guitar|只换音色@B/加入鼓和贝斯@1:.5 3:.5 5 1~lead&K S K&1_ 1_ 5_~bass
WB06|落点前留白@A/补回第四声@B|单听交界@4:.5 5/留半拍@0:.5 5|把 Sol 推迟@1 2 0:.5 5/只收短前一声@1 2:.5 0:.5 5
WB07|拨弦起音@1:2~pluck/弦乐起音@1:2~violin|同时开始@1:2~pluck&1:2~violin/弦乐稍提前@0:.05 1:2~pluck&1:2~violin|只听最初一下@1:.5~pluck/对照慢起音@1:.5~violin
WB08|中间不让位@A/让出两拍@B|先听长和声@1_+3_+5_:4~pad/只加首尾@5 0:2 3~flute&1_+3_+5_:4~pad|全句变轻@5? 6? 5? 3?~flute/把中间拿掉@B
WB09|保持到末拍@A/最后一拍静音@B|听到切点@1:2~lead~120/多留一秒@1:2 0:2~lead~120|尾音有混响@1 0~keys%wet/关掉混响@1 0~keys
S32|每拍一声@A/每拍两声@B|撤掉鼓层@1 3 5 3/恢复鼓层@1 3 5 3&K S K S|换掉动机@6 5 4 1/保留音高加密@B
WC01|向上走@A/向下走@B|先定两个音@1 5/扩成四音@1 2 5 3|同走向慢速@1 2 3 5~flute~72/同走向快速@1 2 3 5~lead~130
R48|只听开头@1 2/两个落点@1 3|开头相同@A/改变收尾@B|音太多@1:.5 2:.5 3:.5 4:.5 5:.5 6:.5 7:.5 1^:.5/留出记忆点@1 2 5 3
WC02|结束在 C@A/停在 D@B|问题接回答@1 2 5 2 1 2 5 1/只听两个尾音@2 1|完全重复@1 2 5 2 1 2 5 2/第二句收住@1 2 5 2 1 2 5 1
WC03|低音到 F@1_ 5_ 6_ 4_~bass/低音到 C@1_ 5_ 6_ 1_~bass|单听低音@1_ 5_ 6_ 4_~bass/加回主线@A|相同尾音配 F@4_+1/改配 C@1_+1
WC04|错开进入@A/同拍进入@B|只留鼓@K H K H/加贝斯@B|第二拍重叠@H+5_ 0~bass/分半拍接力@H:.5 5_:.5 0~bass
WC05|完整四声@A/只露两声@B|前奏截短@1 2 0:2~pluck/副歌唱全@1 2 5 3~vocal|完全不相关@6 4 0:2/引用开头@B
WC06|靠近说话@A/拉开跨度@B|先哼同音@1 1 1 1~vocal/套上旋律@1 1 2 3~vocal|频繁大跳@1 1^ 1 1^~vocal/只跳一次@1 1 2 1^~vocal
WC07|连续上行@A/第三拍回落@B|接下一音 Sol@1 2 3 4 5/换铺垫@1 2 1 2 5|只听最后两音@4 5/换一次入口@2 5
WC08|窄伴奏@A/叠五音@B|先留主线@3 5 3 2/加一层@A|加满和弦@B/拿掉中间层@A
R49|第一拍进入@A/第三拍出现@B|先独听鼓@K S K S/恢复主线@A|四拍全满@A/前两拍做减法@B
WC09|一条旋律@A/含叠音@B|只取主唱@1 2 5 3~vocal/还原伴奏@1 2 5 3~vocal&1_:2 5_:2~bass|重叠起音@B/去掉叠音@A
WC10|四个字头@A/末音拖长@B|第三声延续@5:2~vocal/第四拍再唱@5 5~vocal|字头不够@B/分出第四个字@A
WC11|平均力度@A/第三个字重读@B|只听中间两字@2? 5!~vocal/整句核对@B|全句抬高@1! 2! 5! 3!/只抬一字@B
WC12|全句和声@A/后半进场@B|主唱单听@1 2 3 1~vocal/伴唱单听@3 4 5 3~vocal|从头叠满@A/空两拍后进@B
WC13|第三拍有回应@A/保留空白@B|主歌骨架@1 2 0:2~pluck/补两个短音@A|把换气填满@1 2 5 3~pluck/保留第四拍@A
WC14|保留整层@A/先去掉低音@B|先单听高音@3 5 3 5/第三拍恢复低音@B|一直很满@A/先收后放@B
L48|原主题@A/整体升八度@B|弦乐预告@1 2 3 1~violin/歌声重现@1 2 3 1~vocal|整句另写@5 3 2 1/同动机升高@B
P13|第 3 声突出@A/降低这声@B|推子在原位@1 1 1 1~keys/中间两拍轻@1 1? 1? 1~keys|改音高又改音量@1 2 5? 1/只改音量@B
WC15|低音轻@A/低音重@B|只听下面@1_ 0:3~bass/加回上方@A|低音太重@B/保持低音轻@A
P14|保留首拍声音@A/首拍留空@B|单听晚进轨@0 1 2 3/按共同起点合听@0 1 2 3&K S K S|裁掉开头@A/保留空白@B
R50|低音原轨@A/叠高八度@B|底鼓与贝斯@K 0 K 0&1_:2 5_:2~bass/单听贝斯@1_:2 5_:2~bass|盲目加重低音@1_! 5_! 1_! 5_!~bass/补充上方音区@B
S33|单轨旋律@A/完整层次@B|逐条独听鼓@K S K S/合听短例@B|少了低音@1 2 3 1&K S K S/低音放回@B
`)


// 制作课的对照直接触发现有编辑器里的参数、音源、轨道或选区。
assign(`
R30|听低音@solo:低音/拿掉低音@mute:低音|独听主线@solo:主线/恢复合听@mix|少一轨@mute:低音/低音减 6 dB@gain:低音:-6
P2|断开乐器@off/接回音源@on|钢琴音源@tone:piano/换电钢琴@tone:keys|只有指令@off/乐器发声@on
L25|80 BPM@bpm:80/120 BPM@bpm:120|两拍一重@1! 1? 1! 1?~piano~80/四拍一重@1! 1? 1? 1?~piano~80|空工程数拍@click:数一小节/带旋律计拍@click:带节拍器
R31|打开音源@on/换铺底@tone:pad|只加载轨道@off/接入钢琴@tone:piano|音源未连接@off/恢复乐器@on
L26|读取 MIDI@click:导入示例/换电钢琴@tone:keys|独听钢琴@A/叠入歌声@1 2 3 1~piano~72&3 4 5 3~vocal|保留四音@tone:piano/只换音色@tone:guitar
L27|选第三声@note:3/只抬高@set:音高:64|向上半音@set:音高:63/再高半音@set:音高:64|左右移动@set:起拍:2.5/复位起拍@set:起拍:3
L28|只加重@set:力度:117/只改起点@set:起拍:2.875|同拍按下@1+3+5:2/稍微错开@1+3+5:2~down|稍微提前@set:起拍:2.875/对齐网格@set:起拍:3
R32|四拍范围@click:Cycle · 4/五拍范围@click:Cycle · 5|复制片段@click:复制一遍/核对前四拍@click:Cycle · 4|多留一拍@click:Cycle · 5/收紧边界@click:Cycle · 4
L29|只听低音@solo:低音/静音低音@mute:低音|单听主线@solo:主线/全体恢复@mix|只留低音@solo:低音/只去低音@mute:低音
R33|定位主线@solo:主线/检查低音@solo:低音|逐层听主线@solo:主线/所有轨道@mix|改轨名@rename/按声音核对@mix
R34|选第二句末音@note:8/改成 G4@set:音高:67|听交界@slice:3:5/听后半句@slice:4:8|复查第一句@slice:0:4/复查副本@slice:4:8
L43|只听主线@solo:主线/降低伴奏@gain:伴奏:-8|电钢琴@1 3 5 3~keys/加入铜管@1 3 5 3~keys&5 6 7 6~brass|伴奏盖住主线@gain:伴奏:4/只收伴奏@gain:伴奏:-9
L30|单听末音@slice:2:4/预听范围@click:预听 WAV|先听干声@1 2 3~keys/放出尾音@1 2 3~keys%wet|截短末尾@edge:0/多留两拍@edge:2
L47|听前半段@click:前半段/复查收尾@click:后半段|钢琴单线@A/加入底鼓@B|旧文件@A/工程新声@B
S13|听旋律@solo:主线/合听检查@mix|只听低音@solo:低音/恢复和声@mix|只交单轨@A/合奏参考@B
I16|起音 0.02 秒@param:attack:0.02/起音 0.4 秒@param:attack:0.4|主音短句@A/慢起铺底@B|起音太慢@param:attack:0.7/缩短起音@param:attack:0.04
I17|定位 E@note:2/移高 E@click:E ↑|只听外声部@1+5:3~pad/放回 E@1+3+5:3~pad|挤在低处@A/打开排列@B
X5|拉长起音@param:attack:0.62/改变保持电平@param:sustain:30|快速消退@param:decay:0.08/缓慢消退@param:decay:0.5|按下变慢@param:attack:0.7/松开变慢@param:release:1.4
P1|44.1 kHz@rate:0/96 kHz@rate:2|60 BPM@bpm:60/120 BPM@bpm:120|换 16 bit@bits:0/换 24 bit@bits:1
L37|选第三声@note:3/整体升高@click:全选 ↑|C 大调@1 2 3 1/D 大调@2 3 4# 2|误移白键@2 3 4 2/按半音平移@B
L38|单听踩镲@solo:踩镲/合听鼓组@mix|撤掉踩镲@mute:踩镲/放回踩镲@mix|只加速度@K+H S+H K+H S+H~drum~120/只加密度@B
L39|检查拍一@click:拍 1/对齐低音@click:低音对齐|独听鼓组@solo:鼓组/加回贝斯@mix|提前半拍错开@A/同拍进入@B
R39b|只听第二拍@click:拍 2/连听前两拍@slice:0:2|只听后半拍@slice:1.5:2/听到落点@slice:1.5:3|强拍换根@5_ 1_ 5_ 1_~bass/弱拍加花@B
R40|只听末拍@click:拍 4/听第三拍@click:拍 3|只听鼓@solo:鼓组/全体合奏@mix|鼓多敲一下@A/全体一起停@B
L40|保持的和弦@A/逐拍分解@B|先听主线@5 6 7 6/加上铺底@5 6 7 6&1+3+5:4~keys|起音密集@B/减少起音@A
L41|第四拍@click:拍 4/连听入口@slice:3:5|鼓的接口@solo:鼓组/放回主线@mix|入口有鼓@1 2 3 4:.5 0:.5 5&K S K S K/入口无鼓@B
L42|单层主线@mix/叠加高八度@click:叠加另一|低音区@A/高音区@B|差一个半音@1 7/准确八度@1 1^
L44|向左移动@pan:-55/向右移动@pan:55|分开两层@spread/都放居中@center|检查左右@spread/折叠到中央@center
L45|削弱高频@param:eq:-18/降低阈值@param:threshold:-26|高阈值@param:threshold:-8/低阈值@param:threshold:-32|整句高架 EQ@param:eq:-15/峰值压缩@param:threshold:-22
L46|干声@dry/混响@wet|只听原轨@dry/加入发送@wet|拖尾遮挡@wet/关掉效果@dry
R41|降低中段@param:level:-12/恢复原位@param:level:0|浅衰减@param:level:-4/深衰减@param:level:-18|降低整轨@param:whole:-10/只收中段@param:level:-10
P3|旋律片段@click:▷ 旋律/完整时间线@click:播放时间线|启动旋律@click:▷ 旋律/加入鼓组@B|只试听片段@click:▷ 旋律/检查编排@click:播放时间线
P4|第一块@click:Pattern 1/复制原型@click:复制一遍|第二块加花@click:第二遍加鼓花/只听第二块@click:Pattern 2|两块同时改@K S K T:.5 L:.5 K S K T:.5 L:.5/只改第二块@K S K S K S K T:.5 L:.5
P5|选择和弦@click:选择整个区域/收短一拍@click:整组缩短|听前两拍@slice:0:2/听后两拍@slice:2:4|保持四拍@A/留一拍空白@B
P6|旁通 FX@off/恢复乐器@on|钢琴输出@tone:piano/贝斯输出@tone:bass|断开音源@off/接回检查@on
P7|选中第三拍@note:3/只删一击@click:删选中音|只听第三拍@slice:2:3/放回上下文@slice:1:4|整轨变轻@K? S? K? S?/删除单个音@B
P8|片段视图@window:0/切单音编辑@window:1|音符位置@window:1/轨道推子@window:2|先选钢琴卷帘@window:1/再定位第三声@note:3
S22|前半段@click:前半段/后半段@click:后半段|骨架鼓@A/鼓花加入@B|原样循环@A/改过的接头@B
V01|看轨道类型@track:1/换回歌声轨@track:0|伴奏音频@track:1/歌手片段@bank:0|选错类型@track:1/改选 V4@bank:0
V02|80 BPM@bpm:80/60 BPM@bpm:60|预备一小节@click:数一小节/听原速入口@A|直接起唱@1 2 3 1~vocal~80/先留四拍@0:4 1 2 3 1~vocal~80
L31|静音伴奏@mute:伴奏/恢复伴奏@mix|只听伴奏@A/只听歌声@B|录音示意@A/可编辑歌声@B
V03|收起 Part@part:0/打开音符区@part:1|选中片段@part:0/进入片段@part:1|回到轨道@part:0/展开音符@part:1
L32|第一声@note:1/定位末音@note:4|检查起点@slice:0:1/检查末拍@slice:3:4|末音 D@A/末音回 C@B
L33|和弦叠音@B/只要旋律@click:只听下方|原轨带和声@B/单轨主唱@A|听到重叠@B/单音核对@A
L34|从第一格填@word:1/核对第二格@word:2|清空字位@click:清空歌词/从头输入@word:1|整词塞一格@wordFault:そらいろ/依次拆开@words:そらいろ
V04|日语参照@words:そらいろ/中文逐字@words:风吹过来|日语第二字@wordJP/中文第二字@wordCN|旧字未换@words:そらいろ/逐格重填@words:风吹过来
V05|定位第二格@word:2/保护读音@lock|按原词填写@words:そらいろ/检查读音@lock|启用保护@lock/解除保护@unlock
V06|两次辅音@words:らら/后字续元音@words:らあ|只听连接@slice:0:2/回到整句@A|重复字头@words:らら/保留元音@words:らあ
V07|减小 VEL@val:30/增大 VEL@val:105|延长辅音@val:10/缩短辅音@val:118|看辅音占比@val:96/恢复中间值@val:64
L35|选第四声@note:4/留半拍@duration:0.5|只听交界@slice:3:5/核对空隙@click:量换气|推迟下一声@1 2 3 1 0:.5 1~vocal~80/下一声不动@B
V08|定位第三字@word:3/只加强它@loud:3|单听重音@slice:2:3/接第四声@slice:2:4|忘记回落@1 2 3! 1!~vocal~80/只重第三声@B
V09|范围为零@range:0/两个半音@range:2|一个半音@range:1/保持曲线加倍@range:2|范围过大@range:7/缩回两半音@range:2
V10|直音@range:0/末拍起伏@range:25|轻微颤音@range:15/稍大幅度@range:40|分割重弹@B/保持一个音@range:25
V11|传统片段@click:自选歌手/AI 片段@click:VOCALOID:AI|检查 V4 工程@click:自选歌手/对照 AI 工具@click:VOCALOID:AI|找 VEL@click:自选歌手/找 Timing Tool@click:VOCALOID:AI
V12|主声部@click:只听下方/三度和声@3 4 5 3~vocal~80|原旋律@A/合成两层@B|固定四半音@1+3 2+4# 3+5# 1+3~vocal~80/按调内三度@B
V13|主唱独奏@solo:主唱/伴唱独奏@solo:伴唱|单听伴唱@solo:伴唱/恢复合唱@mix|全程叠加@A/第三拍加入@B
V14|干声参考@dry/打开混响@wet|末尾提前@edge:0/多留两拍@edge:2|效果未关@wet/还原干声@dry
L36|测量起点@click:核对起点/从头听@slice:0:5|开始对齐@A/固定晚一拍@B|误改速度@1 2 3 1~vocal~68/只做平移@B
P12|预备一小节@click:数一小节/听入口@B|确认拍速@bpm:80/标出起点@memo|从头就唱@1 2 3 1~vocal~80/预备后唱@B
S23|先听第一句@click:前半段/再听后半@click:后半段|旋律单轨@A/项目合奏@B|单层参考@A/带伴奏检查@B
`)


const software=new Set(['1.3','2.2','2.3'])
const commands=new Set('solo mute gain mix tone off on bpm click note set slice edge param rate bits pan center spread wet dry window track bank part word wordFault words wordJP wordCN lock unlock val duration loud range memo rename'.split(' '))
const hidden='B7 R10 T18 S11 WA09'.split(' ')
const stop=()=>document.dispatchEvent(new Event('musicstop'))
const nName=n=>n.track==='drum'?({36:'底鼓',38:'军鼓',42:'踩镲',48:'高通鼓',45:'低通鼓'})[n.pitch]:n.spelling||['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][n.pitch%12]+(Math.floor(n.pitch/12)-1)
const say=(el,text)=>{if(el.textContent!==text)el.textContent=text}
function add(root,tag,cls,text=''){
 const el=document.createElement(tag);el.className=cls;el.textContent=text;root.append(el)
 if(tag==='button')el.type='button'
 return el
}
export function lessonActions(c,p,pair){
 if(c.code==='I1'&&p.kind==='case'&&p.id.endsWith('-10'))return []
 const plan=plans[c.code]?.[p.kind]
 if(!plan)return []
 return plan.split('/').map(part=>{
  const [title,key]=part.split('@')
  if(commands.has(key.split(':')[0]))return {title,key}
  if(key==='A'||key==='B')return {title,key,s:pair[Number(key==='B')]}
  const s=readSpec(title+'@'+key.replace('%wet',''))
  if(!key.includes('~')||!/\~\d+/.test(key))s.opts.bpm=pair[0].opts.bpm
  if(key.endsWith('%wet'))Object.assign(s.opts,{reverb:.76,reverbLength:2,send:{melody:1},tailSeconds:2})
  if(c.code==='B1')for(const n of s.notes)n.instrument='sineLesson'
  return {title,key,s:assignTones(c.code,s)}
 })
}

// 只使用示范副本的原生操作，按实时状态查找控件，避免保留切页前的引用。
function operate(panel,body,key){
 const [op,a,b]=key.split(':')
 const one=s=>body.querySelector(s),all=s=>[...body.querySelectorAll(s)]
 const controls=()=>all('button')
 const text=s=>controls().find(n=>n.textContent.includes(s))
 const input=(f,v)=>{
  if(!f)throw Error('未找到参数 '+key)
  f.value=v
  if(f.tagName!=='SELECT')f.dispatchEvent(new Event('input',{bubbles:true}))
  f.dispatchEvent(new Event('change',{bubbles:true}))
  return f
 }
 const click=n=>{
  if(!n||n.disabled)throw Error('未找到操作 '+key)
  n.click();return n
 }
 const show=n=>{if(!n)return;n.classList.add('coached');setTimeout(()=>n.classList.remove('coached'),1450)}
 const find=i=>one('.pdFields [aria-label="'+i+'"]')||one('[aria-label="'+i+'"]')
 const lift=()=>{const b=one('.pdMain');if(b)click(b)}
 const freq=(n,v)=>{show(input(n,v));lift()}
 const note=i=>{const at=Math.min(+i,all('.pdBlock').length)-1;click(all('.pdBlock')[at]);show(all('.pdBlock')[at])}
 const lane=label=>all('.pdLane').find(n=>n.querySelector('.pdTrackName')?.textContent.includes(label)||n.querySelector('.pdTrackName input')?.value===label)
 const mix=()=>{for(const b of all('.pdTrackName button[aria-pressed=true]'))click(b)}
 const word=i=>{const f=all('.pdWords input')[i-1];if(f){f.focus({preventScroll:true});f.select();show(f)}}
 const write=str=>{all('.pdWords input').forEach((n,i)=>input(n,str[i]||''));word(2)}
 const selectAt=(f,i)=>{if(!f?.options?.[i])throw Error('没有此选项 '+key);show(input(f,f.options[i].value))}
 const ensureB=()=>{if(!panel.alt)panel.q('[data-switch]').click()}
 const ensureA=()=>{if(panel.alt)panel.q('[data-switch]').click()}
 switch(op){
 case 'click':
  if(['只听下方','切换第二字'].includes(a)&&!text(a))ensureB()
  if(a==='▷ 旋律'&&panel.alt)ensureA()
  if(a==='Pattern 2'&&all('.pdBlock').length<=4)click(text('复制一遍'))
  if(a==='删选中音'){ensureA();if(all('.pdBlock').length<4)click(panel.q('.pdHead button'));note(3)}
  if(a==='第二遍加鼓花'||a==='删选中音'||a==='整组缩短'||a==='复制一遍'){show(click(text(a)));lift();break}
  if(a==='升半音'&&!text(a))return
  show(click(text(a)));break
 case 'mix':mix();lift();break
 case 'mute':case 'solo':case 'gain':{
  if(!lane(a)){
   if(['L29','L31','L43','L40'].includes(panel.dataset.course.slice(1)))ensureA()
   else ensureB()
  }
  mix()
  const row=lane(a);if(!row)throw Error('声部不存在 '+a)
  show(row)
  if(op==='gain')freq(row.querySelector('input[type=range]'),b)
  else click(row.querySelectorAll('.pdTrackName button')[op==='solo'?0:1])
  break
 }
 case 'tone':
  if(text('接回乐器'))click(text('接回乐器'))
  show(input(find('更换音色'),a));break
 case 'off':case 'on':{
  const restore=text('接回乐器')
  if(op==='off'&&!restore)click(text('断开')||text('旁通'))
  else if(op==='on'&&restore)click(restore)
  else lift()
  break
 }
 case 'bpm':freq(find('速度'),a);break
 case 'note':note(a);break
 case 'set':freq(find(a),b);break
 case 'duration':note(4);freq(find('时长'),a);break
 case 'edge':selectAt(one('.psBar select'),a);click(text('预听 WAV'));break
 case 'rate':case 'bits':selectAt(all('.psBar select')[op==='rate'?0:1],a);break
 case 'param':{
  if(a==='whole'){input(one('[data-param="level"]'),b);one('.microLab').previewFlat();break}
  const f=one('[data-param="'+a+'"]')
  // 仅预设比较回到同一基准，保留手动编辑时多个参数的联动。
  if(['attack','sustain','release','decay'].includes(a))for(const field of all('[data-param][data-baseline]')){
   if(field!==f)input(field,field.dataset.baseline)
  }
  show(input(f,b))
  const lab=one('.microLab')
  const buttons=[...lab.querySelectorAll('button')]
  const target=buttons.find(n=>n.textContent.includes(({eq:'EQ',threshold:'压缩',level:'自动化'})[a]||'我的包络'))
  click(target);break
 }
 case 'val':show(input(one('.microLab input[type=range]'),a));break
 case 'range':show(input(one('input[type=range]'),a));click(text('听变化'));break
 case 'pan':freq(find('声像'),a);break
 case 'spread':case 'center':all('input[aria-label="声像"]').forEach((n,i)=>input(n,op==='center'?0:i?55:-55));lift();break
 case 'wet':case 'dry':{
  const change=text(op==='wet'?'加入混响':'改听干声')
  if(change)click(change);else lift()
  break
 }
 case 'window':selectAt(one('.psBar select'),a);break
 case 'part':if(one('.pdRoll').hidden===(a==='1'))click(one('.psPart'));show(one(a==='1'?'.pdRoll':'.psPart'));break
 case 'memo':case 'rename':{
  const f=one(op==='memo'?'.psBar input':'.pdTrackName input')
  f.focus({preventScroll:true});f.select();show(f);break
 }
 case 'inspectVoice':{
  const field=one('.v7Inspector')
  field.tabIndex=-1;field.focus({preventScroll:true});show(field);break
 }
 case 'track':case 'bank':{
  one('.v7Form').hidden=false
  const fields=all('.v7Form select')
  selectAt(fields[0],op==='bank'?0:a)
  if(op==='bank'||a==='0'){selectAt(fields[1],0);selectAt(fields[2],0)}
  if(op==='bank')click(one('.v7Form button'))
  break
 }
 case 'word':word(a);break
 case 'wordJP':case 'wordCN':write(op==='wordJP'?'そらいろ':'风吹过来');break
 case 'wordFault':all('.pdWords input').forEach((n,i)=>input(n,i?'':a));word(1);break
 case 'words':if(a.length===2&&all('.pdWords input').length!==2)ensureB();write(a);break
 case 'loud':note(a);freq(find('音量强弱'),95);break
 case 'lock':case 'unlock':{
  const button=controls().find(n=>/保护音素|取消保护|解除保护/.test(n.textContent))
  if((button?.getAttribute('aria-pressed')==='true')!==(op==='lock'))click(button)
  word(2);break
 }
 case 'slice':{
  const s=panel.pair[+panel.alt]
  return {notes:s.notes.filter(n=>n.start<+b&&n.start+n.dur>+a).map(n=>({...n,start:Math.max(0,n.start-a),dur:Math.min(+b,n.start+n.dur)-Math.max(+a,n.start)})),opts:{...s.opts,endBeat:b-a},offset:+a}
 }
 }
}


const focusBeats={
 B1:[1,1],R1:[0,0],T2:[0,0],B2:[1,1],B3:[0,0],L1:[3,3],B4:[0,0],L2:[0,0],B5:[2,2],B6:[3,3],T7:[0,0],L6:[6,6],L8:[4,4],R6:[2,2],R7:[0,0],R8:[0,0],L10:[1,1],T17:[2,2],R11:[2,2],T13:[1,1],T14:[1,1],T15:[4,4],T16:[2,2],R14:[5,5],L13:[2,2],T19:[6,6],R16:[2,2],L23:[3,3],L16:[5,5],L17:[7,7],T43:[5,5],T44:[3,6],L18:[6,6],T48:[2,2],
 R20:[3,3],R21:[1,1],R22:[2,2],R23:[2,2],I2:[0,1],I3:[0,0],R24:[1,1],R25:[2,2],R26:[1,1],I5:[2,1.5],I8:[1,2],I9:[.5,.5],I10:[3,3],R27:[3,3],L12:[.5,.5],I13:[1,1],R29:[0,0],L24:[2,2],I18:[2,2],
 L27:[2,2],L28:[2,2],R32:[4,4],R34:[7,7],L30:[2,2],L47:[3,3],T8:[1,1.5],T9:[3,3],T10:[1,1.5],T11:[0,0],T12:[1,.5],L11:[2,1.5],R35:[2,3],T22:[1,1],T23:[2,2],R37:[3,3],R38:[2,2],T31:[1,1],T34:[2,2],T35:[1,1],T36:[1,1],T39:[.5,.67],T40:[1,1],T41:[7,7],T42:[0,.5],T46:[2,2],T47:[3,3],X3:[3,3],X4:[0,2],
 L37:[2,2],L38:[.5,.5],L39:[0,0],R39b:[1.5,1.5],R40:[3,3],L41:[3,3],L45:[2,2],R41:[1,1],P4:[3,3],P5:[0,0],P7:[2,2],P8:[2,2],S22:[3,3],
 V01:[2,2],L32:[3,3],V05:[1,1],V06:[1,2],L35:[3,3],V08:[2,2],V09:[3,3],V10:[0,2],V13:[2,2],L36:[0,1],P12:[0,4],
 WA01:[1,1],WA04:[2,2],WA08:[1.75,1],WB01:[3,2],WB06:[1.5,1.5],WB08:[1,1],WB09:[2,2],WC02:[3,3],WC03:[3,3],WC04:[1.5,1],WC05:[2,2],WC07:[2,2],R49:[0,2],WC09:[0,0],WC10:[2,2],WC11:[2,2],WC12:[0,2],WC13:[2,2],WC14:[0,2],P13:[2,2],P14:[0,1]
}
const follow={
 R21:'左手的落点@1_ 0 1_ 0/右手的回应@0 3+5 0 3+5',R22:'换之前@1+3+5:2/第三拍共响@1+3+4+6:2',R23:'保留 C@1:4/只听移动声部@3+5:2 4+6:2',
 I3:'慢速下扫@1_+5_+1+3:2~down~50/慢速上扫@1_+5_+1+3:2~up~50',R24:'先点低音@1_ 0 5_ 0~guitar/补上拍弦@B',R26:'一三拍@1_ 0 1_ 0~bass/二四拍@0 5_ 0 5_~bass',I5:'第二拍后半@0:.5 3_:.5 4_:2~bass/连听四拍@B',I9:'跟敲四下@B/重复八下@H!:.5 H?:.5 H!:.5 H?:.5 H!:.5 H?:.5 H!:.5 H?:.5',I10:'先高后低@T:.5 L:.5/再接底鼓@T:.5 L:.5 K',R27:'提示进入@T:.5 L:.5 K S/安静数三拍@B',L12:'先跟底鼓@K 0 K 0/跟军鼓@0 S 0 S',
 I11:'慢练连奏@1 2 3 5~violin~60/慢练短奏@1:.5 0:.5 2:.5 0:.5 3:.5 0:.5 5:.5 0:.5~violin~60',I12:'哼低音@1_ 1_ 1_~cello/找上声部@3 4 5~viola',I15:'一下收住@A/保持两拍@B',L24:'只留底层@1_ 1_ 4_ 4_~bass/撤掉底层@A',R29:'一弓四拍@1_:4~cello/上方四次@A',S12:'先听低音@1_ 0 1_ 0/只留双音@0 3+5 0 3+5',
 R30:'关闭低音@mute:低音/低音减 6 dB@gain:低音:-6',R33:'定位轨名@rename/单听鼓组@solo:鼓组',L47:'只听钢琴@mute:鼓组/恢复鼓组@mix',S13:'单听鼓@solo:鼓组/合听后半句@click:后半段',L44:'左右分开放@spread/回到中央@center',P3:'启动鼓片段@click:▷ 鼓/连听时间线@click:播放时间线',L31:'单独听伴奏@A/单独听歌声@B',L33:'独听主旋律@click:只听下方/检查叠音@B',V04:'从第一格填@word:1/转到第二格@word:2',V06:'只留元音@words:らあ/再加辅音@words:らら',V12:'听伴唱@solo:伴唱/自己补伴唱@mute:伴唱',V13:'只听后半句@slice:2:4/降低伴唱@gain:伴唱:-8',L36:'量出偏移@click:核对起点/整体左移@click:把首音移到'
}
for(const [code,plan] of Object.entries(follow))plans[code].follow=plan
const phase={recall:'自查',explain:'拆开比较',case:'案例试听',mistake:'排查差别',follow:'分步练习'}
const countNames=['第一声','第二声','第三声','第四声']
function pinned(c,s,v){
 const onset=[...new Set(s.notes.map(n=>n.start))]
 const k=focusBeats[c.code]?.[v]??onset[0]
 const start=k<s.opts.endBeat?k:0
 const active=s.notes.filter(n=>n.start<=start+.00001&&n.start+n.dur>start+.00001)
 const first=onset.find(t=>t>start+.00001)
 const end=first??s.opts.endBeat
 const ns=active.map(n=>({...n,start:0,dur:Math.min(n.start+n.dur,end)-start}))
 const label=['B1','T2','R1','L1'].includes(c.code)?countNames[onset.indexOf(start)]||'听声音':!active.length?'留空':active.map(nName).join(' + ')
 return {start,end,active,label,ns}
}
function pinGroup(graphic,c,s,v){
 const {start,active,label}=pinned(c,s,v)
 const list=selector=>[...graphic.querySelectorAll(selector)]
 const on=e=>e?.classList.add('cueSpot')
 const hits=[...new Set(s.notes.map(n=>n.start))]
 const i=hits.indexOf(start)
 for(const n of active){
  for(const b of list('[data-pitch="'+n.pitch+'"],[data-hit="'+n.pitch+'"]'))on(b)
  on(list('.pdBlock,.v7Grid button')[s.notes.indexOf(n)])
 }
 if(i>=0){
  on(list('.pgSequence button,.pgSound')[i])
  on(list('.syAir button')[i])
 }
 on(list('.pianoBeat')[Math.floor(start)])
 on(list('.syCells button')[Math.floor(start*2)])
 for(const b of list('.gdSteps button,.pgBeats button'))if(Math.abs(+b.dataset.at-start)<.00001)on(b)
 for(const b of list('[data-cue-start]'))if(Math.abs(+b.dataset.cueStart-start)<.00001)on(b)
 return label
}

function earTask(panel,graphic,c,p,host){
 const mode=p.kind
 const field=add(host,'div','cueEar')
 const remember=[]
 function edit(label,values){
  const b=add(field,'button','cueAction',label)
  let i=-1
  b.onclick=()=>{i=(i+1)%values.length;b.textContent=label+' · '+values[i];b.setAttribute('aria-pressed','true')}
  remember.push(b)
  return ()=>i
 }
 if(mode==='explain'){
  if(c.code==='R10')for(const n of [1,2,3,4])edit('第 '+n+' 拍',['空','一次','两次','三次','四次'])
  else if(c.code==='WA09'){edit('起点',['相同','有偏移']);edit('响度',['接近','有差别'])}
  else{edit('首尾',['一样高','上行','下行']);edit('中间',['有跳进','逐步移动','有重复'])}
 }else if(mode==='follow'){
  const listen=add(field,'button','cueAction','听后再记')
  listen.onclick=()=>{stop();panel.run()}
  edit('这一遍先记',c.code==='R10'?['起音','保持','空拍']:['节奏','走向','音名'])
 }else if(mode==='case'){
  for(const word of (c.code==='R10'?['打拍','读节奏','复敲']:['找起点','跟唱','核对']))edit(word,['已做','再练一次'])
 }else if(mode==='mistake'){
  const where=edit('需重听的位置',['开头','中间','结尾'])
  const slow=add(field,'button','cueAction','慢速重听')
  slow.onclick=()=>{
   stop()
   const speed=panel.q('select')
   const slower=[...speed.options].find(opt=>Number(opt.value)===.75)
   if(slower)speed.value=slower.value
   const k=where(),length=panel.pair[+panel.alt].opts.endBeat
   if(k<0||c.code==='WA09')return panel.run()
   const start=[0,Math.max(0,Math.floor(length/2)-1),Math.max(0,length-2)][k]
   panel.run(start,Math.min(length,start+2))
  }
 }else if(mode==='recall')edit('独立记录',['已写下','还需要再听'])
}


function projectFocus(graphic,c,p){
 const grid=graphic.querySelector('.gdProject')
 if(!grid)return
 const solo={WA03:'鼓',WA04:'鼓',R43:'贝斯',WA05:'贝斯',R44:'和弦',WA06:'贝斯',WA07:'主线',WA08:'主线',WB04:'贝斯',WB05:'鼓',WB07:'主线',WB08:'主线',WC03:'贝斯',WC04:'鼓',WC06:'主线',WC08:'和弦',WC09:'主线',WC10:'主线',WC11:'主线',WC12:'主线',WC13:'和弦',WC14:'主线',WC15:'贝斯'}
 for(const b of grid.querySelectorAll('button.gdTrack'))if(b.textContent===solo[c.code]&&!b.disabled)b.classList.add('cueSpot')
}
function previewKeys(graphic,hits){
 const ps=new Set(hits.map(n=>n.pitch))
 for(const row of graphic.querySelectorAll('.lineExplorer [data-staff-tone]'))row.classList.toggle('staffCue',ps.has(+row.dataset.staffTone))
 for(const b of graphic.querySelectorAll('[data-pitch],[data-hit],.pgClip[data-midi]')){
  const n=+(b.dataset.pitch??b.dataset.hit??b.dataset.midi)
  b.classList.toggle('cueSound',ps.has(n)&&!b.closest('.gdProject'))
 }
}
function setupDemo(host,graphic,c,p,panel,play){const v=+panel.alt
 const s=panel.pair[+panel.alt]
 const {start,end,active,label,ns}=pinned(c,s,+panel.alt)
 const times=[...new Set(s.notes.map(n=>n.start))]
 const brief=['B1','R1','T2','L1','B5','B6'].includes(c.code)
 const title=brief?'单听这一处':c.code==='I1'?(p.id.endsWith('-3')?'单听左手':'单听右手'):active.length?'定位起音':'检查留空'
 const focus=add(host,'div','cueSolo')
 add(focus,'span','cueName',title)
 if(c.code==='T1'){
  focus.replaceChildren()
  const fields=graphic.querySelectorAll('.pgMemo input')
  add(focus,'span','cueName',v?'同录音换用途':'先记录听到的声音')
  const labels=v?['游戏主菜单','日常练琴']:['器乐片段','钢琴音色']
  for(const title of labels){
   const b=add(focus,'button','cueAction',title)
   b.onclick=()=>{
    const field=fields[v?0:1]
    if(field){field.value=title;field.dispatchEvent(new Event('input',{bubbles:true}));field.focus({preventScroll:true})}
    for(const a of focus.querySelectorAll('button'))a.setAttribute('aria-pressed',String(a===b))
    stop();panel.run()
   }
  }
  return
 }
 const demos={
  I16:[['听快起音','A'],['听慢起音','B']],
  X5:[['试慢起音','param:attack:0.58'],['试快起音','param:attack:0.04']],
  L45:[['听等强四声','A'],['只听第三声','slice:2:3']],
  R41:[['整句等强','A'],['单听中段','slice:1:3']],
  V03:[['收起看 Part','part:0'],['打开看音符','part:1']],
  L34:[['跟元音读四字','A'],['跟钢琴数四声','B']],
  V07:[['听前半拍与留空','slice:0:1'],['听完整一拍','slice:0:1']],
  V14:[['试听人声元音','A'],['试听钢琴','B']]
 }
 if(demos[c.code]){
  focus.replaceChildren()
  const [text,cmd]=demos[c.code][v]
  const b=add(focus,'button','cueAction',text)
  b.onclick=()=>{
   const audio=['A','B'].includes(cmd)?panel.pair[v]:operate(panel,graphic.querySelector('.pdBody'),cmd)
   if(audio)play(audio,b)
  }
  const again=add(focus,'button','cueAction','对照另一版')
  again.onclick=()=>{panel.q('[data-switch]').click();stop();panel.run()}
  return
 }
 if(c.code==='V04'){
  focus.replaceChildren()
  if(v){
   add(focus,'span','cueName','验证语言')
   const check=add(focus,'button','cueAction','核对中文声库')
   check.onclick=()=>{
    const fields=[...graphic.querySelectorAll('.pdWords input')]
    const words=fields.map(n=>n.value).join('')
    const target=graphic.querySelector('.pdHead span')
    target.title=words; say(target,words==='风吹过来'?'字位已对。请用中文声库复听读音。':'先检查四个字的位置。')
    check.textContent=words==='风吹过来'?'请到中文声库核对读音':'重新核对字位'
    fields.forEach((f,i)=>f.classList.toggle('cueSpot',f.value!=='风吹过来'[i]))
   }
  }else{
   add(focus,'span','cueName','跟读')
   for(const [i,word] of [...'风吹过来'].entries()){
    const b=add(focus,'button','cueAction',word)
    b.onclick=()=>{
     const field=graphic.querySelectorAll('.pdWords input')[i]
     field.focus({preventScroll:true});field.select();stop();panel.run(i,i+1)
    }
   }
  }
  return
 }
 if(c.code==='T7'){
  focus.replaceChildren()
  add(focus,'span','cueName',v?'四分音符 · 试分第一拍':'全音符 · 只敲一次')
  const b=add(focus,'button','cueAction',v?'一拍分两下':'听满四拍')
  b.onclick=()=>{if(v)play(readSpec('一拍分两下@1:.5 1:.5 1 1 1'),b);else{stop();panel.run()}}
  const cells=graphic.querySelectorAll('.gdStep')
  for(const [i,cell] of [...cells].entries())cell.classList.toggle('cueSpot',!v&&i===0)
  return
 }
 const go=add(focus,'button','cueAction',label)
 const again=add(focus,'button','cueAction',c.code==='I1'?'合回双手':'放回原句')

 go.onclick=()=>{
  stop()
  if(active.length)panel.run(start,end)
  else panel.run(Math.max(0,start-1),Math.min(s.opts.endBeat,end+1))
 }
 again.onclick=()=>{
  if(c.code==='I1')graphic.querySelectorAll('.hearHand')[2]?.click()
  else{stop();panel.run()}
 }
 if(!brief&&c.code!=='I1'&&times.length>1){
  const index=times.indexOf(start)
  if(index>0){
   const lead=add(focus,'button','cueAction','连前一声')
   lead.onclick=()=>{stop();panel.run(times[index-1],end)}
   focus.insertBefore(lead,again)
  }
 }
 pinGroup(graphic,c,s,+panel.alt)
}
export function mountFocus(panel,graphic,c,p){
 if(!p||p.kind==='transfer'||p.kind==='intro'||p.kind==='experiment'||p.kind==='recall'&&!hidden.includes(c.code)&&!['P1','V01'].includes(c.code))return
 if(c.code==='I1'&&p.kind==='case'&&p.id.endsWith('-10'))return
 if(c.code==='I1'&&p.kind==='demo')return
 const isEar=hidden.includes(c.code)
 const activeCase=panel.inlineExample
 const plansForPage=activeCase||lessonActions(c,p,panel.pair)
 if(c.code==='P1'&&p.kind==='recall')plansForPage.push({title:'用四拍计时',key:'bpm:60'},{title:'改速度再计时',key:'bpm:120'})
 if(c.code==='V01'&&p.kind==='recall')plansForPage.push({title:'检查歌手名称',key:'inspectVoice'})
 if(!plansForPage.length&&!isEar&&p.kind!=='demo')return
 const host=document.createElement('div')
 host.className='cueBar'
 host.dataset.mode=p.kind;host.dataset.owner=p.id
 const isSoftware=software.has(c.unit)
 const where=isSoftware?graphic.querySelector('.pdStudio'):null
 if(where){
  const head=where.querySelector('.pdHead')
  head.insertBefore(host,head.querySelector('span'))
 }else graphic.prepend(host)
 const speed=panel.q('select'),oldSpeed=speed.value
 let serial=0,own=false
 function clear(){
  serial++
  if(own)panel.engine.stopAll()
  own=false;previewKeys(graphic,[])
  host.querySelectorAll('.cuePlaying').forEach(b=>b.classList.remove('cuePlaying'))
 }
 const clearSelection=()=>{
  graphic.querySelectorAll('.cueSelected').forEach(n=>n.classList.remove('cueSelected'))
  const hint=graphic.querySelector('.keyHint')
  if(hint&&hint.dataset.original!==undefined){
   hint.textContent=hint.dataset.original;delete hint.dataset.original
  }
 }
 const showSelection=(s)=>{
  const kb=graphic.querySelector('.ivories')
  if(!kb)return
  const pitches=new Set(s.notes.map(n=>n.pitch))
  for(const key of kb.querySelectorAll('[data-pitch]'))key.classList.toggle('cueSelected',pitches.has(+key.dataset.pitch))
  const hint=graphic.querySelector('.keyHint')
  if(hint){
   hint.dataset.original=hint.textContent
   const same=s.notes.every(n=>n.start===0)
   hint.textContent=s.notes.map(n=>nName(n).replace(/-?\d+$/,'')).join(same?' + ':' → ')
  }
 }
 const leave=()=>{
  clearSelection()
  clear()
  if(isEar&&p.kind==='mistake'&&speed.value==='.75')speed.value=oldSpeed
  document.removeEventListener('musicstop',clear)
  panel.removeEventListener('click',sync,true)
  graphic.querySelectorAll('.cueSpot,.cueSound').forEach(b=>b.classList.remove('cueSpot','cueSound'))
  host.remove()
 }
 async function listen(s,b){
  stop();own=true
  if(c.code==='B1'&&s.notes.length===2)panel.wavePreview?.(s)
  const id=serial
  b.classList.add('cuePlaying')
  panel.engine.setVolume(+document.getElementById('vol').value)
  try{
   await panel.engine.play(s.notes,{...s.opts,speed:+speed.value},{
    onProgress:t=>{
     if(serial!==id||t<0)return
     if(c.code==='B1')panel.keyFrame?.(t,true)
     previewKeys(graphic,s.notes.filter(n=>n.start<=t+.00001&&n.start+n.dur>t+.00001))
     b.style.setProperty('--heard',Math.min(100,100*t/s.opts.endBeat)+'%')
    },onEnd:()=>{if(serial===id){own=false;if(c.code==='B1')panel.keyFrame?.(0,false);clear()}}
   })
  }catch{if(serial===id){own=false;if(c.code==='B1')panel.keyFrame?.(0,false);clear();panel.q('.lineInfo').textContent='请检查音频输出。'}}
 }
 const markCase=()=>{
  if(!activeCase||!host.isConnected)return
  const current=panel.alt?'B':'A'
  for(const b of host.querySelectorAll('[data-case-variant]'))b.setAttribute('aria-pressed',String(b.dataset.caseVariant===current))
 }
 const sync=e=>{
  if(activeCase){queueMicrotask(markCase);return}
  if(c.code==='B1'&&e.target.closest('.syTransport'))panel.wavePreview?.(panel.pair[+panel.alt])
  if(e.target.closest('.syTransport,.keyReveal,.keyBed')){clearSelection();for(const b of host.querySelectorAll('.cueAction[aria-pressed]'))b.setAttribute('aria-pressed','false')}
  if(!e.target.closest('[data-switch]'))return
  queueMicrotask(()=>{
   if(!host.isConnected)return
   graphic.querySelectorAll('.cueSpot').forEach(b=>b.classList.remove('cueSpot'))
   if(p.kind==='demo'){host.replaceChildren();setupDemo(host,graphic,c,p,panel,listen)}
   else projectFocus(graphic,c,p)
  })
 }
 document.addEventListener('musicstop',clear)
 panel.addEventListener('click',sync,true)
 if(isEar)earTask(panel,graphic,c,p,host)
 else if(p.kind==='demo')setupDemo(host,graphic,c,p,panel,listen)
 else{
  const main=add(host,'div','cueChoices')
  add(main,'span','cueName',isSoftware?({case:'拆解',mistake:'排查',explain:'试一试',follow:'操作'})[p.kind]:phase[p.kind])
  projectFocus(graphic,c,p)
  for(const {title,key,s} of plansForPage){
   const b=add(main,'button','cueAction',title)
   b.dataset.operation=key
   if(activeCase)b.dataset.caseVariant='AB'[activeCase.findIndex(item=>item.s===s)]
   b.setAttribute('aria-pressed',String(!!activeCase&&b.dataset.caseVariant===(panel.alt?'B':'A')))
   if(s){
    b.dataset.listen='true'
    const pic=add(b,'span','cueDiagram')
    pic.setAttribute('aria-hidden','true')
    const low=Math.min(...s.notes.map(n=>n.pitch)),hi=Math.max(...s.notes.map(n=>n.pitch))
    for(const n of s.notes.slice(0,24)){
     const mark=add(pic,'i','')
     Object.assign(mark.style,{left:100*n.start/s.opts.endBeat+'%',width:Math.max(3,n.dur*100/s.opts.endBeat)+'%',top:(hi===low?38:(hi-n.pitch)*72/(hi-low))+'%',opacity:.44+.56*n.vel})
    }
   }
   b.onclick=()=>{
    if(activeCase){
     const index=activeCase.findIndex(item=>item.s===s)
     const was=panel.running&&index===+panel.alt
     stop()
     if(index<0||was)return
     if(index!==+panel.alt)panel.q('[data-switch]').click()
     for(const item of main.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item===b))
     panel.run()
     return
    }
    const was=b.classList.contains('cuePlaying')
    stop()
    for(const other of main.querySelectorAll('button'))other.setAttribute('aria-pressed',String(b===other&&!was))
    if(was)return
    if(s){
     clearSelection()
     const sameNotes=x=>x.notes.length===s.notes.length&&x.opts.bpm===s.opts.bpm&&x.notes.every((n,j)=>['pitch','start','dur','instrument','vel'].every(k=>n[k]===s.notes[j][k]))
     const which=panel.pair.indexOf(s)>=0?panel.pair.indexOf(s):panel.pair.findIndex(sameNotes)
     if(which>=0&&which!==+panel.alt)panel.q('[data-switch]').click()
     showSelection(s);b.setAttribute('aria-pressed','true')
    }
    const value=s||operate(panel,where.querySelector('.pdBody'),key)
    if(value)listen(value,b)
   }
  }
 }
 return leave
}



