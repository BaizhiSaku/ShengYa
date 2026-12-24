// 声芽 · 鼓机引擎（16 分步进 / 多小节 / 锁定行 / 复制小节 / 导出两小节循环）

import { esc, icon, announce } from '../util.js';
import {
  DRUM_ROWS, DRUM_ROW_ORDER, emptyDrumPattern, normalizeDrumPattern, patternToStepIndex,
  drumPatternToEvents, eventsEnd,
} from '../music.js';
import { finishSolve, makeTransport, transportBlockHTML, resetTransports, bindFooter } from './core.js';
import { exportMidiFromEvents } from './exports.js';

function binaryToRows(pattern, bars) {
  return normalizeDrumPattern(pattern || {}, bars);
}
function rowsEqual(a, b) {
  return DRUM_ROW_ORDER.every((r) => a[r].every((v, i) => !!v === !!b[r][i]));
}
function countOn(pattern) {
  return DRUM_ROW_ORDER.reduce((n, r) => n + pattern[r].filter(Boolean).length, 0);
}
function clonePattern(p) {
  const out = {};
  DRUM_ROW_ORDER.forEach((r) => { out[r] = p[r].slice(); });
  return out;
}

export function mountDrums(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('drums');
  const state = slot.data;
  const bars = cfg.bars === 2 ? 2 : 1;
  const total = bars * 16;
  const bpm = cfg.bpm || ctx.plan.bpm || 96;
  const timeSig = [4, 4];
  const target = binaryToRows(cfg.target || {}, bars);
  const seed = binaryToRows(cfg.seed || {}, bars);
  const lockedRows = new Set(cfg.lockedRows || []);
  const activeRows = DRUM_ROW_ORDER.filter((r) => r !== 'clap' || target.clap.some(Boolean) || seed.clap.some(Boolean) || (state.pattern && state.pattern.clap && state.pattern.clap.some(Boolean)));
  let transport = null;
  let feedback = state.feedback || null;

  if (!state.pattern || !state.initialized) {
    state.pattern = clonePattern(ctx.isSolved() ? target : seed);
    state.initialized = true;
    state.attempts = 0;
    if (ctx.isSolved()) state.solved = true;
  }
  if (!state.pattern || !state.pattern.kick || state.pattern.kick.length !== total) {
    state.pattern = clonePattern(seed);
  }
  // 确保数组规整
  state.pattern = normalizeRows(state.pattern);
  if (state.usedAnswer == null) state.usedAnswer = false;

  function normalizeRows(p) {
    const copy = {};
    DRUM_ROW_ORDER.forEach((r) => {
      const arr = Array.isArray(p && p[r]) ? p[r].slice(0, total) : [];
      while (arr.length < total) arr.push(0);
      copy[r] = arr.map((x) => (x ? 1 : 0));
    });
    return copy;
  }

  function purePattern() { return normalizeRows(state.pattern); }

  function drumEvents() {
    return drumPatternToEvents(purePattern(), { bars, startBeat: 0 });
  }

  function rowsForDisplay() {
    return activeRows.length ? activeRows : DRUM_ROW_ORDER.filter((r) => r !== 'clap');
  }

  function beatHeadText(step) {
    const s = step % 16;
    const beat = Math.floor(s / 4) + 1;
    if (s % 4 === 0) return `<b>${step % 16 === 0 ? ((step / 16) + 1) + '·' : ''}${beat}</b>`;
    if (s % 4 === 2) return `<small>&</small>`;
    return `<small>·</small>`;
  }

  function drumGridHTML() {
    const rows = rowsForDisplay();
    const cols = Array.from({ length: total }, (_, i) => `<div class="drum-cell-wrap ${i % 16 === 0 && i > 0 ? 'is-new-bar' : ''}">${''}</div>`).join('');
    return `<div class="drum-grid" style="--steps:${total}" data-drum-grid>
      <div class="drum-row drum-head-row">
        <div class="drum-row-label"><span>拍点</span></div>
        <div class="drum-cells">${Array.from({ length: total }, (_, s) => `<div class="drum-head-cell ${s % 16 === 0 ? 'is-bar' : ''} ${s % 4 === 0 ? 'is-beat' : ''}" data-step="${s}">${beatHeadText(s)}</div>`).join('')}</div>
      </div>
      ${rows.map((row) => `<div class="drum-row ${lockedRows.has(row) ? 'is-locked' : ''}" data-row="${row}">
        <div class="drum-row-label">
          <span class="drum-glyph">${DRUM_ROWS[row].glyph}</span>
          <span><b>${DRUM_ROWS[row].label}</b><small>${lockedRows.has(row) ? '已锁定' : DRUM_ROWS[row].en}</small></span>
        </div>
        <div class="drum-cells">${Array.from({ length: total }, (_, s) => {
          const on = !!purePattern()[row][s];
          const bar = Math.floor(s / 16) + 1;
          const within = s % 16;
          const beat = Math.floor(within / 4) + 1;
          const sub = within % 4 === 0 ? '' : within % 4 === 2 ? ' 后半拍' : ` 第 ${within % 4 + 1} 个十六分`;
          return `<button type="button" class="drum-cell ${on ? 'is-on' : ''} ${s % 16 === 0 ? 'is-bar' : ''} ${s % 4 === 0 ? 'is-beat' : ''}" data-row="${row}" data-step="${s}" data-on="${on ? '1' : '0'}" aria-pressed="${on}" aria-label="第 ${bar} 小节第 ${beat} 拍${sub}，${DRUM_ROWS[row].label}${on ? '，已开启' : '，未开启'}" ${lockedRows.has(row) || state.solved ? 'disabled' : ''}>${on ? DRUM_ROWS[row].glyph : ''}</button>`;
        }).join('')}</div>
      </div>`).join('')}
    </div>`;
  }

  function feedbackHTML() {
    if (state.solved) {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '鼓点搭好了')}</b></div><p>${esc(cfg.explain || '播放听一听：底鼓与军鼓的交替，加上闭镲的细分，就是这段律动的骨架。')}</p></div>`;
    }
    if (!feedback) return '';
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '再对一对位置')}</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  function helperButtonHTML() {
    const btns = [];
    if (bars === 2) btns.push(`<button type="button" class="btn btn-ghost btn-sm" data-act="copy-bar">${icon('copy')} 把第 1 小节复制到第 2 小节</button>`);
    btns.push(`<button type="button" class="btn btn-ghost btn-sm" data-act="reset">${icon('refresh')} 重置鼓机</button>`);
    btns.push(`<button type="button" class="btn btn-ghost btn-sm" data-act="clear">${icon('trash')} 清空可编辑的鼓点</button>`);
    return btns.join('');
  }

  function fullHTML() {
    return `<div class="engine drums-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '鼓机')} · ${bars} 小节 · 16 分步进</span>
        <div class="task-text">${cfg.task || '点亮格子，搭出你的鼓点。'}</div>
        ${cfg.subtask ? `<p class="task-sub">${esc(cfg.subtask)}</p>` : ''}
      </div>
      <div class="drum-shell">
        <div class="drum-toolbar">
          <div class="tool-group"><span class="tool-label">鼓点总数</span><span class="drum-count" data-drum-count>${countOn(purePattern())} 个</span></div>
          <div class="tool-group drum-actions">${helperButtonHTML()}</div>
        </div>
        <div class="drum-scroll">${drumGridHTML()}</div>
        <div class="drum-legend">
          ${rowsForDisplay().map((r) => `<span><i>${DRUM_ROWS[r].glyph}</i>${DRUM_ROWS[r].label}</span>`).join('')}
          <span class="drum-tip">${icon('info')} 每拍分成 4 格：第 1 格是正拍，第 3 格是后半拍（八分）。</span>
        </div>
      </div>
      ${transportBlockHTML({ metronome: true, playText: '播放鼓循环' })}
      <div class="compose-check">
        <button type="button" class="btn btn-soft" data-act="check" ${state.solved ? 'disabled' : ''}>${icon('target')} 核对一下</button>
        <span class="micro-note">写对会自动通过。点击格子时会发出对应的鼓声。</span>
      </div>
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function eventsForExport() { return drumEvents(); }

  function extraSolvedHTML() {
    if (cfg.exportMidi || step.saveWork) {
      return `<button type="button" class="btn btn-ghost btn-sm" data-act="export-midi">${icon('download')} 导出 MIDI</button>`;
    }
    return '';
  }

  function bindExtra() {
    const footer = root.querySelector('[data-engine-footer]');
    if (footer) bindFooter(footer, ctx);
    const exp = ctx.stageEl.querySelector('[data-act="export-midi"]');
    if (exp && !exp._sgaExp) {
      exp._sgaExp = true;
      exp.addEventListener('click', async () => {
        const name = (step.saveWork && step.saveWork.title ? step.saveWork.title : (cfg.exportName || '鼓循环')) + '.mid';
        await exportMidiFromEvents(ctx, name, eventsForExport(), { bpm, timeSig, title: name.replace(/\.mid$/, '') });
      });
    }
  }

  function clearPlayhead() {
    root.querySelectorAll('.drum-cell.is-playhead').forEach((el) => el.classList.remove('is-playhead'));
    root.querySelectorAll('.drum-head-cell.is-playhead').forEach((el) => el.classList.remove('is-playhead'));
  }

  function highlightStep(stepIdx) {
    clearPlayhead();
    if (stepIdx == null) return;
    const s = ((stepIdx % total) + total) % total;
    root.querySelectorAll(`.drum-cell[data-step="${s}"]`).forEach((el) => el.classList.add('is-playhead'));
    const h = root.querySelector(`.drum-head-cell[data-step="${s}"]`);
    if (h) h.classList.add('is-playhead');
  }

  function refreshDrumGrid() {
    const host = root.querySelector('[data-drum-grid]');
    if (host) {
      host.outerHTML = drumGridHTML();
      bindGrid();
    }
    const count = root.querySelector('[data-drum-count]');
    if (count) count.textContent = `${countOn(purePattern())} 个`;
    const fb = root.querySelector('[data-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    const check = root.querySelector('[data-act="check"]');
    if (check) check.disabled = !!state.solved;
    if (transport) {
      if (transport.playing) transport.stop({ silent: true });
      transport.setEvents(eventsForExport());
    }
  }

  function autoCheck() {
    if (state.solved) return false;
    if (rowsEqual(purePattern(), target)) { solveNow(); return true; }
    return false;
  }

  function diffDescription() {
    const cur = purePattern();
    const issues = [];
    for (const row of rowsForDisplay()) {
      const missing = [];
      const extra = [];
      for (let s = 0; s < total; s++) {
        if (target[row][s] && !cur[row][s]) missing.push(s);
        if (!target[row][s] && cur[row][s]) extra.push(s);
      }
      const fmt = (s) => `第 ${Math.floor(s / 16) + 1} 小节第 ${Math.floor((s % 16) / 4) + 1} 拍${s % 4 === 2 ? '后半拍' : s % 4 !== 0 ? `${(s % 4) + 1} 分格` : ''}`;
      if (missing.length) issues.push(`${DRUM_ROWS[row].label}少了：${missing.slice(0, 4).map(fmt).join('、')}${missing.length > 4 ? ' 等' : ''}`);
      if (extra.length) issues.push(`${DRUM_ROWS[row].label}多了：${extra.slice(0, 4).map(fmt).join('、')}${extra.length > 4 ? ' 等' : ''}`);
    }
    return issues.slice(0, 3).join('；');
  }

  function checkAnswer() {
    if (state.solved) return;
    if (rowsEqual(purePattern(), target)) { solveNow(); return; }
    state.attempts = (state.attempts || 0) + 1;
    const desc = diffDescription();
    ctx.logError(cfg.errorType || '节拍', `鼓机核对：${desc}`);
    feedback = { kind: 'wrong', title: '还有几处位置不对', text: `${desc}。点一下格子切换开关，改完再播放听一听。` };
    state.feedback = feedback;
    ctx.touch();
    refreshDrumGrid();
    ctx.refreshTeacher();
  }

  function solveNow() {
    if (state.solved) return;
    state.solved = true;
    state.solvedAt = Date.now();
    state.feedback = { kind: 'correct' };
    feedback = state.feedback;
    ctx.touch();
    let work = null;
    if (step.saveWork) {
      work = ctx.saveWork(step, {
        events: eventsForExport(),
        bpm,
        timeSig,
        key: 'C',
        drumPattern: patternToStepIndex(purePattern(), bars),
        bars,
        ...(step.saveWork.extra || {}),
      });
    }
    refreshDrumGrid();
    announce('鼓点核对正确');
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '鼓点搭好了',
      message: step.saveWork ? `已保存到作品夹《${step.saveWork.title}》，可以继续导出 MIDI。` : (cfg.solvedMessage || '鼓点与目标一致。'),
      extraHTML: extraSolvedHTML(),
    });
    bindExtra();
    ctx.refreshTeacher();
  }

  function toggleCell(row, s) {
    if (state.solved || lockedRows.has(row)) return;
    if (!state.pattern[row]) state.pattern[row] = new Array(total).fill(0);
    state.pattern[row][s] = state.pattern[row][s] ? 0 : 1;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    if (state.pattern[row][s]) {
      const vel = row === 'kick' ? 0.9 : row === 'snare' ? 0.82 : row === 'hat' ? 0.58 : row === 'ohat' ? 0.62 : 0.6;
      ctx.playOne(DRUM_ROWS[row].pitch, { dur: 0.2, vel, instrument: 'drum', track: 'drum', reverb: 0.08 });
    }
    refreshDrumGrid();
    autoCheck();
    if (!state.solved) ctx.refreshTeacher();
  }

  function resetPattern() {
    if (state.solved) return;
    state.pattern = clonePattern(seed);
    state.feedback = null;
    feedback = null;
    ctx.touch();
    refreshDrumGrid();
    ctx.refreshTeacher();
  }

  function clearEditable() {
    if (state.solved) return;
    const empty = emptyDrumPattern(bars);
    const cur = purePattern();
    const next = {};
    DRUM_ROW_ORDER.forEach((r) => {
      next[r] = lockedRows.has(r) ? cur[r].slice() : new Array(total).fill(0);
    });
    state.pattern = next;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    refreshDrumGrid();
    ctx.refreshTeacher();
  }

  function copyBar() {
    if (state.solved || bars < 2) return;
    const cur = purePattern();
    DRUM_ROW_ORDER.forEach((r) => {
      if (lockedRows.has(r)) return;
      for (let s = 0; s < 16; s++) cur[r][16 + s] = cur[r][s];
    });
    state.pattern = cur;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    refreshDrumGrid();
    if (!autoCheck()) ctx.refreshTeacher();
  }

  function bindGrid() {
    root.querySelectorAll('.drum-cell').forEach((btn) => {
      if (btn._sgaDrumBound) return;
      btn._sgaDrumBound = true;
      btn.addEventListener('click', () => toggleCell(btn.dataset.row, Number(btn.dataset.step)));
    });
  }

  function bindToolbar() {
    const copy = root.querySelector('[data-act="copy-bar"]');
    if (copy) copy.addEventListener('click', copyBar);
    const reset = root.querySelector('[data-act="reset"]');
    if (reset) reset.addEventListener('click', resetPattern);
    const clear = root.querySelector('[data-act="clear"]');
    if (clear) clear.addEventListener('click', clearEditable);
    const check = root.querySelector('[data-act="check"]');
    if (check) check.addEventListener('click', checkAnswer);
  }

  function mountTransport() {
    transport = makeTransport(ctx, root, {
      events: eventsForExport(),
      bpm,
      timeSig,
      countIn: cfg.countIn !== false,
      loop: false,
      loopBeats: bars * 4,
      endBeat: bars * 4,
      tailSeconds: 0.45,
      playText: '播放鼓循环',
      onProgress: (beat, info) => {
        if (info && info.counting) { clearPlayhead(); return; }
        if (beat < 0 || beat >= bars * 4 + 0.02) { clearPlayhead(); return; }
        highlightStep(Math.floor(beat * 4 + 1e-6));
      },
      onEnd: () => clearPlayhead(),
      onStop: () => clearPlayhead(),
      onStep: (ev) => {
        clearPlayhead();
        if (!ev) return;
        highlightStep(Math.round(ev.start * 4));
      },
      onError: (err) => {
        if (err && /还没有可以播放/.test(String(err.message || ''))) {
          feedback = { kind: 'info', text: '鼓机现在还是空的，先点亮几个格子再播放。' };
          const fb = root.querySelector('[data-feedback]');
          if (fb) fb.innerHTML = feedbackHTML();
        } else ctx.handleAudioError(err);
      },
    });
  }

  function renderAll() {
    resetTransports(ctx);
    root.innerHTML = fullHTML();
    bindGrid();
    bindToolbar();
    mountTransport();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '鼓点搭好了',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》，可以继续导出 MIDI。` : (cfg.solvedMessage || '鼓点与目标一致。'),
        extraHTML: extraSolvedHTML(),
      });
      bindExtra();
    }
  }

  renderAll();

  function describePattern(p) {
    return rowsForDisplay().map((r) => `${DRUM_ROWS[r].label}：${p[r].map((v, i) => (v ? Math.floor(i / 4) + 1 + (i % 4 === 2 ? '&' : i % 4 !== 0 ? '.' + (i % 4 + 1) : '') : null)).filter(Boolean).join('、') || '无'}`).join('；');
  }

  return {
    destroy() {},
    replay() {
      if (!transport) return;
      if (!countOn(purePattern())) {
        feedback = { kind: 'info', text: '鼓机现在还是空的，先点亮几个格子再播放。' };
        const fb = root.querySelector('[data-feedback]');
        if (fb) fb.innerHTML = feedbackHTML();
        return;
      }
      transport.togglePlay();
    },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      state.pattern = clonePattern(target);
      ctx.touch();
      refreshDrumGrid();
      solveNow();
    },
    getTip() {
      if (state.solved) return { title: '鼓点搭好了', text: cfg.explain || '听一听底鼓和军鼓怎样交替，再看闭镲怎样填满中间的空隙。' };
      if (feedback && feedback.kind === 'wrong') return { title: '对一对位置', text: feedback.text };
      return { title: '一层一层搭', text: cfg.tip || '先点亮底鼓（第 1、3 拍），再点亮军鼓（第 2、4 拍），最后铺闭镲。每点亮一格都会发出对应的声音。' };
    },
    getDiagnostics() {
      return `鼓机任务：${cfg.task || ''}\n当前：${describePattern(purePattern())}\n目标拍点：${bars} 小节\n核对次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return {
        task: String(cfg.task || '').replace(/<[^>]+>/g, ''),
        bars,
        currentPattern: describePattern(purePattern()),
        attempts: state.attempts || 0,
        usedAnswer: !!state.usedAnswer,
      };
    },
    getVariants() {
      const a = clonePattern(purePattern());
      const b = clonePattern(purePattern());
      // 方案 A：最后半拍加一个开镲，替换闭镲
      const last = total - 1;
      a.hat[last] = 0; a.ohat[last] = 1;
      // 方案 B：第二拍后半拍加一颗底鼓推动
      const pickStep = total > 16 ? 8 : 8;
      b.kick[pickStep] = 1;
      const mk = (p, label, desc) => ({ label, desc, bpm, timeSig, events: drumPatternToEvents(p, { bars }) });
      return [mk(a, '方案 A · 最后半拍加开镲', '把最后半拍的闭镲换成开镲，让循环接回开头时更有呼吸。'), mk(b, '方案 B · 第 3 拍前加一脚底鼓', '在第 2 拍后半拍补一颗底鼓，推动感会向前倾。')];
    },
  };
}
