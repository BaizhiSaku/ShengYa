// 声芽 · 第 5–6 单元课程计划（第 25–36 课：Cubase Pro 13 / VOCALOID 7 软件跟练）
// 说明：真实软件操作采用“原文菜单 → 中文解释 → 手上动作 → 预期画面 → 失败退路 → 自评”的记录方式；
// 声芽只能读取你主动导入的 MIDI，不会检测、也不会声称检测了 Cubase 或 VOCALOID 工程。

import {
  N, SEQ, CB, BK, flow6, cmp, quiz, software, handoff, summary, R,
} from './plan-helpers.js';
import { softConfig } from './softwareData.js';

const T = [4, 4];
const echoMel = [N(60, 0, 0.8), N(62, 1, 0.8), N(64, 2, 0.8), N(67, 3, 0.8), N(67, 4, 0.8), N(64, 5, 0.8), N(62, 6, 0.8), N(60, 7, 0.8)];
const chordMel = melody24();
function melody24() {
  return [
    [64, 67, 72, 67], [69, 72, 67, 64], [65, 69, 67, 64], [62, 67, 71, 67],
    [64, 67, 72, 67], [69, 67, 64, 60], [65, 69, 65, 64], [67, 71, 72, 67],
  ].flatMap((ps, b) => ps.map((p, i) => N(p, b * 4 + i, 0.95, 0.8, 'melody')));
}
const fourNoteVocal = [N(64, 0, 0.9, 0.78, 'vocal'), N(67, 1, 0.9, 0.78, 'vocal'), N(69, 2, 0.9, 0.8, 'vocal'), N(67, 3, 0.95, 0.78, 'vocal')];
const windowMel = [N(60, 0, 0.8), N(62, 1, 0.8), N(64, 2, 0.8), N(65, 3, 0.8), N(64, 4, 0.8), N(62, 5, 0.8), N(64, 6, 0.8), N(60, 7, 0.8)];
const q25 = quiz({ questions: [{ prompt: '开始用 Cubase 做作品前，第一件该做的事是？', show: 'none', options: ['新建工程，并把音频输出与节拍器确认好', '先录一整首完整的歌', '先把所有插件都安装一遍'], answer: 0, explain: '先建工程、确认声音能正常从正确的输出设备出来，再开始写和录，后面的工作才不会白费。' }] });
const q27 = quiz({ questions: [{ prompt: '看钢琴卷帘：纵向（上下）和横向（左右）分别表示什么？', events: SEQ([60, 62, 64, 67], { dur: 0.8 }), show: 'roll', options: ['纵向是音高，横向是时间', '纵向是力度，横向是音色', '纵向是时间，横向是音高'], answer: 0, explain: '钢琴卷帘把钢琴竖起来：纵轴是琴键行（音高），横轴是时间；方块长度才是时值。' }] });
const q29 = quiz({ questions: [{ prompt: '四条轨都在播放时，点某条轨的 Solo（独奏）会怎样？', show: 'none', options: ['只听到这一条轨，其他轨暂时安静', '这一条轨被删除', '整首曲子停不下来'], answer: 0, explain: 'Solo 让你单独检查一条轨；Mute（静音）则是让一条轨退出、其他轨照常。两者都用来检查编配层次。' }] });
const q30 = quiz({ questions: [{ prompt: '要把在声芽里写的旋律带进 Cubase 重新分配音色，最清楚的做法是？', show: 'none', options: ['从作品夹导出只含旋律的 MIDI，再导入 Cubase', '把声芽的工程 JSON 拖进 Cubase', '把钢琴卷帘截成图片放进工程'], answer: 0, explain: 'MIDI 保留音高、起点、时值与力度，Cubase 能读；JSON 是声芽自己的存档，截图没有音符数据。' }] });
const q31 = quiz({ questions: [{ prompt: '在 VOCALOID 7 里，哪种轨道能逐音编辑音符、歌词和发声？', show: 'none', options: ['人声轨（Vocal Track）', '伴奏音频轨（Audio Track）', '主输出轨'], answer: 0, explain: '人声轨里是可编辑的音符与歌词；伴奏音频轨显示的是 WAV 波形，不能像人声轨那样直接改音符。' }] });
const q32 = quiz({ questions: [{ prompt: '想让四个音分别唱四次「あ」，应该怎样填歌词？', events: fourNoteVocal.slice(), show: 'roll', options: ['每个音都填一个发音单位「あ」', '把四个「あ」全填在第一个音上', '不填歌词也会自动按音高唱出来'], answer: 0, explain: '一个音对应一个发音单位；每个音各填「あ」，四个音就会在自己的音高与时值上分别发声。' }] });
const q33 = quiz({ questions: [{ prompt: '把《窗边》的主旋律交给 VOCALOID 7 唱，哪份文件最合适？', show: 'none', options: ['只含主旋律的 MIDI 文件', '包含全部轨道与混响的成品 WAV', '声芽工程 JSON'], answer: 0, explain: '虚拟歌手需要一条能逐音编辑的旋律线，MIDI 正好提供音高、起点、时值与速度信息；成品 WAV 与工程 JSON 都不合适。' }] });
const q34 = quiz({ questions: [{ prompt: '给四个音配「そ・ら・い・ろ」，正确的对位方式是？', events: fourNoteVocal.slice(), show: 'roll', options: ['每个音输入一个假名，依次对应', '整句「そらいろ」只输入在第一个音上', '只给最后一个音输入「ろ」'], answer: 0, explain: '一个音一个发音单位，歌词才会在正确的音高顺序上逐字唱出；这就是歌词对位。' }] });
const q36 = quiz({ questions: [{ prompt: '导出独立人声 WAV 给 Cubase 对齐，导出前最该检查什么？', show: 'none', options: ['只独奏人声轨，从第 1 拍开始并保留尾音', '把伴奏一起打开，让伴奏也导进去', '从任意中间位置开始导出'], answer: 0, explain: '独立人声要只有人声，并且从与伴奏相同的起点开始；这样在编曲软件里才能直接对齐。' }] });

