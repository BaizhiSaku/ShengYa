// 声芽 · 第 7 单元「流行编曲与案例」课程计划（第 37–42 课）

import {
  N, SEQ, CB, CA, BK, flow6, cmp, demo, quiz, comp, drums, blocks, summary, R, sortEvents,
} from './plan-helpers.js';
import { BAR, kitBars, KIT } from './plan-helpers.js';
import {
  verseA4, verseB4, chorusA4, chorusB4, verseA8, verseB8, chorusA8, chorusB8, mixOf, sectionBacking,
} from './arrMaterials.js';

const T = [4, 4];
const EMPTY_DRUM = BAR({ kick: [], snare: [], hat: [], ohat: [], clap: [] });
const compactGroove = (bassStyle, chords = ['C', 'C']) => BK({ bars: 2, chords, texture: 'none', bassStyle, drumEnergy: 1, barBeats: 4, bassVel: 0.64, bassOctave: 2 });
const verseMix4 = (melody) => mixOf(melody, 4, 1, 0, ['C', 'Am', 'F', 'G']);
const chorusMix4 = (melody) => mixOf(melody, 4, 2, 0, ['C', 'Am', 'F', 'G']);

/* 第 37 课 调性变化 */
const cMajorLine = [N(60, 0, 1), N(62, 1, 1), N(64, 2, 1), N(67, 3, 1), N(64, 4, 1), N(62, 5, 1), N(64, 6, 1), N(60, 7, 1)];
const aMinorLine = SEQ([60, 62, 64, 59, 57, 62, 60, 57], { dur: 0.8 });
const aMinorScale = SEQ([57, 59, 60, 62, 64, 65, 67, 69], { dur: 0.6 });
const cMajorScale = SEQ([60, 62, 64, 65, 67, 69, 71, 72], { dur: 0.6 });
const lesson37 = {
  id: 37, bpm: 84, timeSig: T, minutes: 20,
  altExplain: '调性就是“哪组音 + 谁当中心”。C 大调与 A 自然小调共用同一组白键，就像同一套积木；但一个把 C 当主音、听起来明亮，另一个把 A 当主音、听起来更暗。换中心和落点，颜色就变了。',
  review: R('C 大调的关系小调是哪一个？它们为什么叫“关系大小调”？', ['A 自然小调；共用同一组白键，主音分别是 C 与 A', 'A 大调；主音相同', 'F 自然小调；因为都从 F 开始'], 0, 'C 大调与 A 自然小调共用全部白键，但主音不同（C 与 A），所以称为关系大小调。', { events: [...cMajorScale, ...aMinorScale.map((e) => ({ ...e, start: e.start + 6 }))], bpm: 84, show: 'keyboard' }),
  flow: flow6([
    cmp({
      variants: [
        { name: '甲版：围绕 C，明亮收束', events: cMajorLine },
        { name: '乙版：围绕 A，带小调色彩', events: aMinorLine },
      ],
      question: '哪一版围绕 A、带有更暗的小调色彩？',
      options: ['甲版：停在 C', '乙版：围绕 A，下行与 B→A 收束', '两版调性完全一样'], answer: 1,
      explain: '乙版用 A 自然小调：从 A 出发、最后回到 A，A 到 C 是小三度，色彩更暗。甲版围绕 C 大调主音 C，更明亮。两组音都是白键，但中心不同。',
      errorType: '音高',
      blindTip: '听两版从哪里出发、最后停在哪里：一版停在 C，一版停在 A。',
    }, ['听最后一个音：甲版是 C，乙版是 A。', '乙版围绕 A 转，听起来更柔和偏暗。']),
    demo({
      events: [...cMajorScale, ...aMinorScale.map((e) => ({ ...e, start: e.start + 5.2 }))],
      bpm: 84, views: ['keyboard', 'jianpu'],
      caption: '第一遍 C 大调（C→C）｜第二遍 A 自然小调（A→A）',
      question: 'C 大调与 A 自然小调共用一组白键。它们的主音分别是谁？',
      options: ['C 大调主音是 C，A 自然小调主音是 A', '两者的主音都是 C', '两者的主音都是 A'], answer: 0,
      explain: '调名里的音就是主音。两套音阶用同一组白键，但排列的起点与中心不同：C 大调以 C 为主音，A 自然小调以 A 为主音，这叫关系大小调。',
      tip: '第一段从 C 到高音 C，第二段从 A 到高音 A。听它们的“回家音”分别在哪。',
    }, ['第一段第一个音 C4，第二段第一个音 A3。', '主音就是调名里的那个音。']),
    quiz({
      questions: [
        { prompt: '这条旋律围绕哪个音、更像哪种调？', events: aMinorLine, show: 'jianpu', requirePlay: true, options: ['A 自然小调：主音 A，白键', 'C 大调：主音 C', 'F 大调：主音 F'], answer: 0, explain: '旋律从 A 出发、停回 A，A–C 是小三度，使用全部白键，是 A 自然小调。' },
        { prompt: '“关系大小调”是什么意思？', events: cMajorScale, show: 'none', requirePlay: true, options: ['共用同一组音，但主音不同', '同一个主音，但用不同音阶', '名字相同，音阶也相同'], answer: 0, explain: '例如 C 大调与 A 自然小调共用一组白键，但主音分别是 C 和 A，因此是一对关系大小调。' },
        { prompt: '把 C 大调的一句旋律整体移高 2 个半音，会发生什么？', events: cMajorLine, show: 'jianpu', colors: false, options: ['每个音都高 2 个半音，旋律轮廓不变', '只有第一个音变高', '速度变快两倍'], answer: 0, explain: '整句移调是所有音移动相同的距离，轮廓与节奏不变，只是音高整体变化。' },
      ],
    }, ['先找旋律的“家”在哪里：起点与最后落点。', 'A–C 之间 3 个半音，是小三度。', '关系大小调共用同一组音，主音不同。']),
    {
      type: 'transpose', hints: ['按一次“升高 2 个半音”（或两次“升高 1 个半音”）。', '整句所有音一起升高；旋律轮廓不变。'],
      config: {
        phrase: SEQ([57, 60, 62, 64], { dur: 0.85 }), targetOffset: 2, stepSizes: [1, 2, 12], bpm: 84,
        task: '把 A 小调这句整体移高 <b>2 个半音</b>，感受调性与音区怎样变化。',
        explain: '整句升高 2 个半音后，A 小调的关系移到 B 小调（同为白键系统的另一个小调）；旋律轮廓没变，只是所有音都高了。',
        successTitle: '移高两个半音',
      },
    },
    comp({
      task: '用 A 自然小调写 8 拍：<b>A–C–D–E｜C–A–B–A</b>（La–Do–Re–Mi｜Do–La–Si–La）。前三拍已写好。',
      beats: 8, bpm: 84, durations: [1, 2], range: [45, 72], labels: true, newDur: 1,
      seed: [N(57, 0, 1), N(60, 1, 1), N(62, 2, 1)],
      target: [N(57, 0, 1), N(60, 1, 1), N(62, 2, 1), N(64, 3, 1), N(60, 4, 1), N(57, 5, 1), N(59, 6, 1), N(57, 7, 1)],
      saveWork: { title: '小调的颜色', kind: 'melody' },
      explain: '从 A 出发又回到 A；A–C 是小三度，尾部 B→A 是半音回归，所以听起来有自然小调的柔和与偏暗。《小调的颜色》已保存。',
      successTitle: '《小调的颜色》写好了',
    }, ['第 4 拍 E4（64）；后半：C4（60）→ A3（57）→ B3（59）→ A3（57）。', 'A3（57）在键盘里位于 C4 左边，标签可见。']),
    summary({
      prompt: '用一句话说说：C 大调与 A 自然小调为什么是关系大小调？它们的色彩有什么不同？',
      starters: ['它们共用……，但主音……；', 'C 大调听起来……，A 自然小调……；', '把整句移高 2 个半音后，轮廓……。'],
      sample: 'C 大调与 A 自然小调共用同一组白键，主音分别是 C 与 A，所以叫关系大小调；C 大调更明亮，A 自然小调更柔和偏暗；整句移调只改音高，不改轮廓。',
      recap: ['关系大小调：共用一组音，主音不同', 'C 大调主音 C；A 自然小调主音 A', '同一旋律可换中心/落点改变色彩'],
      explain: '调性不是“用了哪些音”这么简单，还要看这些音围绕谁、落在哪里。改变主音感，同一组音会呈现不同颜色。',
    }, ['先说“共用白键、主音不同”。', '再补色彩与移调轮廓不变。']),
  ]),
};

