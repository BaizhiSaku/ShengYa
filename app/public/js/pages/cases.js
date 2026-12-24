// 声芽 · 案例实验室：四个“先猜 → 再拆 → 最后改写”的案例

import { esc, icon, toast, formatDate, announce } from '../util.js';
import { store, createWork, getWork, save, touchStreak, recordError } from '../store.js';
import { DIRECTIONS, ev, midiToName } from '../music.js';
import { buildKeyboardHTML, bindKeyboard, unbindKeyboards } from '../notation.js';
import { parseSMF, midiSummary } from '../midi.js';
import { CASES, getCase } from '../data/casesData.js';

const CASE_ICONS = { A: 'music', B: 'sparkles', C: 'mic', D: 'headphones' };
const STAGES = [['guess', '猜', '先凭耳朵选'], ['analyze', '拆', '找出关键线索'], ['rewrite', '改写', '自己动手改一版']];
const CASE_BPM = { A: 84, B: 96, C: 84, D: 84 };
const D_TARGET = [60, 60, 67, 67, 69, 69, 67];

function tags(events) { return Array.isArray(events) ? events : []; }
function sevenEvents() {
  return D_TARGET.map((p, i) => ev(p, i * 0.95, 0.86, 58 / 70, 'melody'));
}

export function renderCasesPage(app, query = {}) {
  const view = document.getElementById('view');
  const validStart = getCase(query.case) ? String(query.case).toUpperCase() : 'A';
  let selectedId = validStart;
  let caseStage = 'guess';
  let guess = { selected: null, wrong: null, correct: false };
  let analyze = { idx: 0, selected: null, wrong: null, correct: false, done: false };
  let rewrite = { selected: null, wrong: null, correct: false, usedAnswer: false };
  let dict = { slots: Array(7).fill(null), selected: 0, checked: false, correct: false, usedAnswer: false, lastWrongSig: null, imported: null, writing: 0 };
  let workSaved = false;
  let savedWorkId = null;
  let transfer = { selected: null, wrong: null, correct: false };
  let playingRun = 0;
  let disposed = false;
  let kbCleanup = null;

  function caseData() { return getCase(selectedId) || CASES[0]; }
  function caseProgress(id) { return (store.state.progress.cases && store.state.progress.cases[id]) || {}; }
  function savedWork() { return savedWorkId ? getWork(savedWorkId) : null; }
  function timbre() { return (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre; }

  function checkSaved() {
    const p = caseProgress(selectedId);
    if (p.workId) {
      const w = getWork(p.workId);
      if (w) { savedWorkId = w.id; workSaved = true; return; }
    }
    workSaved = false; savedWorkId = null;
  }

  function resetCase(id, keepStage = false) {
    selectedId = String(id).toUpperCase();
    checkSaved();
    if (!keepStage) caseStage = 'guess';
    guess = { selected: null, wrong: null, correct: false };
    analyze = { idx: 0, selected: null, wrong: null, correct: false, done: false };
    rewrite = { selected: null, wrong: null, correct: false, usedAnswer: false };
    transfer = { selected: null, wrong: null, correct: false };
    dict = { slots: Array(7).fill(null), selected: 0, checked: false, correct: false, usedAnswer: false, lastWrongSig: null, imported: null, writing: 0 };
    if (savedWorkId) rewrite.selected = null;
    stopAudio();
  }

  function stopAudio() {
    playingRun++;
    try { app.engine.stop(); } catch (_) { /* 忽略 */ }
  }
  function playEvents(events, opts = {}) {
    const list = tags(events);
    if (!list.length) return;
    stopAudio();
    const my = playingRun;
    const c = caseData();
    app.engine.play(list, {
      bpm: opts.bpm || CASE_BPM[c.id] || 84, timeSig: [4, 4], countIn: opts.countIn || 0,
      tailSeconds: opts.tailSeconds == null ? 1.0 : opts.tailSeconds, reverb: 0.15, timbre: timbre(),
    }, {}).then(() => {}).catch((err) => { if (my === playingRun && !disposed) app.handleAudioError(err); });
  }
  function noteAudio(pitch) {
    try {
      const p = app.engine.playOne(pitch, { dur: 0.5, instrument: 'piano', timbre: timbre() });
      if (p && p.catch) p.catch(() => {});
    } catch (_) { /* 忽略 */ }
  }

  /* ---------------- 视图 ---------------- */
  function caseCardsHTML() {
    return `<div class="case-cards" role="tablist" aria-label="四个案例">
      ${CASES.map((c) => {
        const p = caseProgress(c.id);
        const active = c.id === selectedId;
        return `<button type="button" role="tab" class="case-card ${active ? 'is-on' : ''} ${p.completed ? 'is-done' : ''}" data-case-select="${c.id}" aria-selected="${active}" style="--cc:${c.color}">
          <span class="case-letter">${c.id}</span>
          <span class="case-title"><b>${esc(c.title)}</b><small>${esc(c.level)} · ${c.minutes} 分钟</small></span>
          <span class="case-state">${p.completed ? `${icon('check')} 已完成` : p.started ? '进行中' : '未开始'}</span>
        </button>`;
      }).join('')}
    </div>`;
  }

  function stageRailHTML(c) {
    return `<div class="case-rail" role="tablist" aria-label="案例步骤">
      ${STAGES.map(([id, label, sub], i) => {
        const done = id === 'guess' ? guess.correct : id === 'analyze' ? analyze.done : (transfer.correct || caseProgress(c.id).completed);
        return `<button type="button" role="tab" class="case-rail-step ${caseStage === id ? 'is-on' : ''} ${done ? 'is-done' : ''}" data-case-stage="${id}" aria-selected="${caseStage === id}">
          <span class="crs-num">${done ? icon('check') : i + 1}</span>
          <span class="crs-copy"><b>${label}</b><small>${sub}</small></span>
          ${i < STAGES.length - 1 ? `<i class="crs-line" aria-hidden="true"></i>` : ''}
        </button>`;
      }).join('')}
    </div>`;
  }

  function guessHTML(c) {
    const g = c.guess;
    return `<div class="case-panel">
      <div class="case-panel-head"><span class="task-tag">先猜</span><h2>${esc(g.prompt)}</h2><p class="micro-note">${esc(g.listenHint || '先听，再判断；可以反复听。')}</p></div>
      <div class="case-variant-grid">
        ${g.variants.map((v, i) => `<div class="case-variant ${guess.selected === i && guess.correct ? 'is-correct' : ''} ${caseStage === 'guess' && playingRun ? '' : ''}">
          <div class="cv-head"><span class="cv-index">${String.fromCharCode(65 + i)}</span><b>${esc(v.label)}</b></div>
          <p class="cv-desc">${esc(v.desc || '')}</p>
          <button type="button" class="btn btn-soft btn-sm" data-case-play-guess="${i}">${icon('play')} 试听这一版</button>
        </div>`).join('')}
        <button type="button" class="btn btn-ghost btn-sm case-stop-btn" data-case-stop>${icon('stop')} 停止试听</button>
      </div>
      <div class="option-list ${g.options.length === 2 ? 'is-two' : ''} case-options">
        ${g.options.map((opt, i) => {
          let cls = '';
          if (guess.correct) { if (i === g.answer) cls = 'is-correct'; else if (i === guess.selected) cls = 'is-wrong'; }
          else if (guess.wrong === i) cls = 'is-wrong';
          return `<button type="button" class="option-btn ${cls}" data-case-guess="${i}" ${guess.correct ? 'disabled' : ''}><span class="opt-mark">${g.options.length === 2 ? esc(opt) : String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span>${guess.correct && i === g.answer ? `<span class="opt-check">${icon('check')}</span>` : ''}</button>`;
        }).join('')}
      </div>
      ${guess.correct ? `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>猜对了</b></div><p>${esc(g.explain || '')}</p><div class="fb-actions"><button type="button" class="btn btn-primary btn-sm" data-case-stage="analyze">去拆开看看 ${icon('arrowRight')}</button></div></div>` : guess.wrong != null ? `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>再听一次</b></div><p>${esc(g.retryTip || '只比较题目问的那一个线索，再听一次。')}</p></div>` : ''}
      <p class="case-panel-foot">${icon('bulb')} 猜错也没关系：先有自己的判断，后面拆解时你会更容易发现自己原本忽略了什么。</p>
    </div>`;
  }

  function analyzeHTML(c) {
    const tasks = c.analyze || [];
    if (!tasks.length) return `<div class="case-panel"><p>这个案例还没有拆解题。</p></div>`;
    if (analyze.done) return `<div class="case-panel">
      <div class="case-done-card"><span class="case-done-icon">${icon('check')}</span><h2>拆解完成</h2><p>你已经把这个案例的关键线索一条条找出来了。现在轮到你自己改写一版。</p><button type="button" class="btn btn-primary" data-case-stage="rewrite">去改写 ${icon('arrowRight')}</button></div>
    </div>`;
    const i = Math.max(0, Math.min(tasks.length - 1, analyze.idx));
    const t = tasks[i];
    const attempted = analyze.correct;
    const wrong = analyze.wrong;
    return `<div class="case-panel">
      <div class="case-progress-dots">${tasks.map((_, k) => `<span class="case-dot ${k < i || (k === i && (analyze.correct || analyze.done)) ? 'is-done' : ''} ${k === i ? 'is-current' : ''}"></span>`).join('')}<small>第 ${i + 1} / ${tasks.length} 条线索</small></div>
      <div class="case-panel-head"><span class="task-tag">再拆 · ${i + 1}/${tasks.length}</span><h2>${esc(t.prompt)}</h2></div>
      ${t.events && t.events.length ? `<div class="case-listen-row"><button type="button" class="btn btn-soft btn-sm" data-case-play-task="${i}">${icon('play')} 听这一条</button><button type="button" class="btn btn-ghost btn-sm" data-case-stop>${icon('stop')} 停止</button></div>` : ''}
      <div class="option-list ${t.options.length === 2 ? 'is-two' : ''} case-options">
        ${t.options.map((opt, k) => {
          let cls = '';
          if (attempted) { if (k === t.answer) cls = 'is-correct'; else if (k === analyze.selected) cls = 'is-wrong'; }
          else if (wrong === k) cls = 'is-wrong';
          return `<button type="button" class="option-btn ${cls}" data-case-task-opt="${k}" ${attempted ? 'disabled' : ''}><span class="opt-mark">${t.options.length === 2 ? esc(opt) : String.fromCharCode(65 + k)}</span><span>${esc(opt)}</span>${attempted && k === t.answer ? `<span class="opt-check">${icon('check')}</span>` : ''}</button>`;
        }).join('')}
      </div>
      ${attempted ? `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>拆对了</b></div><p>${esc(t.explain || '')}</p><div class="fb-actions">${i < tasks.length - 1 ? `<button type="button" class="btn btn-primary btn-sm" data-case-next-task>下一条线索 ${icon('arrowRight')}</button>` : `<button type="button" class="btn btn-primary btn-sm" data-case-stage="rewrite">拆完了，去改写 ${icon('arrowRight')}</button>`}</div></div>` : wrong != null ? `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>再看看这条线索</b></div><p>${esc(t.retryTip || '回到刚才的片段或题目，只比较一个地方，再选一次。')}</p></div>` : ''}
    </div>`;
  }

  function savedBlockHTML(c, extraClass = '') {
    const w = savedWork();
    if (!workSaved || !w) return '';
    return `<div class="case-saved ${extraClass}"><span class="case-saved-ico">${icon('check')}</span><div><b>已保存案例作品</b><p>《${esc(w.title)}》 · ${formatDate(w.updatedAt, false)} · 已加入作品夹</p></div><div class="case-saved-actions"><a class="btn btn-ghost btn-sm" href="#/works">${icon('folder')} 去作品夹</a></div></div>`;
  }

  function transferHTML(c) {
    const tr = c.rewrite.transfer;
    if (!tr) return '';
    if (!workSaved) return `<div class="case-transfer is-locked">${icon('lock')} <span>先保存自己的案例作品，再完成最后一道迁移题。</span></div>`;
    const done = transfer.correct;
    return `<div class="case-transfer ${done ? 'is-done' : ''}">
      <div class="case-transfer-head"><span class="task-tag">迁移题</span><h3>${esc(tr.prompt)}</h3></div>
      <div class="option-list ${tr.options.length === 2 ? 'is-two' : ''} case-options">
        ${tr.options.map((opt, i) => {
          let cls = '';
          if (transfer.correct) { if (i === tr.answer) cls = 'is-correct'; else if (i === transfer.selected) cls = 'is-wrong'; }
          else if (transfer.wrong === i) cls = 'is-wrong';
          return `<button type="button" class="option-btn ${cls}" data-case-transfer="${i}" ${transfer.correct ? 'disabled' : ''}><span class="opt-mark">${tr.options.length === 2 ? esc(opt) : String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span>${transfer.correct && i === tr.answer ? `<span class="opt-check">${icon('check')}</span>` : ''}</button>`;
        }).join('')}
      </div>
      ${transfer.correct ? `<div class="feedback-card is-correct"><div class="fb-head">${icon('check')}<b>迁移题通过</b></div><p>${esc(tr.explain || '')}</p><div class="fb-actions"><span class="tag tag-green">${icon('sparkles')} 案例完成 · 拿到的不是答案，而是能迁移的方法</span></div></div>` : transfer.wrong != null ? `<div class="feedback-card is-wrong"><div class="fb-head">${icon('bulb')}<b>想一想迁移</b></div><p>${esc(tr.retryTip || '把刚才拆出来的方法搬到新情境里，再选一次。')}</p></div>` : `<p class="micro-note">迁移题答对后，这个案例就完成了；答错也可以想想解释再试。</p>`}
    </div>`;
  }

  function rewriteGenericHTML(c) {
    const r = c.rewrite;
    const correctOpt = r.options.find((o) => o.id === r.correct);
    const wrongOpt = rewrite.wrong ? r.options.find((o) => o.id === rewrite.wrong) : null;
    return `<div class="case-panel">
      <div class="case-panel-head"><span class="task-tag">最后改写</span><h2>${esc(r.prompt)}</h2><p class="micro-note">${esc(r.intro || '先试听每个版本，再选符合题意的一版；选对后保存自己的案例作品。')}</p></div>
      <div class="case-rewrite-grid">
        ${r.options.map((o, i) => `<div class="case-rewrite-card ${rewrite.selected === o.id ? 'is-correct' : ''} ${rewrite.wrong === o.id ? 'is-wrong' : ''}">
          <div class="crc-head"><span class="crc-index">${String.fromCharCode(65 + i)}</span><b>${esc(o.label)}</b></div>
          <p>${esc(o.desc || '')}</p>
          <div class="crc-actions"><button type="button" class="btn btn-soft btn-sm" data-case-play-rewrite="${esc(o.id)}">${icon('play')} 试听</button><button type="button" class="btn ${rewrite.selected === o.id ? 'btn-primary' : 'btn-ghost'} btn-sm" data-case-choose-rewrite="${esc(o.id)}" ${rewrite.selected === o.id ? 'disabled' : ''}>${rewrite.selected === o.id ? `${icon('check')} 选对了` : '选这一版'}</button></div>
        </div>`).join('')}
      </div>
      <div class="case-stop-row"><button type="button" class="btn btn-ghost btn-sm" data-case-stop>${icon('stop')} 停止试听</button></div>
      ${dataCaseFeedback(rewrite, correctOpt, wrongOpt, r)}
      ${rewrite.correct ? `<div class="case-save-row"><button type="button" class="btn btn-primary" data-case-save ${workSaved ? 'disabled' : ''}>${icon('save')} ${workSaved ? '案例作品已保存' : `保存案例作品《${esc(r.workTitle)}》`}</button><span class="micro-note">${workSaved ? '已经保存过；可以回到作品夹重听或导出。' : '保存到作品夹，会带上案例标记，方便以后复习。'}</span></div>` : ''}
      ${savedBlockHTML(c)}
      ${transferHTML(c)}
    </div>`;
  }

  function dataCaseFeedback(state, correctOpt, wrongOpt, r) {
    if (state.correct) {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>改写选对了</b></div><p>${esc(r.explain || '')}</p></div>`;
    }
    if (state.wrong) {
      return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('bulb')}<b>再听一听这个版本</b></div><p>${esc(r.retryTip || '题目要求只改一个地方并保留原有关系；把不符合要求的地方找出来，再选一次。')}</p></div>`;
    }
    return `<p class="case-panel-foot">${icon('info')} 三个改写里只有一个满足题目要求。先听，再选；选错可以重试。</p>`;
  }

  /* ---------- 案例 D：听写工作台 ---------- */
  function dictationHTML(c) {
    const r = c.rewrite;
    const allFilled = dict.slots.every((p) => p != null);
    const wrongCount = allFilled ? dict.slots.filter((p, i) => p !== D_TARGET[i]).length : 0;
    const canSave = dict.correct;
    const slotsHTML = dict.slots.map((p, i) => {
      let cls = '';
      if (dict.selected === i && !dict.correct) cls += ' is-selected';
      if (dict.checked && p != null) cls += p === D_TARGET[i] ? ' is-good' : ' is-bad';
      return `<button type="button" class="dict-slot ${p == null ? 'is-empty' : 'is-filled'} ${cls}" data-dslot="${i}" aria-label="第 ${i + 1} 格${p == null ? '，空' : '，' + midiToName(p)}">
        <span class="ds-index">第 ${i + 1} 音</span>
        <span class="ds-name">${p == null ? '—' : esc(midiToName(p))}</span>
        <span class="ds-sol">${p == null ? '点格后按琴键' : ''}</span>
      </button>`;
    }).join('');
    const feedback = dict.correct
      ? `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${dict.usedAnswer ? '已填入正确答案（记为跟练）' : '听对了：C C G G A A G'}</b></div><p>第一句七音是 C C G G A A G：两个相同低音，跳到 G G，再到 A A，最后回到 G。整句接着是 F F E E D D C。${dict.usedAnswer ? ' 这次看了答案，之后可以重新听一遍再自己填。' : ''}</p></div>`
      : (dict.checked && allFilled ? `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>还差 ${wrongCount} 格</b></div><p>红色的格子还不对；可以点红格后再按琴键改，或点“回退”重来。先抓住最明显的重复与跳进：开头两个相同的低音是什么？第 3 个音跳到了哪里？</p></div>` : '');
    return `<div class="case-panel">
      <div class="case-panel-head"><span class="task-tag">最后改写 · 听写工作台</span><h2>${esc(r.prompt)}</h2><p class="micro-note">${esc(r.intro || '')}</p></div>
      <div class="dict-listen-row">
        <button type="button" class="btn btn-primary" data-dict-play>${icon('headphones')} 听原曲（放慢）</button>
        <button type="button" class="btn btn-ghost btn-sm" data-case-stop>${icon('stop')} 停止</button>
        <label class="btn btn-ghost btn-sm file-btn">${icon('upload')} 导入听写 MIDI<input type="file" accept=".mid,.midi,audio/midi" data-dict-midi hidden></label>
        <span class="micro-note">${dict.imported ? `${icon('check')} 已读取：${esc(dict.imported)}` : '也可以只听，再亲手点出来。'}</span>
      </div>
      <div class="dict-target-hint"><span class="tag tag-soft">${icon('music')} 《小星星》第一句 · 7 个音 · 每个一拍</span><span class="micro-note">先听放慢版，再点琴键填格；填满后自动核对。</span></div>
      <div class="dict-slots">${slotsHTML}</div>
      <div class="dict-keyboard-wrap">
        <div class="dict-keyboard-host" data-dkb>${buildKeyboardHTML({ lo: 60, hi: 72, labels: false, whiteW: 44, showKeymap: false })}</div>
        <p class="micro-note">${icon('keyboard')} 点琴键填入选中的格子；也可以用自己的电脑键盘（默认从 C4 开始，标签已隐藏）。</p>
      </div>
      <div class="dict-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-dict-back>${icon('undo')} 回退一格</button>
        <button type="button" class="btn btn-ghost btn-sm" data-dict-reset>${icon('refresh')} 重来</button>
        ${!dict.correct ? `<button type="button" class="link-btn" data-dict-reveal>听不出来？填入答案（记为跟练）</button>` : ''}
      </div>
      ${feedback}
      ${dict.correct ? `<div class="case-save-row"><button type="button" class="btn btn-primary" data-case-save ${workSaved ? 'disabled' : ''}>${icon('save')} ${workSaved ? '听写作品已保存' : '保存听写作品《小星星》'}</button><span class="micro-note">${workSaved ? '保存过啦；可以回到作品夹重听或导出。' : '保存到作品夹，里面是完整的 14 音《小星星》句子。'}</span></div>` : `<p class="case-panel-foot">${icon('bulb')} 先确定前两音是不是相同，再听第 3 个音跳得多远；最后回到第 7 音——它比第 5、6 音低。听写不是记忆比赛，是把旋律拆成形状。</p>`}
      ${savedBlockHTML(c)}
      ${transferHTML(c)}
    </div>`;
  }

  function rewriteHTML(c) {
    return c.rewrite.type === 'dictation' ? dictationHTML(c) : rewriteGenericHTML(c);
  }

  function fullCaseHTML(c) {
    const p = caseProgress(c.id);
    const comp = !!p.completed;
    return `<div class="case-detail">
      <div class="case-detail-head">
        <div class="case-detail-title"><span class="case-letter big" style="--cc:${c.color}">${c.id}</span><div><span class="eyebrow">${icon(CASE_ICONS[c.id] || 'flask')} 案例 ${c.id} · ${esc(c.nameEn || '')}</span><h2>《${esc(c.title)}》</h2><p>${esc(c.tagline)}</p></div></div>
        <div class="case-detail-meta"><span class="tag tag-soft">${icon('clock')} ${c.minutes} 分钟</span><span class="tag tag-soft">${esc(c.level)}</span>${comp ? `<span class="tag tag-green">${icon('check')} 已完成</span>` : ''}</div>
      </div>
      <p class="case-goal">${icon('target')} ${esc(c.goal)}</p>
      ${comp ? `<div class="case-complete-banner">${icon('sparkles')} <span>这个案例已经完成${p.workId && getWork(p.workId) ? `，你的作品《${esc((getWork(p.workId) || {}).title || '')}》在作品夹里` : ''}。可以随时换一个案例，或重新走一遍拆解和改写。</span></div>` : ''}
      ${stageRailHTML(c)}
      <div class="case-stage" data-case-stage-area>${caseStage === 'guess' ? guessHTML(c) : caseStage === 'analyze' ? analyzeHTML(c) : rewriteHTML(c)}</div>
    </div>`;
  }

  function draw() {
    unbindKeyboards(view);
    kbCleanup = null;
    const c = caseData();
    const compCount = CASES.filter((x) => caseProgress(x.id).completed).length;
    view.innerHTML = `<div class="cases-page">
      <header class="cases-head">
        <div>
          <span class="eyebrow">${icon('flask')} 案例实验室 · 先猜、再拆、最后改写</span>
          <h1>看懂一首歌，<br>比听过它<em>多走一步。</em></h1>
          <p>四个不同侧面的案例：问答句、城市流行编配、虚拟歌手演唱，以及熟悉旋律的听写。每个案例都先问你一个直觉题，再拆开关键线索，最后请你亲自动手改一版；你的改写会保存进作品夹。</p>
        </div>
        <div class="cases-head-stats">
          <div><b>${compCount}<small>/4</small></b><span>案例已完成</span></div>
          <div><b>${store.state.works.filter((w) => w.caseId).length}<small> 首</small></b><span>案例改写作品</span></div>
        </div>
      </header>
      ${caseCardsHTML()}
      ${fullCaseHTML(c)}
    </div>`;
    app.refreshTopbar();
    // 为案例 D 的听写键盘绑定
    if (c.id === 'D' && caseStage === 'rewrite') {
      const host = view.querySelector('[data-dkb]');
      if (host) {
        kbCleanup = bindKeyboard(host, { onPress: (pitch) => dictationPress(pitch), anchor: 60 });
      }
    }
  }

  /* ---------------- 案例 D 听写逻辑 ---------------- */
  function dictationCheck() {
    if (dict.slots.some((p) => p == null)) { dict.checked = false; return; }
    const correct = dict.slots.every((p, i) => p === D_TARGET[i]);
    dict.checked = true;
    dict.correct = correct;
    if (correct) {
      if (dict.lastWrongSig !== null) dict.lastWrongSig = null;
      announce('听写正确');
      return true;
    }
    const sig = dict.slots.join(',');
    if (dict.lastWrongSig !== sig) {
      dict.lastWrongSig = sig;
      const wrongCount = dict.slots.filter((p, i) => p !== D_TARGET[i]).length;
      recordError({ type: '顺序', detail: `案例 D 听写《小星星》第一句：填了 ${dict.slots.map(midiToName).join(' ')}，有 ${wrongCount} 格不对。目标 C C G G A A G。`, lessonId: null, skill: '案例 D · 熟悉旋律的听写', independent: true });
    }
    return false;
  }
  function dictationPress(pitch) {
    if (dict.correct) return;
    let idx = dict.selected;
    if (idx == null || idx < 0 || idx > 6) idx = dict.slots.findIndex((p) => p == null);
    if (idx < 0) idx = 0;
    dict.slots[idx] = pitch;
    dict.checked = false;
    // 自动跳到下一个空格
    let next = -1;
    for (let k = 1; k <= 7; k++) { const j = (idx + k) % 7; if (dict.slots[j] == null) { next = j; break; } }
    dict.selected = next >= 0 ? next : Math.min(6, idx + 1);
    noteAudio(pitch);
    dictationCheck();
    save();
    draw();
    toast(`第 ${idx + 1} 格填入 ${midiToName(pitch)}`, { type: 'info', duration: 1100 });
  }
  function dictationBack() {
    if (dict.correct) return;
    for (let i = 6; i >= 0; i--) {
      if (dict.slots[i] != null) {
        dict.slots[i] = null; dict.selected = i; dict.checked = false; dict.correct = false;
        save(); draw(); return;
      }
    }
  }
  function dictationReset() {
    if (dict.correct && dict.usedAnswer) { /* 允许重来 */ }
    dict.slots = Array(7).fill(null); dict.selected = 0; dict.checked = false; dict.correct = false; dict.lastWrongSig = null; dict.imported = null; dict.usedAnswer = false;
    save(); draw();
  }
  function dictationReveal() {
    dict.slots = D_TARGET.slice(); dict.correct = true; dict.usedAnswer = true; dict.checked = true; dict.selected = 6;
    recordError({ type: '顺序', detail: '案例 D 听写《小星星》第一句：填入了答案（跟练）。目标 C C G G A A G。', lessonId: null, skill: '案例 D · 熟悉旋律的听写', independent: true });
    save(); draw();
    toast('已填入 C C G G A A G。之后可以回来再自己听一遍。', { type: 'info', duration: 2800 });
  }
  function importDictationMidi(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseSMF(new Uint8Array(reader.result));
        const track = parsed.tracks.find((t) => t.notes && t.notes.length && !/drum|鼓/i.test(t.name || '')) || parsed.tracks.find((t) => t.notes && t.notes.length);
        if (!track || !track.notes.length) throw new Error('MIDI 里没有找到音符。');
        const notes = track.notes.slice().sort((a, b) => a.start - b.start);
        if (notes.length < 7) throw new Error(`这个 MIDI 只有 ${notes.length} 个音，听写需要至少 7 个音。`);
        dict.slots = notes.slice(0, 7).map((n) => n.pitch);
        dict.selected = 0; dict.checked = false; dict.correct = false; dict.lastWrongSig = null; dict.usedAnswer = false;
        dict.imported = `${file.name} · ${midiSummary(parsed)} · 取前 7 个音`;
        dictationCheck();
        save(); draw();
        toast(dict.correct ? '导入的 MIDI 前 7 个音与目标一致！' : '已读取前 7 个音，红色格还不对，可以点格后按琴键修。', { type: dict.correct ? 'success' : 'info', duration: 3200 });
      } catch (err) {
        toast(`导入 MIDI 失败：${err.message || '请确认它是标准 MIDI 文件'}`, { type: 'error', duration: 3600 });
      }
    };
    reader.onerror = () => toast('读取 MIDI 文件失败。', { type: 'error' });
    reader.readAsArrayBuffer(file);
  }

  /* ---------------- 保存与进度 ---------------- */
  function saveCaseWork() {
    if (workSaved) { toast('这个案例的作品已经保存过了。', { type: 'info' }); return; }
    const c = caseData();
    const r = c.rewrite;
    let events = null;
    if (r.type === 'dictation') {
      if (!dict.correct) { toast('先把听写填对，或者点“填入答案”，再来保存。', { type: 'info' }); return; }
      events = r.workEvents;
    } else {
      const opt = r.options.find((o) => o.id === r.correct);
      events = opt && (opt.workEvents || opt.events);
      if (!rewrite.correct) { toast('先选对改写版本，再保存作品。', { type: 'info' }); return; }
    }
    if (!events || !events.length) { toast('这个案例还没有可保存的成果。', { type: 'error' }); return; }
    try {
      const work = createWork({
        title: r.workTitle || `案例 ${c.id} · ${c.title}`, kind: r.workKind || 'melody',
        events: events.map((e) => ({ ...e })), bpm: r.workBpm || CASE_BPM[c.id] || 84, timeSig: [4, 4], key: 'C',
        sourceType: 'create', caseId: c.id, note: r.note || `案例 ${c.id} 改写作品`, lessonId: null,
      });
      workSaved = true; savedWorkId = work.id;
      const prev = caseProgress(c.id);
      store.state.progress.cases[c.id] = {
        ...prev, started: true, workId: work.id, completed: !!prev.completed,
        usedAnswer: c.id === 'D' ? !!dict.usedAnswer : false, updatedAt: Date.now(),
      };
      save();
      draw();
      toast(`案例 ${c.id} 作品已保存到作品夹：《${work.title}》。`, { type: 'success', duration: 3000 });
      announce('案例作品已保存');
    } catch (err) {
      toast(`保存案例作品失败：${err.message || '请再试一次'}`, { type: 'error' });
    }
  }

  function markCompleted() {
    const c = caseData();
    const prev = caseProgress(c.id);
    store.state.progress.cases[c.id] = {
      ...prev, started: true, completed: true, transferCorrect: true,
      workId: savedWorkId || prev.workId || null, completedAt: Date.now(), updatedAt: Date.now(),
      usedAnswer: c.id === 'D' ? !!dict.usedAnswer : !!prev.usedAnswer,
    };
    touchStreak();
    save();
    draw();
    toast(`案例 ${c.id}《${c.title}》完成！你的改写与拆解方法都留了下来。`, { type: 'success', duration: 3400 });
    announce('案例完成');
  }

  /* ---------------- 点击 ---------------- */
  function onClick(e) {
    if (disposed) return;
    const t = e.target;
    const c = caseData();
    const pick = (sel) => (t.closest ? t.closest(sel) : null);

    const selCase = pick('[data-case-select]');
    if (selCase) {
      if (selCase.dataset.caseSelect === selectedId) return;
      resetCase(selCase.dataset.caseSelect);
      const prog = store.state.progress.cases[selectedId] || (store.state.progress.cases[selectedId] = {});
      prog.started = true; prog.updatedAt = Date.now();
      save();
      draw();
      return;
    }
    const stageBtn = pick('[data-case-stage]');
    if (stageBtn) {
      const st = stageBtn.dataset.caseStage;
      if (STAGES.some(([id]) => id === st)) { caseStage = st; stopAudio(); draw(); }
      return;
    }
    if (pick('[data-case-stop]')) { stopAudio(); return; }

    // 猜
    const playGuess = pick('[data-case-play-guess]');
    if (playGuess) {
      const v = c.guess.variants[Number(playGuess.dataset.casePlayGuess)] || c.guess.variants[0];
      if (v) playEvents(v.events, { bpm: CASE_BPM[c.id] || 84, tailSeconds: 1.2 });
      return;
    }
    const guessBtn = pick('[data-case-guess]');
    if (guessBtn) {
      if (guess.correct) return;
      const i = Number(guessBtn.dataset.caseGuess);
      if (i === c.guess.answer) { guess.correct = true; guess.selected = i; guess.wrong = null; stopAudio(); draw(); }
      else {
        guess.wrong = i; guess.selected = i;
        recordError({ type: c.guess.errorType || '音高', detail: `案例 ${c.id} 先猜：选了「${c.guess.options[i]}」，正确是「${c.guess.options[c.guess.answer]}」。`, lessonId: null, skill: `案例 ${c.id} · ${c.title}`, independent: true });
        draw();
      }
      return;
    }

    // 拆
    const playTask = pick('[data-case-play-task]');
    if (playTask) {
      const i = Number(playTask.dataset.casePlayTask);
      const task = c.analyze[i];
      if (task && task.events) playEvents(task.events, { bpm: task.bpm || CASE_BPM[c.id] });
      return;
    }
    const taskOpt = pick('[data-case-task-opt]');
    if (taskOpt) {
      if (analyze.correct) return;
      const i = Math.max(0, Math.min(c.analyze.length - 1, analyze.idx));
      const task = c.analyze[i];
      const k = Number(taskOpt.dataset.caseTaskOpt);
      if (k === task.answer) {
        analyze.correct = true; analyze.selected = k; analyze.wrong = null;
        if (i === c.analyze.length - 1) analyze.done = true;
        stopAudio(); draw();
      } else {
        analyze.wrong = k; analyze.selected = k;
        recordError({ type: task.errorType || '音高', detail: `案例 ${c.id} 拆解第 ${i + 1} 条：选了「${task.options[k]}」，正确是「${task.options[task.answer]}」。`, lessonId: null, skill: `案例 ${c.id} · ${c.title}`, independent: true });
        draw();
      }
      return;
    }
    if (pick('[data-case-next-task]')) {
      analyze.idx = Math.min(c.analyze.length - 1, analyze.idx + 1);
      analyze.selected = null; analyze.wrong = null; analyze.correct = false;
      stopAudio(); draw();
      return;
    }

    // 改写（通用）
    const playRewrite = pick('[data-case-play-rewrite]');
    if (playRewrite) {
      const o = (c.rewrite.options || []).find((x) => x.id === playRewrite.dataset.casePlayRewrite);
      if (o) playEvents(o.events, { bpm: c.rewrite.workBpm || CASE_BPM[c.id] });
      return;
    }
    const chooseRewrite = pick('[data-case-choose-rewrite]');
    if (chooseRewrite) {
      if (rewrite.correct) return;
      const id = chooseRewrite.dataset.caseChooseRewrite;
      if (id === c.rewrite.correct) {
        rewrite.correct = true; rewrite.selected = id; rewrite.wrong = null;
        stopAudio(); draw();
      } else {
        rewrite.wrong = id; rewrite.selected = null;
        const o = (c.rewrite.options || []).find((x) => x.id === id);
        recordError({ type: c.rewrite.errorType || '顺序', detail: `案例 ${c.id} 改写：选了「${o ? o.label : id}」。`, lessonId: null, skill: `案例 ${c.id} · ${c.title}`, independent: true });
        draw();
      }
      return;
    }

    // 案例 D 听写
    if (pick('[data-dict-play]')) {
      playEvents(sevenEvents(), { bpm: 70, countIn: 2, tailSeconds: 1.0 });
      return;
    }
    if (pick('[data-dslot]')) {
      if (dict.correct) return;
      dict.selected = Number(pick('[data-dslot]').dataset.dslot);
      draw();
      return;
    }
    if (pick('[data-dict-back]')) { dictationBack(); return; }
    if (pick('[data-dict-reset]')) { dictationReset(); return; }
    if (pick('[data-dict-reveal]')) { dictationReveal(); return; }

    // 保存案例作品
    if (pick('[data-case-save]')) { saveCaseWork(); return; }

    // 迁移题
    const trBtn = pick('[data-case-transfer]');
    if (trBtn) {
      if (transfer.correct) return;
      const tr = c.rewrite.transfer;
      const k = Number(trBtn.dataset.caseTransfer);
      if (k === tr.answer) {
        transfer.correct = true; transfer.selected = k; transfer.wrong = null;
        markCompleted();
      } else {
        transfer.wrong = k; transfer.selected = k;
        recordError({ type: tr.errorType || '顺序', detail: `案例 ${c.id} 迁移题：选了「${tr.options[k]}」，正确是「${tr.options[tr.answer]}」。`, lessonId: null, skill: `案例 ${c.id} · ${c.title}`, independent: true });
        draw();
      }
      return;
    }
  }

  function onChange(e) {
    if (disposed) return;
    const t = e.target;
    if (t.matches && t.matches('[data-dict-midi]')) {
      importDictationMidi(t.files && t.files[0]);
    }
  }

  view.addEventListener('click', onClick);
  view.addEventListener('change', onChange);
  checkSaved();
  draw();

  function cleanup() {
    disposed = true;
    if (kbCleanup) { try { kbCleanup(); } catch (_) { /* 忽略 */ } }
    unbindKeyboards(view);
    stopAudio();
    view.removeEventListener('click', onClick);
    view.removeEventListener('change', onChange);
    try { app.engine.stopAll(); } catch (_) { /* 忽略 */ }
  }
  app.setPageCleanup(cleanup);
  return cleanup;
}
