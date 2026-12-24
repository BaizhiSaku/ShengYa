// 声芽 · 第 4 单元「和弦与低音」课程计划（第 19–24 课）

import {
  N, SEQ, CB, CA, BK, flow6, cmp, demo, comp, chordStyle, chordMove, triad, inversion, progression, harmony, summary, R,
  sortEvents,
} from './plan-helpers.js';

const T = [4, 4];

/* 第 19 课 同时响与依次响 */
const lesson19 = {
  id: 19, bpm: 80, timeSig: T, minutes: 15,
  altExplain: '和弦就是“几个音做朋友”。柱式让它们同时出现（像合影）；分解让它们排着队一个个出现（像接力）。用的还是同样三个音：音高没变，只是出场时间变了。',
  review: R('柱式和分解和弦的主要区别是什么？', ['柱式三个音同时响；分解三个音依次响', '柱式的音更高', '分解少了一个音'], 0, '柱式与分解使用的音相同，区别在于是同时发声还是先后发声。', { events: [N(60, 0, 0.6), N(64, 0, 0.6), N(67, 0, 0.6), N(60, 1.6, 0.45), N(64, 2.1, 0.45), N(67, 2.6, 0.6)], bpm: 80 }),
  flow: flow6([
    cmp({
      variants: [
        { name: '甲版：三个音一起响', events: [N(60, 0, 1.6, 0.62, 'chord', { instrument: 'keys' }), N(64, 0, 1.6, 0.62, 'chord', { instrument: 'keys' }), N(67, 0, 1.6, 0.62, 'chord', { instrument: 'keys' })] },
        { name: '乙版：三个音排着响', events: [N(60, 0, 0.8, 0.62, 'chord', { instrument: 'keys' }), N(64, 0.8, 0.8, 0.62, 'chord', { instrument: 'keys' }), N(67, 1.6, 0.9, 0.62, 'chord', { instrument: 'keys' })] },
      ],
      question: '哪一版把和弦拆成了“依次响”的分解和弦？',
      options: ['甲版：三个音同时响', '乙版：三个音一个接一个响', '两版都是同时响'], answer: 1,
      explain: '甲版三个音同时出现，是柱式；乙版 C–E–G 依次出现的，是分解和弦。两版用的音都一样，只是时间错开。',
      errorType: '顺序',
      blindTip: '听开头：是一下子“一大块”声音，还是一个一个亮起来？',
    }, ['甲版一按下去就同时出现三个音；乙版依次亮起。', '和弦的三个音 C、E、G 都没有变。']),
    demo({
      events: [N(60, 0, 1.8, 0.62, 'chord', { instrument: 'keys' }), N(64, 0, 1.8, 0.62, 'chord', { instrument: 'keys' }), N(67, 0, 1.8, 0.62, 'chord', { instrument: 'keys' }),
        N(60, 2.4, 0.85, 0.62, 'chord', { instrument: 'keys' }), N(64, 3.25, 0.85, 0.62, 'chord', { instrument: 'keys' }), N(67, 4.2, 0.9, 0.62, 'chord', { instrument: 'keys' })],
      bpm: 80, views: ['roll', 'jianpu'], beatWidth: 76,
      question: '柱式的三个音怎样响？分解的三个音又怎样响？',
      options: ['柱式同时响；分解依次响', '柱式依次响；分解同时响', '两者都不需要发声'], answer: 0,
      explain: '柱式：C、E、G 同时响，像一根柱子；分解：同一组音先后出现，像把珠串拆开。音高与用到的音列没有变。',
      tip: '先看卷帘：柱式三个方块竖着叠在同一时间；分解是三个短方块从左到右排开。',
    }, ['同时响 = 竖着叠在同一时刻；依次响 = 横着排开。', '分解只是把同一组音“拆开时间”，没有换音。']),
    chordStyle({
      chordName: 'C', bpm: 80, requireBoth: true,
      task: '切换“柱式”和“分解”各听一次，再回答：C 和弦用了哪三个音？',
      question: 'C 和弦由哪三个音组成？',
      options: ['C、E、G（Do、Mi、Sol）', 'C、D、E', 'G、B、D'], answer: 0,
      explain: 'C 和弦由根音 C、三音 E、五音 G 组成。柱式把它们一起按，分解把它们拆开弹，用的仍是 C E G。',
      successTitle: '三个音认出来了',
      tip: '先听“柱式”，再听“分解”，然后点答案。',
    }, ['两个模式都听过后，问题才会解锁。', 'C 和弦的三个音是 C、E、G（Do Mi Sol）。']),
    chordStyle({
      chordName: 'F', bpm: 80, requireBoth: true,
      task: '这次换成 F 和弦。切换柱式与分解，检查“音高和用到的音”有没有变化。',
      question: '从柱式切到分解，F 和弦的什么变了、什么没变？',
      options: ['三个音 F、A、C 没变，只是发声从同时变成依次', '根音从 F 变成 C', '多了一个 E 音'], answer: 0,
      explain: 'F 和弦仍是 F–A–C。无论柱式还是分解，音高与组成音都不变，只改变发声的时间安排。',
      successTitle: '用到的音没有变',
      tip: '切到分解时盯着三个和弦音卡：F、A、C 有没有被换掉？',
    }, ['注意听／看三个音名是否仍是 F、A、C。', '变的只有“同时/依次”，不是音高。']),
    comp({
      task: '把 C 和弦拆成 8 拍的分解：<b>Do · Mi · Sol · 高音 Do｜Sol · Mi · Do（两拍）</b>。前三个音已经写好。',
      beats: 8, bpm: 80, durations: [1, 2], range: [48, 72], labels: true, newDur: 1,
      seed: [N(60, 0, 1), N(64, 1, 1), N(67, 2, 1)],
      target: [N(60, 0, 1), N(64, 1, 1), N(67, 2, 1), N(72, 3, 1), N(67, 4, 1), N(64, 5, 1), N(60, 6, 2)],
      saveWork: { title: '拆开的和弦', kind: 'melody' },
      explain: 'C 和弦的四个音一路向上再走回来，全是同一组和弦音。《拆开的和弦》已保存。',
      successTitle: '《拆开的和弦》写好了',
    }, ['第 4 拍按高音 Do（C5，72）。', '后半句：Sol（67）→ Mi（64）→ Do（60），最后 Do 改成 2 拍。']),
    summary({
      prompt: '用一句话说说：柱式和分解和弦分别怎样发声？它们有什么相同？',
      starters: ['柱式是……，分解是……；', '两者用的音……，只是……；', '我喜欢用分解来……。'],
      sample: '柱式是几个音同时响，分解是同一组音依次响；两者的音高与和弦组成不变，只是发声时间不同。',
      recap: ['和弦：几个音同时/依次组织起来', '柱式：同时响；分解：依次响', '音高与所用音相同，只改时间安排'],
      explain: '同一个和弦，柱式像稳稳的底座，分解像流动的线条；编曲时可以在两者之间切换来改变质感。',
    }, ['先说“同时”与“依次”，再说两者音相同。', '可以用自己写的《拆开的和弦》作例子。']),
  ]),
};

