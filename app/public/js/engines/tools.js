// 声芽 · 小工具类练习引擎：找键、移调、速度、重拍、全音半音

import { esc, icon, isTypingTarget, announce } from '../util.js';
import {
  ev, sortEvents, eventsEnd, midiToName, midiToSolfege, pcOf, isWhiteKey, shiftEvents,
  pcToSolfege, pcToName, midiToJianpuParts, durationSeconds,
} from '../music.js';
import {
  buildKeyboardHTML, buildRollHTML, buildJianpuHTML, markKeys, markKey, clearKeyMarkers,
  highlightByBeat, setRollPlayhead, bindKeyboard, setKeyActiveByEvents,
} from '../notation.js';
import {
  finishSolve, mountKeyboard, makeTransport, transportBlockHTML, resetTransports, bindFooter,
} from './core.js';

const EPS = 0.011;

function stepFnHelper() {}

/* ============================================================
 * 找键（keyfind）
 * ============================================================ */
export function mountKeyfind(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('keyfind');
  const state = slot.data;
  const tasks = cfg.tasks || [];
  const range = cfg.range || [55, 72];
  if (state.taskIndex == null) state.taskIndex = ctx.isSolved() ? tasks.length - 1 : 0;
  if (state.attempts == null) state.attempts = 0;
  if (ctx.isSolved()) state.solved = true;
  if (state.solved && state.stage !== 'done') state.stage = 'done';
  if (state.stage == null) state.stage = 'asking';
  let feedback = state.feedback || null;
  let labelsShown = cfg.labels !== false;
  let kbHost = null;

  function task() { return tasks[Math.min(state.taskIndex, tasks.length - 1)] || {}; }

  function feedbackHTML() {
    if (state.solved) {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '都找到了')}</b></div><p>${esc(cfg.explain || '你对琴键的位置越来越熟了。')}</p></div>`;
    }
    if (!feedback) return '';
    if (feedback.kind === 'correct') {
      const isLast = state.taskIndex >= tasks.length - 1;
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('check')}<b>找对了</b></div><p>${esc(feedback.text || '')}</p>${!isLast ? `<button type="button" class="btn btn-soft btn-sm" data-act="next-task">继续下一题 ${icon('arrowRight')}</button>` : ''}</div>`;
    }
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '再数一数')}</b></div><p>${esc(feedback.text || '')}</p></div>`;
  }

  function progressHTML() {
    return `<div class="quiz-progress"><div class="quiz-dots">${tasks.map((_, i) => `<span class="quiz-dot ${i < state.taskIndex ? 'is-done' : ''} ${i === state.taskIndex ? 'is-current' : ''} ${state.solved && i === state.taskIndex ? 'is-done' : ''}"></span>`).join('')}</div><span class="quiz-count">第 ${state.taskIndex + 1} / ${tasks.length} 题</span></div>`;
  }

  function fullHTML() {
    return `<div class="engine keyfind-engine ${state.solved ? 'is-solved' : ''}">
      ${tasks.length > 1 ? progressHTML() : ''}
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '找键')}</span>
        <div class="task-text">${esc(task().prompt || '')}</div>
      </div>
      <div class="keyfind-bar">
        ${cfg.labelToggle === false ? '' : `<button type="button" class="btn btn-ghost btn-sm" data-act="toggle-labels">${icon('keyboard')} ${labelsShown ? '隐藏音名再试' : '显示音名'}</button>`}
        <span class="micro-note">点击琴键作答，电脑键盘也可以。</span>
      </div>
      <div class="keyboard-host ${labelsShown ? '' : 'is-label-hidden'}" data-keyboard-host></div>
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function markTargetKey() {
    root.querySelectorAll('.kb-key').forEach((k) => k.classList.remove('is-good', 'is-bad', 'is-pair'));
    if (state.stage === 'done' || state.solved) {
      markKey(root, task().target, 'is-good', true);
    }
  }

  function bindFeedback() {
    const next = root.querySelector('[data-act="next-task"]');
    if (next) {
      next.addEventListener('click', () => {
        if (state.taskIndex >= tasks.length - 1) return;
        state.taskIndex += 1;
        state.stage = 'asking';
        feedback = null;
        state.feedback = null;
        ctx.touch();
        renderAll();
      });
    }
  }

  function onPress(pitch) {
    if (state.solved) return;
    const t = task();
    if (state.stage === 'done') {
      ctx.teacher.flashTip('这一题已经找对了，点“继续下一题”往前走吧。');
      return;
    }
    if (pitch === t.target) {
      state.stage = 'done';
      state.taskIndex = state.taskIndex;
      feedback = { kind: 'correct', text: t.explain || `这就是 ${midiToName(t.target)}（${midiToSolfege(t.target)}）。` };
      state.feedback = feedback;
      ctx.touch();
      markTargetKey();
      refreshUi();
      if (state.taskIndex >= tasks.length - 1) {
        solveNow();
      }
      ctx.refreshTeacher();
      return;
    }
    // 错误：给出精确反馈
    state.attempts = (state.attempts || 0) + 1;
    const from = t.from;
    const target = t.target;
    const dir = target > from ? '右' : '左';
    const steps = Math.abs(t.steps != null ? t.steps : target - from);
    let text;
    if (pcOf(pitch) === pcOf(target) && pitch !== target) {
      text = `音名对了，但音区不同：你点到的是 ${midiToName(pitch)}，目标是 ${midiToName(target)}。它们在相邻的八度里，再注意中央 C 的位置。`;
    } else if (pitch === from) {
      text = `这是起点 ${midiToName(from)}。题目要从这里向${dir}走 ${steps} 个半音，再点终点。`;
    } else {
      text = `你点到的是 ${midiToName(pitch)}（${midiToSolfege(pitch)}）。从 ${midiToName(from)} 向${dir}数 ${steps} 个半音，终点是哪个键？`;
    }
    feedback = { kind: 'wrong', title: '还不是这个键', text: `${text}${t.hint ? ' ' + t.hint : ''}` };
    state.feedback = feedback;
    ctx.touch();
    ctx.logError('音高', `找键题「${t.prompt}」点了 ${midiToName(pitch)}，目标 ${midiToName(target)}`);
    const oldBad = root.querySelectorAll('.kb-key.is-bad');
    oldBad.forEach((k) => k.classList.remove('is-bad'));
    markKey(root, pitch, 'is-bad', true);
    refreshUi();
    ctx.refreshTeacher();
  }

  function refreshUi() {
    const fb = root.querySelector('[data-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    bindFeedback();
    const dots = root.querySelectorAll('.quiz-dot');
    dots.forEach((d, i) => {
      d.classList.toggle('is-done', i < state.taskIndex || (state.stage === 'done'));
      d.classList.toggle('is-current', i === state.taskIndex);
    });
  }

  function solveNow() {
    if (state.solved) return;
    state.solved = true;
    state.solvedAt = Date.now();
    state.stage = 'done';
    feedback = { kind: 'correct', text: cfg.explain || '' };
    state.feedback = null;
    ctx.touch();
    refreshUi();
    markTargetKey();
    announce('找键完成');
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '都找到了',
      message: cfg.solvedMessage || '听一听这个键，再记住它在琴键上的位置。',
    });
    ctx.refreshTeacher();
  }

  function renderAll() {
    labelsShown = cfg.labels !== false;
    root.innerHTML = fullHTML();
    kbHost = root.querySelector('[data-keyboard-host]');
    mountKeyboard(ctx, kbHost, {
      lo: range[0], hi: range[1],
      labels: cfg.labels !== false,
      showKeymap: cfg.showKeymap !== false,
      soundDur: 0.6,
      onPress,
    });
    bindFeedback();
    const toggle = root.querySelector('[data-act="toggle-labels"]');
    if (toggle) {
      toggle.addEventListener('click', () => {
        labelsShown = !labelsShown;
        const host = root.querySelector('[data-keyboard-host]');
        if (host) host.classList.toggle('is-label-hidden', !labelsShown);
        toggle.innerHTML = `${icon('keyboard')} ${labelsShown ? '隐藏音名再试' : '显示音名'}`;
      });
    }
    markTargetKey();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '都找到了',
        message: cfg.solvedMessage || '听一听这个键，再记住它在琴键上的位置。',
      });
    }
  }

  renderAll();

  return {
    destroy() {},
    replay() {
      const t = task();
      if (t.from != null && t.target != null) {
        ctx.engine.playPreview([t.from, t.target], { timbre: ctx.timbre, step: 0.6, dur: 0.5 }).catch((err) => ctx.handleAudioError(err));
      }
    },
    revealAnswer() {
      if (state.solved || state.stage === 'done') return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      state.stage = 'done';
      feedback = { kind: 'correct', text: `答案是 ${midiToName(task().target)}（${midiToSolfege(task().target)}）。${task().explain || ''}` };
      state.feedback = feedback;
      ctx.touch();
      markTargetKey();
      refreshUi();
      if (state.taskIndex >= tasks.length - 1) solveNow();
      ctx.refreshTeacher();
    },
    getTip() {
      if (state.solved) return { title: '找键完成', text: cfg.explain || '找键时先认清黑键的分组，再找白键，会更快。' };
      if (feedback && feedback.kind === 'wrong') return { title: '再数一次', text: feedback.text };
      return { title: '看清黑键分组', text: cfg.tip || '两个黑键一组、三个黑键一组。先找到分组，再数左右相邻的白键；需要时点“隐藏音名”检验自己。' };
    },
    getDiagnostics() {
      return `找键题：${task().prompt || ''}\n当前第 ${state.taskIndex + 1}/${tasks.length} 题\n错误次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { question: task().prompt || '', taskIndex: state.taskIndex + 1, totalTasks: tasks.length, attempts: state.attempts || 0, range: range.map((p) => midiToName(p)) };
    },
    getVariants() { return null; },
  };
}

/* ============================================================
 * 整句移调（transpose）
 * ============================================================ */
function shiftWord(n) {
  if (n === 0) return '原处';
  if (n === 12) return '高八度';
  if (n === -12) return '低八度';
  return `${n > 0 ? '升高' : '降低'} ${Math.abs(n)} 个半音`;
}

export function mountTranspose(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('transpose');
  const state = slot.data;
  const phrase = sortEvents(cfg.phrase || []);
  const sizes = (cfg.stepSizes || [12]).slice();
  const targetOffset = Number(cfg.targetOffset) || 0;
  const roundTrip = !!cfg.roundTrip;
  const bpm = cfg.bpm || ctx.plan.bpm || 88;
  const timeSig = cfg.timeSig || ctx.plan.timeSig || [4, 4];
  if (ctx.isSolved()) {
    state.stage = roundTrip ? 2 : 1;
    state.shift = 0;
    state.solved = true;
  }
  if (state.shift == null) state.shift = 0;
  if (state.stage == null) state.stage = 0;
  if (state.attempts == null) state.attempts = 0;
  let feedback = state.feedback || null;
  let transport = null;

  function currentEvents() { return shiftEvents(phrase, { semitones: state.shift }); }

  function stageTarget() {
    if (!roundTrip) return targetOffset;
    return state.stage === 0 ? targetOffset : 0;
  }
  function stagePrompt() {
    if (state.solved) return cfg.task || '';
    if (!roundTrip) return cfg.task || '';
    if (state.stage === 0) return cfg.task || `把整句移调 ${shiftWord(targetOffset)}，先听一听。`;
    return cfg.returnPrompt || `再把整句移回原处，核对旋律轮廓有没有变化。`;
  }
  function nextOffsetText() {
    return roundTrip && state.stage === 1 ? '0 半音' : `${targetOffset} 半音`;
  }

  function feedbackHTML() {
    if (state.solved) {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '移调完成')}</b></div><p>${esc(cfg.explain || '整句一起移动，旋律的起伏轮廓不变，只是听起来更高或更低了。')}</p></div>`;
    }
    if (!feedback) return '';
    return `<div class="feedback-card is-${feedback.kind === 'correct' ? 'correct' : feedback.kind === 'info' ? 'info' : 'wrong'}"><div class="fb-head">${icon(feedback.kind === 'correct' ? 'check' : 'headphones')}<b>${esc(feedback.title || '')}</b></div><p>${esc(feedback.text || '')}</p></div>`;
  }

  function fullHTML() {
    const events = currentEvents();
    return `<div class="engine transpose-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '移调')}${roundTrip ? ` · 第 ${Math.min(state.stage + 1, 2)} / 2 步` : ''}</span>
        <div class="task-text">${stagePrompt()}</div>
      </div>
      <div class="transpose-status">
        <div class="shift-badge"><small>现在的移调量</small><b data-shift-label>${state.shift === 0 ? '原处' : `${state.shift > 0 ? '+' : ''}${state.shift} 半音`}</b><span>${shiftWord(state.shift)}</span></div>
        <div class="shift-controls">
          ${sizes.map((s) => `<button type="button" class="btn btn-ghost btn-sm" data-shift="-${s}" ${state.solved ? 'disabled' : ''}>${icon('arrowLeft')} ${s === 12 ? '降低八度' : `降低 ${s} 半音`}</button>`).join('')}
          ${sizes.slice().reverse().map((s) => `<button type="button" class="btn btn-soft btn-sm" data-shift="${s}" ${state.solved ? 'disabled' : ''}>${s === 12 ? '升高八度' : `升高 ${s} 半音`} ${icon('arrowRight')}</button>`).join('')}
        </div>
      </div>
      <div class="demo-view" data-transpose-view>${buildRollHTML(events, { beatWidth: 58, rowH: 21, timeSig, showNumbers: true })}</div>
      <div class="transpose-notes">${events.map((e, i) => `<span class="tag tag-soft">${esc(midiToName(e.pitch))} · ${esc(midiToSolfege(e.pitch))} · ${e.pitch}</span>`).join('')}</div>
      ${transportBlockHTML({ playText: '试听当前乐句', compact: true })}
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function applyHighlight(beat) {
    const host = root.querySelector('[data-transpose-view]');
    if (!host) return;
    const events = sortEvents(currentEvents());
    if (beat == null || beat < 0) { highlightByBeat(host, '.roll-note', [], null); setRollPlayhead(host, null); return; }
    highlightByBeat(host, '.roll-note', events, beat);
    setRollPlayhead(host, beat);
  }

  function refreshShiftUI() {
    const events = currentEvents();
    const label = root.querySelector('[data-shift-label]');
    if (label) label.textContent = state.shift === 0 ? '原处' : `${state.shift > 0 ? '+' : ''}${state.shift} 半音`;
    const host = root.querySelector('[data-transpose-view]');
    if (host) host.innerHTML = buildRollHTML(events, { beatWidth: 58, rowH: 21, timeSig, showNumbers: true });
    const notes = root.querySelector('.transpose-notes');
    if (notes) notes.innerHTML = events.map((e) => `<span class="tag tag-soft">${esc(midiToName(e.pitch))} · ${esc(midiToSolfege(e.pitch))} · ${e.pitch}</span>`).join('');
    const fb = root.querySelector('[data-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    if (transport) {
      if (transport.playing) transport.stop({ silent: true });
      transport.setEvents(events);
    }
    const taskText = root.querySelector('.task-text');
    if (taskText) taskText.innerHTML = stagePrompt();
  }

  function solveNow() {
    if (state.solved) return;
    state.solved = true;
    state.solvedAt = Date.now();
    if (!roundTrip) state.shift = targetOffset;
    else state.shift = 0;
    feedback = { kind: 'correct', text: cfg.explain || '整句移调后，旋律轮廓保持不变。' };
    state.feedback = null;
    ctx.touch();
    refreshShiftUI();
    if (transport) transport.stop({ silent: true });
    if (step.saveWork) {
      ctx.saveWork(step, {
        events: currentEvents(),
        bpm, timeSig, key: cfg.key || 'C',
        ...(step.saveWork.extra || {}),
      });
    }
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '移调完成',
      message: step.saveWork ? `已保存到作品夹《${step.saveWork.title}》。` : (cfg.solvedMessage || '整句一起移动，轮廓没有变。'),
    });
    ctx.refreshTeacher();
  }

  function onShift(delta) {
    if (state.solved) return;
    const before = state.shift;
    state.shift = Math.max(-36, Math.min(36, state.shift + delta));
    const target = stageTarget();
    // 超过目标但仍可退回
    if (state.shift === target) {
      state.attempts = state.attempts || 0;
      if (roundTrip && state.stage === 0) {
        state.stage = 1;
        feedback = { kind: 'correct', title: '第一次移动完成', text: `现在整句已经${shiftWord(targetOffset)}。接下来把它移回原处，只听轮廓，不急着看音名。` };
        state.feedback = feedback;
        ctx.touch();
        refreshShiftUI();
        ctx.refreshTeacher();
        return;
      }
      solveNow();
      return;
    }
    const diffToTarget = target - state.shift;
    if ((before < target && state.shift > target) || (before > target && state.shift < target)) {
      feedback = { kind: 'info', title: '走过头了', text: `目标是 ${nextOffsetText()}，现在是 ${state.shift} 半音。按相反方向的按钮退回去。` };
      state.feedback = feedback;
      state.attempts = (state.attempts || 0) + 1;
      ctx.touch();
      refreshShiftUI();
      ctx.refreshTeacher();
    } else {
      feedback = null;
      state.feedback = null;
      ctx.touch();
      refreshShiftUI();
      ctx.refreshTeacher();
    }
  }

  function bindControls() {
    root.querySelectorAll('[data-shift]').forEach((btn) => {
      btn.addEventListener('click', () => onShift(Number(btn.dataset.shift)));
    });
  }

  function renderAll() {
    resetTransports(ctx);
    root.innerHTML = fullHTML();
    bindControls();
    transport = makeTransport(ctx, root, {
      events: currentEvents(),
      bpm, timeSig,
      countIn: false,
      loop: false,
      playText: '试听当前乐句',
      onProgress: (beat, info) => { if (info && info.counting) return; applyHighlight(beat); },
      onEnd: () => applyHighlight(null),
      onStop: () => applyHighlight(null),
      onStep: (e, idx) => {
        const host = root.querySelector('[data-transpose-view]');
        if (!host) return;
        highlightByBeat(host, '.roll-note', [], null);
        const el = host.querySelector(`.roll-note[data-idx="${idx}"]`);
        if (el) el.classList.add('is-active');
        setRollPlayhead(host, e.start);
      },
      onError: (err) => ctx.handleAudioError(err),
    });
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '移调完成',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》。` : (cfg.solvedMessage || '整句一起移动，轮廓没有变。'),
      });
    }
  }

  renderAll();

  return {
    destroy() {},
    replay() { if (transport) transport.togglePlay(); },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      if (roundTrip) {
        if (state.stage === 0) {
          state.shift = targetOffset;
          state.stage = 1;
          feedback = { kind: 'correct', title: '第一次移动完成', text: `现在整句${shiftWord(targetOffset)}，接着把它移回原处。` };
          state.feedback = feedback;
          ctx.touch();
          refreshShiftUI();
          ctx.refreshTeacher();
          return;
        }
        state.shift = 0;
        solveNow();
        return;
      }
      state.shift = targetOffset;
      solveNow();
    },
    getTip() {
      if (state.solved) return { title: '移调完成', text: cfg.explain || '整句所有音一起移动相同的半音数，旋律的起伏轮廓就不会变。' };
      if (feedback && (feedback.kind === 'wrong' || feedback.kind === 'info')) return { title: feedback.title || '再试一次', text: feedback.text };
      const goal = roundTrip && state.stage === 1 ? '移回原处' : shiftWord(targetOffset);
      return { title: roundTrip && state.stage === 1 ? '再移回原处' : '整句一起动', text: cfg.tip || `用下面的按钮把整句一起${goal}。注意每个音都移动了相同的距离。` };
    },
    getDiagnostics() {
      return `移调题：${String(stagePrompt()).replace(/<[^>]+>/g, '')}\n目标移调量：${nextOffsetText()}\n当前移调量：${state.shift} 半音\n阶段：${state.stage + 1}/${roundTrip ? 2 : 1}`;
    },
    getAIContext() {
      return { task: String(stagePrompt()).replace(/<[^>]+>/g, ''), currentSemitoneShift: state.shift, targetSemitoneShift: stageTarget(), roundTrip, currentNotes: currentEvents().map((e) => ({ midi: e.pitch, name: midiToName(e.pitch) })) };
    },
    getVariants() {
      const a = shiftEvents(phrase, { semitones: 12 });
      const b = shiftEvents(phrase, { semitones: -12 });
      return [
        { label: '方案 A · 升高八度', desc: '整句升高 12 个半音，音更明亮，轮廓不变。', events: a, bpm },
        { label: '方案 B · 降低八度', desc: '整句降低 12 个半音，更沉稳温暖，轮廓不变。', events: b, bpm },
      ];
    },
  };
}

