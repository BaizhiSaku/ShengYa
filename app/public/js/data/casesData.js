// 声芽 · 案例实验室数据：先猜 → 再拆 → 最后改写（四案例）

import { N, SEQ, CB, BK, sortEvents } from './plan-helpers.js';

const phrase = (ps, start = 0, dur = 1, vel = 0.8, track = 'melody') => sortEvents(ps.map((p, i) => N(p, start + i * dur, dur, vel, track)));
const A = {
  id: 'A', title: '问与答', nameEn: 'Question & Answer', color: '#3f7c6a',
  tagline: '一句停在 Re，一句落回 Do：只差一个落脚点，语气就完全不同。',
  goal: '先盲猜哪一版更像“说完”，再拆开两句共享的动机与结尾落点，最后自己写一版开放结尾。',
  level: '第 16–17 课周边', minutes: 12,
  guess: {
    prompt: '同样一句旋律，答句结尾不同。听甲、乙两版，哪一版更像一个“答句”，收得更稳？',
    listenHint: '只比较最后一个音：哪一版让你觉得可以停下来了？',
    variants: [
      { label: '甲版 · 答句停在 Do', desc: '前 8 拍问句，接着答句回到 Do', events: sortEvents([...phrase([60, 62, 64, 67, 64, 62, 64, 62]), ...phrase([60, 62, 64, 67, 64, 62, 64, 60], 8)]) },
      { label: '乙版 · 答句停在 Sol', desc: '同样的动机，结尾停得更开放', events: sortEvents([...phrase([60, 62, 64, 67, 64, 62, 64, 62]), ...phrase([60, 62, 64, 67, 64, 62, 64, 67], 8)]) },
    ],
    options: ['甲版：答句停在 Do', '乙版：答句停在 Sol', '两版一样，分不出来'],
    answer: 0,
    explain: '甲版答句最后落回 C 大调主音 Do，收束最稳；乙版停在 Sol，更像还开放着、下一句还会来。两版前 8 拍问句完全一样，只差最后一个音。',
    retryTip: '只盯最后一个音：Do 像句号，Sol 像逗号。再分别听一次甲、乙的结尾。',
  },
  analyze: [
    { prompt: '问句停在哪个音？答句（甲版）停在哪个音？', events: sortEvents([...phrase([60, 62, 64, 67, 64, 62, 64, 62]), ...phrase([60, 62, 64, 67, 64, 62, 64, 60], 8)]), options: ['问句停 Re，答句停 Do', '问句停 Do，答句停 Re', '两句都停 Sol'], answer: 0, explain: '问句最后是 D（Re），没有落回主音，所以悬着；答句(甲版)最后落回 C（Do），所以有结束感。' },
    { prompt: '两句开头共享的动机是哪一串？', events: phrase([60, 62, 64, 67]), options: ['Do–Re–Mi–Sol', 'Sol–Mi–Re–Do', 'Mi–Fa–Sol–La'], answer: 0, explain: '两句前四拍都是 C4–D4–E4–G4，也就是 Do–Re–Mi–Sol。相同的开头让它们成为一对，结尾不同才形成问答。' },
    { prompt: '哪一种和弦进行最能托住甲版答句落回 Do 的结束感？', events: sortEvents([...phrase([60, 62, 64, 67]), ...BK({ bars: 4, chords: ['C', 'F', 'G', 'C'], texture: 'block', bassStyle: 'root', drumEnergy: -1, octave: 3, startBeat: 0 })]), options: ['C–F–G–C', 'C–G–Am–F', 'Am–F–G–Em'], answer: 0, explain: 'C–F–G–C 最后回到主和弦 C；旋律落在 C 时，和声也回到了 C，结束感更明确。C–G–Am–F 停在 F，更开放。' },
  ],
  rewrite: {
    prompt: '现在试着改写：保留问句的动机，把答句最后一个音从 Do 改成 Sol。下面哪一版是“只改落脚点、仍保留问答关系”的改写？',
    intro: '先听三个改写版本的雏形（音符与和弦都很简单），再选符合题意的一版；选对后可以保存自己的案例作品。',
    options: [
      { id: 'keep-qa-open', label: '保留问句 + 答句尾音改成 Sol', desc: '只改最后一个落脚点，前面动机与问句都不动', events: sortEvents([...phrase([60, 62, 64, 67, 64, 62, 64, 62]), ...phrase([60, 62, 64, 67, 64, 62, 64, 67], 8), ...BK({ bars: 4, chords: ['C', 'F', 'G', 'C'], texture: 'pad', bassStyle: 'root', drumEnergy: -1, octave: 3 })]), workEvents: sortEvents([...phrase([60, 62, 64, 67, 64, 62, 64, 62]), ...phrase([60, 62, 64, 67, 64, 62, 64, 67], 8), ...BK({ bars: 4, chords: ['C', 'F', 'G', 'C'], texture: 'pad', bassStyle: 'root', drumEnergy: -1, octave: 3 })]) },
      { id: 'delete-question', label: '删掉问句，只留下答句', desc: '动机与问答关系都一起消失了', events: phrase([60, 62, 64, 67, 64, 62, 64, 60], 8) },
      { id: 'shift-all-up', label: '整段升八度，但结尾仍是 Do', desc: '音区变了，落脚点没有改', events: sortEvents([...phrase([72, 74, 76, 79, 76, 74, 76, 74]), ...phrase([72, 74, 76, 79, 76, 74, 76, 72], 8)]) },
    ],
    correct: 'keep-qa-open',
    explain: '只有第一版保留了问句与答句共享的动机，并把答句从 Do 改成 Sol。结尾 Sol 没有落回主音，所以它比“停在 Do”更开放——不是错，只是另一种语气。',
    workTitle: '案例 A · 问与答（开放版）', workKind: 'melody', workBpm: 84,
    note: '案例 A 改写：保留 Do–Re–Mi–Sol 动机与问句停在 Re 的悬置感，把答句最后一个音从 Do 改为 Sol，比较开放与结束的差别。',
    transfer: {
      prompt: '迁移题：把答句最后一个音从 Do 改成 Sol 后，你最应该怎样判断它是否“改得好”？',
      options: ['再听整句，比较结尾感觉是更开放还是更想结束，确认这是不是自己想要的效果', '只要最后一个音变了就一定更好', '不用听，只要和原版不一样就对'], answer: 0,
      explain: '改写没有绝对“更好”，只有是否符合你的意图。先明确想改成什么效果，再听整句确认；只改音符不看结果，是盲改。',
    },
  },
};

