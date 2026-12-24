// 声芽 · 第 1 单元「耳朵和琴键」课程计划（第 1–6 课）

import {
  N, SEQ, CB, BK, flow6, cmp, demo, quiz, build, comp, keyfind, transpose, summary, R,
} from './plan-helpers.js';

const T = [4, 4];

/* 第 1 课为专门的逐屏脚本 */
const lesson1 = {
  id: 1, bpm: 72, timeSig: T, minutes: 15, selfReported: false,
  altExplain: '这一课不用识谱。只要做三件事：听出第二个声音更高；靠“两颗一组黑键的左边”找到中央 C；在四个格子里写出 Do Re Mi Do。',
  review: R('听两个音 C4 → G4：第二声更高、更低还是一样？', ['更高', '更低', '一样'], 0, '第二声是 G4（Sol，67），比 C4（Do，60）高。音高就是声音的高低。', { events: [N(60, 0, 0.8), N(67, 1.0, 0.85)], bpm: 84 }),
  flow: [
    { type: 'lesson1', title: '听见不同', brief: '戴好耳机或打开音箱，把音量调小。按 ▶ 听两声：第二声更高、更低，还是一样？', config: {}, hints: ['只注意第二声比第一声“高”还是“低”，不用管音名。', '跟着哼一遍：声音变尖、变亮就是更高。', 'Do 在左边，右边的 Sol 比它高。'] },
    { type: 'lesson1', title: '找到家', brief: '从两颗一组的黑键左边找到中央 C——这节课把它唱作 Do。', config: {}, hints: ['先找两颗一组的黑键，不要看三颗一组的那组。', '画框里的两颗黑键是 C♯ 和 D♯，紧挨在它们左边的白键就是 C。', '中央 C 就在两个八度键盘中间那组两颗黑键的左边。'] },
    { type: 'lesson1', title: '从左到右', brief: '听老师慢弹 Do、Re、Mi 和反向，再按「跟我弹」按顺序点琴键。', config: {}, hints: ['先点“听老师：Do → Re → Mi”看三个键亮起的位置。', 'Do、Re、Mi 是从左往右紧挨着的三个白键。', '按“跟我弹”后，从最左边开始：Do → Re → Mi。'] },
    { type: 'lesson1', title: '四个脚印', brief: '四格一拍，用琴键依次填出 Do · Re · Mi · Do。', config: {}, hints: ['点第一格，按 Do（C4）；第二格 Re，第三格 Mi，第四格再回 Do。', '第二格如果填成 Mi，点那一格选中，再按左边的 Re；或按退格撤回。', '每一格都是一拍，四格填满就是四拍。'] },
    { type: 'lesson1', title: '自己变一次', brief: '复制原句，把最后一格换成 Re。两版连听，选出你更喜欢的一版保存。', config: {}, saveWork: { title: '第一次四拍', kind: 'melody' }, hints: ['只点第四格选中，再按 Re（D4，62）。', '先听原句、再听我的版本，或者点“连听两版”。', '这是感受题：选“听不出来”也可以，再选一个你想留存的版本保存。'] },
    { type: 'lesson1', title: '离开引导', brief: '换一个起点听辨方向，再找另一组 C，最后隐藏标签重建四音。', config: {}, hints: ['听辨方向：跟着哼，第二声更尖就是更高。', '找 C：不管哪一组两颗黑键，左边紧挨着的白键都是 C。', '重建四音：找到 C 再向右找 Re、Mi，第四格回到 C。卡住可以看答案，之后换题再练。'] },
  ],
};