/* ============================================================
 * 速度 BPM（bpm）
 * ============================================================ */
function parseNum(text) {
  const s = String(text == null ? '' : text).trim().replace(/，/g, '.').replace(/。/g, '.');
  if (!s) return NaN;
  if (/^-?\d+\s*\/\s*\d+$/.test(s)) { const [a, b] = s.split('/').map((x) => Number(x.trim())); return b ? a / b : NaN; }
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

export function mountBpm(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('bpm');
  const state = slot.data;
  const phrase = sortEvents(cfg.phrase || []);
  const tasks = cfg.tasks || [];
  const presets = cfg.presets || [60, 90, 120];
  const timeSig = cfg.timeSig || ctx.plan.timeSig || [4, 4];
  if (state.bpm == null) state.bpm = Number(cfg.initialBpm) || 90;
  if (state.taskIndex == null) state.taskIndex = ctx.isSolved() ? tasks.length - 1 : 0;
  if (ctx.isSolved()) { state.solved = true; state.answeredThis = true; }
  if (state.answeredThis == null) state.answeredThis = false;
  let feedback = state.feedback || null;
  let transport = null;
  let lastWrongSig = null;

  function task() { return tasks[Math.min(state.taskIndex, tasks.length - 1)] || {}; }
  function answered() { return !!state.answeredThis || state.solved; }
  function curBpm() { return state.bpm; }

  function bpmInfoHTML() {
    const b = curBpm();
    return `<div class="bpm-info">
      <div><small>每分钟拍数</small><b>${b}</b><span>BPM</span></div>
      <div><small>每拍实际时长</small><b>${(60 / b).toFixed(2).replace(/0$/, '')}</b><span>秒</span></div>
      <div><small>4 拍一小节</small><b>${(240 / b).toFixed(2).replace(/0$/, '')}</b><span>秒</span></div>
    </div>`;
  }

  function feedbackHTML() {
    if (state.solved) {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '速度弄明白了')}</b></div><p>${esc(cfg.explain || 'BPM 是每分钟的拍数。速度变快时，音高和拍数不变，只是同样的拍数花更少的时间。')}</p></div>`;
    }
    if (!feedback) return '';
    if (feedback.kind === 'correct') {
      const isLast = state.taskIndex >= tasks.length - 1;
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('check')}<b>答对了</b></div><p>${esc(feedback.text || '')}</p>${!isLast ? `<button type="button" class="btn btn-soft btn-sm" data-act="next-task">继续 ${icon('arrowRight')}</button>` : ''}</div>`;
    }
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '再想一想')}</b></div><p>${esc(feedback.text || '')}</p></div>`;
  }

  function taskAnswerHTML() {
    if (answered()) return '';
    const t = task();
    if (t.type === 'number') {
      return `<div class="number-answer"><input type="text" inputmode="decimal" class="text-input num-input" data-num-input placeholder="${esc(t.placeholder || '输入数字')}" aria-label="答案输入框"><span class="num-unit">${esc(t.unit || '')}</span><button type="button" class="btn btn-primary" data-act="num-submit">确认答案</button></div>`;
    }
    if (t.type === 'choice') {
      return `<div class="option-list" data-task-options>${(t.options || []).map((opt, i) => `<button type="button" class="option-btn" data-opt="${i}"><span class="opt-mark">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span></button>`).join('')}</div>`;
    }
    if (t.type === 'setBpm') {
      return `<p class="micro-note">${icon('info')} 用上面的速度按钮把 BPM 调到 ${t.value}，听一听它变快还是变慢。</p>`;
    }
    return '';
  }

  function fullHTML() {
    const t = task();
    return `<div class="engine bpm-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '速度')}${tasks.length > 1 ? ` · 第 ${state.taskIndex + 1} / ${tasks.length} 小问` : ''}</span>
        <div class="task-text">${t.prompt || cfg.task || ''}</div>
      </div>
      <div class="bpm-board">
        <div class="bpm-controls">
          <button type="button" class="bpm-step" data-bpm-step="-5" aria-label="降低 5 BPM" ${state.solved ? 'disabled' : ''}>−5</button>
          ${presets.map((b) => `<button type="button" class="bpm-preset ${curBpm() === b ? 'is-on' : ''}" data-bpm="${b}" ${state.solved ? 'disabled' : ''}>${b}<small>BPM</small></button>`).join('')}
          <button type="button" class="bpm-step" data-bpm-step="5" aria-label="提高 5 BPM" ${state.solved ? 'disabled' : ''}>+5</button>
        </div>
        <div data-bpm-info>${bpmInfoHTML()}</div>
      </div>
      <div class="demo-view" data-bpm-view>${buildRollHTML(phrase, { beatWidth: 58, rowH: 21, timeSig, showNumbers: true })}</div>
      ${transportBlockHTML({ playText: '按这个速度听', compact: true })}
      ${taskAnswerHTML() ? `<div class="question-block">${taskAnswerHTML()}</div>` : ''}
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function applyHighlight(beat) {
    const host = root.querySelector('[data-bpm-view]');
    if (!host) return;
    if (beat == null || beat < 0) { highlightByBeat(host, '.roll-note', [], null); setRollPlayhead(host, null); return; }
    highlightByBeat(host, '.roll-note', phrase, beat);
    setRollPlayhead(host, beat);
  }

  function bindTaskArea() {
    const next = root.querySelector('[data-act="next-task"]');
    if (next) {
      next.addEventListener('click', () => {
        if (state.taskIndex >= tasks.length - 1) return;
        state.taskIndex += 1;
        state.answeredThis = false;
        feedback = null;
        state.feedback = null;
        ctx.touch();
        renderAll();
      });
    }
    root.querySelectorAll('[data-task-options] .option-btn').forEach((btn) => {
      btn.addEventListener('click', () => chooseTaskOption(Number(btn.dataset.opt)));
    });
    const numBtn = root.querySelector('[data-act="num-submit"]');
    if (numBtn) numBtn.addEventListener('click', submitNumber);
    const numInput = root.querySelector('[data-num-input]');
    if (numInput) numInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitNumber(); } });
  }

  function markTaskCorrect(text) {
    state.answeredThis = true;
    feedback = { kind: 'correct', text: text || task().explain || '正确。' };
    state.feedback = feedback;
    ctx.touch();
    const isLast = state.taskIndex >= tasks.length - 1;
    if (isLast) {
      state.solved = true;
      state.solvedAt = Date.now();
      if (step.saveWork) {
        ctx.saveWork(step, {
          events: phrase,
          bpm: curBpm(),
          timeSig,
          key: cfg.key || 'C',
          ...(step.saveWork.extra || {}),
        });
      }
      ctx.touch();
      updateTaskUI();
      if (transport) transport.stop({ silent: true });
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '速度弄明白了',
        message: step.saveWork ? `已保存《${step.saveWork.title}》，速度是 ${curBpm()} BPM。` : (cfg.solvedMessage || '速度改变时，音高与拍数保持不变。'),
      });
      ctx.refreshTeacher();
    } else {
      updateTaskUI();
      ctx.refreshTeacher();
    }
  }

  function updateTaskUI() {
    const fb = root.querySelector('[data-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    const floating = root.querySelector('.question-block');
    if (floating) floating.remove();
    // 移除旧的答题区后再插入新的（若有）
    const oldQ = root.querySelector('.question-block');
    if (oldQ) oldQ.remove();
    const taskHTML = taskAnswerHTML();
    if (taskHTML) {
      const wrap = document.createElement('div');
      wrap.className = 'question-block';
      wrap.innerHTML = taskHTML;
      const fbEl = root.querySelector('[data-feedback]');
      if (fbEl) fbEl.parentNode.insertBefore(wrap, fbEl);
    }
    const info = root.querySelector('[data-bpm-info]');
    if (info) info.innerHTML = bpmInfoHTML();
    root.querySelectorAll('[data-bpm]').forEach((b) => b.classList.toggle('is-on', Number(b.dataset.bpm) === curBpm()));
    root.querySelectorAll('[data-bpm]').forEach((b) => { b.disabled = !!state.solved; });
    root.querySelectorAll('[data-bpm-step]').forEach((b) => { b.disabled = !!state.solved; });
    bindTaskArea();
  }

  function changeBpm(newBpm) {
    if (state.solved) return;
    const b = Math.max(40, Math.min(200, Math.round(Number(newBpm) || 90)));
    state.bpm = b;
    if (transport) {
      if (transport.playing) transport.stop({ silent: true });
      transport.setBpm(b);
      if (ctx.engine.active) ctx.engine.stop();
    }
    let fbChanged = false;
    const t = task();
    if (!answered() && t.type === 'setBpm' && b === Number(t.value)) {
      markTaskCorrect(t.explain || `${b} BPM，每拍 ${(60 / b).toFixed(2)} 秒。`);
      return;
    }
    if (!answered() && t.type === 'setBpm') {
      feedback = { kind: 'info', title: '继续调速度', text: `题目要把速度调到 ${t.value} BPM，现在是 ${b} BPM。${b < t.value ? '点更高的预设，或按 +5。' : '点更低的预设，或按 −5。'}` };
      state.feedback = feedback;
      fbChanged = true;
    }
    ctx.touch();
    updateTaskUI();
    if (fbChanged) ctx.refreshTeacher();
  }

  function chooseTaskOption(i) {
    if (answered()) return;
    const t = task();
    if (i === t.answer) markTaskCorrect(t.explain || '');
    else {
      state.attempts = (state.attempts || 0) + 1;
      ctx.logError('节拍', `速度题选了「${t.options[i]}」`);
      feedback = { kind: 'wrong', title: '再听或再算一次', text: t.retryTip || '把速度、每拍秒数和总拍数分开想。速度变快，单拍时间变短，但音高与拍数不变。' };
      state.feedback = feedback;
      ctx.touch();
      updateTaskUI();
      ctx.refreshTeacher();
    }
  }

  function submitNumber() {
    if (answered()) return;
    const input = root.querySelector('[data-num-input]');
    if (!input) return;
    const t = task();
    const val = parseNum(input.value);
    if (!Number.isFinite(val)) { ctx.teacher.flashTip('请输入一个数字，例如 0.5。'); return; }
    if (Math.abs(val - Number(t.value)) < 0.0005) {
      markTaskCorrect(t.explain || '正确。');
    } else {
      state.attempts = (state.attempts || 0) + 1;
      state.wrongNumber = true;
      ctx.logError('节拍', `速度题填空：${input.value}，正确答案 ${t.value}${t.unit || ''}`);
      feedback = { kind: 'wrong', title: '再算一次', text: `${t.retryTip || '用 60 除以 BPM，得到每拍的秒数。'} 你填的是 ${input.value}。` };
      state.feedback = feedback;
      ctx.touch();
      updateTaskUI();
      ctx.refreshTeacher();
    }
  }

  function renderAll() {
    resetTransports(ctx);
    root.innerHTML = fullHTML();
    transport = makeTransport(ctx, root, {
      events: phrase,
      bpm: curBpm(),
      timeSig,
      countIn: false,
      loop: false,
      playText: '按这个速度听',
      compact: true,
      onProgress: (beat, info) => { if (info && info.counting) return; applyHighlight(beat); },
      onEnd: () => applyHighlight(null),
      onStop: () => applyHighlight(null),
      onStep: (e, idx) => {
        const host = root.querySelector('[data-bpm-view]');
        if (!host) return;
        highlightByBeat(host, '.roll-note', [], null);
        const el = host.querySelector(`.roll-note[data-idx="${idx}"]`);
        if (el) el.classList.add('is-active');
        setRollPlayhead(host, e.start);
      },
      onError: (err) => ctx.handleAudioError(err),
    });
    root.querySelectorAll('[data-bpm]').forEach((btn) => btn.addEventListener('click', () => changeBpm(Number(btn.dataset.bpm))));
    root.querySelectorAll('[data-bpm-step]').forEach((btn) => btn.addEventListener('click', () => changeBpm(curBpm() + Number(btn.dataset.bpmStep))));
    bindTaskArea();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '速度弄明白了',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》，速度是 ${curBpm()} BPM。` : (cfg.solvedMessage || '速度改变时，音高与拍数保持不变。'),
      });
    }
  }

  renderAll();

  return {
    destroy() {},
    replay() { if (transport) transport.togglePlay(); },
    revealAnswer() {
      if (state.solved || answered()) return;
      const t = task();
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      if (t.type === 'setBpm') { state.bpm = Number(t.value); }
      if (transport) transport.setBpm(state.bpm);
      markTaskCorrect(t.explain || '');
    },
    getTip() {
      if (state.solved) return { title: '速度弄明白了', text: cfg.explain || 'BPM 越大，拍子越快；但一句里有多少拍、每个音是什么音高，都不会因为速度改变。' };
      if (feedback && feedback.kind === 'wrong') return { title: feedback.title || '再算一次', text: feedback.text };
      return { title: task().type === 'setBpm' ? '先试着调一调' : '把两件事分开', text: cfg.tip || 'BPM 是“每分钟多少拍”。速度只改变快慢，不改变音高，也不改变一句里有几拍。' };
    },
    getDiagnostics() {
      return `速度题：${String(task().prompt || '').replace(/<[^>]+>/g, '')}\n当前 BPM：${curBpm()}\n每拍秒数：${(60 / curBpm()).toFixed(3)}\n小问：${state.taskIndex + 1}/${tasks.length}`;
    },
    getAIContext() {
      return { task: String(task().prompt || '').replace(/<[^>]+>/g, ''), currentBpm: curBpm(), beatsInPhrase: eventsEnd(phrase), taskIndex: state.taskIndex + 1, totalTasks: tasks.length, attempts: state.attempts || 0 };
    },
    getVariants() { return null; },
  };
}

/* ============================================================
 * 小节与强拍（accent）
 * ============================================================ */
export function mountAccent(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('accent');
  const state = slot.data;
  const beats = Number(cfg.beats) || 8;
  const barLength = Number(cfg.barLength) || 4;
  const target = (cfg.starts || []).slice().sort((a, b) => a - b);
  const bpm = cfg.bpm || ctx.plan.bpm || 84;
  if (!Array.isArray(state.marks)) state.marks = [];
  if (state.attempts == null) state.attempts = 0;
  if (ctx.isSolved()) state.solved = true;
  let feedback = state.feedback || null;
  let transport = null;
  let lastSig = null;

  function markedSet() { return new Set(state.marks); }
  function isSolvedTarget() {
    const set = markedSet();
    return set.size === target.length && target.every((x) => set.has(x));
  }
  function accentEvents() {
    const set = markedSet();
    const evs = [];
    for (let i = 0; i < beats; i++) {
      evs.push(ev(set.has(i) ? 39 : 37, i, 0.25, set.has(i) ? 0.92 : 0.45, 'drum', { drum: set.has(i) ? 'clap' : 'rim' }));
    }
    return evs;
  }
  function cleanEvents() { return accentEvents().map((e) => { const { drum, ...rest } = e; return rest; }); }

  function feedbackHTML() {
    if (state.solved) return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '第一拍标对了')}</b></div><p>${esc(cfg.explain || '4/4 拍里，每 4 拍的第一拍是强拍。')}</p></div>`;
    if (!feedback) return '';
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>${esc(feedback.title || '小提示')}</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '再数一数')}</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  function fullHTML() {
    const set = markedSet();
    const bars = Math.ceil(beats / barLength);
    return `<div class="engine accent-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '小节与拍号')} · ${beats} 拍</span>
        <div class="task-text">${cfg.task || `这是一段连续 ${beats} 拍。点亮第 ${target.map((x) => x + 1).join('、')} 拍，标出每个小节的第一拍。`}</div>
      </div>
      <div class="accent-board" data-accent>
        ${Array.from({ length: beats }, (_, i) => (i > 0 && i % barLength === 0 ? `<span class="accent-gap" aria-hidden="true"></span>` : '') + `<button type="button" class="accent-beat ${set.has(i) ? 'is-marked' : ''}" data-beat="${i}" aria-pressed="${set.has(i)}" aria-label="第 ${i + 1} 拍${set.has(i) ? '，已标为第一拍' : ''}" ${state.solved ? 'disabled' : ''}><span class="ab-index">${i + 1}</span><span class="ab-mark">${set.has(i) ? icon('star') + ' 第一拍' : '点我标记'}</span></button>`).join('')}
      </div>
      <div class="accent-legend"><span class="tag tag-soft">共 ${bars} 小节</span><span class="tag tag-soft">每小节 ${barLength} 拍</span><span class="micro-note">已标记 ${state.marks.length} 拍</span></div>
      ${transportBlockHTML({ playText: '听我标的拍点', compact: true })}
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function clearPlayhead() {
    root.querySelectorAll('.accent-beat.is-playing').forEach((el) => el.classList.remove('is-playing'));
  }
  function applyHighlight(beat) {
    clearPlayhead();
    if (beat == null || beat < 0 || beat >= beats + 0.001) return;
    const idx = Math.floor(beat + 1e-6);
    const el = root.querySelector(`.accent-beat[data-beat="${idx}"]`);
    if (el) el.classList.add('is-playing');
  }

  function refreshUI() {
    const host = root.querySelector('[data-accent]');
    if (host) {
      // 重新渲染拍点按钮，保留滚动
      const set = markedSet();
      host.querySelectorAll('.accent-beat').forEach((btn) => {
        const i = Number(btn.dataset.beat);
        btn.classList.toggle('is-marked', set.has(i));
        btn.setAttribute('aria-pressed', String(set.has(i)));
        btn.disabled = !!state.solved;
        const mark = btn.querySelector('.ab-mark');
        if (mark) mark.innerHTML = set.has(i) ? `${icon('star')} 第一拍` : '点我标记';
      });
    }
    const fb = root.querySelector('[data-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    const len = root.querySelector('.accent-legend .micro-note');
    if (len) len.textContent = `已标记 ${state.marks.length} 拍`;
    if (transport) {
      if (transport.playing) transport.stop({ silent: true });
      transport.setEvents(cleanEvents());
    }
  }

  function solveNow() {
    if (state.solved) return;
    state.solved = true;
    state.solvedAt = Date.now();
    ctx.touch();
    refreshUI();
    announce('重拍标记正确');
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '第一拍标对了',
      message: cfg.solvedMessage || '听一听：每个小节的第一拍更重，后面三拍像在向它走回来。',
    });
    ctx.refreshTeacher();
  }

  function toggleBeat(i) {
    if (state.solved) return;
    const set = markedSet();
    if (set.has(i)) set.delete(i); else set.add(i);
    state.marks = Array.from(set).sort((a, b) => a - b);
    feedback = null;
    state.feedback = null;
    ctx.touch();
    if (transport && transport.playing) transport.stop({ silent: true });
    // 立即试听一下这一拍是重还是轻
    ctx.playOne(set.has(i) ? 39 : 37, { dur: 0.18, vel: set.has(i) ? 0.9 : 0.42, instrument: 'drum', track: 'drum', reverb: 0.06 });
    if (transport) transport.setEvents(cleanEvents());
    refreshUI();
    if (isSolvedTarget()) { solveNow(); return; }
    const barCount = target.length;
    if (state.marks.length >= barCount) {
      const sig = state.marks.join(',');
      if (sig !== lastSig) {
        lastSig = sig;
        state.attempts = (state.attempts || 0) + 1;
        const wrong = state.marks.filter((x) => !target.includes(x));
        const missing = target.filter((x) => !state.marks.includes(x));
        ctx.logError('节拍', `标第一拍：标了 ${state.marks.map((x) => x + 1).join('、')}，目标 ${target.map((x) => x + 1).join('、')}`);
        feedback = { kind: 'wrong', title: '重拍的位置再数一数', text: `每 ${barLength} 拍重新开始一个小节，所以第一拍在第 1、${1 + barLength}、${1 + barLength * 2}… 拍。${wrong.length ? `第 ${wrong.map((x) => x + 1).join('、')} 拍不是小节开头。` : ''}${missing.length ? `还差第 ${missing.map((x) => x + 1).join('、')} 拍没标。` : ''}点已标亮的拍子可以取消。` };
        state.feedback = feedback;
        updateFeedbackOnly();
        ctx.refreshTeacher();
      }
    }
  }

  function updateFeedbackOnly() {
    const fb = root.querySelector('[data-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    const len = root.querySelector('.accent-legend .micro-note');
    if (len) len.textContent = `已标记 ${state.marks.length} 拍`;
  }

  function bindBoard() {
    root.querySelectorAll('.accent-beat').forEach((btn) => btn.addEventListener('click', () => toggleBeat(Number(btn.dataset.beat))));
  }

  function renderAll() {
    resetTransports(ctx);
    root.innerHTML = fullHTML();
    bindBoard();
    transport = makeTransport(ctx, root, {
      events: cleanEvents(),
      bpm, timeSig: [barLength, 4],
      countIn: true,
      loop: false,
      playText: '听我标的拍点',
      compact: true,
      onProgress: (beat, info) => { if (info && info.counting) { clearPlayhead(); return; } applyHighlight(beat); },
      onEnd: () => clearPlayhead(),
      onStop: () => clearPlayhead(),
      onStep: (e) => applyHighlight(e.start),
      onError: (err) => ctx.handleAudioError(err),
    });
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '第一拍标对了',
        message: cfg.solvedMessage || '听一听：每个小节的第一拍更重，后面三拍像在向它走回来。',
      });
    }
  }

  renderAll();

  return {
    destroy() {},
    replay() { if (transport) transport.togglePlay(); },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      state.marks = target.slice();
      feedback = null;
      state.feedback = null;
      ctx.touch();
      refreshUI();
      solveNow();
    },
    getTip() {
      if (state.solved) return { title: '第一拍标对了', text: cfg.explain || '每个小节从第一拍重新开始，所以重拍每隔固定拍数出现一次。' };
      if (feedback && feedback.kind === 'wrong') return { title: '按小节数', text: feedback.text };
      return { title: '从 1 开始，每 4 拍一次', text: cfg.tip || `用数数的方法：1、2、3、4 / 1、2、3、4。每个“1”就是小节的第一拍。` };
    },
    getDiagnostics() {
      return `拍点标记：${beats} 拍，每小节 ${barLength} 拍\n已标拍：${state.marks.map((x) => x + 1).join('、') || '无'}\n错误次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { task: String(cfg.task || '').replace(/<[^>]+>/g, ''), totalBeats: beats, beatsPerBar: barLength, markedBeats: state.marks.map((x) => x + 1), attempts: state.attempts || 0 };
    },
    getVariants() { return null; },
  };
}