/* 第 38 课 鼓的密度 */
const quarterGroove = KIT([BAR({ hat: [0, 4, 8, 12] })]);
const eighthGroove = KIT([BAR()]);
const quarterThenEighth = kitBars([BAR({ hat: [0, 4, 8, 12] }), BAR()]);
const quarterOnlyBar = BAR({ hat: [0, 4, 8, 12] });
const lesson38 = {
  id: 38, bpm: 96, timeSig: T, minutes: 20,
  altExplain: '鼓的密度就是“同样时间里敲了多少下”。底鼓、军鼓的位置像房子的梁柱，不能乱动；闭镲像墙面纹理，可以从每拍一下（四分）变每半拍一下（八分），让副歌更密、更推。',
  review: R('把闭镲从四分音符改成八分音符，鼓组会怎样？', ['闭镲从每拍一下变成每半拍一下，密度翻倍更推', '底鼓从第 1、3 拍移到第 2、4 拍', '拍号自动变成 3/4'], 0, '闭镲密度翻倍，推动感更强；底鼓与军鼓的位置保持不变。', { events: eighthGroove, bpm: 96, show: 'none' }),
  flow: flow6([
    cmp({
      variants: [
        { name: 'A 版：闭镲每拍一下（四分）', events: quarterGroove },
        { name: 'B 版：闭镲每半拍一下（八分）', events: eighthGroove },
      ],
      question: '底鼓与军鼓位置一样。哪一版的闭镲密度更高、推动感更强？',
      options: ['A 版：每拍一下', 'B 版：每半拍一下', '两版密度完全一样'], answer: 1,
      explain: 'B 版闭镲从每拍一下变成每半拍一下，密度翻倍；底鼓仍第 1、3 拍，军鼓仍第 2、4 拍。骨架没变，表面更密，推动感更强。',
      errorType: '节拍',
      blindTip: '先确认“咚”（底鼓）与“啪”（军鼓）位置没变，再比较“嚓”的声音多不多。',
    }, ['A 版：四拍 —— 每拍只有一次“嚓”；B 版每拍两次。', '底鼓 1、3；军鼓 2、4；只有闭镲变密。']),
    demo({
      kind: 'drums', events: eighthGroove, bars: 1, bpm: 96, caption: '闭镲铺满八分 · 底鼓 1、3 · 军鼓 2、4',
      question: '把闭镲从四分改成八分，鼓组会怎样变化？',
      options: ['密度翻倍、推动感更强；底鼓与军鼓位置不变', '底鼓与军鼓交换位置', '速度变快，拍数变少'], answer: 0,
      explain: '四分闭镲每拍一下，八分闭镲每半拍一下，数量翻倍。底鼓、军鼓的骨架不动，所以变化的是密度与推动感。',
      tip: '播放时看闭镲那一行：音块变多了；底鼓、军鼓那两行位置没变。',
    }, ['数一数闭镲的格子：每拍一格变每拍两格。', '底鼓仍在 1、3，军鼓仍在 2、4。']),
    drums({
      bars: 2, bpm: 96, seed: kitBars([quarterOnlyBar, EMPTY_DRUM]), target: quarterThenEighth,
      task: '做两小节对比：第 1 小节保持主歌的四分闭镲；<b>第 2 小节</b>把闭镲加密成八分，做出更有推动的副歌。',
      subtask: '可以点“把第 1 小节复制到第 2 小节”，再把第 2 小节每拍的第二下闭镲补亮。',
      tip: '第 2 小节需要闭镲落在 16、18、20、22、24、26、28、30 格（相对小节内的第 0、2、4、6、8、10、12、14 格）。',
      explain: '第 1 小节四分闭镲是主歌的“走”；第 2 小节八分闭镲密度翻倍，底鼓军鼓没动，但副歌更推了。',
      successTitle: '两小节密度对比做好了',
    }, ['先把第 1 小节复制到第 2 小节。', '第 2 小节底鼓、军鼓不动；在每拍之间补亮闭镲（每小节第 2、4、6、8、10、12、14、16 个十六分格中的偶数格）。']),
    drums({
      bars: 1, bpm: 96, seed: KIT([quarterOnlyBar]), target: eighthGroove,
      task: '只改闭镲：把这一小节从四分闭镲密化成八分闭镲，底鼓与军鼓不要动。',
      explain: '底鼓 1、3 与军鼓 2、4 保持不变，只让闭镲从每拍一下变每半拍一下。密度翻倍，推动感也上来了。',
      successTitle: '只加密闭镲，推动起来了',
    }, ['底鼓、军鼓行不用改。', '闭镲行把每拍之间的空格点亮：每拍两下，共 8 下。']),
    drums({
      bars: 2, bpm: 96, seed: kitBars([quarterOnlyBar, EMPTY_DRUM]), target: quarterThenEighth,
      exportMidi: true,
      saveWork: { title: '开灯·鼓的密度', kind: 'drum' },
      task: '做两小节《开灯》鼓组并保存：第 1 小节主歌用四分闭镲，第 2 小节副歌把闭镲加密成八分；底鼓、军鼓两小节保持同一骨架。',
      subtask: '复制第 1 小节到第 2 小节，再把第 2 小节的闭镲补成每半拍一下。保存后可以导出 MIDI。',
      explain: '《开灯·鼓的密度》已保存：主歌四分、副歌八分，底鼓与军鼓不动。副歌的“更密”来自闭镲密度，而不是把速度变快。',
      successTitle: '《开灯·鼓的密度》写好了',
    }, ['先复制第 1 小节到第 2 小节。', '只修改第 2 小节闭镲：每个正拍之间再补一格，成为八分密度。']),
    summary({
      prompt: '用一句话说说：把闭镲从四分改成八分，鼓的密度怎样变？为什么这能让副歌更有推动？',
      starters: ['闭镲从……变成……，密度……；', '底鼓与军鼓……；', '主歌用……、副歌用……，我保存的《开灯·鼓的密度》……。'],
      sample: '闭镲从每拍一下变成每半拍一下，密度翻倍；底鼓与军鼓骨架不变，因此更强的推动来自更细的细分与更密的表面，而不是速度或拍号变化。',
      recap: ['鼓密度：同样时间里的击打数量', '闭镲四分→八分：密度翻倍', '骨架不变，用密度制造主歌→副歌的推动'],
      explain: '编曲里“推上去”常靠加密度，而不是单纯加大音量。鼓的密度是最先能被身体感受到的推动力。',
    }, ['先说清闭镲数量翻倍，再说底鼓/军鼓不动。', '“骨架不变，表面变密”是关键。']),
  ]),
};