/* 第 2 课 */
const lesson2 = {
  id: 2, bpm: 72, timeSig: T, minutes: 15,
  altExplain: '把四拍想成四个并排的停车位。去掉一辆车（最后一个音），把另一辆车（Mi）停得长一点占两个位子，总长度依然是四拍。',
  review: R('Mi（E4）保持两拍，再接一个 Do（C4）一拍，一共需要几拍？', ['2 拍', '3 拍', '4 拍'], 1, '两拍加一拍等于三拍。时值是每个音保持多久，和“弹了几下”不是一回事。', { events: [N(64, 0, 1.6), N(60, 1.6, 0.8)], bpm: 76 }),
  flow: flow6([
    cmp({
      variants: [
        { name: 'A 版：每个音一拍', events: [N(60, 0, 1), N(62, 1, 1), N(64, 2, 1), N(60, 3, 1)] },
        { name: 'B 版：Mi 拉长两拍', events: [N(60, 0, 1), N(62, 1, 1), N(64, 2, 2)] },
      ],
      question: '两版都占了四拍。B 版和 A 版相比，主要变化是什么？',
      options: ['B 版把 Mi 保持两拍，去掉了最后的 Do', 'B 版整体速度更快', 'B 版只占了三拍'],
      answer: 0,
      explain: 'B 版少了一个音，却还是四拍：Do（1 拍）+ Re（1 拍）+ Mi（2 拍）= 4 拍。音变少了，但总时值没有少。',
      retryTip: '听两版的“最后一拍”：A 版最后一拍还有新的 Do，B 版最后一拍 Mi 还在响。',
    }, ['数一数 A 版有几个音、B 版有几个音。', 'B 版最后一个音 Mi 一直响到结尾，中间没有新的 Do。']),
    demo({
      events: [N(60, 0, 1), N(62, 1, 1), N(64, 2, 2)], bpm: 72, views: ['roll', 'jianpu'],
      question: 'B 版里的 Mi 保持了几拍？',
      options: ['1 拍', '2 拍', '4 拍'], answer: 1,
      explain: 'Mi 从第 3 拍开始，一直保持到第 4 拍结束，所以是两拍。在时间尺上，它的方块是 Do、Re 的两倍长。',
      tip: '看钢琴卷帘：方块越宽，音保持得越久。也可以切到简谱，看看“—”。',
    }, ['看时间尺上的方块长度：Mi 占了两格。', '每一格是一拍，Mi 从第 3 格开始占了两格。']),
    comp({
      task: '把 <b>Mi 拉长到两拍</b>，并<b>去掉最后的 Do</b>。四拍仍然要填满。',
      subtask: '点中最后的方块按删除，再点中 Mi，把时值改成 2 拍。',
      beats: 4, bpm: 72, durations: [1, 2], range: [48, 72], labels: true,
      seed: [N(60, 0, 1), N(62, 1, 1), N(64, 2, 1), N(60, 3, 1)],
      target: [N(60, 0, 1), N(62, 1, 1), N(64, 2, 2)],
      explain: 'Mi 改成两拍后，Do–Re–Mi 仍然占满四拍。',
      successTitle: 'Mi 现在有两拍了',
    }, ['先点中第 4 个方块（最后的 Do），按“删除这个音”。', '点中 Mi 的方块，在“时值”里选 2 拍；它就会从第 3 格占到结尾。']),
    comp({
      task: '换一句：Re–Mi–Fa–Re。把 <b>Fa 拉长到两拍</b>，去掉最后的 Re。',
      beats: 4, bpm: 72, durations: [1, 2], range: [52, 72], labels: true,
      seed: [N(62, 0, 1), N(64, 1, 1), N(65, 2, 1), N(62, 3, 1)],
      target: [N(62, 0, 1), N(64, 1, 1), N(65, 2, 2)],
      explain: 'Re（1 拍）+ Mi（1 拍）+ Fa（2 拍）= 4 拍。',
    }, ['删掉最后一格 Re。', '点中 Fa（F4，65），时值选 2 拍。没有提示也能做到，就说明你抓住规律了。']),
    comp({
      task: '用长音写两小节（8 拍）：<b>Do–Re–Mi（两拍）｜Sol–Mi–Re（两拍）</b>。第一小节已经写好，请补完第二小节。',
      subtask: '第 2 小节从第 5 拍开始：第 5 拍 Sol、第 6 拍 Mi、第 7 拍 Re 保持两拍。',
      beats: 8, bpm: 72, durations: [1, 2], range: [48, 72], labels: true, newDur: 1,
      seed: [N(60, 0, 1), N(62, 1, 1), N(64, 2, 2)],
      target: [N(60, 0, 1), N(62, 1, 1), N(64, 2, 2), N(67, 4, 1), N(64, 5, 1), N(62, 6, 2)],
      saveWork: { title: '长长的尾巴', kind: 'melody' },
      explain: '两小节各四拍：第二小节用 1 + 1 + 2 的安排，把长音留给了最后一个 Re。',
    }, ['先在时间尺第 5 拍处点一下，选 1 拍，按 Sol（G4，67）。', '第 6 拍点一下，按 Mi（E4，64）；再把时值改成 2 拍，第 7 拍点一下按 Re（D4，62）。']),
    summary({
      prompt: '用一句话说说：为什么“去掉最后的音、把 Mi 拉长到两拍”以后，四拍还是完整的？',
      starters: ['因为 Mi 从一拍变成两拍，……', '音的数量变少了，但是……', '我发现“几拍”和“几个音”……'],
      sample: '因为 Mi 从一拍变成两拍，正好补上了被去掉的一拍，所以总时值还是四拍。',
      recap: ['四分音符是一拍，二分音符是两拍', '去掉一个音后，可以把别的音延长来补满小节', '拍数看的是总时值，不是音的数量'],
      explain: '在 4/4 拍里，每个小节必须正好四拍。音的数量可以变少，只要总时值加起来还是四拍。',
    }, ['想一想“音少了”和“时间少了”是不是一回事。', 'Mi 多出来的一拍，正好补上了去掉的 Do。']),
  ]),
};

