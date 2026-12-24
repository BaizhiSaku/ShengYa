// 声芽 · 固定格子填音引擎（琴键 / 电脑键盘 / 退格撤回 / 逐格定位反馈）

import { esc, icon, isTypingTarget, announce } from '../util.js';
import {
  midiToName, midiToSolfege, midiToJianpuParts, ev, sortEvents, eventsEnd, pcOf,
} from '../music.js';
import { finishSolve, mountKeyboard, bindFooter, pointerLabel } from './core.js';

function cellHTML(pitch, i, opts) {
  const fixed = !!(opts.prefilled && Object.prototype.hasOwnProperty.call(opts.prefilled, i));
  const empty = pitch == null;
  const parts = empty ? null : midiToJianpuParts(pitch, opts.keyPc || 0);
  const showName = opts.cellShowNames !== false;
  return `<button type="button" class="pitch-cell ${empty ? 'is-empty' : 'is-filled'} ${fixed ? 'is-given' : ''}" data-cell="${i}" aria-label="第 ${i + 1} 格${empty ? '，空' : `，${midiToName(pitch)} ${midiToSolfege(pitch)}`}${fixed ? '，已给定' : ''}">
    <span class="cell-index">${i + 1}${fixed ? ' · 已给' : ''}</span>
    ${empty ? `<span class="cell-empty">${fixed ? '…' : '空'}</span><span class="cell-sub">${fixed ? '给定音' : '选中后按琴键'}</span>` : `
      ${showName ? `<span class="cell-sol">${esc(midiToSolfege(pitch))}</span><span class="cell-name">${esc(midiToName(pitch))} · ${parts.accidental}${parts.degree}</span>` : `<span class="cell-sol">●</span><span class="cell-name">已填入</span>`}
      <span class="cell-midi">${pitch}</span>`}
  </button>`;
}

