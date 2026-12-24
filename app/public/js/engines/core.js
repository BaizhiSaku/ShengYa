// 声芽 · 练习引擎公共层

import { icon, esc, toast, announce } from '../util.js';
import {
  midiToName, midiToSolfege, midiToJianpuParts, pcOf, isWhiteKey, sortEvents,
} from '../music.js';
import { buildKeyboardHTML, bindKeyboard, clearKeyMarkers, unbindKeyboards } from '../notation.js';
import { Transport } from '../transport.js';
import { renderTransportHTML } from '../transport.js';

export function pointerLabel(pitch) {
  return `${midiToName(pitch)} · ${midiToSolfege(pitch)}`;
}

export function noteBadge(pitch, opts = {}) {
  const jp = midiToJianpuParts(pitch, opts.keyPc || 0);
  return `<span class="note-badge"><b>${esc(midiToName(pitch))}</b><span>${esc(midiToSolfege(pitch))}</span><em>${jp.accidental}${jp.degree}</em><i>${pitch}</i></span>`;
}

export function noteShort(pitch) {
  return `${midiToName(pitch)}（${midiToSolfege(pitch)}）`;
}

/** 标记步骤完成，并在页面底部的 data-engine-footer 位置渲染“下一步”栏 */
export function finishSolve(ctx, record = {}, opts = {}) {
  let solvedRec = ctx.getSolved();
  if (!solvedRec) {
    solvedRec = ctx.solveStep(record);
  }
  const footer = ctx.stageEl.querySelector('[data-engine-footer]');
  if (footer) {
    footer.innerHTML = solvedFooterHTML(ctx, { ...solvedRec, ...record }, opts);
    bindFooter(footer, ctx);
  }
  return solvedRec;
}

export function solvedFooterHTML(ctx, record = {}, opts = {}) {
  const idx = ctx.stepIndex;
  const isLast = idx >= ctx.flow.length - 1;
  if (isLast) return opts.lastHTML || '';
  const nextTitle = ctx.flow[idx + 1] ? ctx.flow[idx + 1].title : '下一步';
  const independent = idx === 3;
  const guided = record.usedAnswer || record.usedHint || record.guided;
  let msg;
  if (opts.message) msg = opts.message;
  else if (independent && !guided) msg = '独立完成，已计入掌握进度。';
  else if (independent) msg = '这一步已完成；因为看过提示或答案，记为跟练，下次复习会再练一次。';
  else if (idx === 2) msg = '跟做完成，下一步关掉提示，换一道题试试。';
  else msg = '完成得不错，继续下一步。';
  return `<div class="solve-bar" role="status">
    <div class="solve-msg">
      <span class="solve-check">${icon('check')}</span>
      <div><strong>${esc(opts.title || '这一步完成了')}</strong><span>${esc(msg)}</span></div>
    </div>
    <div class="solve-actions">
      ${opts.extraHTML || ''}
      <button type="button" class="btn btn-primary" data-ctx-next>下一步：${esc(nextTitle)} ${icon('arrowRight')}</button>
    </div>
  </div>`;
}

export function bindFooter(footer, ctx) {
  footer.querySelectorAll('[data-ctx-next]').forEach((btn) => {
    if (btn._ctxBound) return;
    btn._ctxBound = true;
    btn.addEventListener('click', () => ctx.goNext());
  });
}

export function makeTransport(ctx, root, opts = {}) {
  const mount = root.querySelector('[data-transport]');
  if (!mount) return null;
  const t = new Transport(mount, {
    engine: ctx.engine,
    timbre: ctx.timbre,
    ...opts,
    onError: (err) => {
      if (opts.onError) opts.onError(err);
      else ctx.handleAudioError(err);
    },
  });
  ctx.transports.push(t);
  return t;
}

/**
 * 在容器中挂载一个可弹奏键盘；键盘按键自动发声并调用 onPress
 */