/* 第 39 课 贝斯与鼓 */
const rootBassGroove = compactGroove('root');
const syncBassGroove = compactGroove('sync');
const syncBassDemo = BK({ bars: 2, chords: ['C', 'G'], texture: 'none', bassStyle: 'sync', drumEnergy: 1, barBeats: 4, bassVel: 0.64, bassOctave: 2 });
const bassDemoMix = BK({ bars: 2, chords: ['C', 'G'], texture: 'pad', bassStyle: 'sync', drumEnergy: 1, barBeats: 4, bassVel: 0.64, bassOctave: 2, octave: 3 });
const syncBassLine = [N(48, 0, 1), N(48, 1.5, 0.5), N(48, 2, 1), N(55, 3.5, 0.5)];
const syncBassLine2 = syncBassLine.map((e) => ({ ...e, start: e.start + 4 }));
const lesson39 = {
  id: 39, bpm: 96, timeSig: T, minutes: 20,
  altExplain: '贝斯不只是“每拍弹一下根音”。切分贝斯会提前、延后或在正拍之间探出来，跟底鼓咬在一起，让律动更有推力；它少占中频、音头清楚，也给歌声留出频率空间。',
  review: R('贝斯采用切分节奏，并和底鼓互相咬合，主要作用是什么？', ['让低音更有律动推动力，同时给歌声留出频率空间', '让贝斯的音高变成和弦', '把拍号从 4/4 改成 3/4'], 0, '切分贝斯在正拍之间进出，与底鼓一起推动律动；频段与节奏让出空间，歌声就不被低音压住。', { events: syncBassDemo, bpm: 96, show: 'none' }),
  flow: flow6([
    cmp({
      variants: [
        { name: 'A 版：低音只弹长根音', events: rootBassGroove },
        { name: 'B 版：低音跟着底鼓切分', events: syncBassGroove },
      ],
      question: '两版鼓和和声相同。哪一版的低音更有切分与推动感？',
      options: ['A 版：低音只在正拍上拉长', 'B 版：低音在正拍与正拍之间穿插，跟底鼓咬合', '两版低音完全一样'], answer: 1,
      explain: 'B 版让低音在正拍之间提前或延后出现，节奏与底鼓互相咬合，推动感更强；A 版每小节一个长根音，稳但不动。',
      errorType: '节拍',
      blindTip: '只追低音：是一长条不动，还是一下一下在拍子里“钻来钻去”？',
    }, ['脚继续均匀点拍：A 版低音不动，B 版低音会抢在拍点前后出现。', '底鼓和鼓组两版相同，只有贝斯节奏不同。']),
    demo({
      events: bassDemoMix, bpm: 96, views: ['roll'], beatWidth: 70,
      caption: '和弦长铺底 + 切分贝斯 + 轻鼓',
      question: '切分贝斯在这段里怎样与底鼓配合？',
      options: ['低音在正拍之间提前/延后出现，与底鼓一起推动；同时让出中频', '每一拍都只弹一个很长的根音，完全不动', '贝斯静音，只剩鼓'], answer: 0,
      explain: '切分贝斯把低音分散到正拍之间，与底鼓的落点互相穿插，产生推动；它不长期占满中频，歌声就有空间。',
      tip: '看卷帘底部的长音：它们不是只在每小节开头出现，而是分散在拍与拍之间。',
    }, ['数正拍：1、2、3、4；听贝斯有没有在正拍之间出现。', '切分贝斯与底鼓互相咬合，不是和歌声争中频。']),
    comp({
      task: '写一小节切分贝斯：第 1、3 拍（0、2）落根音 <b>C3</b>（一拍），第 2 拍后半（1.5）再补一个半拍的 C3，第 4 拍后半（3.5）落到五度 <b>G3</b>（半拍）。',
      subtask: '前两个根音已经写好。时值选“半拍”，点时间尺的 1.5 与 3.5 位置。',
      beats: 4, bpm: 96, durations: [0.5, 1], range: [48, 67], labels: true, newDur: 0.5,
      seed: [N(48, 0, 1), N(48, 2, 1)],
      target: syncBassLine,
      explain: '根音 C3 在正拍稳稳落下，又在 1.5 处提前探出；第 4 拍后半的五度 G3 把律动推向下一小节。这就是切分贝斯的基本样子。',
      successTitle: '切分贝斯骨架写好了',
    }, ['时值先选 0.5 拍。', '在起点 1.5 处点一下并按 C3（48）；在 3.5 处点一下并按 G3（55）。']),
    quiz({
      questions: [
        { prompt: '这段鼓与贝斯里，低音最明显的特点是什么？', events: syncBassDemo, show: 'none', requirePlay: true, options: ['低音落在正拍之间，与底鼓咬合推动律动', '低音只在每小节第一拍响一个长音', '没有低音'], answer: 0, explain: '切分贝斯不仅落在正拍，还在拍与拍之间穿插，与底鼓形成推动。' },
        { prompt: '给歌声留“频率空间”，伴奏最该做的是？', events: bassDemoMix, show: 'none', requirePlay: true, options: ['让贝斯与和弦少占中频，必要时降低音量或简化节奏', '把贝斯和鼓都推到最大', '把歌声音量降到听不见'], answer: 0, explain: '主唱主要在中频与中高频。低音别长期占满中低频，和弦织体别太厚，歌声才会清楚。' },
        { prompt: '独听（Solo）贝斯与鼓时，主要检查什么？', events: syncBassDemo, show: 'none', options: ['贝斯与底鼓在节奏上对位、低频不互相顶住', '贝斯一定比军鼓响', '必须删除军鼓'], answer: 0, explain: '独听是为了检查低频层的分工：底鼓给音头、贝斯给持续音高与切分，两者要互相让位。' },
      ],
    }, ['先只追低音，看它是否出现在拍与拍之间。', '“留频率空间”不是让所有声音变小，而是减少占满的中低频。', '独听贝斯与鼓，查节奏是否对齐、低频是否互挤。']),
    comp({
      task: '把切分贝斯写满两小节：第 1 小节已写好；第 2 小节照同样节奏，<b>C3 于 4、5.5、6</b>，<b>G3 于 7.5</b>，短音都半拍。',
      subtask: '把时值选为 0.5 拍，起点 5.5 与 7.5 处分别加 C3 与 G3；4.0 与 6.0 处加一拍的 C3。',
      beats: 8, bpm: 96, durations: [0.5, 1], range: [48, 67], labels: true, newDur: 0.5,
      seed: syncBassLine.slice(),
      target: [...syncBassLine, ...syncBassLine2],
      saveWork: { title: '切分贝斯', kind: 'melody' },
      explain: '两小节切分贝斯已经写完：根音在正拍站稳，五度在后半拍向上顶。《切分贝斯》已保存，在真编曲里把它分配给贝斯音源、再和鼓一起复核。',
      successTitle: '《切分贝斯》写好了',
    }, ['第二小节起点是 4.0：C3（一拍）在 4.0 和 6.0。', 'C3 半拍在 5.5；G3 半拍在 7.5。']),
    summary({
      prompt: '用一句话说说：切分贝斯怎样让律动有推动？为什么它还要“给歌声留出频率空间”？',
      starters: ['切分贝斯会把低音放在……；', '它和底鼓……；', '留频率空间的意思是……。'],
      sample: '切分贝斯把低音提前或延后到正拍之间，与底鼓互相咬合推动律动，同时少占中频、简化持续音，让歌声有清楚的频率空间。',
      recap: ['切分贝斯：正拍之间穿插，跟底鼓咬合', '贝斯与鼓分工：音头、持续音与低频让位', '不压住歌声：留中频与中低频空间'],
      explain: '“有推动”与“留空间”不矛盾：把低频的节奏做好、频段让清楚，歌声和律动可以同时成立。',
    }, ['先解释切分贝斯在正拍之间出现、与底鼓咬合。', '再说“留空间 = 少占中低频，不把歌声盖住”。']),
  ]),
};