export function mountBuild(ctx, step) {
  const cfg = step.config || {};
  const target = (cfg.target || []).map((p) => Number(p) || 0);
  const prefilled = cfg.prefilled || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('build');
  const state = slot.data;
  const unit = cfg.unit || 1;
  const bpm = cfg.bpm || ctx.plan.bpm || 80;
  const timeSig = cfg.timeSig || ctx.plan.timeSig || [4, 4];
  const range = cfg.range || [Math.max(48, Math.min(...target) - 2), Math.min(84, Math.max(...target) + 2)];
  const keyPc = cfg.keyPc || 0;
  if (!Array.isArray(state.cells) || state.cells.length !== target.length) {
    state.cells = target.map((p, i) => (Object.prototype.hasOwnProperty.call(prefilled, i) ? prefilled[i] : null));
  }
  if (state.selected == null) {
    const firstEmpty = state.cells.findIndex((p, i) => p == null && !Object.prototype.hasOwnProperty.call(prefilled, i));
    state.selected = firstEmpty >= 0 ? firstEmpty : 0;
  }
  if (state.attempts == null) state.attempts = 0;
  if (state.solved == null) state.solved = !!ctx.isSolved();

  let keyboardHost;
  let cellsEl;

  function filledEvents() {
    return state.cells.map((p, i) => (p == null ? null : ev(p, i * unit, unit, 0.82, 'melody'))).filter(Boolean);
  }

  function targetEvents() {
    return target.map((p, i) => ev(p, i * unit, unit, 0.82, 'melody'));
  }

  function allFilled() {
    return state.cells.every((p) => p != null);
  }

  function isCorrect() {
    return state.cells.length === target.length && state.cells.every((p, i) => p === target[i]);
  }

  function cellsHTML() {
    return state.cells.map((p, i) => {
      const fixed = Object.prototype.hasOwnProperty.call(prefilled, i);
      let extra = '';
      if (state.selected === i && !state.solved) extra += ' is-selected';
      if (state.solved && p === target[i]) extra += ' is-good';
      if (state.lastWrongSig && !state.solved) {
        const firstBad = state.cells.findIndex((v, k) => v !== target[k]);
        if (firstBad === i && allFilled()) extra += ' is-bad';
      }
      const html = cellHTML(p, i, { prefilled, keyPc, cellShowNames: cfg.cellShowNames });
      return html.replace('class="pitch-cell', `class="pitch-cell${extra}`);
    }).join('');
  }

  function feedbackHTML() {
    if (state.solved) {
      return `<div class="feedback-card is-correct">
        <div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '拼对了')}</b></div>
        <p>${esc(cfg.explain || `这一串音是：${target.map((p) => `${midiToName(p)} ${midiToSolfege(p)}`).join(' · ')}。`)}</p>
        ${cfg.afterNote ? `<p class="micro-note">${esc(cfg.afterNote)}</p>` : ''}
      </div>`;
    }
    if (allFilled() && !isCorrect()) {
      const bad = state.cells.findIndex((p, i) => p !== target[i]);
      const cur = state.cells[bad];
      const want = target[bad];
      const diff = want - cur;
      let detail = `第 ${bad + 1} 格现在是 ${midiToName(cur)}（${midiToSolfege(cur)}），目标需要 ${midiToName(want)}（${midiToSolfege(want)}）。`;
      if (diff === 0) detail = `第 ${bad + 1} 格的位置还需要调整。`;
      else if (Math.abs(diff) === 1) detail += `只需往${diff > 0 ? '右' : '左'}挪一个键。`;
      else if (Math.abs(diff) === 2) detail += `往${diff > 0 ? '右' : '左'}挪两个键，中间会经过一个黑键。`;
      else detail += `往${diff > 0 ? '右' : '左'}找 ${Math.abs(diff)} 个半音。`;
      return `<div class="feedback-card is-wrong">
        <div class="fb-head">${icon('headphones')}<b>只差一格，先改这一格</b></div>
        <p>${esc(detail)}</p>
        ${cfg.retryTip ? `<p class="micro-note">${esc(cfg.retryTip)}</p>` : ''}
        <div class="fb-actions"><button type="button" class="btn btn-ghost btn-sm" data-act="play-target">${icon('play')} 听一听目标</button></div>
      </div>`;
    }
    if (state.attempts > 0 && state.lastWrongSig) {
      return `<div class="feedback-card is-wrong"><p>刚才的填写还不对。点击格子选中，再按琴键替换；退格键可以撤回。</p></div>`;
    }
    return '';
  }

  function fullHTML() {
    return `<div class="engine build-engine">
      <div class="task-card">
        <span class="task-tag">${esc(cfg.stageTag || step.title || '轮到你')}</span>
        <div class="task-text">${cfg.task || '按顺序把格子填满。'}</div>
        ${cfg.subtask ? `<p class="task-sub">${esc(cfg.subtask)}</p>` : ''}
      </div>
      <div class="pitch-cells" data-cells style="--cells:${target.length}" role="group" aria-label="填写格子">${cellsHTML()}</div>
      <div class="cell-help">${icon('info')} 点格子选中；按琴键或电脑键盘填音；<kbd>Backspace</kbd> 撤回。点已填的格子可以替换。</div>
      <div class="keyboard-host" data-keyboard-host></div>
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function refreshCells() {
    if (!cellsEl) return;
    cellsEl.innerHTML = cellsHTML();
    bindCells();
  }

  function refreshFeedback() {
    const fb = root.querySelector('[data-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    bindFeedback();
  }

  function bindFeedback() {
    const btn = root.querySelector('[data-act="play-target"]');
    if (btn && !btn._sgaFB) {
      btn._sgaFB = true;
      btn.addEventListener('click', () => playTarget());
    }
  }

  async function playTarget() {
    try {
      await ctx.engine.play(targetEvents(), { bpm, timeSig, timbre: ctx.timbre, countIn: 2, tailSeconds: 0.35 }, {});
    } catch (err) { ctx.handleAudioError(err); }
  }

  function maybeCheck() {
    if (state.solved) return;
    if (!allFilled()) {
      if (state.lastWrongSig) { state.lastWrongSig = null; }
      return;
    }
    if (isCorrect()) {
      solveNow();
      return;
    }
    const sig = state.cells.join(',');
    if (state.lastWrongSig !== sig) {
      state.lastWrongSig = sig;
      state.attempts = (state.attempts || 0) + 1;
      const firstBad = state.cells.findIndex((p, i) => p !== target[i]);
      const sameSet = [...state.cells].sort((a, b) => a - b).join(',') === [...target].sort((a, b) => a - b).join(',');
      ctx.logError(sameSet ? '顺序' : '音高', `填音第 ${firstBad + 1} 格写成 ${midiToName(state.cells[firstBad])}，目标为 ${midiToName(target[firstBad])}`);
      ctx.touch();
      refreshFeedback();
      ctx.refreshTeacher();
    } else {
      refreshFeedback();
    }
  }

  function solveNow() {
    if (state.solved) return;
    state.solved = true;
    state.solvedAt = Date.now();
    ctx.touch();
    const events = targetEvents();
    let work = null;
    if (step.saveWork) {
      work = ctx.saveWork(step, {
        events: events.map((e) => ({ ...e, lyrics: '' })),
        bpm,
        timeSig,
        key: cfg.key || 'C',
        ...(step.saveWork.extra || {}),
      });
    }
    refreshCells();
    refreshFeedback();
    announce('填写正确');
    finishSolve(ctx, {}, {
      title: cfg.successTitle || '拼对了',
      message: step.saveWork ? `已保存到作品夹《${step.saveWork.title}》。` : (cfg.solvedMessage || '格子全部正确。'),
    });
    ctx.refreshTeacher();
  }

  function advanceSelection(from) {
    const start = from + 1;
    for (let k = 0; k < target.length; k++) {
      const i = (start + k) % target.length;
      const fixed = Object.prototype.hasOwnProperty.call(prefilled, i);
      if (!fixed && state.cells[i] == null) { state.selected = i; return; }
    }
    // 没有空格后，保持当前选中，方便替换
    state.selected = from;
  }

  function onKey(pitch) {
    if (state.solved) return;
    let idx = state.selected;
    if (idx == null || Object.prototype.hasOwnProperty.call(prefilled, idx)) {
      idx = state.cells.findIndex((p, i) => !Object.prototype.hasOwnProperty.call(prefilled, i) && p == null);
      if (idx < 0) idx = state.cells.findIndex((p, i) => !Object.prototype.hasOwnProperty.call(prefilled, i));
    }
    if (idx < 0) return;
    state.cells[idx] = pitch;
    state.lastWrongSig = null;
    advanceSelection(idx);
    ctx.touch();
    refreshCells();
    refreshFeedback();
    maybeCheck();
  }

  function onBackspace() {
    if (state.solved) return;
    let idx = state.selected;
    if (idx == null || Object.prototype.hasOwnProperty.call(prefilled, idx) || state.cells[idx] == null) {
      // 找选中位置之前最近的可撤回格
      let found = -1;
      for (let i = (idx == null ? target.length : idx) - 1; i >= 0; i--) {
        if (!Object.prototype.hasOwnProperty.call(prefilled, i) && state.cells[i] != null) { found = i; break; }
      }
      if (found < 0) {
        for (let i = target.length - 1; i >= 0; i--) {
          if (!Object.prototype.hasOwnProperty.call(prefilled, i) && state.cells[i] != null) { found = i; break; }
        }
      }
      idx = found;
    }
    if (idx < 0) return;
    state.cells[idx] = null;
    state.selected = idx;
    state.lastWrongSig = null;
    ctx.touch();
    refreshCells();
    refreshFeedback();
  }

  function bindCells() {
    if (!cellsEl) return;
    cellsEl.querySelectorAll('.pitch-cell').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        const i = Number(btn.dataset.cell);
        if (Object.prototype.hasOwnProperty.call(prefilled, i)) {
          ctx.teacher.flashTip('这一格是已经给定的音，不用改。点一个空格，再按琴键。');
          return;
        }
        state.selected = i;
        ctx.touch();
        refreshCells();
      });
    });
  }

  function onDocKey(e) {
    if (state.solved) return;
    if (isTypingTarget(e.target)) return;
    if (e.key === 'Backspace') {
      e.preventDefault();
      onBackspace();
    } else if (e.key === 'Delete') {
      e.preventDefault();
      onBackspace();
    } else if (/^[1-9]$/.test(e.key) && e.altKey === false && e.ctrlKey === false && e.metaKey === false) {
      const i = Number(e.key) - 1;
      if (i < target.length && !Object.prototype.hasOwnProperty.call(prefilled, i)) {
        state.selected = i;
        refreshCells();
      }
    }
  }

  root.innerHTML = fullHTML();
  cellsEl = root.querySelector('[data-cells]');
  keyboardHost = root.querySelector('[data-keyboard-host]');
  bindCells();
  bindFeedback();
  document.addEventListener('keydown', onDocKey);
  ctx.cleanups.push(() => document.removeEventListener('keydown', onDocKey));
  mountKeyboard(ctx, keyboardHost, {
    lo: range[0], hi: range[1],
    labels: cfg.labels !== false,
    showKeymap: cfg.showKeymap !== false && target.length <= 8,
    frames: cfg.frames || [],
    caption: cfg.keyboardCaption || '',
    soundDur: 0.5,
    onPress: (pitch) => onKey(pitch),
  });

  if (state.solved) {
    // 重新进入已完成的步骤
    if (step.saveWork) {
      // 已保存过的不重复创建
    }
    finishSolve(ctx, {}, {
      title: cfg.successTitle || '拼对了',
      message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》。` : (cfg.solvedMessage || '格子全部正确。'),
    });
  }

  return {
    destroy() {},
    replay() { playTarget(); },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      state.cells = target.slice();
      state.selected = target.length - 1;
      state.lastWrongSig = null;
      ctx.touch();
      refreshCells();
      solveNow();
    },
    getTip() {
      if (state.solved) return { title: '拼对了', text: cfg.explain || `这一串音是：${target.map((p) => `${midiToName(p)}（${midiToSolfege(p)}）`).join('、')}。` };
      if (allFilled() && !isCorrect()) {
        const bad = state.cells.findIndex((p, i) => p !== target[i]);
        return { title: `先看第 ${bad + 1} 格`, text: `其余格先别动。第 ${bad + 1} 格需要 ${midiToName(target[bad])}（${midiToSolfege(target[bad])}），点这一格选中，再在琴键上找它。` };
      }
      return { title: '一格格来', text: cfg.tip || '点一个格子，再按一个琴键。不确定时先弹一弹周围的键，听听哪一个更像目标。' };
    },
    getDiagnostics() {
      return `填音题：${cfg.task ? String(cfg.task).replace(/<[^>]+>/g, '') : ''}\n已填：${state.cells.map((p) => (p == null ? '空' : midiToName(p))).join(' ')}\n错误次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return {
        task: cfg.task ? String(cfg.task).replace(/<[^>]+>/g, '') : '',
        currentNotes: state.cells.map((p, i) => (p == null ? null : { slot: i + 1, midi: p, name: midiToName(p) })),
        selectedSlot: state.selected == null ? null : state.selected + 1,
        attempts: state.attempts || 0,
      };
    },
    getVariants() {
      const base = targetEvents();
      const variantA = base.map((e, i) => (i === base.length - 1 ? { ...e, dur: e.dur + 0.5 } : e));
      const variantB = base.map((e, i) => (i % 2 === 1 ? { ...e, pitch: e.pitch + 2 } : e));
      return [
        { label: '方案 A · 尾巴多留半拍', desc: '音高不动，只让最后一个音多响半拍，听起来更愿意停住。', events: variantA, bpm },
        { label: '方案 B · 第二格抬高一点', desc: '把第二个音抬高两个半音，让这句更有起伏。', events: variantB, bpm },
      ];
    },
  };
}