/* 第 3 课 */
const scale7 = SEQ([60, 62, 64, 65, 67, 69, 71, 72], { dur: 0.55 });
const lesson3 = {
  id: 3, bpm: 100, timeSig: T, minutes: 15,
  altExplain: '把七个白键想成七级台阶，从 Do 往右一级一级往上走：Do、Re、Mi、Fa、Sol、La、Si。它们还有一个名字叫 C、D、E、F、G、A、B。',
  review: R('从 Do 向右白键走到 Si，唱名顺序应该是什么？', ['Do Re Mi Fa Sol La Si', 'Do Re Mi Sol La Si Do', 'Si La Sol Fa Mi Re Do'], 0, 'C 大调七个白键从左到右就是 Do Re Mi Fa Sol La Si；再往右一个是高音 Do。', { events: scale7, bpm: 100 }),
  flow: flow6([
    cmp({
      variants: [
        { name: '甲版：从低到高', events: SEQ([60, 62, 64, 65, 67, 69, 71], { dur: 0.55 }) },
        { name: '乙版：从高到低', events: SEQ([71, 69, 67, 65, 64, 62, 60], { dur: 0.55 }) },
      ],
      question: '哪一版是从 Do 一路向右走到高音 Si 的？',
      options: ['甲版：越来越高的那版', '乙版：越来越低的那版', '两版一样，只是速度快慢不同'],
      answer: 0,
      explain: '甲版从 C4 一路升到 B4，就是 Do Re Mi Fa Sol La Si；乙版正好相反，是从 Si 走回 Do。',
    }, ['听第一声：甲版从低处出发，乙版从高处出发。', '听最后一声：甲版最高，乙版最低。']),
    demo({
      events: scale7, bpm: 104, views: ['keyboard', 'jianpu', 'roll'],
      question: '从 Do 向右走到 Si，一共经过几个白键（包括 Do 和 Si）？',
      options: ['5 个', '7 个', '8 个'], answer: 1,
      explain: 'C4、D4、E4、F4、G4、A4、B4，一共七个白键。再加上的高音 Do 是第八个音，但它是下一个八度的开始。',
      tip: '切到琴键看位置，再切到简谱看 1 2 3 4 5 6 7。C D E F G A B 是音名，Do Re Mi Fa Sol La Si 是唱名。',
    }, ['数亮起的白键：从 C4 到 B4。', '七个白键对应 1 到 7，第八个音是高音 Do。']),
    build({
      task: '从已给的 Do、Re、Mi 继续往右，把 <b>Fa · Sol · La · Si</b> 填满七个白键。',
      target: [60, 62, 64, 65, 67, 69, 71], prefilled: { 0: 60, 1: 62, 2: 64 },
      labels: true, range: [48, 72], showKeymap: true, bpm: 100,
      explain: '七个白键依次是 C D E F G A B，也就是 Do Re Mi Fa Sol La Si。注意 E 到 F 是相邻的白键，B 到下一个 C 也是。',
    }, ['从 Mi（E4）往右的下一个白键是 Fa（F4，65），它们紧挨着。', '继续往右：Sol（G4，67）、La（A4，69）、Si（B4，71）。']),
    build({
      task: '标签藏起来了。Re、Fa、La 已经给在格子中，把剩下的 <b>Do · Mi · Sol · Si</b> 找回来。',
      target: [60, 62, 64, 65, 67, 69, 71], prefilled: { 1: 62, 3: 65, 5: 69 },
      labels: false, range: [48, 72], showKeymap: false, bpm: 100,
      cellShowNames: true,
      explain: '七个白键的顺序永远是 Do Re Mi Fa Sol La Si。你可以从已给的 Re 往左找到 Do，从 Fa 往左找到 Mi，依此类推。',
    }, ['第 1 格 Do 在 Re 左边紧挨着；第 3 格 Mi 在 Fa 左边紧挨着。', '第 5 格 Sol 在 Fa 右边紧挨着；第 7 格 Si 在 La 右边紧挨着。']),
    build({
      task: '写下一串完整的白键阶梯：从 Do 出发，一级一级走到高音 Do。',
      target: [60, 62, 64, 65, 67, 69, 71, 72], prefilled: { 0: 60 },
      labels: true, range: [48, 72], showKeymap: true, bpm: 100,
      saveWork: { title: '白键阶梯', kind: 'melody' },
      explain: '从 C4 到 C5，八个音全是白键：Do Re Mi Fa Sol La Si 高音 Do。你刚刚写出了 C 大调音阶。',
    }, ['从已给的 Do 开始向右，依次是 Re Mi Fa Sol La Si。', '最后一格是高八度的 Do（C5，72）。']),
    summary({
      prompt: '用一句话说说：七个白键从左到右的音名和唱名是什么？',
      starters: ['七个白键是……，唱作……', '我发现音名和唱名是……', 'E 到 F 之间……'],
      sample: '七个白键依次是 C D E F G A B，唱作 Do Re Mi Fa Sol La Si。',
      recap: ['C 大调白键：C D E F G A B', '固定唱名：Do Re Mi Fa Sol La Si', 'Mi–Fa 和 Si–Do 是紧挨着的白键'],
      explain: 'C 大调正好使用全部七个白键；音名是字母名字，唱名是我们唱出来的名字。',
    }, ['试着从 Do 数到 Si，边数边说出音名和唱名。', '第 4 个是 Fa（F），第 7 个是 Si（B）。']),
  ]),
};

