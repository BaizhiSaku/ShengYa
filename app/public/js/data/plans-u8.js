// 声芽 · 第 8 单元「混音与交付」课程计划（第 43–48 课）

import {
  N, SEQ, CB, BK, flow6, cmp, demo, quiz, mixer, output, blocks, summary, R, sortEvents,
} from './plan-helpers.js';
import {
  verseA4, verseB4, chorusA4, chorusB4, verseA8, verseB8, chorusA8, chorusB8,
  introA4, introB4, chorusTrans4, mixOf, sectionBacking,
} from './arrMaterials.js';

const T = [4, 4];
const verseMix = () => mixOf(verseA4(), 4, 1);
const chorusMix = () => mixOf(chorusA4(), 4, 2);

/* 第 43 课 推子与余量 */
const lesson43 = {
  id: 43, bpm: 84, timeSig: T, minutes: 20,
  altExplain: '混音的第一步像调一桌菜的味道：先把每轨声音放小一点（推子别全推满），让总峰值留在上限下面；再把人声和鼓放到清楚，低音与和弦托住它们。红灯（削波）一亮，声音就已经被切平失真了。',
  review: R('混音里主输出峰值 0.71 与 1.08，哪个状态更健康？为什么？', ['0.71：留有余量，没有超过 1.0 的削波上限', '1.08：更响所以更好', '两者完全一样'], 0, '峰值超过 1.0 会削波失真；0.71 留有余量（headroom），给后续处理和导出留安全空间。', { events: chorusMix(), bpm: 84, show: 'none' }),
  flow: flow6([
    { ...quiz({
      questions: [{ prompt: '如果所有轨道推子和主输出都在 100，最可能发生什么？', show: 'none', options: ['主输出峰值超过上限，出现削波失真', '速度自动变快', '所有音高升八度'], answer: 0, explain: '每轨都推满，叠加后很容易超过最大上限，波形被切平（削波），听起来发破、失真。' }],
    }), title: '先想一想', brief: '推子都推满，耳朵会听到什么？' },
    demo({
      events: mixOf(verseA4(), 4, 1), bpm: 84, views: ['roll'], beatWidth: 56,
      question: '主输出电平接近或超过 0 dB 上限时，会发生什么？',
      options: ['峰值被切平，产生削波与失真', '鼓组自动静音', '和弦会自动变少'], answer: 0,
      explain: '设备能表示的最大值是 1.0（0 dBFS）。超过后波形顶部被切掉，听起来发破、粗糙。混音要主动留余量，让削波指示保持熄灭。',
      tip: '观察走带/主输出附近：峰值越高越靠近红色区。混音不是越响越好，而是要留出余量。',
    }, ['“削波”就是波形顶被切平；听感发破。', '留余量 = 让峰值留在 0.92 以下、比 1.0 有距离。']),
    mixer({
      kind: 'levels', bpm: 84,
      target: { minPeak: 0.45, maxPeak: 0.92, mins: { vocal: 72, drums: 60, bass: 42, chords: 32 } },
      initial: { faders: { vocal: 100, drums: 100, bass: 100, chords: 100 }, master: 100 },
      solution: { faders: { vocal: 78, drums: 66, bass: 48, chords: 36 }, master: 88 },
      task: '先把四轨都推满——主输出会亮起削波。请把推子逐步调低：<b>人声 ≥72、鼓 ≥60、贝斯 ≥42、和弦 ≥32，峰值在 0.45–0.92 之间</b>，再点“确认混音并复听”。',
      subtask: '先听人声和鼓，再把贝斯与和弦加进来；调整时看削波灯和峰值读数。',
      tip: '一次只动一条轨：先把总音量降到安全区，再分别调整人声和鼓，最后补低音与和弦；峰值数字会实时变化。',
      explain: '推子让每层互相让位，峰值留在 0.92 以下就消除了削波；混音先求清楚与安全，再谈更响。',
      successTitle: '推子调好，削波熄灭',
    }, ['先把主输出拉低到 85 左右，让削波灯熄灭。', '再把和弦推子降到 35、贝斯 45 左右，人声保持 75 以上、鼓 65 左右；看峰值是否在 0.45–0.92 之间。']),
    mixer({
      kind: 'levels', bpm: 84,
      target: { minPeak: 0.5, maxPeak: 0.86, mins: { vocal: 74, drums: 60, bass: 42, chords: 30 }, maxs: { chords: 55 } },
      initial: { faders: { vocal: 100, drums: 100, bass: 100, chords: 100 }, master: 100 },
      solution: { faders: { vocal: 76, drums: 64, bass: 46, chords: 36 }, master: 82 },
      task: '独立调一次：<b>人声 ≥74、鼓 ≥60、贝斯 ≥42、和弦 30–55；峰值 0.50–0.86</b>。没有逐步提示，靠读数与试听完成。',
      subtask: '先让削波灯熄灭，再在范围内尽量保住人声与鼓的清楚。',
      explain: '同样的检查，这次范围更紧：你需要在“人声和鼓要够，和弦别太多，总峰值别太高”之间做平衡。',
      successTitle: '独立调出了健康的余量',
    }, ['先把主输出降到 80 左右。', '人声推子 75–80、鼓 60–65、贝斯 45 左右、和弦 30–40；峰值维持在 0.5–0.86。']),
    mixer({
      kind: 'levels', bpm: 84,
      target: { minPeak: 0.5, maxPeak: 0.92, mins: { vocal: 72, drums: 60, bass: 42, chords: 32 } },
      initial: { faders: { vocal: 100, drums: 100, bass: 100, chords: 100 }, master: 100 },
      solution: { faders: { vocal: 78, drums: 66, bass: 48, chords: 36 }, master: 88 },
      saveWork: { title: '开灯·余量混音', kind: 'mix' },
      task: '为《开灯》做第一版音量平衡并保存：<b>人声 ≥72、鼓 ≥60、贝斯 ≥42、和弦 ≥32</b>，峰值不超过 0.92、保留余量；确认后存成《开灯·余量混音》。',
      subtask: '这版会成为你之后声像、均衡与空间处理的起点；先让人声与鼓清楚，再让低音与和弦托住。',
      explain: '《开灯·余量混音》已保存。它记录了这一版的推子位置与峰值；后面的处理都从“音量对了、没削波”开始。',
      successTitle: '《开灯·余量混音》保存好了',
    }, ['先像前面一样把各轨调到目标范围，峰值留在 0.92 以下。', '点“确认混音并保存”；保存的是这版推子设置与可重听的混音。']),
    summary({
      prompt: '用一句话说说：混音时“留余量”是什么？为什么人声与鼓要先照顾？',
      starters: ['留余量是……；', '我先把……调好，再把……加进来；', '推到 100 时发生……，所以我……。'],
      sample: '留余量是让主输出峰值留在削波上限以下（例如 0.5–0.92），给声音和后续处理留空间；先照顾人声与鼓能保证清楚与骨架，再用贝斯与和弦托住。',
      recap: ['峰值超过 1.0 = 削波失真', '推子不是都推满：先人声/鼓，再低音/和弦', '留余量让成品更安全、后续处理有空间'],
      explain: '混音的第一步不是加东西，而是学会“留”：音量留余量、频段留空间、层次留余地。',
    }, ['先说留余量让峰值不过 0.92 左右；再说先人声鼓后低音和弦。', '可以引用你保存《开灯·余量混音》时的推子位置。']),
  ]),
};