export function mountKeyboard(ctx, host, opts = {}) {
  if (!host) return null;
  host.innerHTML = buildKeyboardHTML(opts);
  const wrap = host.querySelector('[data-keyboard-wrap]');
  const onPress = opts.onPress || (() => {});
  const soundOpts = opts.soundOpts || {};
  bindKeyboard(host, {
    computer: opts.computer !== false,
    anchor: opts.anchor == null ? 60 : opts.anchor,
    onPress: (pitch, source) => {
      ctx.playOne(pitch, {
        dur: opts.soundDur || 0.55,
        instrument: opts.instrument,
        timbre: opts.timbre || ctx.timbre,
        vel: opts.vel == null ? 0.82 : opts.vel,
        ...soundOpts,
      });
      try { onPress(pitch, source); } catch (err) { console.error(err); }
    },
  });
  return wrap;
}

/** 给输入框回车 / 按钮绑定事件的小工具 */
export function bindClick(root, selector, handler) {
  root.querySelectorAll(selector).forEach((el) => {
    if (el._sgaBound) return;
    el._sgaBound = true;
    el.addEventListener('click', (e) => handler(e, el));
  });
}

export function bindEnter(root, selector, handler) {
  root.querySelectorAll(selector).forEach((el) => {
    if (el._sgaBound) return;
    el._sgaBound = true;
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); handler(e, el); }
    });
  });
}

export function keyboardBindCleanup(ctx) {
  // 键盘绑定由 notation.js 在 wrap 上保存清理函数，切页时统一处理
  ctx.cleanups.push(() => {
    ctx.stageEl.querySelectorAll('[data-keyboard-wrap]').forEach((wrap) => {
      if (wrap._kbCleanup) { try { wrap._kbCleanup(); } catch (_) { /* 忽略 */ } wrap._kbCleanup = null; }
    });
  });
}

export function focusNext(container) {
  if (!container) return;
  const target = container.querySelector('button:not([disabled]), [tabindex="0"]');
  if (target) target.focus({ preventScroll: true });
}

export function transportBlockHTML({ metronome = false, compact = false, playText = '播放' } = {}) {
  return `<div class="transport-box">${renderTransportHTML({ metronome, compact, playText })}</div>`;
}

export function resetTransports(ctx) {
  for (const t of ctx.transports) {
    try { t.destroy(); } catch (_) { /* 忽略 */ }
  }
  ctx.transports = [];
  try { unbindKeyboards(ctx.stageEl); } catch (_) { /* 忽略 */ }
  try { ctx.engine.stop(); } catch (_) { /* 忽略 */ }
}

export function toastAnswer(msg, type = 'info') {
  toast(msg, { type });
  announce(msg);
}

export function errorMessage(err) {
  if (!err) return '播放没有成功。';
  if (err.code === 'unsupported') return '当前浏览器不支持 Web Audio。请改用新版 Edge 或 Chrome 打开声芽。';
  return err.message || '播放没有成功，请再试一次。';
}

export function difficultyLabel(stepIndex) {
  return ['盲听', '演示', '跟做', '独立', '应用', '总结'][stepIndex] || '';
}

/** 把键盘事件转为简谱展示文本 */
export function jpText(pitch, keyPc = 0) {
  const p = midiToJianpuParts(pitch, keyPc);
  return `${p.accidental}${p.degree}`;
}

/** 生成与目标比较的换行列表 */
export function diffEventsHTML(actual, target, keyPc = 0) {
  const a = sortEvents(actual || []);
  const t = sortEvents(target || []);
  return a.map((e, i) => {
    const ok = t[i] && e.pitch === t[i].pitch && Math.abs(e.start - t[i].start) < 0.02 && Math.abs(e.dur - t[i].dur) < 0.02;
    return `<span class="mini-token ${ok ? 'is-ok' : 'is-wrong'}">${esc(midiToName(e.pitch))}${!ok && t[i] ? `→${esc(midiToName(t[i].pitch))}` : ''}</span>`;
  }).join('');
}