const c25 = cmp({
  variants: [
    { name: 'A 版：60 BPM', bpm: 60, events: SEQ([60, 62, 64, 60], { dur: 1 }) },
    { name: 'B 版：120 BPM', bpm: 120, events: SEQ([60, 62, 64, 60], { dur: 1 }) },
  ],
  question: '同样的四个音，B 版每分钟拍数更多。和 A 版相比，B 版：', options: ['更快，每拍时间更短', '音高更低', '拍数变多'],
  answer: 0, explain: '速度只改变快慢：B 版每拍只需 0.5 秒，但音高和四拍的长度都没变。', errorType: '节拍', blindTip: '两版都是 Do Re Mi Do，听哪一版先结束。',
});
const c26 = cmp({
  variants: [
    { name: '甲版：钢琴音色', events: SEQ([60, 64, 67, 60], { dur: 0.85 }), opts: { timbre: 'piano' } },
    { name: '乙版：合成音色', events: SEQ([60, 64, 67, 60], { dur: 0.85 }), opts: { timbre: 'band' } },
  ],
  question: '两版的音高、节奏完全一样，只是音色不同。哪一版更接近钢琴？', options: ['甲版：清脆、有击弦感', '乙版：更厚、更合成', '两版完全一样'],
  answer: 0, explain: '音色是同一个音高在不同乐器上的“颜色”。两版音符数据相同，只有音源不同。', errorType: '输出', blindTip: '只听“颜色”，不要听音高；一版像真实钢琴，一版更像合成器。',
});
const c28 = cmp({
  variants: [
    { name: 'A 版：两遍一样响', events: [...SEQ([60, 62, 64, 67], { dur: 0.8 }), ...SEQ([60, 62, 64, 67], { dur: 0.8, start: 4.2 })] },
    { name: 'B 版：第二遍更轻', events: [...SEQ([60, 62, 64, 67], { dur: 0.8 }), ...SEQ([60, 62, 64, 67], { dur: 0.8, start: 4.2, vel: 0.42 })] },
  ],
  question: '哪一版的第二遍重复句更轻（力度更低）？', options: ['A 版：两遍一样响', 'B 版：第二遍明显更轻', '两版一样'], answer: 1,
  explain: 'B 版第二遍的力度（Velocity）从约 80 降到 42，所以更轻、更亮；音高与节奏没有变。力度是音符的属性，不是音量推子。', errorType: '输出', blindTip: '听第二遍：哪一版的重复像是退后一步说话？',
});
const c35 = cmp({
  variants: [
    { name: '甲版：句尾保持到满拍', events: [N(64, 0, 1), N(67, 1, 1), N(69, 2, 1), N(67, 3, 1)] },
    { name: '乙版：句尾缩短半拍', events: [N(64, 0, 1), N(67, 1, 1), N(69, 2, 1), N(67, 3, 0.5)] },
  ],
  question: '哪一版在末尾留出了半拍空白，像给下一句换气？', options: ['甲版：最后一个音保持到结尾', '乙版：句尾缩短半拍、留下空白', '两版完全一样'],
  answer: 1, explain: '乙版把最后一个音缩短半拍，后面的半拍成为休止空白，耳朵有了换气的空间；音高与前面节奏都没变。', errorType: '长度', blindTip: '注意最后一个音之后：哪一版安静了更久？',
});

function sumCfg(prompt, starters, sample, recap, explain) {
  return { prompt, starters, sample, recap, explain };
}
function softHints(extra = []) {
  return extra.length ? extra : ['先看原文菜单与中文解释，再读手上动作。', '真实软件里做不到时先看“失败时的退路”；自评要如实勾选，声芽不会检测你的工程。'];
}

function handoffPart(o) {
  return {
    ...handoff({
      app: o.app, appKey: o.appKey, version: o.version || (o.appKey === 'vocaloid' ? '7' : '13'),
      task: o.task,
      events: o.events, bpm: o.bpm, timeSig: T,
      checklist: o.checklist,
      allowImportMidi: !!o.allowImportMidi, importMode: o.importMode || 'melody',
      importHint: o.importHint || '只有你主动导入的文件会被读取。也可以直接用页面上的参考素材保存可重听作品。',
      importNote: o.importNote || '这些数据真实解析自你导入的 MIDI 文件；真实软件里的后续操作由你自评。',
      exportName: o.exportName,
      note: o.note || '声芽不能检测、也不会声称检测了你的 Cubase / VOCALOID 工程。',
      explain: o.explain,
      successTitle: o.successTitle || '交接完成',
      errorType: '轨道',
    }),
    saveWork: { title: o.title, kind: o.kind || 'project', extra: o.workExtra || {} },
  };
}