/* 第 44 课 声像与遮蔽 */
const panEvents = () => BK({ bars: 4, chords: ['C', 'G', 'Am', 'F'], texture: 'arp', bassStyle: 'rootfifth', drumEnergy: 1, octave: 3 });
const lesson44 = {
  id: 44, bpm: 80, timeSig: T, minutes: 20,
  altExplain: '声像就是给乐器和歌手安排“站在舞台的哪里”。主唱站在正中，吉他与键盘分开站到左右，贝斯留在中间附近；这样左右声道各有东西，又不会挤在一起。切到单声道再听，是检验主唱有没有被遮住的好办法。',
  review: R('主唱、吉他、键盘、贝斯在声像上比较合理的安排是？', ['主唱与贝斯居中，吉他与键盘分别偏向左右两侧', '主唱极左，所有伴奏极右', '所有乐器都居中并推到最大'], 0, '主唱通常居中，低音居中保持稳定，吉他与键盘在两侧拉开声场；单声道里主唱仍应清楚。', { events: panEvents(), bpm: 80, show: 'none' }),
  flow: flow6([
    { ...quiz({
      questions: [{ prompt: '把主唱放在正中、吉他偏左、键盘偏右，主要是为了什么？', show: 'none', options: ['让各声部在左右声场各有位置，听感更清楚', '让速度更快', '让音高都升高'], answer: 0, explain: '声像把不同声部分开摆位，减少互相占据同一个位置，也创造立体声宽度。' }],
    }), title: '先想一想', brief: '主唱与伴奏应该怎样“站位”？' },
    quiz({
      questions: [
        { prompt: '主唱还在正中、伴奏很密时，为什么还要切到单声道听一遍？', events: panEvents(), show: 'none', requirePlay: true, options: ['如果左右声道合起来后主唱仍清楚，说明没有只靠分开来遮住问题', '单声道会让速度变快', '为了把所有声像重置'], answer: 0, explain: '立体声里分开的声音，在单声道会叠在一起。如果主唱还能清楚辨认，声像安排就不只是靠“左右分摊”来掩盖遮蔽。' },
        { prompt: '“遮蔽”在混音里是什么意思？', options: ['一个较响/较满的声音盖住另一个，让后者听不清', '把文件放错文件夹', '速度突然变慢'], answer: 0, explain: '声音之间会互相遮挡，尤其是频段相近、数量又多的伴奏，会让人声或歌词难以辨认。' },
      ],
    }, ['点“播放题目”先听这段伴奏。', '主唱居中、吉他与键盘分居左右；切回单声道听主唱是否仍可辨。']),
    mixer({
      kind: 'pan', bpm: 80,
      target: { vocalCenter: true, minAbs: 25, minSep: 50, bassCenter: true, requireStereoPlayed: true, requireMonoPlayed: true },
      initialPan: { vocal: 0, guitar: 0, keys: 0, bass: 0 },
      solutionPan: { vocal: 0, guitar: -50, keys: 50, bass: 0 },
      task: '把主唱留在中间，<b>吉他、键盘移到两侧（各自至少偏 25，左右分开至少 50）</b>，贝斯留在中间附近；先用“立体声试听”，再切“单声道”听主唱是否还清楚。',
      subtask: '改变声像后，用左侧“立体声试听 / 单声道”按钮实际听过两边、中间。',
      tip: '把吉他拉到负值（偏左）、键盘拉到正值（偏右）；先点“立体声试听”，再点“单声道”听主唱。',
      explain: '主唱与贝斯居中稳住中心，吉他与键盘向两侧展开；切到单声道后主唱仍应清楚，这说明声场不是“靠分开遮盖问题”。',
      successTitle: '声场展开了，单声道也能听清',
    }, ['先点“立体声试听”确认已听过立体声。', '吉他向左约 −50、键盘向右约 +50、主唱与贝斯留在中间；再点“单声道”检查主唱。']),
    mixer({
      kind: 'pan', bpm: 80,
      target: { vocalCenter: true, minAbs: 35, minSep: 70, bassCenter: true, requireStereoPlayed: true, requireMonoPlayed: true },
      initialPan: { vocal: 40, guitar: 0, keys: 0, bass: -60 },
      solutionPan: { vocal: 0, guitar: -60, keys: 60, bass: 0 },
      task: '这一版初始配置有问题：主唱偏右、贝斯偏左。请把主唱与贝斯放回中间，让吉他/键盘分居两侧（各自至少 35，间隔至少 70），再听过立体声与单声道。',
      subtask: '先修正主唱与贝斯的中央位置，再拉开两侧，不要只追求“越宽越好”。',
      tip: '主唱放到 0～±5，贝斯放到 −15～+15；吉他约 −60、键盘约 +60；然后分别点立体声与单声道试听。',
      explain: '主唱和贝斯回到中间后，低频与嗓音稳定；伴奏分居左右但单声道里仍不盖住人声。',
      successTitle: '独立完成声像摆位',
    }, ['先修正主唱与贝斯：把主唱拉到 0，贝斯拉回中间；', '吉他 −60、键盘 +60；立体声、单声道都试听一次。']),
    mixer({
      kind: 'pan', bpm: 80,
      target: { vocalCenter: true, minAbs: 25, minSep: 50, bassCenter: true, requireStereoPlayed: true, requireMonoPlayed: true },
      initialPan: { vocal: 0, guitar: 0, keys: 0, bass: 0 },
      solutionPan: { vocal: 0, guitar: -50, keys: 50, bass: 0 },
      saveWork: { title: '开灯·声场', kind: 'mix' },
      task: '为《开灯》做声像摆位并保存：主唱居中，吉他/键盘分居两侧，贝斯在中间附近；立体声与单声道都听过后保存《开灯·声场》。',
      subtask: '单声道试听是最后的检验：主唱的歌词还清楚吗？',
      explain: '《开灯·声场》已保存，带有这版的声像设置与单声道检查记录。到混音阶段，声像会和均衡、压缩、混响一起服务于主唱。',
      successTitle: '《开灯·声场》保存好了',
    }, ['主唱 0、贝斯 0；吉他约 −50，键盘约 +50。', '“立体声试听”与“单声道”都要各点一次，最后确认保存。']),
    summary({
      prompt: '用一句话说说：主唱、贝斯、吉他、键盘的声像通常怎样安排？为什么还要用单声道检查？',
      starters: ['主唱与贝斯通常……，吉他与键盘……；', '单声道检查是为了……；', '如果单声道里主唱听不清，我会……。'],
      sample: '主唱与贝斯通常留在中间，吉他与键盘分居左右来展开声场；切到单声道能检查把左右合起来后主唱是否仍清楚，若听不清就要减密伴奏或降低遮蔽，而不是只靠声像分开。',
      recap: ['主唱与贝斯居中，吉他与键盘居两侧', '单声道：检验左右合起来后的遮蔽', '声像展开不能代替清晰的编配与音量平衡'],
      explain: '声像是空间，也是清晰度管理。真正好的声场不是左右拉得最开，而是每个位置都听得清。',
    }, ['先说主唱/贝斯居中、伴奏两翼；再说单声道检验主唱是否被遮。', '如果单声道听不清，可减伴奏密度或音量，而不是继续拉宽。']),
  ]),
};