/* 第 20 课 大与小 */
const lesson20 = {
  id: 20, bpm: 80, timeSig: T, minutes: 15,
  altExplain: '大和弦与小和弦只差一个音：把中间的三音降低半音（比如 E 变 E♭），明亮的 4+3 个半音就变成柔和的 3+4 个半音。',
  review: R('C 大三和弦（C E G）的三音降低半音后变成什么？', ['C 小三和弦（C E♭ G），听起来更柔和偏暗', '仍然是 C 大三和弦', '变成 F 大三和弦'], 0, 'E 降低半音变成 E♭，两个间隔从 4+3 变为 3+4，成为 C 小三和弦。', { events: [N(60, 0, 1.4), N(64, 0, 1.4), N(67, 0, 1.4), N(60, 1.8, 1.4), N(63, 1.8, 1.4), N(67, 1.8, 1.4)], bpm: 80 }),
  flow: flow6([
    cmp({
      variants: [
        { name: '甲版：C E G（大三）', events: [N(60, 0, 1.6, 0.64), N(64, 0, 1.6, 0.64), N(67, 0, 1.6, 0.64)] },
        { name: '乙版：C E♭ G（小三）', events: [N(60, 0, 1.6, 0.64), N(63, 0, 1.6, 0.64), N(67, 0, 1.6, 0.64)] },
      ],
      question: '哪一版听起来更柔和、偏暗一些？',
      options: ['甲版：C E G', '乙版：C E♭ G', '两版听起来完全一样'], answer: 1,
      explain: '乙版把中间的 E 降到 E♭（降半音），间隔变成 3+4 个半音，是小三和弦，听起来更柔和偏暗；甲版 4+3 是大三和弦，明亮开阔。',
      errorType: '音高',
      blindTip: '两版根音和五音一样，只听中间那个音：乙版把它压低了一点。',
    }, ['两版只有中间一个音不同。', '大三和弦像晴天，小三和弦像阴天；哪版更暗？']),
    demo({
      events: [N(60, 0, 1.5, 0.64), N(64, 0, 1.5, 0.64), N(67, 0, 1.5, 0.64), N(60, 1.8, 1.5, 0.64), N(63, 1.8, 1.5, 0.64), N(67, 1.8, 1.5, 0.64)],
      bpm: 80, views: ['keyboard'],
      question: '从大三和弦变成小三和弦，唯一改变的是哪个音？',
      options: ['三音 E 降半音到 E♭', '根音 C 降半音', '五音 G 升半音'], answer: 0,
      explain: '根音 C 与五音 G 都没动，只有三音 E 降了半音到 E♭。一个半音的差别，就改变了和弦的明暗。',
      tip: '看琴键：高亮的两组和弦中，只有中间那颗从 E 移到左边的黑键 E♭。',
    }, ['根音 C 和五音 G 相同；对比三音的位置。', '三音 E 降低了半音，变成 E♭。']),
    chordMove({
      rootName: 'C', rootPc: 0, rootMidi: 60, third: 64, fifth: 67, bpm: 80,
      tasks: [
        { type: 'moveThird', delta: -1, prompt: '把 C 和弦的中间音（三音）降低半音，听一听颜色怎样变。', hint: '用“降低三音”按钮，把 E 降半音。', explain: 'E 降半音变成 E♭，两个间隔从 4+3 变成 3+4，C 和弦变成了 Cm（C 小三和弦）。' },
        { type: 'gaps', prompt: '现在两个间隔分别是几个半音？', options: ['3 和 4', '4 和 3'], answer: 0, explain: '小三和弦是 3+4：根音 C 到三音 E♭ 是 3 个半音，E♭ 到五音 G 是 4 个半音。' },
        { type: 'choice', prompt: '这个新和弦叫什么？', options: ['C 小三和弦（Cm）', 'C 大三和弦（C）', 'G 大三和弦（G）'], answer: 0, explain: '根音仍是 C，三音降低半音后成为小三和弦，记作 Cm。' },
      ],
      explain: '大三和弦 4+3（明亮）→ 三音降半音 → 小三和弦 3+4（柔和）。根音与五音不动，和弦名字随性质改变。',
    }, ['先听原来的 C 大三和弦。', '找到“降低三音”按钮，把中间的 E 降到 E♭；再听两个间隔。']),
    chordMove({
      rootName: 'F', rootPc: 5, rootMidi: 65, third: 69, fifth: 72, bpm: 80, range: [53, 84],
      tasks: [
        { type: 'moveThird', delta: -1, prompt: '把 F 和弦的三音（A）降低半音，做一个小三和弦。', hint: 'F 和弦是 F–A–C；把中间的 A 降半音到 A♭。' },
        { type: 'gaps', prompt: '新的两个间隔是？', options: ['3 和 4', '4 和 3'], answer: 0, explain: '根音 F 到 A♭ 是 3 个半音，A♭ 到 C 是 4 个半音——小三和弦。' },
        { type: 'choice', prompt: '这个和弦最准确的名字是？', options: ['F 小三和弦（Fm）', 'F 大三和弦（F）', 'A♭ 大三和弦'], answer: 0, explain: '根音仍是 F，所以是 Fm；最低音变了吗？这里没有，根音 F 还最低。' },
      ],
      explain: 'F 大三和弦（F A C）把三音 A 降半音后变成 Fm（F A♭ C），又是 3+4。',
    }, ['F 和弦：根音 F、三音 A、五音 C。', '把 A 降低半音；再数 3 和 4。']),
    chordMove({
      rootName: 'C', rootPc: 0, rootMidi: 60, third: 64, fifth: 67, bpm: 80, saveBoth: true,
      tasks: [
        { type: 'moveThird', delta: -1, prompt: '把 C 和弦的三音降低半音，做出它的小调版本。', hint: '把三音 E 降半音到 E♭。', explain: '现在 C 大三和弦与小三和弦都有了：4+3 明亮，3+4 柔和。' },
        { type: 'gaps', prompt: '降低后的两个间隔是？', options: ['3 和 4', '4 和 3'], answer: 0, explain: '三音降半音后，根音到三音 3 个半音，三音到五音 4 个半音。' },
      ],
      saveWork: { title: '明暗两面', kind: 'chord' },
      explain: '《明暗两面》同时保存了大三和小三两个 C 和弦，方便你日后回来对比。',
      successTitle: '《明暗两面》写好了',
    }, ['最后这个记录会先弹大三 C，再弹小三 Cm。', '按题目降低三音并回答间隔，就能保存两版。']),
    summary({
      prompt: '用一句话说说：大三和弦与小三和弦只差什么？它们的半音间隔各是多少？',
      starters: ['大三和弦是……，小三和弦是……；', '只把三音……，就……；', '我喜欢大三的……，也喜欢小三的……。'],
      sample: '大三和弦根音到三音 4 个半音、三音到五音 3 个半音；把三音降低半音，就变成 3+4 的小三和弦，听起来更柔和偏暗。',
      recap: ['大三和弦：4 + 3 个半音', '小三和弦：3 + 4 个半音', '只改三音，根音与五音不变'],
      explain: '和弦的“性格”来自音与音之间的距离。记住这个半音差，以后听到明亮与柔和就有依据了。',
    }, ['先说两个数字 4+3 与 3+4。', '再说“只改三音”。']),
  ]),
};