function plan(o) {
  const flow = flow6([
    o.intro,
    software(softConfig(o.id, 'demo'), o.hints?.demo || softHints()),
    software(softConfig(o.id, 'guided'), o.hints?.guided || softHints()),
    software(softConfig(o.id, 'independent'), o.hints?.independent || ['不看详细步骤，按目标在真实软件中完成，再逐项如实勾选自评。', '如果卡住，可以展开操作路径（会记为使用提示）；自评不能代替真实操作。']),
    o.apply,
    summary(o.summaryCfg, o.hints?.summary || []),
  ]);
  return { id: o.id, unit: o.unit, bpm: o.bpm, timeSig: T, minutes: o.minutes || 20, selfReported: true, altExplain: o.altExplain, review: o.review, flow };
}

/* ---------------- 第 25 课 ---------------- */
const lesson25 = plan({
  id: 25, unit: 5, bpm: 90, minutes: 20,
  altExplain: '建工程就像先整理好一张干净的工作台：文件存在自己的作品目录，确认声音从“立体声输出”送到耳朵，再让节拍器走起来。桌子稳了，后面放音符、录音才不会乱。',
  intro: { ...q25, title: '先想一想', brief: '开始 Cubase 前，先判断第一步。' },
  apply: handoffPart({
    app: 'Cubase Pro 13', appKey: 'cubase', title: '工程底稿', kind: 'project', bpm: 90, events: SEQ([60, 62, 64, 60], { dur: 1 }),
    task: '在真实 Cubase 里建好 本地工程、确认输出与节拍器后，在这里确认自评清单并保存《工程底稿》作为本课可重听成果。',
    checklist: ['工程建在 本地作品目录，标题栏显示工程名并已保存', 'Studio Setup 里 ASIO 驱动可用，输出为 Stereo Out 并已连接', '播放时能听到均匀的节拍器 1、2、3、4', '我理解：声芽只保存这份参考旋律与自评记录，不能检测真实 Cubase 工程'],
    explain: '《工程底稿》已保存到作品夹。真实软件里的工程文件需要你自己在 本地作品目录按 Ctrl/Cmd+S 保存；声芽不会把它当成检测结果。',
  }),
  summaryCfg: sumCfg('用一句话说说：开始一个 Cubase 工程前，先确认哪三件事？',
    ['我会先新建……；', '音频输出要指向……；', '节拍器能……，再开始写音乐。'],
    '先新建工程并存在自己的作品目录，再在 Studio Setup 确认 ASIO 驱动与 Stereo Out 输出，最后打开节拍器听见均匀的拍点。',
    ['新建工程：选 Empty、位置与名字写清楚', 'Studio Setup：输出 Stereo Out，驱动已连接', '节拍器：打开后播放能听到声音'],
    '这三步是“能稳定听见声音”的基础。以后无声时，也按这条链路一步一步检查。'),
  hints: { summary: ['按顺序说：建工程 → 查输出 → 开节拍器。'] },
  review: R('新建工程后，在 Studio Setup 里主要确认什么？', ['ASIO 驱动与 Stereo Out 输出可用', '乐谱字体颜色', '工程的图片背景'], 0, 'Studio Setup 确认音频系统和输出，才能听到节拍器与乐器声音。', { show: 'none' }),
});

/* ---------------- 第 26 课 ---------------- */
const lesson26 = plan({
  id: 26, unit: 5, bpm: 84, minutes: 20,
  altExplain: '乐器轨像一张“演奏指令单”：里面写着哪个音、什么时候弹、多大力（MIDI），再交给音源去变成声音。音频轨则像已经录好的“声音照片”，是波形。',
  intro: { ...c26, title: '先听音色', brief: '同一串音，换音源就像换乐器。' },
  apply: handoffPart({
    app: 'Cubase Pro 13', appKey: 'cubase', title: '钢琴音源测试句', kind: 'project', bpm: 84, events: SEQ([60, 62, 64, 65, 67, 64], { dur: 0.85 }),
    task: '在真实 Cubase 添加钢琴 Instrument 轨并试听后，带走这版《钢琴音源测试句》的 MIDI，确认自评清单并保存。',
    checklist: ['已添加一条可用的钢琴 Instrument 轨', '虚拟琴键能发声、轨道电平表会跳动', '知道 Instrument 轨接收 MIDI，Audio 轨接收波形', '我理解：声芽只真实导出/保存这里的 MIDI，不检测我的轨道'],
    exportName: '钢琴音源测试句',
  }),
  summaryCfg: sumCfg('用一句话说说：乐器轨和音频轨有什么不同？MIDI 在乐器轨里扮演什么角色？',
    ['乐器轨装的是……；', '音频轨装的是……；', 'MIDI 记录的是……，音源决定……。'],
    '乐器轨里装的是 MIDI 指令（哪个音、何时、多长、力度），由虚拟乐器变成声音；音频轨装的是录下来的音频波形。',
    ['乐器轨 = MIDI 指令单 + 虚拟乐器', '音频轨 = 录下来的波形', '换 MIDI 的音源，音高与节奏不变，音色改变'],
    '记住指令与声音的区别，之后在钢琴卷帘里改音符才不会以为自己在改波形。'),
  review: R('虚拟乐器播放钢琴轨时，发出声音的直接来源是什么？', ['钢琴音源（虚拟乐器）根据 MIDI 音符合成声音', 'MIDI 文件里已经录好的压缩音频', '电脑麦克风现场收音'], 0, 'MIDI 只是播放指令，音源/虚拟乐器才把它变成声音。', { events: SEQ([60, 64, 67, 60], { dur: 0.85 }), bpm: 84 }),
});