/* 第 45 课 均衡与动态 */
const eqBase = () => mixOf(verseA4(), 4, 1);
const lesson45 = {
  id: 45, bpm: 84, timeSig: T, minutes: 20,
  altExplain: '均衡（EQ）像调节不同频段的音量：把 250 Hz 附近多余的浑浊收一点，声音更清楚；压缩像自动把忽大忽小的部分捏稳。处理会让整体变小，所以要用补偿增益补回来，才能公平地听出清透，而不是“更响了”。',
  review: R('启用“清理低频浑浊”的 EQ 与温和压缩后，为什么还要加增益补偿？', ['处理会降低/收小整体音量，补回来才能与处理前等响度比较', '为了改变音高', '为了让速度更快'], 0, '补偿增益让处理后的音量回到与处理前相当，才能判断清透与清晰度的真实变化，而非音量差。', { events: eqBase(), bpm: 84, show: 'none' }),
  flow: flow6([
    { ...quiz({
      questions: [{ prompt: '均衡（EQ）与压缩，分别主要改变什么？', show: 'none', options: ['EQ 调各频段平衡；压缩收小音量动态起伏', '两者都改变音高', 'EQ 让速度变快；压缩改变歌词'], answer: 0, explain: 'EQ 是频段平衡的工具，压缩处理音量起伏（动态）；它们不直接改变音高或速度。' }],
    }), title: '先想一想', brief: 'EQ 与压缩各做什么？' },
    cmp({
      variants: [
        { name: '甲版：原样', events: eqBase() },
        { name: '乙版：清理浑浊 + 温和压缩，补偿 +3 dB', events: eqBase(), opts: { fx: { mudCut: true, compress: true }, makeupDb: 3 } },
      ],
      question: '把音量补到接近之后，哪一版更清透、低频浑浊更少？',
      options: ['甲版：原样', '乙版：清透处理', '两版完全一样'], answer: 1,
      explain: '乙版先小幅度清理 250 Hz 附近的浑浊，再用温和压缩收小音量起伏，并把补偿加到 +3 dB。等响度下，乙版的歌词与音头更清楚。',
      errorType: '输出',
      blindTip: '两版音量已接近，只注意“糊”与“清”的差别：哪一版低频不拖、音头更亮？',
    }, ['先听 A，再听 B；判断音量的同时留意清透感。', '较小的处理后，乙版更干净；补偿让两版音量接近。']),
    mixer({
      kind: 'eq', bpm: 84,
      require: { tech: 'eq', makeupMin: 1, makeupMax: 4 },
      initialEq: { mudCut: false, compress: false, makeupDb: 0 },
      task: '只做一项小处理：<b>打开“清理低频浑浊”，关闭压缩</b>；把补偿调到 <b>+1～+4 dB</b>；然后听 A、B 两版，选出哪一版是处理版。',
      subtask: '先点“试听处理版”或听 A、B，确认处理后的清透感，再投票。',
      tip: '打开“清理低频浑浊”，压缩保持关闭；补偿调到 +2 dB 左右；A/B 各听一次，再选听起来更清透的那一版。',
      explain: '小幅度清理 250 Hz 附近的浑浊，声音更清楚；补偿增益把下降的音量补回，你才能在等响度下选对处理版。',
      successTitle: '一档 EQ 处理对了',
    }, ['只开“清理低频浑浊”，别开“温和压缩”。', '把补偿调到 +2 左右；分别点“听 A 版”“听 B 版”，哪版更清透、音头更亮就是处理版。']),
    mixer({
      kind: 'eq', bpm: 84,
      require: { tech: 'compress', makeupMin: 1.5, makeupMax: 4 },
      initialEq: { mudCut: false, compress: false, makeupDb: 0 },
      task: '这次只做动态：<b>只打开“温和压缩”，关闭 EQ</b>；补偿 <b>+1.5～+4 dB</b>；盲听 A、B 后选出处理版。',
      subtask: '压缩收紧动态后整体会小一点；必须用增益补偿把音量补回来，否则会误选“更响的原版”。',
      tip: '只开“温和压缩”；补偿调到 +2 dB 左右；听 A、B 各一次，选声音更平稳、音头不忽大忽小的那一版。',
      explain: '压缩让音量起伏更平顺，补回音量后，处理版听感更稳、更集中，而不是“因为更响”。',
      successTitle: '独立完成压缩与盲听',
    }, ['只开“温和压缩”，不要开 EQ。', '补偿 +2 dB 左右，A/B 各听一次；处理版通常更平稳、伴奏不会忽大忽小。']),
    mixer({
      kind: 'eq', bpm: 84,
      require: { tech: 'anyOne', makeupMin: 1, makeupMax: 4 },
      initialEq: { mudCut: false, compress: false, makeupDb: 0 },
      saveWork: { title: '开灯·清透处理', kind: 'mix' },
      task: '为《开灯》做一项清透处理并保存：<b>EQ 或压缩二选一</b>，补偿 <b>+1～+4 dB</b>，完成 A/B 盲听并选对处理版。',
      subtask: '“anyOne”表示两项不能同时开；选你当前最想修的一处（浑浊还是动态起伏）。',
      tip: '任选一项开启，另一项关闭；补偿调到 +2 dB 左右，听完 A、B 后投票；确认保存。',
      explain: '《开灯·清透处理》保存了这次小处理的设置与盲听判断。每次只改一处，之后的比较才有意义。',
      successTitle: '《开灯·清透处理》保存好了',
    }, ['EQ 或压缩只开一个；补偿 +2 dB 左右。', '一定要 A/B 两版都听并投票；如果投错可以重新试听再选。']),
    summary({
      prompt: '用一句话说说：EQ 与压缩分别处理什么？为什么做完处理要用增益补偿后再盲听？',
      starters: ['EQ 处理……，压缩处理……；', '处理会……，所以要用补偿把它……；', '我保存《开灯·清透处理》时选了……，因为……。'],
      sample: 'EQ 调整不同频段的平衡（如清理 250 Hz 的浑浊），压缩收小音量的起伏；处理会降低或收紧整体音量，用增益补偿补回后才能等响度盲听，判断真实的清透与平稳。',
      recap: ['EQ：频段平衡；压缩：动态/音量起伏', '增益补偿：补回处理后的音量', '盲听 A/B：验证处理是否真的让听感更好'],
      explain: '处理不是为了“加点东西”，而是小幅度修整并用耳朵验证。补偿 + 盲听能防止被音量差骗到。',
    }, ['先说 EQ 修频段、压缩修动态，再说补偿是为了公平比较。', '可以写“每次只开一项，盲听确认”。']),
  ]),
};