/* 第 21 课 调内三和弦 */
const lesson21 = {
  id: 21, bpm: 80, timeSig: T, minutes: 15,
  altExplain: '在 C 大调里，只用白键、隔一个白键取一个音，就能搭出七个调内三和弦。最常用的是 C、F、G（大三）和 Am（小三）：C 是 1-3-5，F 是 4-6-1，G 是 5-7-2，Am 是 6-1-3。最低那个音就是根音，也决定和弦名字。',
  review: R('C 大调里 C、F、G 三个常用和弦中，G 和弦的根音和三个音是？', ['根音 G，组成音 G–B–D', '根音 G，组成音 G–A–B', '根音 C，组成音 C–E–G'], 0, 'G 和弦由根音 G 与它上方的三音 B、五音 D 组成，隔一个白键取一个音。', { events: [N(55, 0, 1.4), N(59, 0, 1.4), N(62, 0, 1.4)], bpm: 80 }),
  flow: flow6([
    cmp({
      variants: [
        { name: 'A 版：C–E–G', events: [N(60, 0, 1.4, 0.64), N(64, 0, 1.4, 0.64), N(67, 0, 1.4, 0.64)] },
        { name: 'B 版：F–A–C', events: [N(65, 0, 1.4, 0.64), N(69, 0, 1.4, 0.64), N(72, 0, 1.4, 0.64)] },
        { name: 'C 版：A–C–E', events: [N(57, 0, 1.4, 0.64), N(60, 0, 1.4, 0.64), N(64, 0, 1.4, 0.64)] },
      ],
      question: '三个和弦里，哪一个是小三和弦（更柔和偏暗）？',
      options: ['A 版：C–E–G', 'B 版：F–A–C', 'C 版：A–C–E'], answer: 2,
      explain: 'A 版 C–E–G 间隔 4+3，是大三；B 版 F–A–C 是 4+3，也是大三；C 版 A–C–E 间隔 3+4，是 Am 小三和弦。',
      errorType: '音高',
      blindTip: '前两版都明亮开阔，第三版颜色更柔和偏暗。',
    }, ['用大小三和弦的明暗去听：前两个明亮，第三个更暗。', 'C 版最低音是 A，上行三音 C 与 A 相差 3 个半音（小三和弦）。']),
    demo({
      events: [N(60, 0, 1.8, 0.6), N(64, 0, 1.8, 0.6), N(67, 0, 1.8, 0.6), N(65, 2, 1.8, 0.6), N(69, 2, 1.8, 0.6), N(72, 2, 1.8, 0.6), N(67, 4, 1.8, 0.6), N(71, 4, 1.8, 0.6), N(74, 4, 1.8, 0.6), N(57, 6, 1.8, 0.6), N(60, 6, 1.8, 0.6), N(64, 6, 1.8, 0.6)],
      bpm: 80, views: ['keyboard', 'jianpu'],
      question: 'C、F、G 是大三和弦；Am 为什么是小三和弦？',
      options: ['根音 A 到三音 C 是 3 个半音，三音到五音 E 是 4 个半音', '因为 A 的字母最靠前', '因为 Am 只有两个音'], answer: 0,
      explain: 'Am 由根音 A、三音 C、五音 E 组成；A→C 是 3 个半音，C→E 是 4 个半音，所以是小三和弦。和弦名看根音，性质看间隔。',
      tip: '看键盘高亮：C、F、G 每个和弦隔一个白键取一个；Am 也是，只是根音落在 A。',
    }, ['三个大和弦明亮，Am 更柔和。', '根音 A 到三音 C 只隔 3 个半音。']),
    triad({
      range: [48, 72], labels: true, bpm: 80,
      tasks: [
        { chord: 'C', target: [60, 64, 67], root: 60, prompt: '在琴键上隔一个白键取一个，搭出 <b>C</b> 三和弦（根音 C）。' },
        { chord: 'F', target: [65, 69, 72], root: 65, prompt: '搭出 <b>F</b> 三和弦。先找根音 F，再往上隔一个白键取一个。' },
      ],
      explain: 'C = C–E–G，F = F–A–C。它们都是 4+3 的大三和弦，根音分别决定名字。',
      successTitle: 'C 与 F 都搭对了',
    }, ['C 和弦：C4（60）→ E4（64）→ G4（67）。', 'F 和弦：F4（65）→ A4（69）→ C5（72）。']),
    triad({
      range: [48, 76], labels: false, bpm: 80,
      tasks: [
        { chord: 'G', target: [67, 71, 74], root: 67, prompt: '标签收起来了。找到根音 <b>G</b>，隔一个白键取一个，搭出 G 三和弦。' },
        { chord: 'Am', target: [57, 60, 64], root: 57, prompt: '搭出 <b>Am</b> 三和弦：根音 A，再隔一个白键取一个。' },
      ],
      explain: 'G = G–B–D（大三，明亮）；Am = A–C–E（小三，柔和）。不带 m 的常是大三，带 m 的是小三。',
      successTitle: '不靠标签也搭出了 G 与 Am',
    }, ['G 和弦：根音 G4（67），再找 B4（71）与 D5（74）。', 'Am 的根音是 A3（57），上面是 C4（60）与 E4（64）。']),
    triad({
      range: [48, 76], labels: true, bpm: 80,
      tasks: [
        { chord: 'C', target: [60, 64, 67], root: 60, prompt: '把 C 大调四个常用和弦都搭一次并保存。先搭 <b>C</b>。' },
        { chord: 'F', target: [65, 69, 72], root: 65, prompt: '搭出 <b>F</b>。' },
        { chord: 'G', target: [67, 71, 74], root: 67, prompt: '搭出 <b>G</b>。' },
        { chord: 'Am', target: [57, 60, 64], root: 57, prompt: '搭出 <b>Am</b>。' },
      ],
      saveWork: { title: '调内四和弦', kind: 'chord' },
      explain: 'C、F、G、Am 是 C 大调最常用的四个调内三和弦。《调内四和弦》已保存，之后编配可以直接拿它当底色。',
      successTitle: '《调内四和弦》写好了',
    }, ['四个和弦依次是 C（C E G）、F（F A C）、G（G B D）、Am（A C E）。', 'Am 根音在较低音区 A3（57），注意不要点到 A4。']),
    summary({
      prompt: '用一句话说说：在 C 大调里怎样用一个和弦的根音，判断它是什么和弦，以及四个常用调内和弦是什么？',
      starters: ['根音是……，它决定……；', 'C 大调四个常用调内和弦是……；', '大和弦明亮，小和弦……。'],
      sample: '根音是和弦建立在其上的音，决定和弦的名字；C 大调最常用的调内和弦是 C、F、G 三个大三和弦与 Am 一个小三和弦。',
      recap: ['根音决定和弦名字', 'C、F、G 是大三（4+3）；Am 是小三（3+4）', '调内和弦只用调里的音阶音'],
      explain: '隔一个白键取一个，就能得到调内三和弦。根音告诉你它叫什么，间隔告诉你它是大还是小。',
    }, ['先说根音的作用，再列出 C、F、G、Am。', '别忘了 Am 的 m 表示小三和弦。']),
  ]),
};