/* ---------------- 第 27 课 ---------------- */
const lesson27 = plan({
  id: 27, unit: 5, bpm: 80, minutes: 22,
  altExplain: '钢琴卷帘像一张带横格的时间纸：竖着看是琴键（音高），横着看是时间，色块多长就响多久。打开这片区域，写入音符，就是真正把旋律搬进了 Cubase。',
  intro: { ...q27, title: '先看卷帘', brief: '认清钢琴卷帘的横轴与纵轴。' },
  apply: handoffPart({
    app: 'Cubase Pro 13', appKey: 'cubase', title: '回声·工程旋律', kind: 'project', bpm: 80, events: echoMel,
    task: '在 Cubase 的钢琴卷帘里画好两小节《回声》旋律后，在这里保存可重听的《回声·工程旋律》，并核对自评清单。',
    checklist: ['已画两小节 MIDI 片段，起点贴在第 1 小节', '能在 Key Editor（钢琴卷帘）里编辑它', '第 1 小节 Do Re Mi Sol、第 2 小节 Sol Mi Re Do，各一拍', 'Snap / Quantize 为 1/4，音符起点贴拍线', '我理解：声芽保存的是可重听版本与自评记录，不是 Cubase 工程文件'],
    exportName: '回声-工程旋律',
  }),
  summaryCfg: sumCfg('用一句话说说：钢琴卷帘里，MIDI 片段和音符是怎样对应“时间、音高、时值”的？',
    ['我把两小节画成……；', '卷帘里纵向是……，横向是……；', '横着的色块越长表示……。'],
    'MIDI 片段像一条时间盒子；在钢琴卷帘里，纵向位置表示音高，横向起点表示时间，色块长度表示时值。',
    ['片段：装着音符的时间容器', '卷帘：纵轴音高、横轴时间、长度时值', '吸附 1/4：把音头对齐四分音符拍点'],
    '这一课把《回声》从“声芽里的记忆”变成了 Cubase 能继续编辑的音符。'),
  review: R('在钢琴卷帘里写旋律，一个音符的“横向长度”表示什么？', ['时值（保持多久）', '力度（多响）', '音高', '音色'], 0, '横向长度是时值；纵向位置是音高，起点是时间，力度通常在属性/信息行里改。', { events: echoMel, bpm: 80, show: 'roll' }),
});

/* ---------------- 第 28 课 ---------------- */
const lesson28 = plan({
  id: 28, unit: 5, bpm: 80, minutes: 22,
  altExplain: '做对照像做实验：先留一个“没动过”的版本，再只改一个变量（音高、时值或力度），听完才换下一个。改多了就分不清是谁起了作用。',
  intro: { ...c28, title: '轻重听得出来吗', brief: '盲听两版：音高节奏相同，只有力度不同。' },
  apply: handoffPart({
    app: 'Cubase Pro 13', appKey: 'cubase', title: '回声·轻重对照', kind: 'project', bpm: 80,
    events: [...SEQ([60, 62, 64, 67], { dur: 0.8 }), ...SEQ([60, 62, 64, 67], { dur: 0.8, start: 4.2, vel: 0.48 })],
    task: '在 Cubase 保留原版并做好对照版本（改一个音高、一处时值、第二遍力度）后，保存《回声·轻重对照》并如实自评。',
    checklist: ['原版片段仍保留，另有对照版本可单独播放', '对照版本有一个音高改动、一处时值拉长', '第二遍重复句的 Velocity（力度）明显更低', '比较过量化前后的差别，并保存了工程'],
    exportName: '回声-轻重对照',
  }),
  summaryCfg: sumCfg('用一句话说说：为什么改之前先复制出对照版本？力度和量化分别改变什么？',
    ['先留原版是为了……；', '力度（Velocity）改变……，量化改变……；', '我改的对比是……。'],
    '先留对照版本才能听出改动前后并随时恢复；力度改变音有多响、多亮，量化把音符起点/时值对齐到设定网格。',
    ['对照版本：原版与改动版都在', '力度 Velocity：响度与音头亮度', '量化 Quantize：时间位置贴网格'],
    '会对照，耳朵才知道自己改了什么；不会对照，所有变化都会混在一起。'),
  review: R('在 Cubase 里把第二遍重复句的 Velocity（力度）调低，会怎样？', ['重复句更轻，音高与节奏不变', '整句速度变慢', '音符会被整体移高', '所有轨道都被删除'], 0, '力度影响响度和音头亮度，不改变音高、起点或时值。', { events: [N(60, 0, 0.8), N(62, 1, 0.8), N(64, 2, 0.8, 0.45), N(67, 3, 0.8, 0.42)], bpm: 80 }),
});

