// 声芽 · 时间尺编辑引擎（写旋律 / 改时值 / 挪起点 / 多小问 / 自动判定）

import { esc, icon, isTypingTarget, announce } from '../util.js';
import {
  ev, sortEvents, eventsEnd, midiToName, midiToSolfege, midiToJianpuParts,
  sameEvents, overlapExists, durationName,
} from '../music.js';
import {
  setKeyActiveByEvents, clearKeyMarkers,
} from '../notation.js';
import {
  finishSolve, mountKeyboard, makeTransport, transportBlockHTML, resetTransports,
  bindFooter, pointerLabel,
} from './core.js';

const EPS = 0.011;

function pure(evList) {
  return sortEvents(evList.map((e) => ev(e.pitch, e.start, e.dur, e.vel == null ? 0.82 : e.vel, 'melody')));
}

export function mountCompose(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('compose');
  const state = slot.data;
  const baseDurations = (cfg.durations || [0.5, 1, 2]).slice().sort((a, b) => a - b);
  const baseBpm = cfg.bpm || ctx.plan.bpm || 80;
  const timeSig = cfg.timeSig || ctx.plan.timeSig || [4, 4];
  let eidCounter = 0;

  const rawTargets = Array.isArray(cfg.targets) && cfg.targets.length
    ? cfg.targets
    : [{ target: cfg.target || [], seed: cfg.seed || [], prompt: cfg.task, helper: cfg.helper }];

  const targets = rawTargets.map((t, i) => {
    const target = sortEvents((t.target || []).map((e) => ({ ...e })));
    const seed = sortEvents((t.seed || []).map((e) => ({ ...e })));
    const durations = (t.durations || baseDurations).slice().sort((a, b) => a - b);
    const beats = Math.max(1, Number(t.beats || cfg.beats) || Math.max(4, Math.ceil(eventsEnd(target) - 0.001), Math.ceil(eventsEnd(seed) - 0.001)));
    return {
      prompt: t.prompt || cfg.task || '',
      promptText: t.promptText || cfg.taskText || String(t.prompt || cfg.task || '').replace(/<[^>]+>/g, ''),
      subtask: t.subtask || cfg.subtask || '',
      target, seed, durations, beats,
      helper: t.helper != null ? !!t.helper : !!cfg.helper,
      helperPitch: t.helperPitch != null ? t.helperPitch : (cfg.helperPitch != null ? cfg.helperPitch : 60),
      newDur: t.newDur != null ? t.newDur : cfg.newDur,
      tip: t.tip || cfg.tip || '',
      range: t.range || cfg.range || null,
      labels: t.labels != null ? t.labels : (cfg.labels !== false),
      retryTip: t.retryTip || cfg.retryTip || '',
    };
  });
  if (state.targetIndex == null || state.targetIndex >= targets.length) state.targetIndex = 0;
  if (!Array.isArray(state.solvedTargets)) state.solvedTargets = [];

  let transport = null;
  let feedback = state.feedback || null;

  function current() { return targets[state.targetIndex] || targets[0]; }
  function durations() { return current().durations; }
  function beats() { return current().beats; }

  function allPitches() {
    const arr = [];
    targets.forEach((t) => { t.target.forEach((e) => arr.push(e.pitch)); t.seed.forEach((e) => arr.push(e.pitch)); });
    return arr;
  }
  function keyboardRange() {
    if (current().range) return current().range;
    const ps = allPitches();
    return [Math.max(48, Math.min(60, Math.min(...ps) - 1)), Math.min(84, Math.max(72, Math.max(...ps) + 2))];
  }

  function makeEid() { eidCounter += 1; return `e_${Date.now().toString(36)}_${eidCounter}`; }
  function fromRaw(e) {
    return { eid: makeEid(), pitch: e.pitch, start: e.start, dur: e.dur, vel: e.vel == null ? 0.82 : e.vel };
  }
  function getEvents() { return sortEvents(state.events || []); }
  function getSelected() { return (state.events || []).find((e) => e.eid === state.selectedId) || null; }

  function pickDur(t) {
    if (t.newDur && t.durations.includes(Number(t.newDur))) return Number(t.newDur);
    if (cfg.newDur && t.durations.includes(Number(cfg.newDur))) return Number(cfg.newDur);
    if (t.durations.includes(1)) return 1;
    return t.durations[0] || 1;
  }

  function loadTarget(idx, { keepFeedback = false } = {}) {
    state.targetIndex = idx;
    const t = current();
    state.events = t.seed.map(fromRaw);
    state.selectedId = null;
    state.cursor = null;
    state.newDur = pickDur(t);
    if (!keepFeedback) feedback = null;
    state.feedback = feedback;
    state.solvedTarget = false;
  }

  function init() {
    const wasSolved = !!state.solved;
    const firstTime = !state.initialized;
    if (firstTime) {
      state.targetIndex = wasSolved ? targets.length - 1 : (state.targetIndex || 0);
      loadTarget(state.targetIndex, { keepFeedback: true });
      state.initialized = true;
    } else if (wasSolved) {
      // 已完成步骤：换设备或重新进入时，确保展示完整答案
      state.targetIndex = targets.length - 1;
      if (!Array.isArray(state.events) || state.events.length === 0 || !sameEvents(pure(state.events), current().target)) {
        state.events = current().target.map(fromRaw);
      }
      feedback = { kind: 'correct', text: cfg.explain || '这一步已经完成。' };
    }
    if (isNaN(Number(state.newDur)) || !durations().includes(Number(state.newDur))) {
      state.newDur = pickDur(current());
    }
    if (state.usedAnswer == null) state.usedAnswer = false;
  }

  init();

  function feedbackHTML() {
    if (!feedback) {
      if (state.solved) return '';
      return '';
    }
    if (feedback.kind === 'correct') {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(feedback.title || '写对了')}</b></div><p>${esc(feedback.text || '')}</p></div>`;
    }
    if (feedback.kind === 'info') {
      return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text || '')}</p></div>`;
    }
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '还差一点，先改一处')}</b></div><p>${esc(feedback.text || '')}</p></div>`;
  }

  function blocksHTML() {
    const b = beats();
    return getEvents().map((e) => {
      const selected = state.selectedId === e.eid ? ' is-selected' : '';
      const widthPct = Math.max(2.5, (e.dur / b) * 100);
      const sol = midiToSolfege(e.pitch);
      const name = midiToName(e.pitch);
      const parts = midiToJianpuParts(e.pitch);
      return `<button type="button" class="tl-block${selected}" data-eid="${esc(e.eid)}" style="left:${((e.start / b) * 100).toFixed(4)}%;width:${((e.dur / b) * 100).toFixed(4)}%" aria-label="${esc(name)} ${esc(sol)}，第 ${e.start + 1} 拍开始，长 ${e.dur} 拍">
        <span class="tl-block-main">${esc(sol)}</span><span class="tl-block-sub">${esc(name)} · ${parts.accidental}${parts.degree} · ${e.dur} 拍</span>
      </button>`;
    }).join('');
  }

  function inspectorHTML() {
    const sel = getSelected();
    const palette = durations();
    if (state.solved) {
      return `<div class="inspector is-static">${icon('check')} <span>这一小问已经完成，乐句已锁定。</span></div>`;
    }
    if (sel) {
      return `<div class="inspector">
        <div class="insp-head"><span class="insp-badge">已选中</span><b>${esc(midiToName(sel.pitch))} · ${esc(midiToSolfege(sel.pitch))}</b><small>第 ${sel.start + 1} 拍开始 · ${sel.dur} 拍（${durationName(sel.dur)}）</small></div>
        <div class="insp-group"><span class="tool-label">时值</span>${palette.map((d) => `<button type="button" class="chip ${sel.dur === d ? 'is-on' : ''}" data-insp-dur="${d}">${d} 拍</button>`).join('')}</div>
        ${cfg.allowNudge ? `<div class="insp-group"><span class="tool-label">起点</span><button type="button" class="chip" data-nudge="-0.5">${icon('arrowLeft')} 提前半拍</button><button type="button" class="chip" data-nudge="0.5">推后半拍 ${icon('arrowRight')}</button></div>` : ''}
        <div class="insp-group"><button type="button" class="chip chip-danger" data-act="delete-note">${icon('trash')} 删除这个音</button><span class="micro-note">也可以直接按琴键替换它的音高。</span></div>
      </div>`;
    }
    const b = beats();
    if (state.cursor != null) {
      return `<div class="inspector is-cursor"><span class="insp-badge">新音位置</span><b>第 ${state.cursor + 1} 拍</b><span>时值 ${state.newDur} 拍 · 在下方琴键上按一个音</span><button type="button" class="chip chip-quiet" data-act="cancel-cursor">取消</button></div>`;
    }
    return `<div class="inspector is-empty">${icon('info')}<span>在时间尺的空白处点一下，选择新音的起点；或者点一个已有方块来修改它。${b > 4 ? ' 时间尺较长时，可以横向滚动。' : ''}</span></div>`;
  }

  function toolbarHTML() {
    const palette = durations();
    return `<div class="compose-toolbar">
      <div class="tool-group"><span class="tool-label">新音时值</span>
        ${palette.map((d) => `<button type="button" class="chip ${state.newDur === d ? 'is-on' : ''}" data-newdur="${d}">${d} 拍</button>`).join('')}
      </div>
      ${current().helper ? `<button type="button" class="btn btn-ghost btn-sm" data-act="fill">${icon('sparkles')} 用当前时值铺满整小节</button>` : ''}
      <button type="button" class="btn btn-ghost btn-sm" data-act="reset-target">${icon('refresh')} 重置本小问</button>
      ${targets.length > 1 ? `<span class="target-dots" aria-label="小问进度">${targets.map((_, i) => `<span class="target-dot ${state.solvedTargets[i] ? 'is-done' : ''} ${i === state.targetIndex ? 'is-current' : ''}">${i + 1}</span>`).join('')}</span>` : ''}
    </div>`;
  }

  function rulerHTML() {
    const b = beats();
    return `<div class="tl-ruler" style="--beats:${b}">${Array.from({ length: b }, (_, i) => `<span class="tl-ruler-item ${Math.round(i) % (timeSig[0] || 4) === 0 ? 'is-bar' : ''}"><b>${i + 1}</b></span>`).join('')}</div>`;
  }

  function updateCursorAndPlayhead() {
    const tl = root.querySelector('[data-tl]');
    if (!tl) return;
    const b = beats();
    const cursorEl = tl.querySelector('[data-cursor]');
    if (cursorEl) {
      if (state.cursor == null || state.solved) cursorEl.hidden = true;
      else {
        cursorEl.hidden = false;
        cursorEl.style.left = `${(state.cursor / b) * 100}%`;
        cursorEl.innerHTML = `<span>${state.cursor + 1} 拍</span>`;
      }
    }
  }

  function refreshBlocks() {
    const inner = root.querySelector('[data-tl-inner]');
    if (inner) inner.innerHTML = blocksHTML();
    bindBlocks();
    updateCursorAndPlayhead();
    const tb = root.querySelector('.compose-toolbar');
    if (tb) tb.outerHTML = toolbarHTML();
    const ins = root.querySelector('[data-inspector]');
    if (ins) ins.innerHTML = inspectorHTML();
    const fb = root.querySelector('[data-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    bindToolbarAndInspector();
    const checkBtn = root.querySelector('[data-act="check"]');
    if (checkBtn) checkBtn.disabled = !!state.solved;
    const countSpan = root.querySelectorAll('.tl-foot span')[2];
    if (countSpan) countSpan.textContent = `当前共 ${getEvents().length} 个音`;
  }

  function clearActiveVisuals() {
    root.querySelectorAll('.tl-block.is-active').forEach((el) => el.classList.remove('is-active'));
    const ph = root.querySelector('[data-playhead]');
    if (ph) ph.hidden = true;
    clearKeyMarkers(root, 'is-active');
  }

  function applyProgress(beat) {
    if (beat == null || beat < 0) { clearActiveVisuals(); return; }
    const b = beats();
    if (beat > b + 0.002) { clearActiveVisuals(); return; }
    const evs = getEvents();
    root.querySelectorAll('.tl-block').forEach((block) => {
      const e = evs.find((x) => x.eid === block.dataset.eid);
      if (!e) return;
      block.classList.toggle('is-active', beat >= e.start - 0.001 && beat < e.start + Math.max(e.dur, 0.08) - 0.001);
    });
    const ph = root.querySelector('[data-playhead]');
    if (ph) {
      ph.hidden = false;
      ph.style.left = `${Math.min(100, Math.max(0, (beat / b) * 100))}%`;
    }
    setKeyActiveByEvents(root, pure(evs), beat);
  }

  function applyStep(ev0, idx) {
    clearActiveVisuals();
    if (!ev0) return;
    const evs = pure(getEvents());
    const target = evs[idx];
    const block = root.querySelectorAll('.tl-block')[idx];
    if (block) block.classList.add('is-active');
    if (target) setKeyActiveByEvents(root, [{ ...target, start: 0, dur: 100 }], 0);
  }

  function updateTransport() {
    if (!transport) return;
    if (transport.playing) transport.stop({ silent: true });
    transport.setEvents(pure(getEvents()));
  }

  function setFeedback(fb) {
    feedback = fb;
    state.feedback = fb;
    const el = root.querySelector('[data-feedback]');
    if (el) el.innerHTML = feedbackHTML();
  }

  function bindBlocks() {
    const inner = root.querySelector('[data-tl-inner]');
    if (!inner) return;
    inner.querySelectorAll('.tl-block').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.solved) return;
        state.selectedId = btn.dataset.eid;
        state.cursor = null;
        ctx.touch();
        refreshBlocks();
      });
    });
  }

  function fillHelper() {
    if (state.solved) return;
    const t = current();
    const b = beats();
    const d = Number(state.newDur);
    if (b % d > 1e-6 && Math.abs((b / d) - Math.round(b / d)) > 1e-6) {
      setFeedback({ kind: 'info', title: '换一个时值试试', text: `${d} 拍不能把 ${b} 拍正好铺满。试试 ${t.durations.filter((x) => Math.abs(b / x - Math.round(b / x)) < 1e-6).join(' 或 ')} 拍。` });
      ctx.touch();
      return;
    }
    const n = Math.round(b / d);
    state.events = Array.from({ length: n }, (_, i) => ({ eid: makeEid(), pitch: t.helperPitch, start: i * d, dur: d, vel: 0.82 }));
    state.selectedId = null;
    state.cursor = null;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    updateTransport();
    refreshBlocks();
    if (!autoCheck()) ctx.refreshTeacher();
  }

  function resetTarget() {
    if (state.solved) return;
    loadTarget(state.targetIndex);
    ctx.touch();
    hardRender();
  }

  function autoCheck() {
    if (state.solved) return false;
    if (current().target.length && sameEvents(pure(getEvents()), current().target)) {
      solveCurrent();
      return true;
    }
    return false;
  }

  function addError(type, detail, title, text) {
    ctx.logError(type, detail);
    state.checkAttempts = (state.checkAttempts || 0) + 1;
    ctx.touch();
    setFeedback({ kind: 'wrong', title, text });
    ctx.refreshTeacher();
  }

  function checkAnswer() {
    if (state.solved) return;
    const actual = pure(getEvents());
    const t = sortEvents(current().target);
    if (!actual.length) {
      setFeedback({ kind: 'info', title: '还没有音', text: '在时间尺的空白处点一个起点，再按下面的琴键写第一个音。' });
      ctx.touch();
      return;
    }
    if (actual.length !== t.length) {
      const diff = t.length - actual.length;
      addError('长度', `核对时音符数量为 ${actual.length}，目标为 ${t.length}`, '音符数量对不上', diff > 0 ? `目标有 ${t.length} 个音，你现在写了 ${actual.length} 个，还少 ${diff} 个。` : `目标有 ${t.length} 个音，你现在写了 ${actual.length} 个，多了 ${-diff} 个。`);
      return;
    }
    for (let i = 0; i < t.length; i++) {
      if (actual[i].pitch !== t[i].pitch) {
        addError('音高', `第 ${i + 1} 个音音高为 ${midiToName(actual[i].pitch)}，目标为 ${midiToName(t[i].pitch)}`, '先改音高', `第 ${i + 1} 个音现在是 ${midiToName(actual[i].pitch)}（${midiToSolfege(actual[i].pitch)}），目标是 ${midiToName(t[i].pitch)}（${midiToSolfege(t[i].pitch)}）。点中那个方块，再按正确的琴键。`);
        return;
      }
      if (Math.abs(actual[i].start - t[i].start) > EPS) {
        addError('起点', `第 ${i + 1} 个音从第 ${actual[i].start + 1} 拍开始，目标第 ${t[i].start + 1} 拍`, '先看起点', `第 ${i + 1} 个音现在从第 ${actual[i].start + 1} 拍开始，目标从第 ${t[i].start + 1} 拍开始。点中它，用起点按钮调整，或删掉重新在正确位置写。`);
        return;
      }
      if (Math.abs(actual[i].dur - t[i].dur) > EPS) {
        addError('长度', `第 ${i + 1} 个音长 ${actual[i].dur} 拍，目标 ${t[i].dur} 拍`, '先看长短', `第 ${i + 1} 个音现在长 ${actual[i].dur} 拍，目标长 ${t[i].dur} 拍。点中那个方块，在“时值”里选择 ${t[i].dur} 拍。`);
        return;
      }
    }
    solveCurrent();
  }

  function saveCurrentWork() {
    if (!step.saveWork) return;
    const events = pure(getEvents());
    ctx.saveWork(step, {
      events,
      bpm: baseBpm,
      timeSig,
      key: cfg.key || 'C',
      ...(step.saveWork.extra || {}),
    });
  }

  function solveCurrent() {
    if (state.solved) return;
    const isLast = state.targetIndex >= targets.length - 1;
    if (!isLast) {
      const finished = state.targetIndex;
      state.solvedTargets[finished] = true;
      state.targetIndex += 1;
      loadTarget(state.targetIndex, { keepFeedback: true });
      feedback = { kind: 'correct', title: `第 ${finished + 1} 小问完成`, text: cfg.progressNote || '很好，下一小问换了一个起点或要求，先听一听再动手。' };
      state.feedback = feedback;
      ctx.touch();
      hardRender();
      ctx.refreshTeacher();
      return;
    }
    state.solvedTargets[state.targetIndex] = true;
    state.solved = true;
    state.solvedAt = Date.now();
    state.selectedId = null;
    state.cursor = null;
    feedback = { kind: 'correct', title: cfg.successTitle || '写对了', text: cfg.explain || '整句与目标完全一致，时值和起点都对上了。' };
    state.feedback = feedback;
    ctx.touch();
    if (transport) transport.stop({ silent: true });
    saveCurrentWork();
    refreshBlocks();
    announce('乐句写对了');
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '写对了',
      message: step.saveWork ? `已保存到作品夹《${step.saveWork.title}》。` : (cfg.solvedMessage || '整句与目标一致。'),
    });
    ctx.refreshTeacher();
  }

  function tryInsertAtCursor(pitch) {
    const cursor = state.cursor;
    const d = Number(state.newDur);
    const b = beats();
    if (cursor + d > b + 1e-6) {
      setFeedback({ kind: 'info', title: '这里放不下', text: `从第 ${cursor + 1} 拍开始放 ${d} 拍的音会超出这一句的末尾。先把“新音时值”换短一点，或换一个起点。` });
      ctx.touch();
      return;
    }
    if (overlapExists(state.events, cursor, d, null, EPS)) {
      const hit = getEvents().find((e) => cursor < e.start + e.dur - EPS && cursor + d > e.start + EPS);
      setFeedback({ kind: 'info', title: '这里会和已有的音重叠', text: `这个位置已经有 ${hit ? `${midiToName(hit.pitch)}（${midiToSolfege(hit.pitch)}）` : '一个音'} 了。先把那个音改短、移开或删除，或者另选一个空位。` });
      ctx.touch();
      return;
    }
    const newEv = { eid: makeEid(), pitch, start: cursor, dur: d, vel: 0.82 };
    state.events = sortEvents([...state.events, newEv]);
    state.selectedId = newEv.eid;
    state.cursor = null;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    updateTransport();
    refreshBlocks();
    if (!autoCheck()) ctx.refreshTeacher();
  }

  function changeSelectedPitch(pitch) {
    const sel = getSelected();
    if (!sel) return;
    sel.pitch = pitch;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    updateTransport();
    refreshBlocks();
    if (!autoCheck()) ctx.refreshTeacher();
  }

  function onKeyDown(pitch) {
    if (state.solved) return;
    const sel = getSelected();
    if (sel && state.cursor == null) {
      changeSelectedPitch(pitch);
      return;
    }
    if (state.cursor != null) {
      tryInsertAtCursor(pitch);
      return;
    }
    // 没有选中也没有光标：自动找最早能放下的空位
    const d = Number(state.newDur);
    const b = beats();
    let pos = 0;
    let guard = 0;
    while (pos + d <= b + 1e-6 && guard < 64) {
      if (!overlapExists(state.events, pos, d, null, EPS)) break;
      pos += 0.5;
      guard++;
    }
    if (pos + d > b + 1e-6) {
      setFeedback({ kind: 'info', title: '时间尺满了', text: '没有空位放下新音了。先选中一个音改短、删除，或重置本小问。' });
      ctx.touch();
      return;
    }
    state.cursor = pos;
    tryInsertAtCursor(pitch);
  }

  function deleteSelected() {
    const sel = getSelected();
    if (!sel || state.solved) return;
    state.events = state.events.filter((e) => e.eid !== sel.eid);
    state.selectedId = null;
    state.cursor = null;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    updateTransport();
    refreshBlocks();
    if (!autoCheck()) ctx.refreshTeacher();
  }

  function changeSelectedDuration(newDur) {
    const sel = getSelected();
    if (!sel || state.solved) return;
    const d = Number(newDur);
    const b = beats();
    if (sel.start + d > b + 1e-6) {
      setFeedback({ kind: 'info', title: '会超出末尾', text: `从第 ${sel.start + 1} 拍开始放 ${d} 拍会超出这一句的长度。先选短一点的时值。` });
      ctx.touch();
      return;
    }
    const others = state.events.filter((e) => e.eid !== sel.eid);
    if (overlapExists(others, sel.start, d, null, EPS)) {
      const hit = sortEvents(others).find((e) => sel.start < e.start + e.dur - EPS && sel.start + d > e.start + EPS);
      setFeedback({ kind: 'wrong', title: '会和后面的音重叠', text: hit ? `拉长后会撞到 ${midiToName(hit.pitch)}（第 ${hit.start + 1} 拍）。先把它缩短、移开，或者把当前这个音选短一点。` : '拉长后会撞到后面的音。先把后面的音缩短或移开。' });
      ctx.touch();
      return;
    }
    sel.dur = d;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    updateTransport();
    refreshBlocks();
    if (!autoCheck()) ctx.refreshTeacher();
  }

  function nudgeSelected(delta) {
    const sel = getSelected();
    if (!sel || state.solved) return;
    const b = beats();
    const ns = Math.round((sel.start + delta) * 100) / 100;
    if (ns < -1e-6) {
      setFeedback({ kind: 'info', title: '已经到开头了', text: '再往前就超出这一句了。' });
      ctx.touch();
      return;
    }
    if (ns + sel.dur > b + 1e-6) {
      setFeedback({ kind: 'info', title: '会超出末尾', text: '先把时值改短，或者不要再往后推。' });
      ctx.touch();
      return;
    }
    const others = state.events.filter((e) => e.eid !== sel.eid);
    if (overlapExists(others, ns, sel.dur, null, EPS)) {
      const hit = sortEvents(others).find((e) => ns < e.start + e.dur - EPS && ns + sel.dur > e.start + EPS);
      setFeedback({ kind: 'wrong', title: '会撞到前面的音', text: hit ? `往这边挪会与 ${midiToName(hit.pitch)}（第 ${hit.start + 1} 拍开始）重叠。先把那个音调短，再挪这一个。` : '这里会与别的音重叠。先把占位的音调短。' });
      ctx.touch();
      return;
    }
    sel.start = ns;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    updateTransport();
    refreshBlocks();
    if (!autoCheck()) ctx.refreshTeacher();
  }

  function bindToolbarAndInspector() {
    root.querySelectorAll('[data-newdur]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        state.newDur = Number(btn.dataset.newdur);
        ctx.touch();
        refreshBlocks();
      });
    });
    root.querySelectorAll('[data-insp-dur]').forEach((btn) => {
      btn.addEventListener('click', () => changeSelectedDuration(Number(btn.dataset.inspDur)));
    });
    root.querySelectorAll('[data-nudge]').forEach((btn) => {
      btn.addEventListener('click', () => nudgeSelected(Number(btn.dataset.nudge)));
    });
    const fillBtn = root.querySelector('[data-act="fill"]');
    if (fillBtn) fillBtn.addEventListener('click', fillHelper);
    const resetBtn = root.querySelector('[data-act="reset-target"]');
    if (resetBtn) resetBtn.addEventListener('click', resetTarget);
    const delBtn = root.querySelector('[data-act="delete-note"]');
    if (delBtn) delBtn.addEventListener('click', deleteSelected);
    const cancelCursor = root.querySelector('[data-act="cancel-cursor"]');
    if (cancelCursor) cancelCursor.addEventListener('click', () => { state.cursor = null; ctx.touch(); refreshBlocks(); });
    const checkBtn = root.querySelector('[data-act="check"]');
    if (checkBtn) checkBtn.addEventListener('click', checkAnswer);
  }

  function onTlClick(e) {
    if (state.solved) return;
    if (e.target.closest('.tl-block')) return;
    const tl = root.querySelector('[data-tl]');
    if (!tl) return;
    const rect = tl.getBoundingClientRect();
    if (!rect.width) return;
    const b = beats();
    const raw = ((e.clientX - rect.left) / rect.width) * b;
    let snapped = Math.round(raw * 2) / 2;
    snapped = Math.max(0, Math.min(b - 0.5, snapped));
    state.cursor = snapped;
    state.selectedId = null;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    refreshBlocks();
  }

  function onDocKey(e) {
    if (state.solved) return;
    if (isTypingTarget(e.target)) return;
    if (e.key === 'Backspace' || e.key === 'Delete') {
      if (getSelected()) { e.preventDefault(); deleteSelected(); }
    } else if (e.key === 'Escape') {
      if (state.selectedId || state.cursor != null) {
        state.selectedId = null;
        state.cursor = null;
        ctx.touch();
        refreshBlocks();
      }
    }
  }

  function hardRender() {
    resetTransports(ctx);
    const b = beats();
    const [lo, hi] = keyboardRange();
    const t = current();
    root.innerHTML = `<div class="engine compose-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${targets.length > 1 ? `第 ${state.targetIndex + 1} / ${targets.length} 小问 · ` : ''}${esc(step.title || '动手写')}</span>
        <div class="task-text">${t.prompt}</div>
        ${t.subtask ? `<p class="task-sub">${esc(t.subtask)}</p>` : ''}
      </div>
      <div class="compose-shell">
        ${toolbarHTML()}
        <div class="tl-outer">
          <div class="tl-inner" style="--beats:${b}">
            ${rulerHTML()}
            <div class="tl-grid" data-tl style="--beats:${b};--half:${b * 2}">
              <div class="tl-grid-inner" data-tl-inner>${blocksHTML()}</div>
              <div class="tl-cursor" data-cursor hidden></div>
              <div class="tl-playhead" data-playhead hidden></div>
            </div>
          </div>
        </div>
        <div class="tl-foot"><span>1 格 = 半拍</span><span>空白处点一下选起点，再按琴键写音</span><span>当前共 ${getEvents().length} 个音</span></div>
      </div>
      <div data-inspector>${inspectorHTML()}</div>
      ${transportBlockHTML({ metronome: true, playText: '播放我的乐句' })}
      <div class="keyboard-host" data-keyboard-host></div>
      <div class="compose-check">
        <button type="button" class="btn btn-soft" data-act="check" ${state.solved ? 'disabled' : ''}>${icon('target')} 核对一下</button>
        <span class="micro-note">写对会自动通过。卡住时，右边老师那里可以看提示。</span>
      </div>
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
    bindBlocks();
    bindToolbarAndInspector();
    const tl = root.querySelector('[data-tl]');
    if (tl) tl.addEventListener('click', onTlClick);
    const host = root.querySelector('[data-keyboard-host]');
    mountKeyboard(ctx, host, {
      lo, hi, labels: t.labels, showKeymap: false,
      soundDur: 0.48,
      onPress: (pitch) => onKeyDown(pitch),
    });
    updateCursorAndPlayhead();
    transport = makeTransport(ctx, root, {
      events: pure(getEvents()),
      bpm: baseBpm,
      timeSig,
      countIn: cfg.countIn !== false,
      loop: false,
      loopBeats: b,
      endBeat: b,
      tailSeconds: 0.35,
      playText: '播放我的乐句',
      onProgress: (beat, info) => {
        if (info && info.counting) { clearActiveVisuals(); return; }
        if (beat >= b) { clearActiveVisuals(); return; }
        applyProgress(beat);
      },
      onEnd: () => clearActiveVisuals(),
      onStop: () => clearActiveVisuals(),
      onStep: (e, idx) => applyStep(e, idx),
      onError: (err) => {
        if (err && /还没有可以播放的音符/.test(err.message || '')) {
          setFeedback({ kind: 'info', title: '还没有音', text: '先写一个音，再播放。' });
        } else {
          ctx.handleAudioError(err);
        }
      },
    });
    document.addEventListener('keydown', onDocKey);
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '写对了',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》。` : (cfg.solvedMessage || '整句与目标一致。'),
      });
    }
  }

  hardRender();

  return {
    destroy() { document.removeEventListener('keydown', onDocKey); },
    replay() {
      if (!transport) return;
      if (!getEvents().length) { setFeedback({ kind: 'info', title: '还没有音', text: '先在时间尺上点起点，再按琴键写一个音。' }); return; }
      transport.togglePlay();
    },
    revealAnswer() {
      if (state.solved) return;
      const t = current();
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      state.events = t.target.map((e) => ({ eid: makeEid(), pitch: e.pitch, start: e.start, dur: e.dur, vel: e.vel == null ? 0.82 : e.vel }));
      state.selectedId = null;
      state.cursor = null;
      ctx.touch();
      updateTransport();
      refreshBlocks();
      solveCurrent();
    },
    getTip() {
      if (state.solved) return { title: '写对了', text: cfg.explain || '对照目标听一遍：音高、起点和时值三件事都对上了。' };
      const t = current();
      if (feedback && feedback.kind === 'wrong') return { title: feedback.title || '先改一处', text: feedback.text };
      if (getSelected()) {
        const sel = getSelected();
        return { title: `正在改 ${midiToName(sel.pitch)}`, text: '选中方块后，可以在下方改时值和起点，或者直接按琴键替换音高。改完听一听，不要一次动很多处。' };
      }
      if (state.cursor != null) return { title: `准备在第 ${state.cursor + 1} 拍放音`, text: `新音的时值是 ${state.newDur} 拍。在琴键上按一个音，它就会放进这个位置。` };
      return { title: '先选起点，再按琴键', text: t.tip || '在时间尺空白处点一下，出现竖线；再在琴键上按一个音。点方块可以选中并修改。' };
    },
    getDiagnostics() {
      const t = current();
      return `当前小问：${state.targetIndex + 1}/${targets.length}\n目标：${t.promptText}\n当前音符：${getEvents().map((e) => `${midiToName(e.pitch)}@${e.start}+${e.dur}`).join('、') || '无'}\n检查次数：${state.checkAttempts || 0}`;
    },
    getAIContext() {
      const t = current();
      return {
        task: t.promptText,
        targetBeats: t.beats,
        currentNotes: getEvents().map((e) => ({ midi: e.pitch, name: midiToName(e.pitch), startBeat: e.start, durationBeats: e.dur })),
        targetIndex: state.targetIndex + 1,
        totalTargets: targets.length,
        checkAttempts: state.checkAttempts || 0,
        usedAnswer: !!state.usedAnswer,
      };
    },
    getVariants() {
      const base = pure(getEvents().length ? getEvents() : current().target);
      if (!base.length) return null;
      const last = base[base.length - 1];
      const a = base.map((e) => (e === last ? { ...e, dur: e.dur + 0.5 } : e));
      const b = base.map((e, i) => (i === base.length - 2 ? { ...e, pitch: Math.min(84, e.pitch + 2) } : e));
      return [
        { label: '方案 A · 尾音多留半拍', desc: '不改音高，只把最后一个音拉长一点，收束更从容。', events: a, bpm: baseBpm },
        { label: '方案 B · 倒数第二音抬高', desc: '把倒数第二个音抬高两个半音，让结尾更有向上的劲。', events: b, bpm: baseBpm },
      ];
    },
  };
}