/* 第 22 课 低音和转位 */
const lesson22 = {
  id: 22, bpm: 80, timeSig: T, minutes: 15,
  altExplain: '把三个音想成一家三口：根音 C 是家长（名字来源）。转位只是让“谁站在最矮的位置”换人：原位 C 在最低；第一转位让三音 E 在最低；第二转位让五音 G 在最低。站在最矮位置的人变了，但家庭名字（和弦名字）仍是 C。',
  review: R('C 和弦的第一转位，最低音是谁？根音是谁？', ['最低音 E（三音），根音仍是 C', '最低音 C（根音），E 是根音', '最低音 G（五音），根音变成 G'], 0, '第一转位把根音 C 移高八度，让三音 E 站在最低；和弦仍叫 C 和弦。', { events: [N(64, 0, 1.4), N(67, 0, 1.4), N(72, 0, 1.4)], bpm: 80 }),
  flow: flow6([
    cmp({
      variants: [
        { name: '甲版：C E G（原位）', events: [N(60, 0, 1.5, 0.64), N(64, 0, 1.5, 0.64), N(67, 0, 1.5, 0.64)] },
        { name: '乙版：E G C（第一转位）', events: [N(64, 0, 1.5, 0.64), N(67, 0, 1.5, 0.64), N(72, 0, 1.5, 0.64)] },
      ],
      question: '哪一版的最低音是 E（三音）？',
      options: ['甲版：最低音 C', '乙版：最低音 E', '两版的最低音都是 C'], answer: 1,
      explain: '甲版原位 C–E–G 最低音是根音 C；乙版把 C 移到高八度，排列成 E–G–C，最低音变成三音 E，根音仍是 C。',
      errorType: '音高',
      blindTip: '听最底下的那个音：哪一版像是 E 从低处托着上面的音？',
    }, ['甲版最低音 C；乙版最低音 E，最高音是 C（高八度）。', '听三组音里哪个音在最底下。']),
    demo({
      events: [N(60, 0, 1.5, 0.62), N(64, 0, 1.5, 0.62), N(67, 0, 1.5, 0.62), N(64, 2, 1.5, 0.62), N(67, 2, 1.5, 0.62), N(72, 2, 1.5, 0.62), N(67, 4, 1.5, 0.62), N(72, 4, 1.5, 0.62), N(76, 4, 1.5, 0.62)],
      bpm: 80, views: ['keyboard', 'jianpu'],
      question: '原位→第一转位→第二转位，三个排列里哪一项始终没有变？',
      options: ['根音仍是 C，和弦仍是 C 和弦', '最低音始终是 C', '和弦变成 E 和弦'], answer: 0,
      explain: '原位 C–E–G 最低音 C；第一转位 E–G–C 最低音 E；第二转位 G–C–E 最低音 G。排列和最低音在变，但根音 C 与组成音 C–E–G 没变，所以始终是 C 和弦。',
      tip: '看键盘高亮：每次排列最下面的键在往上换人（C→E→G），但 C、E、G 三个音都在。',
    }, ['找每一组的三个音：都还是 C、E、G。', '最低音依次是 C、E、G，可和弦名字一直是 C。']),
    inversion({
      chordName: 'C', rootMidi: 60, third: 64, fifth: 67, initialVoicing: 'root', bpm: 80,
      tasks: [
        { type: 'voicing', value: 'first', prompt: '把 C 和弦换到第一转位：让三音 E 变成最低音。', hint: '点“第一转位（三音在最低）”，再听最低音。', explain: '第一转位排列为 E–G–C，最低音是三音 E，但根音仍然是 C。' },
        { type: 'choice', prompt: '第一转位和弦的最低音是谁？', options: ['E（三音）', 'C（根音）', 'G（五音）'], answer: 0, explain: '第一转位把根音 C 移到高八度，三音 E 变成最低音。' },
      ],
      explain: '转位只改变低音与排列，不改变和弦的名字与根音。',
    }, ['第一转位叫“三音在最低”，点对应排列按钮。', '最低音是三音 E；根音 C 仍在和弦里，只是移高了。']),
    inversion({
      chordName: 'F', rootMidi: 65, third: 69, fifth: 72, initialVoicing: 'root', bpm: 80,
      tasks: [
        { type: 'voicing', value: 'second', prompt: '把 F 和弦换到第二转位：让五音 C 变成最低音。', hint: '第二转位是“五音在最低”。', explain: '第二转位排列为 C–F–A，最低音是五音 C，根音仍为 F。' },
        { type: 'choice', prompt: '现在最低音与根音分别是谁？', options: ['最低音 C（五音），根音 F', '最低音 F（根音），五音 C', '最低音 A（三音），根音 F'], answer: 0, explain: 'F 和弦第二转位：C–F–A。最低音是五音 C，根音还是 F。' },
      ],
      explain: '第二转位让五音在最低，听起来比原位更“开放”，但和弦仍是 F。换一个根音也能识别转位。',
    }, ['F 和弦组成音 F、A、C；点“第二转位（五音在最低）”。', '数一数最低的是不是 C，而名字仍是 F 和弦。']),
    inversion({
      chordName: 'C', rootMidi: 60, third: 64, fifth: 67, initialVoicing: 'root', bpm: 80,
      tasks: [
        { type: 'voicing', value: 'first', prompt: '选一个你喜欢的转位听一听，然后保存。本题请选<b>第一转位</b>（三音在最低）。', hint: '点“第一转位”排列按钮。', explain: '第一转位 E–G–C，最低音 E，根音 C 不变。' },
        { type: 'choice', prompt: '保存的这版最低音是谁？', options: ['E', 'C', 'G'], answer: 0, explain: '第一转位的最低音是三音 E，根音仍是 C。' },
      ],
      saveWork: { title: '转位的颜色', kind: 'chord' },
      explain: '《转位的颜色》保存的是第一转位的 C 和弦，以后可以和原位的 C 对比听。',
      successTitle: '《转位的颜色》写好了',
    }, ['最后这题仍按“第一转位”做。', '第一转位的最低音是三音 E，根音 C 没变。']),
    summary({
      prompt: '用一句话说说：什么是转位？“最低音”和“根音”为什么不是一回事？',
      starters: ['转位是……；', '根音是……，最低音是……；', '比如 C 和弦第一转位最低音是……，根音仍是……。'],
      sample: '转位是把和弦的音换一个排列，让三音或五音成为最低音；根音是和弦建立在其上的音、决定和弦名字，最低音只是当前排列中最低的那个音。',
      recap: ['原位：根音最低；第一转位：三音最低；第二转位：五音最低', '转位不改变和弦名字与根音', '最低音会变，根音不变'],
      explain: '记住：根音是“名字”，最低音是“站位”。转位只是重新排站位。',
    }, ['先说排列变化，再说根音/最低音区别。', '举 C 和弦第一转位的例子最清楚。']),
  ]),
};