const bVerseMel = phrase([69, 72, 76, 72, 69, 72, 74, 72, 65, 69, 72, 69, 67, 71, 74, 71], 0, 1, 0.78);
const bChorusMel = phrase([81, 84, 88, 84, 81, 84, 86, 84, 77, 81, 84, 81, 79, 83, 86, 83], 0, 1, 0.8);
const bChords = ['Am', 'F', 'C', 'G'];
const bBacking = (start, texture, bassStyle, energy, octave) => BK({ bars: 4, chords: bChords, texture, bassStyle, drumEnergy: energy, octave, barBeats: 4, startBeat: start, chordVel: 0.42, bassVel: 0.58 });
const bVerseMix = (start = 0) => sortEvents([...bVerseMel.map((e) => ({ ...e, start: e.start + start })), ...bBacking(start, 'arp', 'rootfifth', 1, 3)]);
const bChorusMix = (start = 0, mel = bChorusMel) => sortEvents([...mel.map((e) => ({ ...e, start: e.start + start })), ...bBacking(start, 'arp8', 'sync', 2, 4)]);
const B = {
  id: 'B', title: '霓虹路口', nameEn: 'Neon Crossing', color: '#4f6f9e',
  tagline: '一条夜里的街：主歌留出空间，副歌把鼓、贝斯与音区一起点亮。',
  goal: '先猜哪一版更像副歌，再拆开音区、鼓密度、切分贝斯与立体声的作用，最后选一份不遮歌词的编配改写。',
  level: '第 37–39、44 课周边', minutes: 14,
  guess: {
    prompt: '两版用了同一组和弦与同样的速度，只有编配不同。哪一版更像霓虹亮起的“副歌”？',
    listenHint: '副歌通常更亮、更推：你听到音区、鼓和贝斯的哪些变化？',
    variants: [
      { label: '甲版 · 较疏的主歌织体', desc: '中低音区，分解八分，轻鼓，根音贝斯', events: bVerseMix(0) },
      { label: '乙版 · 更亮更密的副歌织体', desc: '高音区，分解八分更密，切分贝斯，满鼓', events: bChorusMix(0) },
    ],
    options: ['甲版：较疏、中低音区', '乙版：更高音区、密鼓与切分贝斯', '两版能量完全一样'],
    answer: 1,
    explain: '乙版的主旋律升到高八度区域，鼓的密度提高，贝斯改成切分并与底鼓咬合，所以更像副歌的“点亮”。甲版则把中低音区与空间留给主歌。',
    retryTip: '先听音区：哪一版旋律更高？再听闭镲密度与低音是否在拍子间穿插。',
  },
  analyze: [
    { prompt: '乙版（副歌）比甲版更“推”，主要是哪三层的共同作用？', events: bChorusMix(0), options: ['更高音区 + 更密鼓 + 更满的和弦/切分贝斯', '更慢速度 + 更少鼓 + 更低音区', '只把总音量推大，其他都没变'], answer: 0, explain: '副歌的音符走到更高音区，鼓和闭镲密度增加，和弦织体更满，贝斯改为切分与底鼓咬合。三件事一起做，能量才真正抬起来。' },
    { prompt: '副歌这段的低音（贝斯）有什么特点？', events: sortEvents(bBacking(0, 'arp8', 'sync', 2, 4).filter((e) => e.track === 'bass' || e.track === 'drum')), options: ['在正拍之间穿插切分，跟底鼓互相咬合，推动律动', '每小节只在第一拍拉一个长音，完全不动', '贝斯被删掉了'], answer: 0, explain: '切分贝斯把低音提前或延后到正拍之间，与底鼓的落点互相穿插，保留推动；同时不长期占满中频，给主唱留空间。' },
    { prompt: '霓虹感也需要宽阔的立体声。切到单声道（左右合并）后，最该检查什么？', events: bChorusMix(0), options: ['主唱/主旋律是否仍然清楚，没有被伴奏盖住', '所有声部是否都跑到同一边，就更好', '鼓是否一定要比人声大两倍'], answer: 0, explain: '左右分开的声音在单声道会叠在一起。如果主旋律还能清楚辨认，说明声场没有靠“分开”遮掩遮蔽；否则就要减少伴奏密度或音量。' },
  ],
  rewrite: {
    prompt: '给《霓虹路口》选一份“主歌铺路、副歌点亮”的改写：主歌要能听清旋律，副歌要更高更密。',
    intro: '三份 8 小节编配只差能量安排。先点“试听”感受，再选择最符合“铺路 → 点亮”的那一份。选对后可保存自己的编配。',
    options: [
      { id: 'v-sparse-c-full', label: '主歌较疏 → 副歌更满更高', desc: '主歌：中低音区、分解八分、轻鼓；副歌：高音区、满鼓、切分贝斯、更满和弦', events: sortEvents([...bVerseMix(0), ...bChorusMix(16)]), workEvents: sortEvents([...bVerseMix(0), ...bChorusMix(16)]) },
      { id: 'both-full', label: '主歌与副歌都用满编', desc: '两段都满，能量没有上升空间，歌词也更难听清', events: sortEvents([...bChorusMix(0), ...bChorusMix(16)]) },
      { id: 'v-full-c-sparse', label: '主歌满，副歌反而变轻', desc: '能量倒着走，副歌不像“点亮”', events: sortEvents([...bChorusMix(0), ...bVerseMix(16)]) },
    ],
    correct: 'v-sparse-c-full',
    explain: '第一份编配把较疏的织体与轻鼓留给主歌，等到副歌才把音区、鼓与和弦抬起来，并用切分贝斯推动。第二份没有能量对比，第三份能量倒着走。',
    workTitle: '案例 B · 霓虹路口（我的编配）', workKind: 'arrangement', workBpm: 96,
    note: '案例 B 改写：主歌使用较疏的分解八分与轻鼓，副歌升高音区、加密鼓点并把贝斯改为切分，与底鼓咬合。',
    transfer: {
      prompt: '迁移题：你想把副歌再推上去，但担心歌词被盖住。下面哪个顺序更合理？',
      options: ['先把两版调到等响度比较；若歌词已被盖住，就先减伴奏密度/音量，再考虑加亮', '先把所有伴奏推到最大，歌词听不清也没关系', '先删掉歌词，只留下伴奏'], answer: 0,
      explain: '比较编配要先等响度；发现遮蔽时先减少伴奏的占据（密度、音量、中频），再讨论加亮。先推大再补救，会把歌词问题藏起来。',
    },
  },
};