/* ---------------- 第 29 课 ---------------- */
const lesson29 = plan({
  id: 29, unit: 5, bpm: 80, minutes: 22,
  altExplain: '编配就是分工：旋律负责唱，和弦负责铺，贝斯负责托底，鼓负责迈步。先用 Solo 一条条检查谁在做什么，再一起听它们是不是互相让位。',
  intro: { ...q29, title: '先想一想', brief: 'Solo 和 Mute 在编配里怎样用？' },
  apply: handoffPart({
    app: 'Cubase Pro 13', appKey: 'cubase', title: '回声·四轨编配', kind: 'project', bpm: 80,
    events: [...echoMel, ...CB('C', 0, 2, { octave: 3, instrument: 'pad' }), ...CB('G', 2, 2, { octave: 3, instrument: 'pad' }), ...CB('Am', 4, 2, { octave: 3, instrument: 'pad' }), ...CB('F', 6, 2, { octave: 3, instrument: 'pad' })],
    task: '在 Cubase 把《回声》分成旋律、和弦、贝斯、鼓四条轨，用 Solo / Mute 逐条检查后，保存《回声·四轨编配》并如实自评。',
    checklist: ['已有旋律、和弦、贝斯、鼓四条独立轨', '每条轨在第 1–2 小节都有对齐起点的片段', '用 Solo 逐条听过每条轨', '用 Mute 比较过“有鼓”和“无鼓”的推动感', '我理解：四轨这里只作可重听的参考，电平、片段细节以真实软件为准'],
    exportName: '回声-四轨编配',
  }),
  summaryCfg: sumCfg('用一句话说说：旋律、和弦、贝斯、鼓在编配里各做什么？Solo 和 Mute 怎样帮你检查？',
    ['旋律负责……，和弦……，贝斯……，鼓……；', 'Solo 用来……，Mute 用来……；', '我独听某条轨时听到……。'],
    '旋律是主角，和弦铺和声，贝斯托住低音，鼓给律动；Solo 只听一轨做检查，Mute 让一轨退出，比较其他层是否成立。',
    ['编配 = 分工 + 对齐起点 + 每层何时进入', 'Solo：独听；Mute：静音', '先逐轨检查，再整体听是否互相让位'],
    '编配不是把所有声音都堆满，而是让每层在需要的地方出现。'),
  review: R('想在四条轨里单独确认贝斯有没有跟底鼓对齐，最合适的操作是？', ['独奏贝斯和鼓，切换对比', '把旋律静音，独奏和弦', '把所有轨音量推到最大'], 0, 'Solo 可以隔离想比较的声部；音量拉满只会增加削波风险。', { show: 'none' }),
});

/* ---------------- 第 30 课 ---------------- */
const lesson30 = plan({
  id: 30, unit: 5, bpm: 80, minutes: 30,
  altExplain: '作品在声芽写旋律、到 Cubase 变成工程，要靠只含旋律的 MIDI 做桥。进 Cubase 后再给旋律分配音色、加和弦/贝斯/鼓，最后导出伴奏 WAV 并保存工程——记住，声芽的 JSON 不是 Cubase 能读的工程文件。',
  intro: { ...q30, title: '先想一想', brief: '手写旋律用哪种文件交给 Cubase？' },
  apply: handoffPart({
    app: 'Cubase Pro 13', appKey: 'cubase', title: '底色·工程版', kind: 'project', bpm: 80, events: chordMel, allowImportMidi: true, importMode: 'melody',
    importHint: '点“导入我的 MIDI”，选择你从声芽作品夹导出的《底色》主旋律 MIDI；它会真实解析出速度、拍号、起点与音区。',
    importNote: '导入结果来自你真实的 MIDI 文件。Cubase 里的音色分配、和弦/贝斯/鼓与伴奏 WAV 导出属于你真实完成的操作，由你自评。',
    task: '把《底色》主旋律 MIDI 导入 Cubase，加音色与和弦、贝斯、鼓，从第 1 拍完整听到尾音，导出伴奏 WAV 并保存工程；最后在这里保存《底色·工程版》并自评。',
    checklist: ['已把《底色》主旋律 MIDI 导入 Cubase，从第 1 小节第 1 拍开始', '旋律分配了可用音色，并加了和弦、贝斯、鼓', '主输出没有削波，峰值留有余量，尾音完整', '已导出伴奏 WAV 并在工程外完整听了一遍', '工程已保存，且我理解声芽不会检测真实 Cubase 工程'],
    exportName: '底色-主旋律', explain: '《底色·工程版》已保存。真实工程、伴奏 WAV 与导出路径需要你在 Cubase 里完成并核对；声芽只读取/保存了本页的 MIDI 版本。',
  }),
  summaryCfg: sumCfg('用一句话说说：把声芽里的作品做成一版 Cubase 工程，要经过哪些步骤？为什么要导出伴奏 WAV？',
    ['先把……导出，再在 Cubase 里……；', '工程里我给旋律……，加上了……；', '导出伴奏 WAV 是为了……。'],
    '先从作品夹导出只含旋律的 MIDI，导入 Cubase 后分配音色并加和弦、贝斯、鼓，完整核对后保存工程并导出伴奏 WAV；WAV 可以直接播放与分享，也是对整次操作的成品检验。',
    ['MIDI 是桥：只交需要的旋律', 'Cubase 里配器、平衡、检查峰值', '导出 WAV 留余量，保存工程可回头改'],
    '跨软件交接时记住“只交该交的轨，核对起点和尾音”。《底色·工程版》让你第一次把整首歌的伴奏握在手里。'),
  review: R('从声芽导出 MIDI 给 Cubase 用时，关于导出范围哪种做法最好？', ['只导出需要的主旋律，不把鼓和伴奏叠轨混进来', '导出所有轨并让 Cubase 自己猜', '导出 JSON 改后缀为 .mid'], 0, '只交需要的轨能让 Cubase 里的层次清楚；JSON 不是 MIDI，改后缀也没用。', { show: 'none' }),
});