/* 第 23 课 功能与进行 */
const mel23 = [N(60, 0, 1), N(62, 1, 1), N(64, 2, 1), N(67, 3, 1), N(64, 4, 1), N(62, 5, 1), N(64, 6, 1), N(60, 7, 1)];
const progMix = (chords) => sortEvents([
  ...mel23,
  ...BK({ bars: 4, chords, barBeats: 2, texture: 'block', bassStyle: 'root', drumEnergy: -1, octave: 3, chordVel: 0.5, bassVel: 0.62 }),
]);
const lesson23 = {
  id: 23, bpm: 84, timeSig: T, minutes: 15,
  altExplain: '和弦进行是“和弦排队”。C–F–G–C 最后回到 C（主和弦），像一句话说到句号，特别稳；C–G–Am–F 最后停在 F，像逗号，还开放着。旋律可以不换，只换和弦的路线，感觉就变了。',
  review: R('同样一段旋律，C–F–G–C 与 C–G–Am–F 哪个结尾更稳？为什么？', ['C–F–G–C 更稳，因为最后回到主和弦 C', 'C–G–Am–F 更稳，因为最后停在 F', '两版结束感完全一样'], 0, '回到主和弦 C 有终止的稳定感；停在 F 是开放、还想继续的感觉。', { events: progMix(['C', 'F', 'G', 'C']), bpm: 84 }),
  flow: flow6([
    cmp({
      variants: [
        { name: 'A 进行：C–F–G–C', events: progMix(['C', 'F', 'G', 'C']) },
        { name: 'B 进行：C–G–Am–F', events: progMix(['C', 'G', 'Am', 'F']) },
      ],
      question: '两版旋律一样。哪一版的结尾更像“说完了”，回到主和弦 C？',
      options: ['A 进行 C–F–G–C', 'B 进行 C–G–Am–F', '两版结尾完全一样'], answer: 0,
      explain: 'A 进行最后回到 C（主和弦），终止感稳定；B 进行最后停在 F，不是主和弦，听起来更开放、像还想继续说。',
      errorType: '音高',
      blindTip: '只听最后两拍的和弦：哪一版让你觉得可以停下来？',
    }, ['比较两版的最后一个小节：一版是 C 和弦，另一版是 F 和弦。', '回到 C（主和弦）的版本更稳。']),
    demo({
      events: [...mel23, ...BK({ bars: 4, chords: ['C', 'F', 'G', 'C'], barBeats: 2, texture: 'block', bassStyle: 'root', drumEnergy: -1, octave: 3 })],
      bpm: 84, views: ['roll'], beatWidth: 70,
      question: 'A 进行 C–F–G–C 最后停在 C 和弦，为什么听起来更“结束”？',
      options: ['最后回到主和弦 C，终止感稳定', '因为 C 和弦的音最多', '因为速度变慢了'], answer: 0,
      explain: 'C 大调的主和弦是 C。进行最后回到 C，像一句完整的话说完；这叫作有终止感。和弦数量与速度没有变。',
      tip: '看卷帘最后两个小节：最后回到 C 和弦（C–E–G）和它的根音 C。',
    }, ['找最后一个和弦的根音：C 还是 F？', '主和弦 C 回来时有“落地”感。']),
    progression({
      melody: mel23, progA: { chords: ['C', 'F', 'G', 'C'], name: 'C–F–G–C', label: 'A 进行', desc: '最后回到主和弦 C' }, progB: { chords: ['C', 'G', 'Am', 'F'], name: 'C–G–Am–F', label: 'B 进行', desc: '最后停在 F，更开放' },
      chordBeats: 2, bpm: 84,
      tasks: [
        { type: 'choice', prompt: '哪一版的结尾停回主和弦 C、终止感更稳？（先点 A、B 两版的播放各听一次）', options: ['A 进行 C–F–G–C', 'B 进行 C–G–Am–F', '两版一样'], answer: 0, requireBoth: true, explain: 'A 进行最后回到 C 主和弦，有结束的稳定感；B 进行停在 F，更开放。' },
        { type: 'choice', prompt: 'B 进行 C–G–Am–F 停在 F 和弦，给你的感觉更接近？', options: ['还想继续，比较开放', '已经完全结束', '没有和弦在响'], answer: 0, requireBoth: true, explain: 'F 不是 C 大调的主和弦，所以停在 F 更像逗号，不像句号。' },
      ],
      explain: '主和弦 C 的回归带来稳定终止；停在其他和弦（如 F）会更开放。和弦进行能改变同一句旋律的终点感。',
    }, ['先把 A、B 两版各完整播放一次，题目才会解锁。', '主和弦是 C；回到它 = 更稳；停在 F = 更开放。']),
    progression({
      melody: [N(64, 0, 1), N(65, 1, 1), N(67, 2, 1), N(72, 3, 1), N(69, 4, 1), N(67, 5, 1), N(65, 6, 1), N(64, 7, 1)],
      progA: { chords: ['C', 'Am', 'F', 'G'], name: 'C–Am–F–G', label: 'A 进行', desc: '停在 G' }, progB: { chords: ['C', 'F', 'G', 'C'], name: 'C–F–G–C', label: 'B 进行', desc: '回到 C' },
      chordBeats: 2, bpm: 84,
      tasks: [
        { type: 'choice', prompt: '新旋律下，哪一组的结尾更稳？', options: ['A 组 C–Am–F–G（停在 G）', 'B 组 C–F–G–C（回到 C）'], answer: 1, requireBoth: true, explain: 'B 组最后回到 C 主和弦，终止感更稳；A 组停在 G（属和弦），还期待回到 C。' },
        { type: 'choice', prompt: 'B 组最后回到的是哪个和弦？', options: ['C', 'F', 'G'], answer: 0, requireBoth: true, explain: 'C–F–G–C 的最后一个和弦是 C，也就是 C 大调的主和弦。' },
      ],
      explain: '换一段旋律、换两组进行，规则仍一样：回到主和弦更稳定，停在别的和弦更开放。',
    }, ['两组都要先听完整。', 'B 组最后是 C；A 组最后是 G，G 还想往 C 走。']),
    progression({
      melody: mel23, apply: true, chordBeats: 2, bpm: 84,
      progA: { chords: ['C', 'F', 'G', 'C'], name: 'C–F–G–C', label: 'A 进行', desc: '稳一点：最后回到 C' }, progB: { chords: ['C', 'G', 'Am', 'F'], name: 'C–G–Am–F', label: 'B 进行', desc: '开放一点：最后停在 F' },
      task: '为这段旋律选一组和弦进行当伴奏：先分别听 A、B 两组，点“用这组伴奏”选你更喜欢的一组，再保存。',
      saveWork: { title: '两种底色', kind: 'chord' },
      explain: '《两种底色》保存了你选的伴奏版本；旋律原稿没有变。以后可以回来比较另一种底色的感觉。',
      successTitle: '《两种底色》写好了',
      tip: '点 A、B 卡片里的“播放”完整听到最后一个和弦，再决定用哪组。',
    }, ['两组都可点“播放”；选一组后点“保存我的选择”。', 'A 组最后 C 更稳，B 组停在 F 更开放；选你更喜欢的就行。']),
    summary({
      prompt: '用一句话说说：同样一段旋律，为什么换一组和弦进行，结尾的感觉会变？',
      starters: ['和弦进行是……；', '回到主和弦 C 时，感觉……；停在 F 时，感觉……；', '我保存《两种底色》时选了……，因为……。'],
      sample: '和弦进行是一串和弦按顺序连接。同样的旋律，最后回到主和弦 C 更稳定、像说完一句话；停在 F 等其他和弦更开放、像还想继续。',
      recap: ['和弦进行：和弦的先后顺序', '回到主和弦 C 终止感更强', '同一旋律可以有不同和声底色'],
      explain: '和弦进行决定了旋律脚下的路。主和弦的回归给人“到家”的感觉，其他结尾则保留开放与期待。',
    }, ['先说“进行 = 和弦顺序”，再比较 C 与 F 的结尾。', '可以写你选择《两种底色》的理由。']),
  ]),
};