/* 第 40 课 和弦织体 */
const padVariant = [CB('C', 0, 4, { octave: 3, vel: 0.5, instrument: 'pad' }), CB('G', 4, 4, { octave: 3, vel: 0.5, instrument: 'pad' })];
const arpVariant = [CA('C', 0, 4, { octave: 4, vel: 0.5 }), CA('G', 4, 4, { octave: 4, vel: 0.5 })];
const blockVariant = [CB('C', 0, 4, { octave: 4, vel: 0.5 }), CB('G', 4, 4, { octave: 4, vel: 0.5 })];
const lesson40 = {
  id: 40, bpm: 84, timeSig: T, minutes: 20,
  altExplain: '织体就是“和弦用什么形状、多密的节奏铺在旋律下”。长铺底安静、柱式有节拍、分解和弦流动。副歌可以更满，但主歌歌词密时，太满的织体会把字盖住；比较不同织体前先把音量调成一样响。',
  review: R('在“等响度”条件下比较不同和弦织体，是为了什么？', ['排除音量差别，只听织体对歌词清晰度与氛围的影响', '让和弦音高变高', '让速度变快'], 0, '先等响度，才不会被“哪个更响”骗到，能公平判断织体是否遮蔽歌词。', { events: mixOf(verseA4(), 4, 1), bpm: 84, show: 'none' }),
  flow: flow6([
    cmp({
      variants: [
        { name: '甲版：长铺底', events: padVariant },
        { name: '乙版：分解流动', events: arpVariant },
        { name: '丙版：柱式', events: blockVariant },
      ],
      question: '哪一版把和弦音依次弹出，形成流动的分解织体？',
      options: ['甲版：长铺底', '乙版：分解流动', '丙版：柱式'], answer: 1,
      explain: '甲版和弦长久保持（长铺底）；丙版整块同时发声（柱式）；乙版把 C、E、G 依次弹出、持续流动，是分解织体。',
      errorType: '输出',
      blindTip: '听声音是一个长块、整齐的柱块，还是连续流动的一颗颗音？',
    }, ['甲版声音久久保持；丙版一按下去同时响；乙版一颗颗流动。', '只有乙版把和弦依次拆开。']),
    demo({
      events: sortEvents([...mixOf(verseA4(), 4, 0, 0), ...mixOf(chorusA4(), 4, 2, 16)]),
      bpm: 84, views: ['roll'], beatWidth: 56,
      question: '从长铺底换到密集分解+满鼓，歌词清晰度可能发生什么变化？',
      options: ['伴奏更密，可能盖住歌词；需要在等响度下比较后决定', '一定更清楚，因为伴奏更响', '旋律音高会变高'], answer: 0,
      explain: '伴奏的声部越多、越密，占用中频越多，会遮蔽人声与歌词。密集织体适合把副歌推上去，但主歌歌词密时，留空的长铺底或稀疏分解常常更清楚。',
      tip: '看卷帘：前 16 拍（长铺底）方块少而长；后 16 拍（密集分解+满鼓）方块变多、变短。',
    }, ['前后两段的旋律与和弦进行相同，只有织体、能量不同。', '密 = 方块多而短；疏 = 方块少而长、留白多。']),
    quiz({
      questions: [
        { prompt: '这段伴奏的织体更接近哪一种？', events: mixOf(verseA4(), 4, 0), show: 'none', requirePlay: true, listenHint: '一段和弦铺得很长，鼓与贝斯很少。', options: ['长铺底：和弦长久保持，中间少有新起音', '柱式：每拍都有整齐的和弦重击', '密集分解：八分音符不断流动'], answer: 0, explain: '长铺底的和弦保持时间长、动作少；它不抢话，常给主歌留出空间。' },
        { prompt: '这段伴奏的织体更接近哪一种？', events: mixOf(verseA4(), 4, 1), show: 'none', requirePlay: true, listenHint: '和弦音一颗颗流动，还有轻鼓与根音贝斯。', options: ['分解和弦织体：流动，密度中等', '长铺底：几小节不换和弦动作', '没有伴奏，只有旋律'], answer: 0, explain: '分解和弦让和弦音依次出现，有轻轻的流动感；配上鼓与贝斯，比长铺底更有推动。' },
        { prompt: '比较三种织体时，为什么先要让它们“等响度”？', events: mixOf(chorusA4(), 4, 2), show: 'none', options: ['排除音量差，公平判断哪种织体更清楚或更遮歌词', '让三种织体音高一样', '让速度一样快'], answer: 0, explain: '更响的版本会被误认为更好。先把音量调到听起来一样响，才能比较织体本身对歌词与氛围的影响。' },
      ],
    }, ['长铺底 = 方块少而长；稀疏分解 = 方块依次出现；密集分解 = 方块更多更短。', '“等响度”就是先把响度调平，再比较音色/织体。']),
    quiz({
      questions: [
        { prompt: '副歌伴奏太满，歌词被盖住。最先应该尝试什么？', events: mixOf(chorusA4(), 4, 2), show: 'none', requirePlay: true, options: ['把伴奏织体变疏或降低伴奏音量，再看歌词是否清楚', '把歌曲速度加快一倍', '把歌声音高降八度'], answer: 0, explain: '先减少遮蔽：简化织体、降低伴奏密度或音量，再判断歌词清晰度；速度与音高不是这个问题的主因。' },
        { prompt: '等响度比较后，选择织体的第一标准是？', options: ['既托住旋律和情绪，又让歌词听得清；在副歌可以适当加满', '音符越多越好', '音量推得越高越好'], answer: 0, explain: '织体是为人声和情绪服务的；满与疏都要有理由，而不是“越多越高级”。' },
        { prompt: '下面这段比较“稀疏”的织体，更可能是为了什么？', events: mixOf(verseA4(), 4, 0), show: 'none', requirePlay: true, options: ['给歌词留呼吸，让主歌不抢话', '让鼓更密', '让旋律消失'], answer: 0, explain: '长铺底或稀疏织体减少动作与中频占据，让歌词更清楚，也为副歌的加满留出对比空间。' },
      ],
    }, ['先找“歌词被盖住”的解决办法：简化伴奏或调低音量。', '好的织体选择 = 情绪与歌词清晰度都照顾到。']),
    blocks({
      bars: 8, bpm: 84, backing: sectionBacking,
      sections: [
        {
          id: 'verse', name: '主歌', bars: 4, role: '歌词密集，需要清楚',
          prompt: '给主歌选一种织体与能量：主歌应当托住歌词，还是先把空间用满？',
          options: [
            { id: 'v-flow', label: '分解八分 · 能量 1', desc: '和弦流动，鼓与贝斯较轻，主歌有推动但不盖词', events: verseA4(), energy: 1, tag: '流动' },
            { id: 'v-full', label: '长铺底 + 满鼓 · 能量 2', desc: '铺得很满，可能遮住歌词，也少了副歌上升空间', events: verseB4(), energy: 2, tag: '更满' },
          ],
        },
        {
          id: 'chorus', name: '副歌', bars: 4, role: '情绪推上去',
          prompt: '给副歌选织体：应该更满、更亮，还是保持克制？',
          options: [
            { id: 'c-full', label: '分解八分 + 满鼓 · 能量 2', desc: '更密更亮，把副歌推上去', events: chorusA4(), energy: 2, tag: '推上去' },
            { id: 'c-sparse', label: '稀疏分解 · 能量 1', desc: '留白很多，但和主歌的对比不够明显', events: chorusB4(), energy: 1, tag: '克制' },
          ],
        },
      ],
      saveWork: { title: '开灯·织体', kind: 'arrangement' },
      task: '为《开灯》的 4 小节主歌 + 4 小节副歌各选一种织体：<b>主歌要清楚，副歌要推上去</b>。两段都选好会自动播放并保存《开灯·织体》。',
      subtask: '主歌通常别太满，副歌才推得上去；副歌也不一定越响越好，重点是织体与能量对比。',
      explain: '主歌用较轻的分解八分留出歌词空间，副歌用更密的织体与鼓推上去——织体是可以用耳朵比较的编配选择。《开灯·织体》已保存。',
      successTitle: '《开灯·织体》选好了',
      tip: '先各点一个方案听；段落的能量数字越高，自动伴奏越满。没有唯一答案，但主歌选“能量 2”再让副歌“能量 2”会缺少对比。',
    }, ['先看两段的说明：主歌要清楚，因此别一上来就把能量用满。', '两段都选好后会自动核对；若不确定，先听一个方案再换。']),
    summary({
      prompt: '用一句话说说：长铺底、稀疏/密集分解与柱式织体各有什么特点？为什么比较时要“等响度”？',
      starters: ['长铺底听起来……，分解听起来……，柱式……；', '歌词密的时候，我会选……；', '等响度比较是为了……。'],
      sample: '长铺底是和弦长时间保持、留白多；分解把和弦音依次弹出，可疏可密；柱式是整块同时响、节拍感强。比较前先等响度，才能公平听出织体是否遮住歌词。',
      recap: ['织体 = 和弦的排列与节奏密度', '长铺底留白、分解流动、柱式齐整', '先等响度再比较；主歌清楚，副歌可更满'],
      explain: '织体不是“多就是好”，而是为旋律和歌词服务。会选疏密，是编曲里最实用的能力之一。',
    }, ['先说三种织体的差别，再说等响度的理由。', '举例：主歌长铺底、副歌密集分解。']),
  ]),
};