const cChords = ['C'];
const cBacking = (start = 0, texture = 'pad') => BK({ bars: 1, chords: cChords, texture, bassStyle: 'root', drumEnergy: -1, octave: 3, startBeat: start, chordVel: 0.4, bassVel: 0.56 });
const cVocalLong = [N(64, 0, 0.85, 0.78, 'vocal'), N(67, 1, 0.85, 0.78, 'vocal'), N(69, 2, 0.85, 0.8, 'vocal'), N(67, 3, 0.95, 0.78, 'vocal')];
const cVocalGap = [N(64, 0, 0.85, 0.78, 'vocal'), N(67, 1, 0.85, 0.78, 'vocal'), N(69, 2, 0.85, 0.8, 'vocal'), N(67, 3, 0.45, 0.74, 'vocal')];
const cFullGap = sortEvents([...cVocalGap, ...cBacking(0)]);
const cFullLong = sortEvents([...cVocalLong, ...cBacking(0)]);
const C = {
  id: 'C', title: 'そらいろ', nameEn: 'Sorairo', color: '#b2547a',
  tagline: '四个音，四个字，一点点空气：一句虚拟歌声怎样被“唱”出来。',
  goal: '先猜哪一版句尾留有换气空间，再拆开歌词对位、空间与独立人声导出，最后选一版清楚又松弛的演唱改写。',
  level: '第 31–36 课周边', minutes: 14,
  guess: {
    prompt: '同一句四音旋律，甲、乙两版的句尾不同。哪一版更像给下一句留出了换气的空间？',
    listenHint: '听最后一个音之后：哪一版安静了一小会儿？',
    variants: [
      { label: '甲版 · 句尾缩短半拍', desc: '最后一音提前收住，末尾留出空白', events: cFullGap },
      { label: '乙版 · 句尾一直拉满', desc: '最后一个音保持到最后一拍结束', events: cFullLong },
    ],
    options: ['甲版：句尾缩短，留下一小段空白', '乙版：句尾保持到满拍', '两版完全一样'],
    answer: 0,
    explain: '甲版把最后一个音缩短，末尾留出半拍空白，耳朵有了“换气”的位置；乙版把句尾拉满，更有延续感，但下一句进来前没有空隙。',
    retryTip: '只听最后一个音结束后的安静时间：甲版更长。',
  },
  analyze: [
    { prompt: '在 VOCALOID 7 里给这四个音配「そ・ら・い・ろ」，正确的对位方式是？', events: sortEvents(cVocalGap), options: ['每个音输入一个假名，四个音一一对应', '把「そらいろ」整句只填在第一个音上', '只给最后一个音填「ろ」'], answer: 0, explain: '一个音一个发音单位，四个假名才会在四个音高上依次唱出。这就是歌词对位。' },
    { prompt: '这句歌词密、字多。让它既有一点空间又保持清楚，哪种混响思路更合适？', events: cFullGap, options: ['短混响 + 较低的效果返回，让歌词清楚', '长混响 + 把效果返回推到最大', '把干声全部去掉，只留混响'], answer: 0, explain: '短混响给一点小房间的空气感，较低的效果返回不拖尾音；长混响与高返回会让一个字拖到下一个字上，歌词变糊。' },
    { prompt: '导出独立人声 WAV 交给 Cubase 对齐之前，最该做的是？', options: ['只独奏人声轨，从第 1 拍开始导，并留一点尾巴', '把伴奏也打开一起导进去', '从第 2 小节中间开始导，反正能剪'], answer: 0, explain: '独立人声只要人声、且与伴奏使用同一个起点（第 1 拍）；开头不截、结尾有余量，之后对齐才不用猜。' },
  ],
  rewrite: {
    prompt: '给《そらいろ》选一版改写：四个音各对一个假名、句尾留出换气空间，并保留一点清楚的空间感。',
    intro: '三个版本模仿“四个音的人声句”。先试听，再选择最符合“四字对位 + 句尾留白 + 清楚空间”的那一版。',
    options: [
      { id: 'four-mora-gap', label: '四音各一假名，句尾缩短留白，短混响', desc: '每个音一个发音单位；最后一音提前收住，留出换气；短混响让声音有一点空气感但清楚', events: cFullGap, workEvents: cFullGap },
      { id: 'cluster-start', label: '四个音挤在开头，后面一大段空白', desc: '能量都挤在前半拍内，听起来像一句慌张的绕口令，反而不像自然呼吸', events: sortEvents([...phrase([60, 62, 64, 67], 0, 0.25, 0.78), ...cBacking(0)]) },
      { id: 'one-long-note', label: '四个字只保留一个很长的音', desc: '只剩一个长音，没有「そ・ら・い・ろ」的逐字对位', events: sortEvents([...phrase([64], 0, 4, 0.78, 'vocal'), ...cBacking(0)]) },
    ],
    correct: 'four-mora-gap',
    explain: '第一版每个音一个假名，最后一个音缩短留出换气，并加上短混响。第二版把声音挤在一起，失去了自然呼吸；第三版只保留一个长音，丢掉了四个发音单位的对位。',
    workTitle: '案例 C · そらいろ（我的改写）', workKind: 'vocal', workBpm: 84,
    note: '案例 C 改写：四个音分别为「そ・ら・い・ろ」各一个发音单位；句尾缩短半拍留出换气，选用短混响与适中返回，让歌词清楚。',
    transfer: {
      prompt: '迁移题：如果长混响让歌词发糊，想让人声更清楚又有空间，先试哪个组合？',
      options: ['缩短混响 + 降低效果返回，并适当减少伴奏密度，在等响度下比较', '加长混响 + 提高效果返回，并把伴奏也加满', '关掉干声，只留混响'], answer: 0,
      explain: '让空间为歌词服务：先把混响收短、返回降低，同时减轻伴奏密度，再等响度比较。继续加湿或去掉干声都会让歌词更难辨认。',
    },
  },
};