/* 第 4 课 */
const lesson4 = {
  id: 4, bpm: 78, timeSig: T, minutes: 15,
  altExplain: '半音就是“走到相邻的下一颗键”，白键黑键都算。E 和 F、B 和 C 中间没有黑键，所以只隔半音；C 到 D 中间藏着一颗黑键，所以要走两步（全音）。',
  review: R('下面哪一组相邻白键之间只隔一个半音（中间没有黑键）？', ['E 到 F', 'C 到 D', 'F 到 G'], 0, 'E–F 和 B–C 之间没有黑键，是半音；C–D、F–G 中间都藏着一颗黑键，是全音。', { events: [N(64, 0, 0.7), N(65, 0.9, 0.7), N(60, 1.9, 0.7), N(62, 2.8, 0.7)], bpm: 84 }),
  flow: flow6([
    cmp({
      variants: [
        { name: '甲版：E → F', events: [N(64, 0, 0.7), N(65, 0.9, 0.8)] },
        { name: '乙版：C → D', events: [N(60, 0, 0.7), N(62, 0.9, 0.8)] },
      ],
      question: '哪一版从一个音走到“紧挨着的下一颗键”，只走了一步？',
      options: ['甲版（E → F）', '乙版（C → D）', '两版走的步数一样'], answer: 0,
      explain: 'E 和 F 是紧挨着的白键，中间没有黑键，只隔一个半音；C 到 D 中间还藏着一颗 C♯ 黑键，要走两个半音。',
      errorType: '音高',
    }, ['E 和 F 之间有没有黑键？C 和 D 之间呢？', '听起来乙版跨得更大一点；甲版的两个白键是紧挨着的。']),
    demo({
      events: [N(60, 0, 0.7), N(61, 0.9, 0.7), N(62, 1.8, 0.7), N(61, 2.7, 0.8)], bpm: 78, views: ['keyboard'], labels: true, keyboardRange: [55, 67],
      question: 'C♯（升 Do）和 D♭（降 Re）在钢琴上是什么关系？',
      options: ['同一个键有两个名字，叫等音', '相邻的两个键', '相隔一个八度的两个键'], answer: 0,
      explain: '把它们写成升 C 或降 D，在实际的钢琴上都是同一颗黑键，发出的音高完全一样。这叫作等音。',
      tip: '听两次同一个键的声音：先叫它 C♯，再叫它 D♭，声音没有变。',
    }, ['看琴键上那颗黑键：C 和 D 之间只有这一颗。', '名字不同，位置是同一颗键，所以也是同一个音高。']),
    keyfind({
      labels: true, showKeymap: true, labelToggle: true, range: [55, 72],
      tasks: [
        { prompt: '从 E4（Mi）出发，向右走 1 个半音，点出终点的键。', from: 64, steps: 1, target: 65, explain: 'E 到 F 紧挨着，中间没有黑键，只走一个半音。' },
        { prompt: '从 C4（Do）出发，向右走 2 个半音，点出终点的键。', from: 60, steps: 2, target: 62, explain: 'C 到 D 中间藏着 C♯，要走两步，一共 2 个半音（全音）。' },
        { prompt: '点出 C♯4 所在的键（它也可以写作 D♭4）。', from: 60, steps: 1, target: 61, explain: 'C♯ 和 D♭ 是同一个黑键的两个名字，这叫等音。' },
      ],
      explain: '黑键让白键之间的距离不总是相等：E–F、B–C 只隔半音，其余相邻白键隔着一个全音。',
    }, ['走 1 个半音就是走到紧挨着的下一颗键，不管是白键还是黑键。', 'C 右边紧挨着的黑键就是 C♯（也是 D♭）；再往右才是 D。']),
    keyfind({
      labels: false, showKeymap: false, labelToggle: true, range: [52, 72],
      tasks: [
        { prompt: '从 F4 出发，向左走 1 个半音，点出终点的键。', from: 65, steps: -1, target: 64, explain: 'F 向左紧挨着的就是 E，中间没有黑键。' },
        { prompt: '从 D4 出发，向左走 2 个半音，点出终点的键。', from: 62, steps: -2, target: 60, explain: 'D → C♯ → C，向左两个半音到 C，这是一个全音。' },
        { prompt: '从 D4 向右走 1 个半音，点出终点（它也可以叫 E♭4）。', from: 62, steps: 1, target: 63, explain: 'D 右边紧挨着的黑键是 D♯，它和 E♭ 是同一颗键。' },
      ],
      explain: '隐藏标签后你还能数半音，说明你记的是键与键之间的距离。',
      labelToggle: true,
    }, ['先找到起点键，再按题目方向数“下一颗键”。', '从 D 向左走两步：D → D♭（C♯）→ C。']),
    build({
      task: '在 C 大调音阶里加入一个经过音 C♯4：写出 <b>C4 – C♯4 – D4 – C4</b>。',
      target: [60, 61, 62, 60], labels: true, range: [48, 72], showKeymap: true, bpm: 84,
      saveWork: { title: '半音小径', kind: 'melody' },
      explain: 'C♯ 夹在 C 和 D 中间。加入一个音阶外的半音作为经过音，会让旋律多一份紧张和推动。',
    }, ['第 2 格是 C4 右边紧挨着的黑键（MIDI 61）。', '按 C4（60）→ C♯4（61）→ D4（62）→ C4（60）的顺序填。']),
    summary({
      prompt: '用一句话说说：半音和全音有什么区别？可以举一个琴键上的例子。',
      starters: ['半音是……，全音是……', 'E 到 F 之间……，C 到 D 之间……', '黑键让白键之间的距离……'],
      sample: '半音是走到紧挨着的下一颗键；全音是走两步，比如 C 到 D 中间还隔着一颗黑键。',
      recap: ['半音 = 相邻两键（白键或黑键）', '全音 = 两个半音', 'C♯ 和 D♭ 是同一个键的等音'],
      explain: '白键之间的距离不全是相等的：E–F 与 B–C 是半音，其余相邻白键是全音；黑键正好补上了缺少的半音。',
    }, ['想想 C 到 D 中间有没有别的键。', 'E 到 F 中间呢？']),
  ]),
};