/* ---------------- 第 31 课 ---------------- */
const lesson31 = plan({
  id: 31, unit: 6, bpm: 80, minutes: 20,
  altExplain: 'VOCALOID 7 的工程像一个小舞台：人声轨站着虚拟歌手，伴奏音频轨放着已经录好的乐队，两条轨从同一个起点开始。选歌手必须用你可用的声库——教程中的名字只是例子。',
  intro: { ...q31, title: '先想一想', brief: '人声轨与伴奏音频轨，谁可以逐音编辑？' },
  apply: handoffPart({
    app: 'VOCALOID 7', appKey: 'vocaloid', title: '虚拟歌手·工程底稿', kind: 'project', bpm: 80, events: fourNoteVocal.slice(),
    task: '在真实 VOCALOID 7 新建工程、选择本机可用且可用的歌手、建好人声轨与伴奏音频轨后，保存《虚拟歌手·工程底稿》并如实自评。',
    checklist: ['已新建 VOCALOID 7 工程并保存，速度 80 BPM、拍号 4/4', '已选择一个本机可用的歌手/声库', '工程里有人声轨（可编辑音符）与伴奏音频轨（波形）', '我理解：声芽只保存这份试听旋律与自评，不检测 VOCALOID 工程与声库可用'],
    exportName: '虚拟歌手-工程底稿',
  }),
  summaryCfg: sumCfg('用一句话说说：VOCALOID 7 里人声轨和伴奏音频轨各装什么？为什么歌手要选本机实际可用的？',
    ['人声轨装的是……，伴奏音频轨装的是……；', '选歌手时必须……；', '我先选了……歌手，因为……。'],
    '人声轨装可编辑的音符与歌词，由虚拟歌手演唱；伴奏音频轨装已经录好的 WAV 波形。只有可用的歌手才能真正发声、正常使用。',
    ['人声轨：音符 + 歌词 + 发声', '伴奏音频轨：录音波形', '只使用可用的声库'],
    '选对轨道和声库，是后面写字、对歌词、导出的前提。'),
  review: R('VOCALOID 7 工程里的“伴奏音频轨”主要显示什么？', ['已经录好的音频波形（如伴奏 WAV）', '可以逐音改歌词的音符', '歌手的可用'], 0, '音频轨里是波形；人声轨里才是可编辑的音符与歌词。', { show: 'none' }),
});

/* ---------------- 第 32 课 ---------------- */
const lesson32 = plan({
  id: 32, unit: 6, bpm: 80, minutes: 22,
  altExplain: '给虚拟歌手写字要记住两条：同一轨上的音不要重叠（前一个结束后一个再开始）；每个音配一个它支持的发音单位（比如「あ」或假名）。这样它才能一个字一个字清楚地唱出来。',
  intro: { ...q32, title: '先想一想', brief: '四个音想唱四次「あ」，歌词怎么填？' },
  apply: handoffPart({
    app: 'VOCALOID 7', appKey: 'vocaloid', title: '第一句哼唱', kind: 'vocal', bpm: 80, events: fourNoteVocal.slice(),
    task: '在真实 VOCALOID 7 的人声轨画四个不重叠的音、各配一个可用发音并试听后，保存《第一句哼唱》并自评。',
    checklist: ['人声轨四个音从第 1 拍开始、不重叠、时值清晰', '每个音填入一个本机声库实际支持的发音单位', '试听时四个音都唱出来了，没有漏音或重叠', '能分清人声轨与伴奏音频轨', '我理解：声芽只保存这里的试听音符与自评'],
    exportName: '第一句哼唱',
  }),
  summaryCfg: sumCfg('用一句话说说：给虚拟歌手画四个音时，为什么音符不能重叠？每个音要输入什么？',
    ['四个音要……，不能……；', '每个音要填一个……；', '如果声库不支持那个字，我会……。'],
    '同一人声轨上音符要依次排开、不重叠，否则前一个音没结束下一个又进来会打架；每个音填一个声库实际支持的发音单位或元音，它才能清楚唱出。',
    ['不重叠：前音结束，后音再开始', '一个音 = 一个发音单位', '用声库实际支持的语言、假名或元音'],
    '先把“清楚、不打架”做到，再追求歌词与表情。'),
  review: R('同一条人声轨上，前一个音的时值比到下一个音起点的距离更长，会发生什么？', ['两个音重叠，可能互相干扰、发音不清', '软件会把前一个音自动移高八度', '不会有任何影响，一定更好听'], 0, '音符重叠会造成发声冲突；应让前音在下一个音开始前结束。', { events: [N(64, 0, 1.2, 0.78, 'vocal'), N(67, 1, 1, 0.78, 'vocal')], bpm: 80 }),
});