const dSeven = [60, 60, 67, 67, 69, 69, 67];
const dFullNotes = [60, 60, 67, 67, 69, 69, 67, 65, 65, 64, 64, 62, 62, 60];
const dFullEvents = sortEvents(dFullNotes.map((p, i) => N(p, i, 0.9, 0.78, 'melody')));
const dSevenEvents = sortEvents(dSeven.map((p, i) => N(p, i, 0.9, 0.78, 'melody')));
const D = {
  id: 'D', title: '熟悉旋律的听写', nameEn: 'Dictation', color: '#c08a2e',
  tagline: '一段你大概听过的旋律，拆开来其实是 C C G G A A G。',
  goal: '先猜是哪段熟悉的旋律，再拆出音高与跳进，最后用琴键或导入 MIDI 草稿，把第一句听写完整。',
  level: '第 1–3、13、15 课周边', minutes: 15,
  guess: {
    prompt: '听甲、乙两段七音旋律，哪一段更接近《小星星》的开头？',
    listenHint: '《小星星》开头有两次相同的低音，然后跳到高处重复，再回到中间。',
    variants: [
      { label: '甲版 · C C G G A A G', desc: '两次 C，跳到 G，再到 A，最后回到 G', events: dSevenEvents },
      { label: '乙版 · C D E F G A B', desc: '一路挨着往上走的音阶', events: phrase([60, 62, 64, 65, 67, 69, 71], 0, 0.95).map((e) => ({ ...e, dur: 0.9 })) },
    ],
    options: ['甲版：C C G G A A G', '乙版：C D E F G A B', '两版都是同一串音'], answer: 0,
    explain: '甲版是 C C G G A A G：先两次同音 C，再跳到 G，A，最后回到 G。乙版则是相邻音级一路走上来的音阶。熟悉旋律的听写要先抓住“重复”和“跳进”的形状。',
    retryTip: '听开头两个音：是一样高，还是一路上行？甲版开头是两次相同的 C。',
  },
  analyze: [
    { prompt: '第一句七音的轮廓，哪一种描述最准确？', events: dSevenEvents, options: ['两个相同的低音 C，然后跳到更高的 G G、A A，最后回到 G', '从 C 开始一路挨着上行到 B', '七个音全部相同'], answer: 0, explain: 'C C → G G → A A → G：成对重复，先跳进到 G，再级进到 A，最后回落到 G。' },
    { prompt: '第 3、4 个音 G G 比前两个音 C C 高多少个半音？', events: sortEvents([N(60, 0, 0.8), N(67, 1, 0.85), N(68, 2, 0.85), N(71, 2.8, 0.85)]), options: ['7 个半音（纯五度）', '2 个半音（全音）', '低 5 个半音'], answer: 0, explain: 'C4 到 G4 相隔 7 个半音，是纯五度。这也是开头听起来“跳了一下”的距离。' },
    { prompt: '要听写出前七音，先抓哪两个线索最有用？', options: ['相同的重复音与跳进的方向/距离', '歌手的名字与录音地点', '歌曲封面颜色与发布时间'], answer: 0, explain: '听写先把旋律变成可以复述的形状：哪些音重复、从哪里跳到哪里、最后回到哪里。重复与跳进正是这一句最明显的线索。' },
  ],
  rewrite: {
    type: 'dictation',
    prompt: '听写第一句七音：每个音一拍，点琴键依次填入格子。也可以导入一份听写 MIDI 草稿，看看前七个音填对几个。',
    intro: '先点“听原曲（放慢）”听两遍，再在下方琴键上点出你听到的七个音。填满后会自动核对；点某个格子后再按琴键，可以只改那一格。',
    target: dSeven,
    workEvents: dFullEvents,
    workTitle: '案例 D · 熟悉旋律的听写（小星星）', workKind: 'melody', workBpm: 84,
    note: '案例 D 改写：听写《小星星》第一句 C C G G A A G，并补全整句 C C G G A A G｜F F E E D D C。',
    transfer: {
      prompt: '迁移题：当你导入一份“听写 MIDI 草稿”到软件时，最先应该核对什么？',
      options: ['音高顺序、起点位置，以及速度/拍号是否和原曲一致', '文件大小和图标颜色', '作者名字是否好听'], answer: 0,
      explain: '先把音高顺序与起点、速度、拍号核对清楚，才能判断听写或导入是否正确；文件外观不决定内容。',
    },
  },
};

export const CASES = [A, B, C, D];
export const CASE_MAP = new Map(CASES.map((c) => [c.id, c]));
export function getCase(id) { return CASE_MAP.get(String(id).toUpperCase()) || null; }