/* 第 46 课 空间 */
const spaceBase = () => mixOf(verseA4(), 4, 1);
const lesson46 = {
  id: 46, bpm: 84, timeSig: T, minutes: 20,
  altExplain: '混响就是给声音加一个“房间”。干声像在你耳边说话，短混响像小房间，长混响像大厅。效果返回越大，混响尾巴越多；长混响太多会让一个字拖到下一个字上，歌词就糊了。空间是为歌词服务的。',
  review: R('加混响时，怎样让“空间”为歌词服务而不是盖住歌词？', ['用较短的混响、降低效果返回，并保留干声清楚，听完比较歌词清晰度', '把混响开到 100% 才够大', '把伴奏全部静音只剩混响'], 0, '短混响与适中的返回量能给出空间感而不拖糊歌词；干声清楚是前提。', { events: spaceBase(), bpm: 84, show: 'none' }),
  flow: flow6([
    { ...quiz({
      questions: [{ prompt: '混响加得越多，歌词会越清楚吗？', events: spaceBase(), show: 'none', requirePlay: true, options: ['不会；混响太多会让字与字糊在一起，空间要为歌词服务', '会；越湿越清楚', '混响只影响鼓的音高'], answer: 0, explain: '混响尾巴拖长，下一个字的音头就与上一个字的尾音叠在一起，歌词清晰度下降。' }],
    }), title: '先想一想', brief: '空间越多，歌词越清楚吗？' },
    quiz({
      questions: [
        { prompt: '干声、短混响、长混响三种都试听，第一件要比较的是什么？', events: spaceBase(), show: 'none', requirePlay: true, options: ['歌词是否还清楚、字与字有没有糊在一起', '哪种速度最快', '哪种音高最高'], answer: 0, explain: '空间选择的第一标准是歌词清晰度，其次才是氛围与远近。' },
        { prompt: '“效果返回”调低，会怎样？', options: ['混响尾巴变少，人声更靠前、歌词更清楚', '音高升高', '速度变快'], answer: 0, explain: '效果返回控制送回主输出的湿声量。调低返回，空间变少，干声更靠前。' },
      ],
    }, ['干声做基准；短混响像小房间；长混响像大厅。', '返回量越大，混响尾音越多；太多就会拖糊下一个字。']),
    mixer({
      kind: 'space', bpm: 84,
      require: { allowed: ['short'], returnMin: 10, returnMax: 45, needTriedAll: true },
      initialSpace: 'dry', initialReturn: 100,
      task: '依次试听 <b>干声、短混响、长混响</b>，比较歌词清晰度；最后选择 <b>短混响</b>，把效果返回调到 <b>10%–45%</b>，再确认。',
      subtask: '点击三种空间卡片会切换并播放；最终停在“短混响”。',
      tip: '先点“干声”，再点“短混响”，再点“长混响”各听一次；最后点回“短混响”，把返回滑块拉到 25% 左右。',
      explain: '短混响给出一点空气和靠近感，返回量适中，歌词仍然清楚；长混响虽然空间大，但容易糊。',
      successTitle: '空间选得刚刚好',
    }, ['三个空间模式都点一次并试听。', '最后停在“短混响”，返回量调到 20%–30%，点“确认混音并复听”。']),
    mixer({
      kind: 'space', bpm: 84,
      require: { allowed: ['short'], returnMin: 15, returnMax: 35, needTriedAll: true },
      initialSpace: 'long', initialReturn: 90,
      task: '这版初始混响太长、返回太高。请试听三种空间，最终选 <b>短混响</b>，把返回控制到 <b>15%–35%</b>。',
      subtask: '先听出长混响怎样让字尾拖住下一字，再收回空间。',
      tip: '依次听过三种模式后选“短混响”；返回滑块拉到 20%–30%，听歌词是否恢复清楚。',
      explain: '长混响的尾巴会盖住下一个字的音头；换回短混响并把返回调低，歌词重新清楚，空间也还在。',
      successTitle: '独立把混响收回清楚',
    }, ['最后必须选“短混响”，返回量 15%–35%。', '三种模式都要点一遍才算“试听过”。']),
    mixer({
      kind: 'space', bpm: 84,
      require: { allowed: ['short'], returnMin: 10, returnMax: 45, needTriedAll: true },
      initialSpace: 'dry', initialReturn: 100,
      saveWork: { title: '窗边·人声空间', kind: 'mix' },
      task: '为《窗边》人声选空间并保存：比较干声、短混响、长混响后，选择 <b>短混响</b>，返回量控制在 <b>10%–45%</b>。',
      subtask: '空间不是越大越好：让人声有一点空气感，同时保持歌词清楚。',
      explain: '《窗边·人声空间》已保存：短混响 + 适中的效果返回，让人声靠前、清楚，又带一点空间。',
      successTitle: '《窗边·人声空间》保存好了',
    }, ['三种都试听；最后选“短混响”，返回调到 20%–30%。', '点确认保存；之后导出时还要给混响尾巴留时间。']),
    summary({
      prompt: '用一句话说说：干声、短混响、长混响听起来有什么不同？效果返回是什么？',
      starters: ['干声……，短混响……，长混响……；', '效果返回越大，……；', '我保存《窗边·人声空间》时选了……，因为……。'],
      sample: '干声没有空间、最直接；短混响像小房间，保留空气感又清楚；长混响像大厅，尾巴长、容易让歌词糊。效果返回是送回主输出的湿声量，越大混响越多。',
      recap: ['干声=无混响；短混响=小空间；长混响=大厅', '效果返回 = 混响送回的量', '歌词清楚优先：短混响 + 适中返回'],
      explain: '空间感与清晰度需要平衡。选短混响、控好返回，是在“有空间”和“听得清”之间找到的好位置。',
    }, ['三种空间各一句；效果返回 = 送回多少混响。', '说清“服务歌词清楚”。']),
  ]),
};