/* 第 24 课 小作品《底色》 */
const melody24 = [
  [64, 67, 72, 67], [69, 72, 67, 64], [65, 69, 67, 64], [62, 67, 71, 67],
  [64, 67, 72, 67], [69, 67, 64, 60], [65, 69, 65, 64], [67, 71, 72, 67],
].flatMap((ps, b) => ps.map((p, i) => N(p, b * 4 + i, 0.95, 0.8, 'melody')));
const half24 = melody24.filter((e) => e.start >= 16).map((e) => ({ ...e, start: e.start - 16 }));
const chords24 = ['C', 'Am', 'F', 'G'];
const fullChords24 = ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'C'];
const back24 = (chords) => BK({ bars: chords.length, chords, barBeats: 4, texture: 'pad', bassStyle: 'root', drumEnergy: -1, octave: 3, chordVel: 0.42, bassVel: 0.62 });
const lesson24 = {
  id: 24, bpm: 80, timeSig: T, minutes: 25,
  altExplain: '《底色》的做法是：先写八小节旋律，再一小节一小节听它“落在哪里最稳”，给它选一个和弦；最后选一种低音走路方式。旋律音不必全在和弦里，不属于和弦的音只是色彩和推动，不是错误。',
  review: R('给旋律配和弦时，遇到不属于当前和弦的旋律音，正确的态度是？', ['不是错误，是和弦外音；可以保留，但要听过并确认效果', '必须立刻改成和弦音', '必须换掉整段旋律'], 0, '非和弦音可以给旋律增加色彩与推动；配和弦不是做算术，最终要靠耳朵确认。', { events: [N(64, 0, 1), N(65, 1, 1), N(67, 2, 1), N(72, 3, 1), ...CB('C', 0, 3.8, { octave: 3, vel: 0.45, instrument: 'pad' })], bpm: 80 }),
  flow: flow6([
    cmp({
      variants: [
        { name: '甲版：只有旋律', events: melody24.slice(0, 16) },
        { name: '乙版：旋律 + 和弦 + 低音', events: sortEvents([...melody24.slice(0, 16), ...back24(chords24)]) },
      ],
      question: '哪一版能听到和弦与低音给旋律铺的底色？',
      options: ['甲版：只有旋律', '乙版：旋律下面有和声与低音', '两版都没有伴奏'], answer: 1,
      explain: '甲版只有旋律；乙版在不改变旋律的前提下，加入了和弦铺底与长根音低音。伴奏不抢旋律，它托住旋律，这就是“底色”。',
      errorType: '输出',
      blindTip: '听哪一版在旋律下面有一层“背景”，而且旋律本身没有消失。',
    }, ['甲版只有单线旋律；乙版在下面多了厚一点的背景和低音。', '再加一遍：乙版的旋律音高、节奏与甲版相同。']),
    demo({
      events: sortEvents([...melody24.slice(0, 16), ...back24(chords24)]),
      bpm: 80, views: ['jianpu', 'roll'], beatWidth: 64,
      question: '伴奏没有逐音复述旋律，它在做什么？',
      options: ['用和弦与低音同时托住旋律，做和声底色', '把旋律放慢到一半速度', '把旋律全部提高八度'], answer: 0,
      explain: '和弦给出同时响的和声背景，低音守住每小节底部，旋律在上面唱。旋律音可能不是和弦音，但可以因为色彩与推动而保留——听感比“对不对”更重要。',
      tip: '看卷帘：旋律是单线；下面同时出现的是和弦与长低音，不跟着旋律一音一音走。',
    }, ['和弦是同时响的一层，低音是每小节下面的长音。', '旋律仍是主角，伴奏是它脚下的“地板”。']),
    harmony({
      melody: melody24.slice(0, 16), bars: 4, barBeats: 4, bpm: 80,
      chordOptions: ['C', 'Am', 'F', 'G', 'Dm', 'Em'],
      task: '给前四小节试配和弦：一小节选一个你听着最舒服的和弦，再选低音方式，完整播放一遍。',
      subtask: '点小节里的和弦按钮会切换。旋律里不属于和弦的音只作提示，不是错误。不要求一次就“对”，要的是你听过并做出选择。',
      explain: '前四小节常用 C–Am–F–G。和弦只需要托住旋律最重要的落点；非和弦音可以留作色彩。',
      successTitle: '前四小节的底色铺好了',
      tip: '先听旋律每小节最重要的音，再试一个和弦。播放完整一遍，听听结尾（第 4 小节）的落点。',
    }, ['第 1 小节 C 和弦、第 2 小节 Am、第 3 小节 F、第 4 小节 G 是常见配法。', '留意旋律里不属于当前和弦的音——它们只是提示，不是错误。']),
    harmony({
      melody: half24, bars: 4, barBeats: 4, bpm: 80,
      chordOptions: ['C', 'Am', 'F', 'G', 'Dm', 'Em'],
      task: '换成后四小节：逐小节选和弦，选一种低音，完整播放一遍。',
      subtask: '这一段是《底色》的后半段；先听再选，别只照着上一段抄。',
      explain: '常用 C–Am–F–C 或 C–Am–F–G。最后落回 C 会更收束；立在 G 上更开放，两种都可成立。',
      successTitle: '后半段也找到和声了',
    }, ['第 1、3 小节可试 C 或 F，第 2 小节可试 Am 或 F。', '最后小节试试 C，听是否更稳定；再试 G 比较。']),
    harmony({
      melody: melody24, bars: 8, barBeats: 4, bpm: 80,
      chordOptions: ['C', 'Am', 'F', 'G', 'Dm', 'Em'],
      suggestedChords: fullChords24,
      task: '完成八小节《底色》：一小节一小节选和弦，选一种低音方式，最后从头完整播放一遍并保存。',
      subtask: '八小节全部选好并完整播放一遍，才会自动保存进作品夹。旋律音不全是和弦音也没关系。',
      saveWork: { title: '底色', kind: 'chord' },
      explain: '你给八小节旋律铺好了和弦与低音。旋律不需要改动，伴奏也可以由你自由选择；下次复习可以回听，再决定要不要换一种底色。',
      successTitle: '《底色》写好了',
      tip: '不知道从哪开始：先后选一个和弦，不用一次想完整；只要把每小节都选上，再播放完整一遍。',
    }, ['一小节先选一个和弦，不必一次定完整首。', '参考进行：C–Am–F–G｜C–Am–F–C（也可以按你听到的改）。', '八小节都选好后点播放，播完整会自动保存《底色》。']),
    summary({
      prompt: '用一句话说说：给旋律配和弦时，和弦起什么作用？遇到非和弦音怎么办？',
      starters: ['和弦给旋律……；', '旋律音落在和弦外时……；', '我给《底色》八小节配的和弦是……。'],
      sample: '和弦与低音给旋律铺上和声底色；旋律中的非和弦音是色彩与推动，不一定要改，关键是听过并确认它听起来舒服。',
      recap: ['和弦 + 低音 = 旋律的底色', '非和弦音不是错误；以听感为准', '同一旋律可以有多种配法'],
      explain: '配和弦没有唯一标准答案，重要的是你能说出为什么选它、听过它怎样托住旋律。下一单元，我们会把《底色》带到 Cubase 里变成真正的工程与伴奏。',
    }, ['先说伴奏的作用，再说“非和弦音只是提示，不是错误”。', '写一句你保存《底色》时最确定的配法即可。']),
  ]),
};

export const plansU4 = { 19: lesson19, 20: lesson20, 21: lesson21, 22: lesson22, 23: lesson23, 24: lesson24 };