/* 第 41 课 段落过渡 */
const transExampleEvents = sortEvents([
  ...SEQ([60, 62, 64, 67], { dur: 0.95 }),
  ...SEQ([64, 62, 64], { dur: 0.95, start: 4 }),
  ...SEQ([69, 71, 72, 76], { dur: 0.95, start: 8.5 }),
]);
const mainA4 = verseA4();
const mainOnly1Bar = [N(67, 0, 2.4, 0.78)];
const fillTrans1 = [N(67, 0, 1.8, 0.78), N(69, 2, 0.25, 0.72), N(71, 2.25, 0.25, 0.74), N(72, 2.5, 0.25, 0.76), N(74, 2.75, 0.25, 0.78), N(74, 3.2, 0.8, 0.82)];
const earlyTrans1 = [N(60, 0, 0.9, 0.8), N(64, 1, 0.9, 0.8), N(67, 2, 0.9, 0.8), N(72, 3, 0.95, 0.84)];
const lesson41 = {
  id: 41, bpm: 84, timeSig: T, minutes: 20,
  altExplain: '段落过渡就是“进下一段之前的那一步”。可以是停半拍留白（呼吸），可以加一句短鼓花（预告），也可以让下一段旋律提前一点抢进来（牵引）。三种都能用，关键是只选一个、为下一段服务。',
  review: R('主歌进入副歌之前，哪一种做法属于“短鼓花”过渡？', ['在主歌末尾加入短促的鼓点变化，提示副歌要到', '把主歌整段静音', '把副歌整体移高一个八度'], 0, '鼓花是放在乐句末尾的短鼓点变化；静音与移调不是过渡手法本身。', { events: [N(60, 0, 0.8), N(62, 1, 0.8), N(64, 2, 0.8), N(67, 2.8, 0.3, 0.72, 'drum'), N(67, 3.2, 0.3, 0.76, 'drum'), N(67, 3.6, 0.3, 0.82, 'drum')], bpm: 84, show: 'none' }),
  flow: flow6([
    { ...quiz({
      questions: [{ prompt: '主歌最后一句结束，想给副歌留一点呼吸，下面哪种做法是“停顿式过渡”？', events: [N(64, 0, 1), N(67, 1, 1), N(72, 2, 1), N(69, 3, 0.75)], show: 'roll', options: ['把主歌句尾收住，留半拍空白，再进副歌', '在主歌结尾塞满十六分音符', '把副歌速度突然减半'], answer: 0, explain: '收住句尾并留出空白，耳朵会有“吸一口气”的期待，这就是停顿式过渡。' }],
    }), title: '先想一想', brief: '段落之间怎样“留一口气”？' },
    demo({
      events: transExampleEvents, bpm: 84, views: ['roll', 'jianpu'], beatWidth: 86,
      question: '第 4 小节末尾到第 5 小节之前留出的半拍空白，在过渡里起什么作用？',
      options: ['停顿、呼吸，让后面的进入更有期待', '表示音乐漏了一个音，必须立刻填满', '让调性改变'], answer: 0,
      explain: '空白（休止）不会让音乐变弱，反而把前面的声音收住，让听者期待下一段进来。这里主歌在末拍收住，副歌在第 5 小节稍后进入。',
      tip: '看卷帘：第二行中间有一段没有方块的空白，然后才是上行进入的高音。',
    }, ['找中间那段空白：不发声也是过渡的一部分。', '空白让下一段更清晰地被听见。']),
    quiz({
      questions: [
        { prompt: '乐句末尾、下一段进来之前的一小串鼓点变化，叫作？', events: [N(60, 0, 0.8), N(62, 1, 0.8), N(64, 2, 0.8), N(67, 3, 0.8)], show: 'jianpu', options: ['鼓花', '分解和弦', '移调'], answer: 0, explain: '鼓花一般放在段落结尾，用短促的鼓点或音符上行提示“下一段要来了”。' },
        { prompt: '让副歌开头比预计的小节线提前一点点进入，这种过渡手法叫？', events: transExampleEvents, show: 'none', requirePlay: true, options: ['提前进入', '静音', '量化'], answer: 0, explain: '提前进入会让下一段被“拉”进来，制造期待与连接；它只提前一点，不会改变整段拍速。' },
        { prompt: '选择一种过渡方式时，最合理的原则是？', options: ['为下一段服务、只选一个清楚的方案，并保留对照', '把停顿、鼓花、提前进入全都叠在一起', '过渡越长越复杂越好'], answer: 0, explain: '过渡是桥，不是另一首歌。一次只试一个清楚的手法，比较哪个让主歌到副歌最自然。' },
      ],
    }, ['“停顿”靠空白，“鼓花”靠句尾短鼓点，“提前进入”靠抢半拍。', '一次只选一种过渡，别全叠在一起。']),
    quiz({
      questions: [
        { prompt: '主歌结束落在 Sol，想让副歌被自然“拉”进来，哪种过渡最合适？', options: ['让副歌旋律提前半拍进入', '把主歌再重复八小节', '把全曲音量突然调小'], answer: 0, explain: '提前进入让下一段动机在段尾先探出来，像一只手把听者拉进副歌。' },
        { prompt: '鼓花最适合放在什么位置？', options: ['过渡的末尾、下一段开始之前', '主歌第一句之前', '整首歌结束之后'], answer: 0, explain: '鼓花是提示，因此要放在段尾、下一段进来前，才会有指向感。' },
        { prompt: '比较三种过渡方案时，为什么一次只听一种？', options: ['才能判断是哪一种手法在起作用', '因为软件只允许一种', '其他方案会被自动删除'], answer: 0, explain: '一次只改一个变量，才能听出过渡的效果；叠在一起就分不清是谁在起作用。' },
      ],
    }, ['主歌→副歌想被“拉”过去：提前进入；句尾加短鼓点：鼓花；留白：停顿。', '三种方案各自单独试听再选。']),
    blocks({
      bars: 9, bpm: 84, backing: sectionBacking,
      sections: [
        {
          id: 'verse', name: '主歌', bars: 4, role: '先铺陈',
          prompt: '主歌用较轻的分解织体，给过渡留出空间。',
          options: [{ id: 'v1', label: '主歌 A：分解八分 · 能量 1', desc: '有流动但不过分密，最后落在 Sol 附近', events: mainA4, energy: 1, tag: '铺陈' }],
        },
        {
          id: 'trans', name: '过渡', bars: 1, role: '只选一个过渡手法',
          prompt: '停顿半拍 / 短鼓花 / 提前进入，只能选一种。点选后可以听整段。',
          options: [
            { id: 't-stop', label: '停顿半拍', desc: '主歌句尾收住，留白，让副歌自己走进来', events: mainOnly1Bar, energy: 0, tag: '呼吸' },
            { id: 't-fill', label: '短鼓花', desc: '末尾一串短音上行预告，推动副歌进入', events: fillTrans1, energy: 2, tag: '推动' },
            { id: 't-early', label: '旋律提前进入', desc: '把副歌动机放进过渡小节，抢一点先机', events: earlyTrans1, energy: 1, tag: '牵引' },
          ],
        },
        {
          id: 'chorus', name: '副歌', bars: 4, role: '把情绪推上去',
          prompt: '副歌选更满的织体与能量。',
          options: [
            { id: 'c-full', label: '副歌：密集分解 + 满鼓', desc: '能量 2，更亮更密', events: chorusA4(), energy: 2, tag: '推上去' },
            { id: 'c-open', label: '副歌：稀疏分解', desc: '能量 1，留白比较多', events: chorusB4(), energy: 1, tag: '克制' },
          ],
        },
      ],
      saveWork: { title: '开灯·过渡', kind: 'arrangement' },
      task: '为《开灯》的主歌（4 小节）→ 过渡（1 小节）→ 副歌（4 小节）选配。主歌用轻分解；<b>过渡只选一种</b>：停顿半拍、短鼓花或旋律提前进入；副歌用更满的织体。全部选好后保存《开灯·过渡》。',
      subtask: '过渡段落只有 1 小节，三个选项就是三种不同的桥。没有唯一标准答案；先分别试听再决定。',
      explain: '主歌 → 过渡 → 副歌。不同的过渡把听者用不同方式带到副歌：呼吸、预告或牵引。《开灯·过渡》已保存，可以对比三种桥的感觉。',
      successTitle: '《开灯·过渡》搭好了',
      tip: '每段都选上才会自动核对。过渡三种方案都可以，选你听起来最自然的那个。',
    }, ['把主歌、过渡、副歌三段的按钮都选上。', '过渡只能选一个：停顿（留白）/ 鼓花（推动）/ 提前进入（牵引）。']),
    summary({
      prompt: '用一句话说说：停顿半拍、短鼓花、旋律提前进入三种过渡各有什么作用？只选一种的原因是什么？',
      starters: ['停顿半拍让……；短鼓花让……；提前进入让……；', '我选的过渡是……，因为……；', '一次只试一种是为了……。'],
      sample: '停顿半拍用留白让人期待；短鼓花用句尾的短鼓点预告下一段；提前进入用下一段的动机抢半拍，把听者拉过去。三种都有效，但一次只选一种才听得出是谁在起作用。',
      recap: ['停顿 = 留白呼吸', '鼓花 = 段尾短鼓点预告', '提前进入 = 下一段动机抢进；三者一次选一种'],
      explain: '过渡是连接主歌与副歌的桥。桥不需要长，关键是让听者“想继续听下去”。',
    }, ['分别说三种过渡的一个作用，再写你选的方案和理由。', '强调“一次只听一种”的原因。']),
  ]),
};