/* ---------------- 第 33 课 ---------------- */
const lesson33 = plan({
  id: 33, unit: 6, bpm: 84, minutes: 24,
  altExplain: '交接不是“能响就行”。把主旋律从声芽导出后，导入 VOCALOID 7 还要核对四件事：起点在第 1 拍、速度一致、拍号 4/4、音区在所选歌手的舒适范围。一项不对，唱出来就会错位。',
  intro: { ...q33, title: '先想一想', brief: '给虚拟歌手的主旋律，应该交什么文件？' },
  apply: handoffPart({
    app: 'VOCALOID 7', appKey: 'vocaloid', title: '窗边·交接主旋律', kind: 'vocal', bpm: 84, events: windowMel, allowImportMidi: true, importMode: 'melody',
    importHint: '点“导入我的 MIDI”，选择你为交接准备好的主旋律 MIDI（可从声芽《窗边》导出）。页面会真实解析并显示速度、拍号、起点与音区。',
    importNote: '这些信息真实来自你导入的 MIDI。VOCALOID 7 里选择歌手、导入到人声轨与核对音区的操作由你完成并自评。',
    task: '在声芽作品夹只导出《窗边》的主旋律 MIDI，在 VOCALOID 7 导入到人声轨，核对起点、速度、拍号与音区；然后在交接台导入同一份文件并自评。',
    checklist: ['导出时只选了主旋律，没有混入鼓/贝斯/和弦', '已在 VOCALOID 7 导入到人声轨，从第 1 小节第 1 拍开始', '速度与拍号与声芽一致，且音区适合所选歌手', '我理解：声芽只真实解析我导入的 MIDI，不检测 VOCALOID 工程'],
    exportName: '窗边-主旋律', explain: '《窗边·交接主旋律》已保存。交接核对是自评记录，声芽只会真实读取你导入的文件。',
  }),
  summaryCfg: sumCfg('用一句话说说：把主旋律交给 VOCALOID 7，要核对哪四件事？如果音区太高怎么办？',
    ['交过去以后先核对……、……、……和……；', '如果音区太高，可以考虑……；', '导出时要只选……。'],
    '只导出主旋律到 MIDI 后导入人声轨，先核对起点第 1 拍、速度、拍号和音区适合所选歌手；音区太高就考虑整体移低八度、移调或换更合适的可用歌手。',
    ['只导出主旋律 MIDI', '核对：起点、速度、拍号、音区', '音区不合适先移八度/移调或换歌手'],
    '交接像搬家：东西送对了地方，还要确认门牌（起点）和钥匙（速度、拍号）都对。'),
  review: R('在 VOCALOID 里导入主旋律后，发现作品速度是 90 BPM 而工程是 80 BPM，最先应该？', ['把导入/工程的速度统一到作品速度，再核对起点', '把歌词全部删掉', '把最高音删掉'], 0, '速度不一致会让整条旋律与伴奏错位；先统一速度，再检查起点与拍号。', { show: 'none' }),
});

/* ---------------- 第 34 课 ---------------- */
const lesson34 = plan({
  id: 34, unit: 6, bpm: 84, minutes: 24,
  altExplain: '歌词对位就是“哪个字在哪个音上唱”。有四个音就填四个发音单位：一个音一个字，检查音素，拉长时也只延长这个字的元音，不会多出一个字。换语言时，要用声库真正支持的输入法。',
  intro: { ...q34, title: '先想一想', brief: '四个音与「そ・ら・い・ろ」怎样对位？' },
  apply: handoffPart({
    app: 'VOCALOID 7', appKey: 'vocaloid', title: 'そらいろ·歌词对位', kind: 'vocal', bpm: 84, events: [N(64, 0, 0.95, 0.78, 'vocal'), N(67, 1, 0.95, 0.78, 'vocal'), N(69, 2, 0.95, 0.8, 'vocal'), N(67, 3, 0.95, 0.78, 'vocal')],
    task: '在 VOCALOID 7 中把四个音分别对位「そ・ら・い・ろ」，检查音素，并拉长一个音；完成后保存《そらいろ·歌词对位》并如实自评。',
    checklist: ['四个音逐一输入「そ」「ら」「い」「ろ」，没有整句堆在一个音上', '检查过音素/元音显示，四个音能分别唱出', '拉长其中一个音后仍是一个字/一个发音单位', '使用的是本机可用声库实际支持的语言与输入法'],
    exportName: 'そらいろ-歌词对位', explain: '《そらいろ·歌词对位》已保存。真实 VOCALOID 里歌词、音素与拉长后的效果由你在软件中验证并自评；声芽无法听到你的工程声音。',
  }),
  summaryCfg: sumCfg('用一句话说说：「そ・ら・い・ろ」要怎样对应到四个音？拉长其中一个音会怎样？用中文或英文时又要注意什么？',
    ['一个音对应……，四个音分别填……；', '拉长一个音只是延长……，不会……；', '换语言时要用……，不能……。'],
    '四个音分别填「そ」「ら」「い」「ろ」，一个音一个发音单位；拉长某个音只会让那个字的元音保持更久，不会多唱字。中文或英文要按声库实际支持的语言与输入法输入。',
    ['逐音对位：一个音一个发音单位', '音素检查：假名/元音是否支持', '拉长 = 元音延长；输入法因声库语言而异'],
    '歌词对位做好了，后面的换气与表情才是在“同一句话”上做文章。'),
  review: R('在 VOCALOID 中，把「そらいろ」四个假名全填在第一个音上、其他三个音空着，通常会怎样？', ['只有第一个音有发音，其他音不出声或发音不清楚', '每个音都会自动平均分到一个假名', '音高会自动变高八度'], 0, '每个音都要有自己的发音单位；整句堆在一个音上，其他音就没有歌词可唱。', { show: 'none' }),
});