/* 第 5 课 */
const motif5 = SEQ([60, 62, 64, 60], { dur: 0.8 });
const lesson5 = {
  id: 5, bpm: 80, timeSig: T, minutes: 15,
  altExplain: '把整句旋律想成一支队伍：所有人同时向上走 12 级台阶（一个八度），队伍的样子（谁比谁高多少）完全没变，只是整体站在了更高的音区。',
  review: R('把一句旋律整体升高 12 个半音，会发生什么？', ['整体高了一个八度，旋律轮廓不变', '只有最后一个音变高', '旋律倒过来，节奏也变快'], 0, '12 个半音就是一个八度。每个音都升高相同的距离，所以起伏轮廓保持不变，只是音区变高、变亮。', { events: [N(60, 0, 0.6), N(62, 0.65, 0.6), N(64, 1.3, 0.6), N(60, 1.95, 0.7), N(72, 3.2, 0.6), N(74, 3.85, 0.6), N(76, 4.5, 0.6), N(72, 5.15, 0.75)], bpm: 84 }),
  flow: flow6([
    cmp({
      variants: [
        { name: 'A 版：中音区', events: motif5 },
        { name: 'B 版：高八度', events: SEQ([72, 74, 76, 72], { dur: 0.8 }) },
      ],
      question: 'B 版和 A 版相比，音高与旋律轮廓怎样变化？',
      options: ['整体升高了一个八度，旋律轮廓没有变', '旋律倒过来了', '整体降低了一个八度'], answer: 0,
      explain: 'B 版每个音都比 A 版高 12 个半音（一个八度）。所有音移动了相同距离，“谁高谁低、往哪走”的轮廓完全不变，只是更明亮、更薄。',
      errorType: '音高',
    }, ['听两版的第一声和最后一声：B 版都更高。', '再听 Do–Re–Mi–Do 的形状：两版都是往上走再回来。']),
    demo({
      events: [N(60, 0, 0.55), N(62, 0.6, 0.55), N(64, 1.2, 0.55), N(60, 1.8, 0.6), N(72, 2.7, 0.55), N(74, 3.3, 0.55), N(76, 3.9, 0.55), N(72, 4.5, 0.65)],
      bpm: 84, views: ['keyboard', 'roll'], keyboardRange: [48, 76],
      question: '从 C4（Do）到 C5（高音 Do），一共经过几个半音？',
      options: ['7 个', '10 个', '12 个'], answer: 2,
      explain: 'C4 到 C5 正好 12 个半音，也就是一个八度。音名相同、音区不同，所以听起来“像同一个音，但更高更亮”。',
      tip: '看卷帘：第二遍的每个音都比第一遍高 12 行，形状却完全一样。',
    }, ['一个八度是 12 个半音。', '数一数琴键：从 Do 到下一个 Do。']),
    transpose({
      phrase: motif5, targetOffset: 12, stepSizes: [12], bpm: 80,
      task: '把整句 <b>Do–Re–Mi–Do 整体升高八度（+12 半音）</b>，听一听它变亮了还是变厚了。',
      explain: '整句升高 12 个半音后，旋律轮廓不变，音区变高、音色听起来更明亮。',
      successTitle: '整体升高了一个八度',
    }, ['按“升高八度”按钮一次。', '所有音一起升高 12 个半音；听轮廓，Do–Re–Mi–Do 的形状没变。']),
    transpose({
      phrase: SEQ([67, 69, 71, 72], { dur: 0.8 }), targetOffset: -12, roundTrip: true, stepSizes: [12], bpm: 80,
      task: '把新乐句 <b>Sol–La–Si–高音 Do</b> 整体移低一个八度，听一听它的音区和轮廓，再把它移回原处。',
      returnPrompt: '现在把它整体升高一个八度，移回原来的音区。',
      explain: '降低八度时所有音都少 12 个半音，音区变低变厚，但旋律轮廓仍然不变；移回原处时又回到原样。',
      successTitle: '移下去，又移回来',
    }, ['先按“降低八度”。', '听一听轮廓没变；再按“升高八度”回到原处。']),
    transpose({
      phrase: SEQ([60, 62, 64, 67, 64, 62, 64, 60], { dur: 0.8 }), targetOffset: 12, stepSizes: [12], bpm: 84,
      task: '把你的八拍乐句整体升高八度，写成明亮版的《云端回声》并保存。',
      saveWork: { title: '云端回声', kind: 'melody' },
      explain: '恭喜，《云端回声》保存在作品夹里了。原句的轮廓还在，只是站到了更高的音区。',
      successTitle: '《云端回声》写好了',
    }, ['按“升高八度”，再试听。', '如果觉得太高，也可以之后在作品夹里再改；这里先保存高八度版本。']),
    summary({
      prompt: '用一句话说说：把整句升高一个八度后，什么变了，什么没变？',
      starters: ['变了的是……，没变的是……', '整体升高 12 个半音后，音区……', '我觉得高八度听起来更……'],
      sample: '音区变了：整体升高 12 个半音，声音更明亮、更薄；没变的是旋律轮廓，每个音之间的距离都一样。',
      recap: ['八度 = 12 个半音', '整句移调 = 每个音移动相同距离', '轮廓不变，音区与明亮度改变'],
      explain: '移调改变的是绝对高度，不会改变音与音之间的相对距离。这就是为什么换一个调或音区，旋律仍然认得出。',
    }, ['对比两版的第一声和旋律的形状。', '“更高”和“形状一样”可以同时成立。']),
  ]),
};