/* 第 42 课 小作品《开灯》 */
const lesson42Review = R('在《开灯》的主歌与副歌之间，编配能量一般怎样安排才更有推动？', ['主歌较疏较稳，副歌音区更高、鼓更密、和弦更满', '主歌满编，副歌突然变空', '两段完全一样，没有变化'], 0, '主歌留出空间，副歌提高音区、加密鼓点、加满和弦，才能形成向上的推动；两段一样就没有对比。', { events: mixOf(chorusA4(), 4, 2), bpm: 84, show: 'none' });
const verseSketchSections = [
  {
    id: 'verse', name: '主歌（草稿）', bars: 4, role: '铺陈，别抢满',
    prompt: '主歌：选一个较疏、能听清歌词的编配。',
    options: [
      { id: 'v1', label: '主歌 A：分解八分 · 能量 1', desc: '流动但克制，给副歌留空间', events: verseA4(), energy: 1, tag: '较疏' },
      { id: 'v2', label: '主歌 B：满鼓满铺 · 能量 2', desc: '一上来就很满，副歌就推不动了', events: verseB4(), energy: 2, tag: '偏满' },
    ],
  },
  {
    id: 'chorus', name: '副歌（草稿）', bars: 4, role: '更亮、更密、动机还在',
    prompt: '副歌：选一个比主歌更亮更密、但仍听得出《开灯》动机的编配。',
    options: [
      { id: 'c1', label: '副歌 A：高音区 + 满鼓 + 满和弦 · 能量 2', desc: '保留动机轮廓，把音区、鼓密度与和弦加满', events: chorusA4(), energy: 2, tag: '推上去' },
      { id: 'c2', label: '副歌 B：稀疏分解 · 能量 1', desc: '更轻更空，但和主歌相比没被推起来', events: chorusB4(), energy: 1, tag: '克制' },
    ],
  },
];
const full42Sections = [
  {
    id: 'verse', name: '主歌', bars: 8, role: '铺陈故事与动机',
    prompt: '主歌要保留《开灯》的动机与歌词空间。应该选较疏的主歌，还是一上来就满编？',
    options: [
      { id: 'v1', label: '主歌 A：分解八分 + 轻鼓，保留动机', desc: '中低音区，动机清楚，给副歌留空间', events: verseA8(), energy: 1, tag: '铺陈' },
      { id: 'v2', label: '主歌 B：更满的分解与满鼓', desc: '密度高，一开始就很满，副歌不易再推上去', events: verseB8(), energy: 2, tag: '偏满' },
    ],
  },
  {
    id: 'chorus', name: '副歌', bars: 8, role: '推上去，同时听得出动机',
    prompt: '副歌要把音区、鼓点与和弦推上去，同时保留《开灯》的动机形状。选哪一版？',
    options: [
      { id: 'c1', label: '副歌 A：高音区动机 + 密集鼓与满和弦', desc: '动机升到更高音区；闭镲加密、贝斯脉动、和弦更满', events: chorusA8(), energy: 2, tag: '更高更密' },
      { id: 'c2', label: '副歌 B：中低音区、稀疏分解', desc: '更轻更空，但对比之下副歌没有被推上去', events: chorusB8(), energy: 1, tag: '克制' },
    ],
  },
];
const reason42 = { label: '写一句修改理由：你为什么这样安排主歌与副歌？', placeholder: '例如：主歌保留动机与留白；副歌保留动机轮廓但把音区提高、闭镲加密、和弦更满，让情绪更亮、更有推动。', minLength: 8 };
const lesson42 = {
  id: 42, bpm: 84, timeSig: T, minutes: 28,
  altExplain: '《开灯》是一首 16 小节的小歌：8 小节主歌 → 8 小节副歌。主歌要把动机说清楚、给歌词留空间；副歌要保留同一个动机的轮廓，但提高音区、加密鼓点、把和弦铺满，让情绪“开灯”。写完后写一句修改理由，说明为什么这样安排。',
  review: lesson42Review,
  flow: flow6([
    cmp({
      variants: [
        { name: 'A 版：较轻的主歌铺陈', events: verseMix4(verseA4()) },
        { name: 'B 版：更亮更密的副歌段落', events: chorusMix4(chorusA4()) },
      ],
      question: '哪一版更像副歌：音区更高、鼓更密、和弦更满？',
      options: ['A 版：音区中低、配器较疏', 'B 版：高音区、密集鼓点与满和弦', '两版能量完全一样'], answer: 1,
      explain: 'B 版使用更高音区的动机、更密的鼓与更满的和弦，把情绪推上去；A 版是较轻的主歌织体。副歌的“高”与“密”要建立在主歌的“低”与“疏”对比之上。',
      errorType: '音高',
      blindTip: '听哪一版让你想坐直、音量变大：哪一版音区更高、闭镲更密？',
    }, ['A 版旋律在 C4–G4 附近，B 版升到 C5–G5 附近。', 'B 版鼓点更密、和弦更满。']),
    demo({
      events: sortEvents([...mixOf(verseA4(), 4, 1, 0), ...mixOf(chorusA4(), 4, 2, 16), ...mixOf(chorusA4(), 4, 2, 32), ...mixOf(verseA4(), 4, 1, 48)]),
      bpm: 84, views: ['roll'], beatWidth: 42,
      question: '副歌和主歌相比，哪些变化把它推上去了？',
      options: ['音区升高、鼓更密、和弦更满，同时保留动机轮廓', '速度突然变慢、鼓变少', '只有歌词变长，音乐没变'], answer: 0,
      explain: '副歌把主歌的动机移到更高音区，加上更密的闭镲/鼓与更满的和弦，所以听起来更亮、更推；节奏动机仍然认得出，统一来自同一个动机。',
      tip: '对照主歌与副歌的方块：高低位置整体更高（音区），方块更多更密（节奏与和弦），但开头的动机形状一样。',
    }, ['先听最响的阶段：音区更高、鼓更密、和弦更满。', '再找动机：它没有消失，只是变了音区与密度。']),
    quiz({
      questions: [
        { prompt: '这段编配的能量更接近主歌还是副歌？', events: mixOf(verseA4(), 4, 1), show: 'none', requirePlay: true, listenHint: '分解八分与轻鼓，音区中低。', options: ['主歌：较疏较稳，给歌词留空间', '副歌：高音区、鼓密、铺满', '两者都不是，没有伴奏'], answer: 0, explain: '能量 1 的主歌织体较轻：分解八分、轻鼓与根音贝斯，为副歌留出了上升空间。' },
        { prompt: '这段比前一段更亮更密。它多了什么？', events: mixOf(chorusA4(), 4, 2), show: 'none', requirePlay: true, listenHint: '高音区、密鼓、满和弦。', options: ['更高的音区、更密的鼓与更满的和弦', '更慢的速度和更少的鼓', '完全没有旋律'], answer: 0, explain: '副歌推进通常靠音区升高、鼓密度增加、和弦与贝斯更满，并且保留动机轮廓来保持统一。' },
        { prompt: '写“修改理由”时最该写清什么？', options: ['我改了什么、为什么改，以及想让听感变成怎样', '软件版本号与插件名称', '歌曲一共多少字节'], answer: 0, explain: '修改理由是给未来的自己与听者的说明：例如“主歌留白，副歌升八度并加密鼓点，让情绪更亮更推”。' },
      ],
    }, ['先听能量：较疏 = 主歌，更满更亮 = 副歌。', '副歌的变化通常有三样：音区、鼓密度、和弦厚度。', '修改理由 = 改了什么 + 为什么 + 想要的效果。']),
    blocks({
      bars: 8, bpm: 84, backing: sectionBacking,
      sections: verseSketchSections,
      reason: { label: '写一句理由：你为什么这样选择主歌与副歌？', placeholder: '例如：主歌较疏，副歌提高音区并加密鼓点，让情绪推上去。', minLength: 6 },
      suggested: { verse: 'v1', chorus: 'c1' },
      suggestedReason: '主歌用较疏的分解八分保留歌词空间；副歌把动机移到更高音区并加密鼓点与和弦，让情绪更亮更推。',
      task: '不看操作提示，自己搭一段 4 小节主歌 + 4 小节副歌的草稿：主歌较疏、副歌更亮更密，并写一句你的修改理由。',
      subtask: '两段都选好后，写下至少 6 个字的修改理由，再点“确认并保存编配”。',
      explain: '这段草稿已经按“主歌铺、副歌推”的思路搭好。到本课最后一步，你会把每一段扩成 8 小节，写成《开灯》。',
      successTitle: '草稿搭好了，理由写清楚了',
      tip: '主歌选能量 1 的 A；副歌选音区高、能量 2 的 A。理由写“主歌留空间，副歌提高音区、加密鼓点让情绪推上去”。',
    }, ['两个段落都选上，再写两段编配的理由。', '参考：主歌能量 1 留空间；副歌能量 2、音区更高更密，情绪被推上去。']),
    blocks({
      bars: 16, bpm: 84, backing: sectionBacking,
      sections: full42Sections,
      reason: reason42,
      suggested: { verse: 'v1', chorus: 'c1' },
      suggestedReason: '主歌保留动机与留白，用较疏的分解八分与轻鼓铺陈；副歌保留同一个动机轮廓，把音区升高、闭镲与鼓加密、和弦更满，让情绪更亮、更有推动。',
      saveWork: { title: '开灯', kind: 'arrangement' },
      task: '写《开灯》：<b>8 小节主歌 + 8 小节副歌</b>。主歌保留动机、铺陈而较疏；副歌把动机推上去但不要丢掉它。选好后写下至少 8 个字的修改理由，再确认保存。',
      subtask: '副歌可以升高音区、加密鼓点、加满和弦——但记得留住《开灯》的动机，让整首歌既熟悉又更亮。',
      explain: '《开灯》写好了：主歌与副歌保留了同一个动机，副歌在音区、鼓密度与和弦厚度上升级，把情绪点亮。修改理由也随作品一起保存了。',
      successTitle: '《开灯》写好了',
      tip: '主歌 A（能量 1）、副歌 A（能量 2，高音区）是推荐骨架；理由写清“主歌留空间，副歌提高音区/加密鼓点/加满和弦”。',
    }, ['主歌 8 小节选能量 1 的较疏版本；副歌 8 小节奏更亮更密的版本。', '两段都选好后，写修改理由（至少 8 个字），再点“确认并保存编配”。']),
    summary({
      prompt: '用一句话说说：你怎样用“动机 + 能量对比”写出《开灯》的主歌与副歌？你的修改理由是什么？',
      starters: ['主歌我保留了……，用了……；', '副歌我保留了……，但把……推上去；', '我的修改理由是……。'],
      sample: '主歌用较疏的分解八分与轻鼓把《开灯》动机说清楚；副歌保留动机轮廓，把音区提高、闭镲与鼓加密、和弦更满，让情绪亮起来；修改理由是“主歌留空间，副歌更亮更推”。',
      recap: ['主歌铺陈、较疏；副歌更亮更密', '用同一动机把两段统一起来', '修改理由写清“改了什么、为什么、什么效果”'],
      explain: '编曲不是把每一段都写满，而是安排能量的起伏。下一单元，我们会把你编好的《开灯》做混音、留余量，做成能交付的成品。',
    }, ['先说主歌、副歌各自怎么安排，再复述你写的理由。', '提到“保留动机”和“副歌更亮更密”是关键。']),
  ]),
};

export const plansU7 = { 37: lesson37, 38: lesson38, 39: lesson39, 40: lesson40, 41: lesson41, 42: lesson42 };