/* ============================================================
 * 全音与半音（scale）
 * ============================================================ */
export function mountScale(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('scale');
  const state = slot.data;
  const questions = cfg.questions || [];
  const labels = cfg.labels !== false;
  const showNames = cfg.showPairNames !== false && labels;
  if (state.qIndex == null) state.qIndex = ctx.isSolved() ? questions.length - 1 : 0;
  if (state.answeredThis == null) state.answeredThis = !!ctx.isSolved();
  if (state.attempts == null) state.attempts = 0;
  if (ctx.isSolved()) state.solved = true;
  let feedback = state.feedback || null;
  let kbHost = null;
  let scaleController = null;
  let runId = 0;

  function q() { return questions[Math.min(state.qIndex, questions.length - 1)] || {}; }

  function feedbackHTML() {
    if (state.solved) return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '全音半音分清了')}</b></div><p>${esc(cfg.explain || 'C 大调的音阶顺序是：全、全、半、全、全、全、半。第七级 Si 到高一级 Do 只隔半音，听起来特别想回家。')}</p><button type="button" class="btn btn-soft btn-sm" data-act="play-scale">${icon('play')} 听 C 大调音阶与 7→1</button></div>`;
    if (!feedback) return '';
    if (feedback.kind === 'correct') {
      const isLast = state.qIndex >= questions.length - 1;
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('check')}<b>对了，是${esc(q().answer)}</b></div><p>${esc(feedback.text || '')}</p>${!isLast ? `<button type="button" class="btn btn-soft btn-sm" data-act="next-q">下一组 ${icon('arrowRight')}</button>` : ''}</div>`;
    }
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>再听一次距离</b></div><p>${esc(feedback.text || '')}</p></div>`;
  }

  function pairEvents() {
    const cur = q();
    return [ev(cur.from, 0, 1, 0.8, 'melody'), ev(cur.to, 1, 1.0, 0.8, 'melody')];
  }

  function fullHTML() {
    const cur = q();
    return `<div class="engine scale-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '全音与半音')} · 第 ${state.qIndex + 1} / ${questions.length} 组</span>
        <div class="task-text">${cfg.task || '听一听这两个相邻的音，再判断它们是全音还是半音。'}</div>
      </div>
      <div class="scale-pair-head">
        <span class="pair-label">第 ${state.qIndex + 1} 组：<b>${showNames || labels ? `${esc(midiToName(cur.from))} → ${esc(midiToName(cur.to))}` : '相邻的两个键'}</b></span>
        <button type="button" class="btn btn-soft btn-sm" data-act="play-pair">${icon('play')} 听这组相邻音</button>
      </div>
      <div class="keyboard-host" data-keyboard-host></div>
      <div class="pair-actions">
        <button type="button" class="option-btn big-choice" data-answer="全音" ${state.answeredThis || state.solved ? 'disabled' : ''}><span class="opt-mark">全</span><span><b>全音</b><small>中间还藏着一颗黑键（2 个半音）</small></span></button>
        <button type="button" class="option-btn big-choice" data-answer="半音" ${state.answeredThis || state.solved ? 'disabled' : ''}><span class="opt-mark">半</span><span><b>半音</b><small>两颗键紧挨着，中间没有别的键（1 个半音）</small></span></button>
      </div>
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function applyPairHighlight(beat) {
    if (beat == null || beat < 0) { clearKeyMarkers(root, 'is-active'); return; }
    const cur = q();
    clearKeyMarkers(root, 'is-active');
    if (beat < 1) markKey(root, cur.from, 'is-active', true);
    else if (beat < 2.05) markKey(root, cur.to, 'is-active', true);
  }

  function playPair() {
    const cur = q();
    const id = ++runId;
    clearKeyMarkers(root, 'is-active', true);
    ctx.engine.play(pairEvents(), {
      bpm: 84, timbre: ctx.timbre, countIn: 0, tailSeconds: 0.25, reverb: 0.1,
    }, {
      onProgress: (beat) => { if (id === runId) applyPairHighlight(beat); },
      onEnd: () => { if (id === runId) clearKeyMarkers(root, 'is-active'); },
    }).catch((err) => { if (id === runId) ctx.handleAudioError(err); });
  }

  function playScale() {
    const id = ++runId;
    // 构造 C 大调音阶上下行 + 7→1
    const scale = [];
    const keyPc = cfg.keyPc || 0;
    const base = 60 + keyPc;
    const offs = [0, 2, 4, 5, 7, 9, 11, 12];
    offs.forEach((o, i) => scale.push(ev(base + o, i * 0.75, 0.72, 0.8, 'melody')));
    scale.push(ev(base + 11, 6.5, 0.5, 0.72, 'melody'));
    scale.push(ev(base + 12, 7.0, 1.2, 0.86, 'melody'));
    clearKeyMarkers(root, 'is-active');
    const total = 8.25;
    ctx.engine.play(scale, { bpm: 96, timbre: cfg.scaleTimbre || ctx.timbre, countIn: 0, tailSeconds: 0.35, reverb: 0.12 }, {
      onProgress: (beat) => {
        if (id !== runId) return;
        if (beat < 0) return;
        clearKeyMarkers(root, 'is-active');
        const idx = Math.floor(beat / 0.75);
        if (idx < 8) markKey(root, base + offs[idx], 'is-active', true);
        else if (idx === 8) markKey(root, base + 11, 'is-active', true);
        else if (idx === 9) markKey(root, base + 12, 'is-active', true);
      },
      onEnd: () => { if (id === runId) clearKeyMarkers(root, 'is-active'); },
    }).catch((err) => { if (id === runId) ctx.handleAudioError(err); });
  }

  function markPair() {
    root.querySelectorAll('.kb-key').forEach((k) => k.classList.remove('is-pair', 'is-active'));
    if (!state.answeredThis && !state.solved) markKeys(root, [q().from, q().to], 'is-pair');
  }

  function bindArea() {
    const playPairBtn = root.querySelector('[data-act="play-pair"]');
    if (playPairBtn) playPairBtn.addEventListener('click', playPair);
    const playScaleBtn = root.querySelector('[data-act="play-scale"]');
    if (playScaleBtn) playScaleBtn.addEventListener('click', playScale);
    const next = root.querySelector('[data-act="next-q"]');
    if (next) next.addEventListener('click', () => {
      if (state.qIndex >= questions.length - 1) return;
      state.qIndex += 1;
      state.answeredThis = false;
      feedback = null;
      state.feedback = null;
      ctx.touch();
      renderAll();
    });
    root.querySelectorAll('[data-answer]').forEach((btn) => btn.addEventListener('click', () => answer(btn.dataset.answer)));
  }

  function answer(val) {
    if (state.answeredThis || state.solved) return;
    const cur = q();
    if (val === cur.answer) {
      state.answeredThis = true;
      feedback = { kind: 'correct', text: cur.explain || (val === '全音' ? '全音相隔 2 个半音，中间藏着一颗黑键。' : '半音相隔 1 个半音，两个键紧挨着。') };
      state.feedback = feedback;
      ctx.touch();
      if (state.qIndex >= questions.length - 1) {
        state.solved = true;
        state.solvedAt = Date.now();
        ctx.touch();
        updateArea();
        finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
          title: cfg.successTitle || '全音半音分清了',
          message: cfg.solvedMessage || '再听一次音阶，注意最后的 7 到 1 只有半音，却最想回到主音。',
        });
        ctx.refreshTeacher();
      } else {
        updateArea();
        ctx.refreshTeacher();
      }
    } else {
      state.attempts = (state.attempts || 0) + 1;
      ctx.logError('音高', `全音半音判断：「${midiToName(cur.from)} → ${midiToName(cur.to)}」选了${val}，正确是${cur.answer}`);
      feedback = { kind: 'wrong', title: '再听一次距离', text: `${val === '全音' ? '如果两颗键紧挨着、中间没有别的键，那是半音。' : '如果两颗键中间还隔着一颗黑键，那是全音。'} 再点“听这组相邻音”，眼睛跟着琴键亮起的位置看。` };
      state.feedback = feedback;
      ctx.touch();
      updateArea();
      ctx.refreshTeacher();
    }
  }

  function updateArea() {
    const fb = root.querySelector('[data-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    root.querySelectorAll('[data-answer]').forEach((b) => { b.disabled = !!(state.answeredThis || state.solved); });
    bindArea();
  }

  function renderAll() {
    runId++;
    clearKeyMarkers(root, 'is-active');
    root.innerHTML = fullHTML();
    kbHost = root.querySelector('[data-keyboard-host]');
    const cur = q();
    const lo = Math.max(36, Math.min(cur.from, cur.to) - (labels ? 3 : 2));
    const hi = Math.min(84, Math.max(cur.from, cur.to) + (labels ? 4 : 2));
    // 保证起止是白键范围，方便看到相邻关系
    let useLo = lo; while (useLo > 36 && !isWhiteKey(useLo)) useLo--;
    let useHi = hi; while (useHi < 84 && !isWhiteKey(useHi)) useHi++;
    mountKeyboard(ctx, kbHost, { lo: useLo, hi: useHi, labels, showKeymap: false, soundDur: 0.55, onPress: () => {} });
    markPair();
    bindArea();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '全音半音分清了',
        message: cfg.solvedMessage || '再听一次音阶，注意最后的 7 到 1 只有半音，却最想回到主音。',
      });
    }
  }

  renderAll();

  return {
    destroy() { runId++; clearKeyMarkers(root, 'is-active'); },
    replay() { playPair(); },
    revealAnswer() {
      if (state.answeredThis || state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      answer(q().answer);
    },
    getTip() {
      if (state.solved) return { title: '全音半音分清了', text: cfg.explain || '在 C 大调里，Mi→Fa 和 Si→Do 是半音，其余相邻级都是全音。' };
      if (feedback && feedback.kind === 'wrong') return { title: '看琴键的距离', text: feedback.text };
      return { title: '看两颗键之间有没有黑键', text: cfg.tip || '先听，再看高亮的两颗键：紧挨着的是半音；中间还隔着一颗黑键的是全音。' };
    },
    getDiagnostics() {
      return `全音半音判断：第 ${state.qIndex + 1}/${questions.length} 组（${midiToName(q().from)} → ${midiToName(q().to)}）\n错误次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { task: String(cfg.task || '').replace(/<[^>]+>/g, ''), questionIndex: state.qIndex + 1, totalQuestions: questions.length, attempts: state.attempts || 0, revealed: !!state.usedAnswer };
    },
    getVariants() { return null; },
  };
}