/* 第 47 课 输出与复核 */
const qcGuided = ['开头没有被截断，第 1 拍完整', '结尾保留了混响尾巴，没有突然静音', '整体没有杂音与失真', '戴上耳机或音箱，从第 1 拍完整重听了一遍'];
const qcApply = ['开头第 1 拍与结尾尾音完整', '主输出没有削波/失真，整体没有杂音', '导出后用播放器在工程外完整重听', '交付文件命名清楚（开灯-成品.wav），路径可找到'];
const lesson47 = {
  id: 47, bpm: 80, timeSig: T, minutes: 24,
  altExplain: '导出就像把做好的菜端出去：先划清“从哪里到哪里”（定位点），别把开头的第一拍或结尾的混响尾巴剪掉；导出 WAV 后再在工程外当一次听众，听开头、结尾、杂音与失真，都通过才交付。',
  review: R('导出成品 WAV 时，左右定位点与尾巴应该怎样设置？', ['左定位点在开头第 1 拍；右定位点在所有音结束之后，保留混响尾巴', '左右定位点都贴着最后一个音', '左定位点放在第 2 小节，右定位点放在开头'], 0, '左在开头、右在所有音结束之后，尾巴才是完整的；这样成品开头不截、结尾自然。', { events: mixOf(verseA4(), 4, 1), bpm: 80, show: 'none' }),
  flow: flow6([
    { ...quiz({
      questions: [{ prompt: '导出 WAV 前，左右定位点应放在哪里？', show: 'none', options: ['左在开头第 1 拍，右在所有音结束之后并留出尾巴', '左右都贴在最后一拍', '左右都放在开头前'], answer: 0, explain: '定位点标出导出范围。左在开头、右过尾音，才不会切掉第一拍或把尾音/混响截断。' }],
    }), title: '先想一想', brief: '导出范围从哪里到哪里？' },
    quiz({
      questions: [
        { prompt: '这段成品最后一个音停止后还有混响余音。右定位点如果贴着最后一个音，会怎样？', events: spaceBase(), show: 'none', requirePlay: true, options: ['截断混响尾巴，结尾听起来突然静音', '让开头变长', '自动把尾巴补齐'], answer: 0, explain: '最后一个音停止后，混响还在空气里衰减；右定位点必须放到所有音与尾巴之后。' },
        { prompt: '导出完成后，“复核”应该怎样做？', options: ['在工程之外用播放器完整重听，检查开头、结尾、杂音与失真', '只看一眼导出按钮亮没亮', '让软件自动决定，不用听'], answer: 0, explain: '导出文件可能受定位点、静音、效果或路径影响。工程外完整重听是最可靠的检查。' },
      ],
    }, ['左定位点 = 开头；右定位点 = 所有音与尾巴之后。', '导出后关掉工程状态，在播放器里当普通听众完整听一遍。']),
    output({
      bpm: 80, require: { minRight: 'total', tail: true, qc: true }, qc: qcGuided, tailSeconds: 1.8,
      exportName: '开灯-输出练习',
      task: '把这段《开灯》练习素材导出：左定位点放开头，右定位点放到总拍数之后并<b>保留混响尾巴</b>；导出 WAV，在工程外完整听一遍，再勾选复核项并确认。',
      subtask: '点“导出所选范围 WAV”；导出完成后，下面的复核清单会解锁。',
      tip: '左定位点保持在开头，右定位点保持在最后；尾巴开关为开。点“导出所选范围 WAV”，等成功提示后勾选复核项，最后点“核对并完成这一步”。',
      explain: '定位点完整、尾巴保留、导出成功并复核过，成品才算交付。没有截头去尾，也没有把混响一刀切掉。',
      successTitle: '定位点、尾巴与复核都通过',
    }, ['左定位点 0，右定位点保持最右（总拍数）；尾巴开关开。', '点“导出所选范围 WAV”，完成后勾选所有复核项，再点“核对并完成”。']),
    output({
      bpm: 84, variant: 2,
      require: { minRight: 'total', tail: true, qc: true },
      qc: ['左定位点在第 1 拍，开头完整', '右定位点不截断最后一个音及尾巴', '导出成功，并在工程外完整重听', '成品没有爆音或削波失真'],
      tailSeconds: 1.8, exportName: '开灯-输出独立练习',
      task: '换一个素材（速度 84 BPM）。独立完成导出前检查与导出后复核：左右定位点、混响尾巴、WAV 导出、复核清单。',
      subtask: '这次没有逐步提示；注意总拍数与你定位点的关系。',
      tip: '确认右定位点到总拍数之后，保留尾巴，导出后逐项勾选复核。',
      explain: '不同素材总拍数不同，但流程相同：范围完整、保留尾巴、导出成功、工程外复核。',
      successTitle: '独立完成输出与复核',
    }, ['右定位点到总拍数之后，尾巴开启。', '导出 WAV 后逐项复核并确认。']),
    output({
      bpm: 84, variant: 2, workLessonId: 43,
      require: { minRight: 'total', tail: true, qc: true }, qc: qcApply, tailSeconds: 1.8,
      exportName: '开灯-成品',
      saveWork: { title: '开灯·成品', kind: 'mix' },
      task: '为《开灯》交付成品：检查左右定位点、保留混响尾巴，导出 WAV；在工程外完整重听后勾选复核清单，最后核对并保存《开灯·成品》（同时生成可下载的 WAV）。',
      subtask: '如果作品夹里已有《开灯·余量混音》，这里会自动使用它作为素材；没有也能用练习素材完成。',
      tip: '左定位点 0、右定位点到总拍数之后、保留尾巴；点“导出所选范围 WAV”，成功后勾选复核项，再点“核对并保存成品”。',
      explain: '《开灯·成品》已保存到作品夹，并带有成品 WAV 文件。它有完整的开头、足够长的尾巴和复核记录。你现在可以把成品交给别人听了。',
      successTitle: '《开灯·成品》交付完成',
    }, ['左 0、右到总拍数之后，尾巴保持开启。', '导出 WAV，工程外完整听，勾选全部复核项，再“核对并保存成品”。']),
    summary({
      prompt: '用一句话说说：导出 WAV 前要检查哪些范围问题？导出后为什么还要在工程外复核？',
      starters: ['导出前要确认：左定位点……，右定位点……，尾巴……；', '导出后我会……，检查……；', '如果开头被截断，我会……。'],
      sample: '导出前确认左定位点在第 1 拍、右定位点放到所有音与混响尾巴之后、尾巴开关开启；导出后在工程外完整重听，检查开头、结尾、杂音与失真，因为文件里的问题只有当一次普通听众才能发现。',
      recap: ['左定位点开头；右定位点过尾音', '保留混响尾巴；导出 WAV', '导出后工程外完整复核，才会发现问题'],
      explain: '“交付”不是点一下导出，而是从范围到听感都对成品负责。下一课，把所有能力合起来，完成你的《毕业作品》。',
    }, ['导出前：左开头、右过尾音、留尾巴。', '导出后：工程外完整重听，查开头/结尾/杂音/失真。']),
  ]),
};