/* 第 6 课 */
const echoA = [60, 62, 64, 67];
const echoB = [67, 64, 62, 60];
const echoFull = [...SEQ(echoA, { dur: 0.6 }), ...SEQ(echoB, { dur: 0.6, start: 2.8 })];
const applyEcho = [60, 64, 67, 72, 72, 67, 64, 60];
const lesson6 = {
  id: 6, bpm: 84, timeSig: T, minutes: 20,
  altExplain: '回声就是“你喊一句，山回答你”。音乐里先写一小节向上的问题句，再用同样或倒着走的音写一小节回应句。音色可以变，但音高和节奏要认得出。',
  review: R('《回声》里，回应句通常和原句是什么关系？', ['回应原句（可以倒着走回来，或重复关键音）', '速度必须快一倍', '必须把所有音都升高八度'], 0, '回声的重点是让人听出“回答”：可以用相同旋律、相反方向或保留轮廓的方式来回应原句。', { events: echoFull, bpm: 84 }),
  flow: flow6([
    cmp({
      randomTimbre: true,
      variants: [
        { events: echoFull },
        { events: echoFull },
      ],
      question: '两版的速度、音高和节奏都一样，只换了一样东西。是哪一样？',
      options: ['音色', '音高', '速度'], answer: 0,
      errorType: '输出',
      explain: '每次播放时，声芽随机换了音色（电子、钢琴或乐队）。音高、节奏和速度都没变——所以只靠音色不同，并不能说明旋律变了。',
      blindTip: '每次点击版本按钮，音色都会随机换一次。别被音色骗了，只比较音高与节奏。',
      retryTip: '想一想：音色像“换了一件衣服”，音高和节奏才是“旋律本人”。',
    }, ['两种音色不同，不代表音高或节奏变了。', '跟着哼一下音高顺序，看两次是不是一样。']),
    demo({
      events: echoFull, bpm: 84, views: ['roll', 'jianpu'],
      question: '第二句和第一句的音有什么关系？',
      options: ['第二句把第一句的音倒着走回来，像回声', '第二句和第一句一模一样', '第二句整体高了一个八度'], answer: 0,
      explain: '第一句 Do–Re–Mi–Sol 向上；第二句 Sol–Mi–Re–Do 倒着走回来，就像对着山谷喊一声，回声把声音还给你。',
      caption: '一呼一应：Do–Re–Mi–Sol ｜ Sol–Mi–Re–Do',
      tip: '先听第一句怎样往上走，再听第二句怎样沿原路返回。',
    }, ['看卷帘上的形状：第一句往上，第二句往下。', '第二句正好是第一句的反向。']),
    build({
      task: '第一句已经写好：<b>Do · Re · Mi · Sol</b>（向上）。请把第二句补成它的回声：<b>Sol · Mi · Re · Do</b>。',
      target: [60, 62, 64, 67, 67, 64, 62, 60], prefilled: { 0: 60, 1: 62, 2: 64, 3: 67 },
      labels: true, range: [48, 72], showKeymap: true, bpm: 84,
      explain: '第一句向上、第二句倒着走回来，这就是最简单的回声结构。',
      successTitle: '回声补完了',
    }, ['第 5 格和第 4 格一样是 Sol（G4，67）。', '后面依次是 Mi（64）、Re（62）、Do（60），就是第一句倒过来。']),
    build({
      task: '换一个起点：第一句 <b>Re–Mi–Fa–La</b> 已经写好。关掉标签，凭黑键分组找到对应的回声：<b>La–Fa–Mi–Re</b>。',
      target: [62, 64, 65, 69, 69, 65, 64, 62], prefilled: { 0: 62, 1: 64, 2: 65, 3: 69 },
      labels: false, range: [48, 72], showKeymap: false, bpm: 84, cellShowNames: true,
      explain: '把第一句倒过来：La（A4，69）→ Fa（F4，65）→ Mi（E4，64）→ Re（D4，62）。不靠标签也能找到。',
      successTitle: '换一个起点的回声也对上了',
    }, ['第五格先回到第一句的最后一个音 La（A4，69）。', '然后依次找 Fa（F4，65）、Mi（E4，64）、Re（D4，62）。']),
    build({
      task: '写一首自己的《回声》：第一句 <b>Do–Mi–Sol–高音 Do</b> 向上；第二句原样倒回来做回应。',
      target: applyEcho, labels: true, range: [48, 84], showKeymap: true, bpm: 84,
      saveWork: { title: '回声', kind: 'melody' },
      explain: '第一句向上走四拍，第二句倒着走回来。《回声》已经保存到作品夹，随时可以重听或导出 MIDI。',
      successTitle: '《回声》写好了',
    }, ['第一句：C4（60）→ E4（64）→ G4（67）→ C5（72）。', '第二句反过来：C5（72）→ G4（67）→ E4（64）→ C4（60）。']),
    summary({
      prompt: '用一句话说说：写“回声”时，第二句可以怎样回应第一句？',
      starters: ['回声句可以……', '我写的《回声》第一句……，第二句……', '就算音色换了，只要……就还能认出原句。'],
      sample: '回声句可以把第一句倒过来走回去，像山谷把声音还给你；只要音高顺序和节奏还在，换了音色也能认出原句。',
      recap: ['音色 ≠ 旋律：同一句可以换不同乐器', '向上的一句 + 反向或对应的一句 = 回声', '《回声》已经留在作品夹'],
      explain: '这一课你把音高、拍子、半音和八度都用进了两小节的小作品。下一单元，我们会把“脚步”——节奏——也写进作品里。',
    }, ['不用写长，写“第二句可以倒着走回来”也算一句话总结。', '也可以写你保存《回声》时最满意的一处。']),
  ]),
};

export const plansU1 = {
  1: lesson1, 2: lesson2, 3: lesson3, 4: lesson4, 5: lesson5, 6: lesson6,
};