/* ---------------- 第 35 课 ---------------- */
const lesson35 = plan({
  id: 35, unit: 6, bpm: 80, minutes: 24,
  altExplain: '换气不一定要找神秘按钮。只改时值就能听得出来：让句尾最后一个音早点结束，后面留半拍空白，下一句就有“吸气”的位置。声库支不支持气息类参数因版本而异，以你实际看到的为准。',
  intro: { ...c35, title: '先听句尾', brief: '两版只差最后一个音的时值：哪里有空隙？' },
  apply: handoffPart({
    app: 'VOCALOID 7', appKey: 'vocaloid', title: '窗边·换气对照', kind: 'vocal', bpm: 80, events: [N(64, 0, 0.95, 0.78, 'vocal'), N(67, 1, 0.95, 0.78, 'vocal'), N(69, 2, 0.95, 0.8, 'vocal'), N(67, 3, 0.5, 0.74, 'vocal')],
    task: '在真实 VOCALOID 7 保留原版并做出“连唱 / 缩短句尾 / 留白”对照，只改当前歌手支持的参数；完成后保存《窗边·换气对照》并自评。',
    checklist: ['保留原版，并有可对比的对照版本', '把句尾最后一个音缩短半拍、后面留出空白并听过', '分别听/对照过连唱与留白，能说出差别', '只改当前歌手实际支持的参数；不支持的项已如实保留原样'],
    exportName: '窗边-换气对照', explain: '《窗边·换气对照》已保存。哪些参数可用取决于你的声库与版本；声芽不会检测，也不会编造参数效果。',
  }),
  summaryCfg: sumCfg('用一句话说说：想给句尾留出换气空间，最直接的做法是什么？找不到教程说的参数时该怎么办？',
    ['最直接是……；', '连唱、缩短句尾、留白三版里，差别最大的是……；', '如果找不到那个参数，我会……。'],
    '最直接是缩短句尾最后一个音的时值，在后面留出半拍空白；找不到的歌手参数不要硬编，按当前声库实际支持的来，用能听出的时值对比照样能做出呼吸。',
    ['换气空间：句尾缩短 + 后面留白', '对照版本：原版 / 缩短句尾 / 留白', '只改当前声库实际支持的参数，找不到不编造'],
    '音乐里的“空白”也是内容。会使用句尾与留白，句子会更有呼吸。'),
  review: R('在 VOCALOID 里想让句尾听起来留出换气空间，最直接有效的时值处理是？', ['把最后一个音缩短一些，并在后面留出空白', '把整首歌速调慢一倍', '把第一个音拉长两拍'], 0, '缩短句尾并在下一句开始前留白，能直接制造换气空间；其余做法改变的是整体或开头。', { show: 'none' }),
});

/* ---------------- 第 36 课 ---------------- */
const lesson36 = plan({
  id: 36, unit: 6, bpm: 80, minutes: 30,
  altExplain: '一首“演唱版”要两部分严丝合缝：伴奏音频与虚拟歌手从同一个第 1 拍一起开始，末尾一起结束。所以流程是：配好伴奏、核对歌词换气、只导出独立人声 WAV，再回到 Cubase 把两条轨对齐并复核。',
  intro: { ...q36, title: '先想一想', brief: '导出独立人声前，先确认谁在出声。' },
  apply: handoffPart({
    app: 'Cubase Pro 13', appKey: 'cubase', title: '窗边·演唱版', kind: 'vocal', bpm: 80, events: windowMel, allowImportMidi: true, importMode: 'melody',
    importHint: '这里可以导入你整理好的《窗边》人声/主旋律 MIDI 作核对；VOCALOID 导出的独立人声 WAV 与 Cubase 里的对齐属于真实软件操作，由你自评。',
    importNote: '导入信息真实解析自你的 MIDI 文件；声芽不会读取或检测 WAV、VOCALOID 工程或 Cubase 工程。',
    task: '给《窗边》演唱版收尾：导入伴奏并对齐第 1 拍，核对歌词与换气，导出独立人声 WAV；在 Cubase 里让独立人声与伴奏从同一第 1 拍对齐，最后在这里保存《窗边·演唱版》并自评。',
    checklist: ['伴奏音频与人声从同一第 1 拍开始，速度/拍号一致', '已经导出只含人声的独立 WAV，开头不截、结尾有余量', '在 Cubase 里独立人声与伴奏对齐，没有盖住歌词', '工程与成品已保存，完整听过一遍', '我理解：声芽只保存本页可重听版本与自评，不检测 VOCALOID / Cubase 工程'],
    exportName: '窗边-演唱版主旋律', explain: '《窗边·演唱版》已保存到作品夹。独立人声 WAV、对齐后的混音与工程文件需要你在真实软件里完成并核对；声芽没有检测它们。',
  }),
  summaryCfg: sumCfg('用一句话说说：把唱好的《窗边》接回伴奏，要经过哪些步骤？为什么两条轨道必须从同一起点开始？',
    ['先是……，再……；', '导出的独立人声要只含……，并……；', '如果两条轨起点不同，会……。'],
    '在 VOCALOID 把伴奏与人声从第 1 拍对齐，核对歌词换气后导出只含人声的独立 WAV；回到 Cubase 把独立人声与伴奏放在同一第 1 拍，两条轨才能同步、歌词与拍点对齐。',
    ['先把伴奏、人声从同一第 1 拍对齐', '只导出独立人声 WAV，开头不截、留尾音', '回 Cubase 叠轨对齐并复核'],
    '从第 1 课“听出不同”到把虚拟歌手与伴奏对齐交付，你已经走过一整条创作链。下一单元，我们用案例把编曲与混音串起来。'),
  review: R('把 VOCALOID 导出的独立人声 WAV 放进 Cubase 时，为什么要从第 1 拍开始放？', ['伴奏也从第 1 拍开始，同起点才能让每个字与拍点对齐', '第 1 拍声音最大', '后面才有空轨道'], 0, '两条轨从同一个起点开始，时间轴才能同步；如果起点不同，歌声与伴奏就会错位。', { show: 'none' }),
});

export const plansU5 = { 25: lesson25, 26: lesson26, 27: lesson27, 28: lesson28, 29: lesson29, 30: lesson30 };
export const plansU6 = { 31: lesson31, 32: lesson32, 33: lesson33, 34: lesson34, 35: lesson35, 36: lesson36 };