/* 第 48 课 毕业作品 */
const gradIntro = introA4();
const gradIntro2 = introB4();
const gradVerseA = verseA8();
const gradVerseB = verseB8();
const gradChorusA = chorusA8();
const gradChorusB = chorusB8();
const gradTrans = chorusTrans4();
const gradOutroMini = introA4();
const gradOutroFull = introB4();
const gradSketchSections = [
  {
    id: 'intro', name: '前奏（4 小节）', bars: 4, role: '先亮出动机，留白',
    prompt: '前奏：怎样开场更给后面的主歌与副歌留空间？',
    options: [
      { id: 'i1', label: '钢琴独奏动机，留白', desc: '轻、疏、先听见动机，让人期待', events: gradIntro, energy: 0, tag: '留白' },
      { id: 'i2', label: '长铺底 + 满鼓开场', desc: '一上来就满，后面比较难再推', events: gradIntro2, energy: 2, tag: '偏满' },
    ],
  },
  {
    id: 'verse', name: '主歌（4 小节草稿）', bars: 4, role: '铺陈故事，比前奏更有推动',
    prompt: '主歌：选一个比前奏更有推动、但还留空间的编配。',
    options: [
      { id: 'v1', label: '分解八分 + 轻鼓，保留动机', desc: '能量 1，铺陈清楚', events: verseA4(), energy: 1, tag: '铺陈' },
      { id: 'v2', label: '满编、满鼓，能量 2', desc: '先占满动力，副歌就会缺少反差', events: verseB4(), energy: 2, tag: '偏满' },
    ],
  },
  {
    id: 'chorus', name: '副歌（4 小节草稿）', bars: 4, role: '把情绪点亮',
    prompt: '副歌：怎样把动机推上去，同时仍然听得出它是《开灯》的素材？',
    options: [
      { id: 'c1', label: '高音区动机 + 满鼓 + 满和弦', desc: '保留动机轮廓，音区、鼓密度、和弦厚度一起升级', events: chorusA4(), energy: 2, tag: '推上去' },
      { id: 'c2', label: '稀疏分解，能量 1', desc: '更克制，但和前一段的对比更弱', events: chorusB4(), energy: 1, tag: '克制' },
    ],
  },
];
const gradSections = [
  {
    id: 'intro', name: '前奏', bars: 4, role: '4 小节 · 先亮出动机',
    prompt: '前奏怎样开场，才能给后面的 8 小节主歌与 8 小节副歌留上升空间？',
    options: [
      { id: 'i1', label: '钢琴独奏动机，留白开场', desc: '先让《开灯》的动机出现，轻而疏，留下期待', events: gradIntro, energy: 0, tag: '留白' },
      { id: 'i2', label: '满和弦 + 满鼓开场', desc: '一开场就到顶，之后很难再推上去', events: gradIntro2, energy: 2, tag: '偏满' },
    ],
  },
  {
    id: 'verse', name: '主歌', bars: 8, role: '8 小节 · 铺陈故事与动机',
    prompt: '8 小节主歌：保留动机与歌词空间，选较疏还是较满？',
    options: [
      { id: 'v1', label: '主歌 A：分解八分 + 轻鼓', desc: '能量 1，动机清楚、留空间给副歌', events: gradVerseA, energy: 1, tag: '铺陈' },
      { id: 'v2', label: '主歌 B：更满的分解与满鼓', desc: '能量 2，铺满中频，歌词与副歌都更难往上推', events: gradVerseB, energy: 2, tag: '偏满' },
    ],
  },
  {
    id: 'trans', name: '过渡', bars: 4, role: '4 小节 · 从主歌走向副歌',
    prompt: '4 小节过渡：选一种清楚、不喧宾夺主的桥，把听者带进副歌。',
    options: [
      { id: 't-stop', label: '留白 + 上行小跑', desc: '先停顿再往高处走，给副歌留一拍期待', events: gradTrans, energy: 1, tag: '呼吸+牵引' },
      { id: 't-full', label: '满和弦加满鼓', desc: '推动更强，但要小心抢掉副歌的爆点', events: gradTrans, energy: 2, tag: '更推' },
    ],
  },
  {
    id: 'chorus', name: '副歌', bars: 8, role: '8 小节 · 情绪点亮',
    prompt: '8 小节副歌：保留动机轮廓但把音区、鼓与和弦推上去。',
    options: [
      { id: 'c-full', label: '副歌 A：高音区动机 + 密集鼓 + 满和弦', desc: '能量 2，保留动机但更高更密更满', events: gradChorusA, energy: 2, tag: '点亮' },
      { id: 'c-open', label: '副歌 B：中低音区、较疏的分解', desc: '能量 1，更克制，但副歌缺少“开灯”的亮度', events: gradChorusB, energy: 1, tag: '克制' },
    ],
  },
  {
    id: 'outro', name: '尾奏', bars: 4, role: '4 小节 · 收束与回声',
    prompt: '尾奏：让作品慢慢收束。回声式地重复动机，还是继续满编？',
    options: [
      { id: 'o-echo', label: '回声式收束：动机变疏、留白', desc: '重复开头的动机，越来越轻，给作品余味', events: gradOutroMini, energy: 0, tag: '回声' },
      { id: 'o-full', label: '满编继续到结束', desc: '能量 2，一直很满，缺少收束的呼吸', events: gradOutroFull, energy: 2, tag: '偏满' },
    ],
  },
];
const gradReason = { label: '写一句修改理由：你的主歌→副歌怎样发展？尾奏为什么这样收？', placeholder: '例如：前奏用钢琴独奏亮出动机；主歌用较轻的分解八分铺陈；过渡先留白再上行；副歌把动机移高八度并加密鼓与和弦，把情绪点亮；尾奏回声式地变疏收束。', minLength: 12 };
const lesson48 = {
  id: 48, bpm: 84, timeSig: T, minutes: 40,
  altExplain: '毕业作品不是新学一个技巧，而是把 47 课连起来：前奏先亮出《开灯》动机，主歌铺陈，过渡留白再上行，副歌把音区、鼓密度和和弦推上去，尾奏用回声渐疏收束。每一段都有理由，交付时把工程、MIDI 与 WAV 整理好。',
  review: R('《毕业作品》的曲式结构是？', ['4 小节前奏 + 8 小节主歌 + 4 小节过渡 + 8 小节副歌 + 4 小节尾奏', '8 小节主歌 + 8 小节副歌', '3 段各 4 小节'], 0, '《毕业作品》共 28 小节：4 前奏 + 8 主歌 + 4 过渡 + 8 副歌 + 4 尾奏，保留动机并制造能量起伏。', { events: mixOf(gradIntro, 4, 0), bpm: 84, show: 'none' }),
  flow: flow6([
    cmp({
      variants: [
        { name: '甲版：钢琴独奏、稀疏留白', events: mixOf(gradIntro, 4, 0) },
        { name: '乙版：一上来就满编满鼓', events: mixOf(gradChorusA, 4, 2) },
      ],
      question: '作为《毕业作品》的开头（前奏），哪一版更合适？',
      options: ['甲版：轻而疏，先亮出动机并留上升空间', '乙版：一开始就满，后面难以再往更亮推', '两版都一样合适'], answer: 0,
      explain: '前奏通常留白，让听者先认出《开灯》的动机；乙版一上来就是满编副歌的能量，会让后面主歌与副歌失去对比和上升空间。',
      errorType: '输出',
      blindTip: '作为开头，哪一版让你更想知道“接下来会怎样”？',
    }, ['比较编配多少：前奏通常留白、先给动机。', '满编高音区更像副歌，不是前奏。']),
    demo({
      events: sortEvents([...mixOf(gradIntro, 4, 0), ...mixOf(gradChorusA, 4, 2, 16)]),
      bpm: 84, views: ['roll'], beatWidth: 50,
      question: '这段示范里，前奏与副歌最明显的对比是什么？',
      options: ['前奏轻而留白，副歌音区更高、鼓更密、和弦更满', '前奏已经很满，副歌更安静', '两段完全没有变化'], answer: 0,
      explain: '前奏用轻而疏的织体亮出动机；副歌在音区、鼓密度与和弦厚度上升级。毕业作品靠这种能量起伏把 28 小节组织起来。',
      tip: '前 4 小节方块少、位置低；后 4 小节高音区、方块密、和弦满。',
    }, ['听哪一段更“满”、更高：后面那段是副歌。', '前奏的方块更少、更长，留白更多。']),
    quiz({
      questions: [
        { prompt: '这段轻而疏的编配，更适合放在毕业作品的哪一段？', events: mixOf(gradIntro, 4, 0), show: 'none', requirePlay: true, listenHint: '钢琴与少量铺垫，没有鼓，留白多。', options: ['前奏或尾奏：先亮出动机、留白', '副歌高潮：最满最亮', '永远是最后一拍'], answer: 0, explain: '前奏/尾奏可以用轻而疏的织体亮出或收回动机，给音乐一个有余味的开头和结尾。' },
        { prompt: '副歌要推上去，最常用的三件事是？', events: mixOf(gradChorusA, 4, 2), show: 'none', requirePlay: true, options: ['提高音区、加密鼓点、加满和弦厚度', '降低音区、减少鼓点、删掉和弦', '只把速度加快一倍'], answer: 0, explain: '副歌能量更高通常来自音区、密度与和声厚度一起上升，同时保留动机让整首歌统一。' },
        { prompt: '毕业作品的尾奏用“回声式地重复动机、越来越疏”，为了什么？', options: ['让听者带着动机记忆离开，并给作品留一个自然的收束', '让副歌更响', '把拍号变成 3/4'], answer: 0, explain: '尾奏不是必须一直满下去；回收动机并变疏，能让结束有余味。' },
      ],
    }, ['轻而疏、留白 = 前奏/尾奏；更高更密更满 = 副歌。', '副歌三件事：音区、鼓密度、和弦厚度。', '尾奏用回声重复动机、渐疏，收束有余味。']),
    blocks({
      bars: 12, bpm: 84, backing: sectionBacking,
      sections: gradSketchSections,
      reason: { label: '写一句理由：你为什么这样安排前奏、主歌与副歌？', placeholder: '例如：前奏留白亮出动机，主歌较轻铺陈，副歌提高音区、加密鼓点与和弦，把情绪推上去。', minLength: 8 },
      suggested: { intro: 'i1', verse: 'v1', chorus: 'c1' },
      suggestedReason: '前奏留白亮出动机；主歌用较轻的分解八分铺陈；副歌提高音区、加密鼓点并加满和弦，把情绪推上去。',
      task: '先做一份《毕业作品》草稿版：<b>4 前奏 + 4 主歌 + 4 副歌（共 12 小节）</b>。前奏留白，主歌有推动，副歌推上去、保留动机；写一句理由，再确认保存这份草稿。',
      subtask: '每段都选一个选项；认真对比前奏、主歌、副歌的能量，让它们形成一条上升线。',
      explain: '草稿的能量路线已经搭好：前奏留白 → 主歌铺陈 → 副歌点亮。下一步把主歌与副歌各扩成 8 小节，并加上过渡与尾奏，完成 28 小节的《毕业作品》。',
      successTitle: '草稿版完成',
      tip: '前奏选能量 0（留白），主歌能量 1，副歌能量 2 且音区更高；理由写清这条“由疏到密到亮”的路线。',
    }, ['前奏留白、主歌轻、副歌满且更高。', '三段都选好，写下理由，再点“确认并保存编配”。']),
    blocks({
      bars: 28, bpm: 84, backing: sectionBacking,
      sections: gradSections,
      reason: gradReason,
      suggested: { intro: 'i1', verse: 'v1', trans: 't-stop', chorus: 'c-full', outro: 'o-echo' },
      suggestedReason: '前奏钢琴独奏留白亮出动机；主歌用较轻的分解八分与轻鼓铺陈；过渡先留白再上行小跑，引出副歌；副歌把动机移高八度、加密鼓与和弦，把情绪点亮；尾奏用回声式动机渐疏收束，留有余味。',
      saveWork: { title: '毕业作品', kind: 'arrangement' },
      task: '完成你的《毕业作品》：<b>4 小节前奏 + 8 小节主歌 + 4 小节过渡 + 8 小节副歌 + 4 小节尾奏（共 28 小节）</b>。五段各选一个方案，写下至少 12 个字的修改理由，再点“确认并保存编配”。',
      subtask: '让能量有路线：前奏留白 → 主歌铺陈 → 过渡牵引 → 副歌点亮 → 尾奏回声收束；副歌保留《开灯》的动机但更高更密更满。',
      explain: '28 小节《毕业作品》完成：起、承、转、合都有理由，动机贯穿始终，副歌把情绪点亮，尾奏用回声收束。下一步用一句话回看：你从第 1 课沿用了什么、改变了什么，再把工程与音频交付出去。',
      successTitle: '《毕业作品》完成了！',
      tip: '推荐路线：前奏独奏留白、主歌能量 1、过渡留白+上行、副歌高音区+密集鼓/和弦、尾奏回声式渐疏。理由写清每一段的变化与目的。',
    }, ['五段：前奏 4 / 主歌 8 / 过渡 4 / 副歌 8 / 尾奏 4 = 28 小节。', '前奏 i1、主歌 v1、过渡 t-stop、副歌 c-full、尾奏 o-echo 是推荐；理由至少 12 字。', '选完五段、写好理由后，点“确认并保存编配”，作品会出现在作品夹。']),
    summary({
      prompt: '回看第 1 课：在《毕业作品》里，你沿用了哪三个东西？又改变了哪三个东西？用一句话说说你的修改理由。',
      starters: ['我沿用了第 1 课的……、……和……；', '我改变了……、……和……；', '这样改的原因是……。'],
      sample: '我沿用了“找到 Do 的家、Do–Re–Mi–Sol 的动机形状、问答与重复带来的记忆”；改变了音区（副歌升高）、密度（鼓从主歌到副歌加密）、和声厚度（副歌和弦与低音更满）与结构（加入过渡与回声尾奏）。因为这样能让同一个动机在 28 小节里从留白走到点亮，再回到有余味的收束。',
      recap: ['第 1 课的 Do、拍点与动机一直在用', '改变的是音区、密度、和声厚度与曲式', '交付：工程 + 主旋律 MIDI + 伴奏/人声 WAV + 成品 WAV'],
      explain: '从听见两个音的高低，到交付一首 28 小节的《毕业作品》，你做的是同一件事：先听、再改一处、再听。这个习惯会陪你继续写下去。',
    }, ['先列三个从第 1 课沿用来的东西：找到 Do、拍点均匀、动机/问答。', '再列三个改变：音区、鼓密度、和弦厚度/结构；最后补一句理由。']),
  ]),
};

export const plansU8 = { 43: lesson43, 44: lesson44, 45: lesson45, 46: lesson46, 47: lesson47, 48: lesson48 };
