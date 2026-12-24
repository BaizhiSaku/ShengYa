// 声芽 · 记谱与琴键渲染（琴键 / 简谱 / 五线谱 / 钢琴卷帘）

import {
  NOTE_NAMES, pcOf, octaveOf, midiToName, midiToSolfege, midiToJianpuParts, isWhiteKey,
  DIATONIC_STEP, sortEvents, eventsEnd,
} from './music.js';
import { esc, icon } from './util.js';

export const COMPUTER_KEYMAP = {
  z: 48, '2': 49, x: 50, '3': 51, c: 52, v: 53, '5': 54, b: 55, '6': 56, n: 57, '7': 58, m: 59,
  a: 60, w: 61, s: 62, e: 63, d: 64, f: 65, t: 66, g: 67, y: 68, h: 69, u: 70, j: 71, k: 72,
  '[': 78, ',': 79, ']': 80, '.': 81, '\\': 82, '/': 83, '=': 84,
  o: 73, l: 74, p: 75, ';': 76, "'": 77,
};
export const KEYMAP_LEGEND = [
  ['A', 'Do'], ['W', '♯Do'], ['S', 'Re'], ['E', '♯Re'], ['D', 'Mi'], ['F', 'Fa'], ['T', '♯Fa'],
  ['G', 'Sol'], ['Y', '♯Sol'], ['H', 'La'], ['U', '♯La'], ['J', 'Si'], ['K', '高Do'],
];

/* ======================= 琴键 ======================= */
export function buildKeyboardHTML(opts = {}) {
  const lo = Number.isFinite(opts.lo) ? opts.lo : 60;
  const hi = Number.isFinite(opts.hi) ? opts.hi : 72;
  const whiteW = opts.whiteW || (hi - lo > 16 ? 40 : 46);
  const whiteH = opts.whiteH || (opts.mini ? 148 : 194);
  const blackW = opts.blackW || Math.round(whiteW * 0.62);
  const blackH = opts.blackH || Math.round(whiteH * 0.62);
  const labels = opts.labels !== false;
  const id = opts.id || `kb_${Math.random().toString(36).slice(2, 7)}`;
  const caption = opts.caption || '';
  const showComputerHint = !!opts.showKeymap;
  const legend = Object.entries(COMPUTER_KEYMAP).filter(([,pitch])=>pitch>=lo && pitch<=hi).sort((a,b)=>a[1]-b[1]).map(([k,pitch])=>[k.toUpperCase(),KEYMAP_LEGEND.find(([key])=>key===k.toUpperCase())?.[1]||midiToName(pitch)]);

  const whites = [];
  for (let p = lo; p <= hi; p++) if (isWhiteKey(p)) whites.push(p);
  if (!whites.length) return '';
  const indexOfWhite = new Map(whites.map((p, i) => [p, i]));
  const xOfWhite = (p) => 6 + indexOfWhite.get(p) * whiteW;
  const totalW = 12 + whites.length * whiteW;
  const svgH = whiteH + 12;

  const frameRects = (opts.frames || []).map((f) => {
    if (!f || !Array.isArray(f.pitches) || !f.pitches.length) return '';
    const info = f.pitches.map((p) => {
      const isW = isWhiteKey(p);
      const w = isW ? whiteW : blackW;
      let x;
      if (isW) x = xOfWhite(p);
      else {
        let prev = p - 1;
        while (prev >= lo && !isWhiteKey(prev)) prev--;
        x = indexOfWhite.has(prev) ? 6 + indexOfWhite.get(prev) * whiteW + whiteW - blackW / 2 - 1 : 6;
      }
      return { x, w, isW };
    });
    const minX = Math.min(...info.map((i) => i.x));
    const maxX = Math.max(...info.map((i) => i.x + i.w));
    const anyWhite = info.some((i) => i.isW);
    const y = 16;
    const h = anyWhite ? whiteH - 34 : blackH - 10;
    const padX = 8;
    const tone = f.tone || 'gold';
    return `<rect class="kb-frame tone-${esc(tone)}" x="${(minX - padX).toFixed(1)}" y="${y}" width="${(maxX - minX + padX * 2).toFixed(1)}" height="${h}" rx="13" fill="none" pointer-events="none"/>
      ${f.label ? `<g class="kb-frame-tag" pointer-events="none"><rect x="${(minX - padX).toFixed(1)}" y="${Math.max(2, y - 12)}" width="${Math.max(46, String(f.label).length * 13 + 16)}" height="20" rx="10"/><text x="${(minX - padX + Math.max(46, String(f.label).length * 13 + 16) / 2).toFixed(1)}" y="${Math.max(2, y - 12) + 14}">${esc(f.label)}</text></g>` : ''}`;
  }).join('');

  const whiteKeys = whites.map((p) => {
    const x = xOfWhite(p);
    const name = midiToName(p);
    const sol = midiToSolfege(p);
    const jp = midiToJianpuParts(p, opts.keyPc || 0);
    const isHighlightC = pcOf(p) === 0 && opts.markC;
    let textHtml = '';
    if (labels) {
      if (opts.labelMode === 'name') {
        textHtml = `<text class="kb-label kb-label-main" x="${x + whiteW / 2}" y="${whiteH - 14}" text-anchor="middle">${esc(name)}</text>`;
      } else if (opts.labelMode === 'number') {
        textHtml = `<text class="kb-label kb-label-main" x="${x + whiteW / 2}" y="${whiteH - 14}" text-anchor="middle">${p}</text>`;
      } else {
        textHtml = `
          <text class="kb-label kb-label-midi" x="${x + whiteW / 2}" y="16" text-anchor="middle">${p}</text>
          <text class="kb-label kb-label-name" x="${x + whiteW / 2}" y="${whiteH - 30}" text-anchor="middle">${esc(name)}</text>
          <text class="kb-label kb-label-sol" x="${x + whiteW / 2}" y="${whiteH - 13}" text-anchor="middle">${esc(sol)} · ${jp.accidental}${jp.degree}</text>`;
      }
    }
    return `<g class="kb-key white-key ${isHighlightC ? 'is-c' : ''}" data-pitch="${p}" role="button" tabindex="0" aria-label="${esc(name)}，${esc(sol)}，MIDI ${p}">
      <rect class="key-face" x="${x}" y="4" width="${whiteW - 1.5}" height="${whiteH}" rx="7"/>
      ${textHtml}
    </g>`;
  }).join('');

  const blackKeyList = [];
  for (let p = lo; p <= hi; p++) if (!isWhiteKey(p)) blackKeyList.push(p);
  const blackKeys = blackKeyList.map((p) => {
    let prev = p - 1;
    while (prev >= lo && !isWhiteKey(prev)) prev--;
    if (!indexOfWhite.has(prev)) return '';
    const x = 6 + indexOfWhite.get(prev) * whiteW + whiteW - blackW / 2 - 1;
    const name = midiToName(p);
    const sol = midiToSolfege(p);
    let textHtml = '';
    if (labels && opts.showBlackLabels !== false) {
      textHtml = `<text class="kb-label kb-label-black" x="${x + blackW / 2}" y="${blackH - 9}" text-anchor="middle">${esc(name.replace('♯', '♯'))}</text>
        <text class="kb-label kb-label-black-num" x="${x + blackW / 2}" y="${blackH - 24}" text-anchor="middle">${p}</text>`;
    }
    return `<g class="kb-key black-key" data-pitch="${p}" role="button" tabindex="0" aria-label="${esc(name)}，${esc(sol)}，MIDI ${p}">
      <rect class="key-face" x="${x.toFixed(1)}" y="4" width="${blackW}" height="${blackH}" rx="5"/>
      ${textHtml}
    </g>`;
  }).join('');

  return `<div class="keyboard-wrap ${opts.className || ''}" data-keyboard-wrap data-keyboard-id="${id}">
    ${caption ? `<div class="keyboard-caption">${caption}</div>` : ''}
    <div class="keyboard-scroll" tabindex="-1">
      <svg class="keyboard-svg" data-keyboard viewBox="0 0 ${totalW} ${svgH}" width="${totalW}" height="${svgH}" role="group" aria-label="钢琴键盘，范围 ${midiToName(lo)} 到 ${midiToName(hi)}">
        <g class="kb-whites">${whiteKeys}</g>
        <g class="kb-blacks">${blackKeys}</g>
        <g class="kb-frames">${frameRects}</g>
      </svg>
    </div>
    ${showComputerHint ? `<div class="keymap-hint"><span class="keymap-title">电脑键盘</span>${legend.map(([k, s]) => `<span class="keymap-item"><kbd>${k}</kbd>${s}</span>`).join('')}</div>` : ''}
  </div>`;
}

export function clearKeyMarkers(root = document, cls = null) {
  root.querySelectorAll('[data-keyboard] .kb-key').forEach((el) => {
    if (cls) el.classList.remove(cls);
    else {
      el.classList.remove('is-active', 'is-good', 'is-bad', 'is-selected', 'is-hint', 'is-target', 'is-down', 'is-dim', 'is-try');
    }
  });
}

export function markKey(root, pitch, cls, on = true) {
  root.querySelectorAll(`[data-keyboard] .kb-key[data-pitch="${pitch}"]`).forEach((el) => el.classList.toggle(cls, on));
}

export function markKeys(root, pitches, cls) {
  root.querySelectorAll('[data-keyboard] .kb-key').forEach((el) => el.classList.remove(cls));
  (pitches || []).forEach((p) => markKey(root, p, cls, true));
}

export function setKeyActiveByEvents(root, events, beat, { cls = 'is-active', includeHeld = true } = {}) {
  root.querySelectorAll('[data-keyboard] .kb-key').forEach((el) => el.classList.remove(cls));
  if (beat == null || beat < -0.0001) return;
  const tol = 0.015;
  const active = new Set();
  for (const e of events || []) {
    if (beat >= e.start - tol && (beat < e.start + e.dur - tol || (includeHeld && Math.abs(beat - (e.start + e.dur)) < 0.03))) active.add(e.pitch);
  }
  active.forEach((p) => markKey(root, p, cls, true));
}

/**
 * 给键盘绑定鼠标 / 触摸与电脑键盘。返回清理函数。
 */
let lastPlayedKeyboard=null
export function bindKeyboard(container, opts = {}) {
  if (!container) return () => {};
  const wrap = container.matches && container.matches('[data-keyboard-wrap]') ? container : container.querySelector('[data-keyboard-wrap]');
  if (!wrap) return () => {};
  if (wrap._kbCleanup) { try { wrap._kbCleanup(); } catch (_) { /* 忽略 */ } }
  const svg = wrap.querySelector('[data-keyboard]');
  const onPress = typeof opts.onPress === 'function' ? opts.onPress : () => {};
  const anchor = opts.anchor == null ? 60 : opts.anchor;
  const mapping = opts.mapping || COMPUTER_KEYMAP;

  const trigger = (pitch, source = 'mouse') => {
    if (!Number.isFinite(pitch)) return;
    markKey(wrap, pitch, 'is-down', true);
    setTimeout(() => markKey(wrap, pitch, 'is-down', false), 170);
    onPress(pitch, source);
  };

  const pointerHandler = (e) => {
    const key = e.target.closest ? e.target.closest('.kb-key') : null;
    if (!key || !svg.contains(key)) return;
    e.preventDefault();
    lastPlayedKeyboard=wrap;trigger(Number(key.dataset.pitch), 'mouse');
  };
  svg.addEventListener('pointerdown', pointerHandler);

  const keyHandler = (e) => {
    if (e.defaultPrevented || e.repeat || e.shiftKey || e.isComposing || !wrap.isConnected || !wrap.getClientRects().length) return;
    if (e.composedPath().some(n=>n.isContentEditable || n.matches?.('input,textarea,select,[role=textbox],#sy-toolbox'))) return;
    const focused=e.target.closest?.('[data-keyboard-wrap]')
    const preferred=focused||lastPlayedKeyboard
    if(preferred&&preferred!==wrap&&preferred.isConnected&&preferred._kbCleanup&&preferred.getClientRects().length){
      const r=preferred.getBoundingClientRect()
      if(r.bottom>0&&r.top<innerHeight)return
    }
    const rect=wrap.getBoundingClientRect();
    if(rect.bottom<=0||rect.top>=innerHeight)return;
    const modal=document.querySelector('dialog[open], [aria-modal=true]:not([hidden])');
    if(modal && !modal.contains(wrap))return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
    const k = /^Key[A-Z]$/.test(e.code)?e.code.slice(-1).toLowerCase():e.key.toLowerCase();
    if (!(k in mapping)) return;

    const pitch = mapping[k] + (anchor - 60);
    if(!svg.querySelector('[data-pitch="'+pitch+'"]'))return;
    e.preventDefault();
    trigger(pitch, 'keyboard');
  };
  const keyUpHandler = (e) => {
    const k = /^Key[A-Z]$/.test(e.code)?e.code.slice(-1).toLowerCase():e.key.toLowerCase();
    if (!(k in mapping)) return;
    const pitch = mapping[k] + (anchor - 60);
    markKey(wrap, pitch, 'is-down', false);
  };
  if (opts.computer !== false) {
    document.addEventListener('keydown', keyHandler);
    document.addEventListener('keyup', keyUpHandler);
  }
  const cleanup = () => {
    if(lastPlayedKeyboard===wrap)lastPlayedKeyboard=null;
    svg.removeEventListener('pointerdown', pointerHandler);
    document.removeEventListener('keydown', keyHandler);
    document.removeEventListener('keyup', keyUpHandler);
  };
  wrap._kbCleanup = cleanup;
  const origUnbind = wrap._kbUnbind;
  if (origUnbind) { try { origUnbind(); } catch (_) { /* 忽略 */ } }
  wrap._kbUnbind = cleanup;
  return cleanup;
}

export function unbindKeyboards(root = document) {
  root.querySelectorAll('[data-keyboard-wrap]').forEach((wrap) => {
    if (wrap._kbCleanup) { try { wrap._kbCleanup(); } catch (_) { /* 忽略 */ } wrap._kbCleanup = null; }
  });
}

/* ======================= 简谱 ======================= */
export function buildJianpuHTML(events, opts = {}) {
  const list = sortEvents(events || []);
  const keyPc = opts.keyPc || 0;
  if (!list.length) return `<div class="notation-empty">${icon('music')}<span>${esc(opts.emptyText || '写下音符后，这里会显示简谱。')}</span></div>`;
  const interactive = opts.interactive !== false;
  const items = list.map((e, i) => {
    const p = midiToJianpuParts(e.pitch, keyPc);
    const dotsUp = p.octave > 0 ? '●'.repeat(Math.min(2, p.octave)) : '';
    const dotsDown = p.octave < 0 ? '●'.repeat(Math.min(2, -p.octave)) : '';
    const durClass = e.dur <= 0.26 ? 'dur-16' : e.dur <= 0.51 ? 'dur-8' : '';
    const dashes = e.dur >= 1.5 ? '—'.repeat(Math.max(1, Math.min(3, Math.round(e.dur - 1)))) : '';
    const dotDur = e.dur > 1.01 && e.dur < 1.5 ? '·' : '';
    const tag = interactive ? 'button' : 'div';
    return `<${tag}${interactive ? ' type="button"' : ''} class="jp-note ${durClass}" data-idx="${i}" data-pitch="${e.pitch}" data-start="${e.start}" data-dur="${e.dur}" aria-label="简谱 ${p.accidental}${p.degree}，${midiToSolfege(e.pitch)}，MIDI ${e.pitch}，${e.dur} 拍">
      <span class="jp-acc">${p.accidental || ''}</span>
      <span class="jp-degree">${p.degree}</span>
      <span class="jp-oct">${dotsUp ? `<span class="jp-dots up">${dotsUp}</span>` : ''}${dotsDown ? `<span class="jp-dots down">${dotsDown}</span>` : ''}</span>
      ${dashes || dotDur ? `<span class="jp-dashes">${dashes}${dotDur}</span>` : ''}
      <span class="jp-midi">${e.pitch}</span>
    </${tag}>`;
  }).join('');
  return `<div class="jianpu ${opts.className || ''}" data-jianpu data-keypc="${keyPc}" role="group" aria-label="简谱，共 ${list.length} 个音">${items}</div>`;
}

/* ======================= 五线谱 ======================= */
const STAFF_TOP = 58;
const STAFF_GAP = 12;
const STAFF_LINES = 5;
const STAFF_BOTTOM = STAFF_TOP + (STAFF_LINES - 1) * STAFF_GAP; // 106
const E4_DIATONIC = 4 * 7 + 2;

function diatonicOf(pitch) {
  const pc = pcOf(pitch);
  return octaveOf(pitch) * 7 + DIATONIC_STEP[pc];
}

export function buildStaffHTML(events, opts = {}) {
  const list = sortEvents(events || []);
  const timeSig = Array.isArray(opts.timeSig) ? opts.timeSig : [4, 4];
  const beatWidth = opts.beatWidth || 86;
  const left = 86;
  if (!list.length) return `<div class="notation-empty">${icon('music')}<span>${esc(opts.emptyText || '五线谱会在这里显示音高与先后。')}</span></div>`;
  const endBeat = Math.max(eventsEnd(list), timeSig[0] || 4);
  const totalBeats = Math.ceil(endBeat / (timeSig[0] || 4)) * (timeSig[0] || 4);
  const width = Math.max(360, left + totalBeats * beatWidth + 36);
  const height = 182;
  const numberTop = 150;

  // 同一拍上同时出现的音稍作水平错开
  const startCounts = new Map();
  const stackMap = new Map();
  list.map((e, i) => ({ e, i })).sort((a, b) => a.e.start - b.e.start || a.e.pitch - b.e.pitch).forEach(({ e, i }) => {
    const key = e.start.toFixed(3);
    const c = startCounts.get(key) || 0;
    startCounts.set(key, c + 1);
    stackMap.set(i, c);
  });

  const stems = [];
  const heads = [];
  const ledgers = [];
  const labels = [];
  const barlines = [];
  list.forEach((e, i) => {
    const cx = left + 16 + e.start * beatWidth + (stackMap.get(i) || 0) * 15;
    const d = diatonicOf(e.pitch);
    const step = d - E4_DIATONIC;
    const y = STAFF_BOTTOM - step * (STAFF_GAP / 2);
    const sharp = [1, 3, 6, 8, 10].includes(pcOf(e.pitch));
    // 加线
    if (step <= -2) for (let s = -2; s >= step; s -= 2) ledgers.push(`<line class="staff-ledger" x1="${cx - 13}" x2="${cx + 13}" y1="${STAFF_BOTTOM - s * (STAFF_GAP / 2)}" y2="${STAFF_BOTTOM - s * (STAFF_GAP / 2)}"/>`);
    if (step >= 10) for (let s = 10; s <= step; s += 2) ledgers.push(`<line class="staff-ledger" x1="${cx - 13}" x2="${cx + 13}" y1="${STAFF_BOTTOM - s * (STAFF_GAP / 2)}" y2="${STAFF_BOTTOM - s * (STAFF_GAP / 2)}"/>`);
    const stemUp = step < 4;
    const stemX = stemUp ? cx + 7.2 : cx - 7.2;
    const stemY2 = stemUp ? y - 34 : y + 34;
    const hollow = e.dur >= 1.9;
    const short = e.dur < 0.75;
    let flag = '';
    if (short) {
      if (stemUp) flag = `<path class="staff-flag" d="M ${stemX} ${stemY2} q 11 6 4 17 q 5 -9 -4 -12" />`;
      else flag = `<path class="staff-flag" d="M ${stemX} ${stemY2} q 11 -6 4 -17 q 5 9 -4 12" />`;
    }
    stems.push(`<line class="staff-stem" x1="${stemX}" y1="${y + (stemUp ? -1 : 1)}" x2="${stemX}" y2="${stemY2}"/>${flag}`);
    heads.push(`<g class="staff-note" data-idx="${i}" data-pitch="${e.pitch}" data-start="${e.start}" data-dur="${e.dur}" role="img" aria-label="${esc(midiToName(e.pitch))}，MIDI ${e.pitch}">
      <ellipse class="notehead ${hollow ? 'is-hollow' : ''}" cx="${cx}" cy="${y}" rx="7.6" ry="5.5" transform="rotate(-20 ${cx} ${y})"/>
      ${sharp ? `<text class="staff-acc" x="${cx - 17}" y="${y + 4}">♯</text>` : ''}
    </g>`);
    if (opts.showNumbers !== false) {
      labels.push(`<g class="staff-num-g" data-idx="${i}">
        <line class="staff-num-line" x1="${cx}" y1="${STAFF_BOTTOM + 4}" x2="${cx}" y2="${numberTop - 12}"/>
        <rect class="staff-num-bg" x="${cx - 14}" y="${numberTop - 12}" width="28" height="17" rx="8.5"/>
        <text class="staff-num" x="${cx}" y="${numberTop}" text-anchor="middle">${e.pitch}</text>
      </g>`);
    }
  });

  const barBeats = timeSig[0] || 4;
  const bars = Math.ceil(totalBeats / barBeats);
  for (let b = 1; b <= bars; b++) {
    const x = left + 16 + b * barBeats * beatWidth - 12;
    barlines.push(`<line class="staff-bar ${b === bars ? 'is-final' : ''}" x1="${x}" x2="${x}" y1="${STAFF_TOP}" y2="${STAFF_BOTTOM}"/>`);
  }

  return `<div class="staff-wrap ${opts.className || ''}" data-staff-wrap>
    <div class="staff-scroll">
      <svg class="staff-svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="group" aria-label="高音谱号五线谱">
        <g class="staff-lines">${Array.from({ length: STAFF_LINES }, (_, k) => `<line x1="${left - 22}" x2="${width - 20}" y1="${STAFF_TOP + k * STAFF_GAP}" y2="${STAFF_TOP + k * STAFF_GAP}"/>`).join('')}</g>
        <text class="staff-clef" x="14" y="${STAFF_BOTTOM + 8}" font-size="76">𝄞</text>
        <g class="staff-timesig"><text x="${left - 24}" y="${STAFF_TOP + 26}">${timeSig[0] || 4}</text><text x="${left - 24}" y="${STAFF_TOP + 50}">${timeSig[1] || 4}</text></g>
        <g class="staff-bars">${barlines.join('')}</g>
        <g class="staff-ledgers">${ledgers.join('')}</g>
        <g class="staff-stems">${stems.join('')}</g>
        <g class="staff-heads">${heads.join('')}</g>
        <g class="staff-labels">${opts.showNumbers !== false ? labels.join('') : ''}</g>
      </svg>
    </div>
    <div class="notation-legend"><span>高音谱号</span><span>每个音下方的数字是 MIDI 编号</span><span>空心音符为二分音符</span></div>
  </div>`;
}

/* ======================= 钢琴卷帘 ======================= */
export function buildRollHTML(events, opts = {}) {
  const list = sortEvents(events || []);
  if (!list.length) {
    return `<div class="roll-wrap ${opts.className || ''}" data-roll-wrap><div class="notation-empty">${icon('sliders')}<span>${esc(opts.emptyText || '钢琴卷帘：纵向是音高，横向是时间。')}</span></div></div>`;
  }
  let minP = opts.lo;
  let maxP = opts.hi;
  if (minP == null) minP = Math.min(...list.map((e) => e.pitch)) - (opts.pad == null ? 1 : opts.pad);
  if (maxP == null) maxP = Math.max(...list.map((e) => e.pitch)) + (opts.pad == null ? 1 : opts.pad);
  minP = Math.max(24, Math.min(96, minP));
  maxP = Math.min(103, Math.max(minP + 4, maxP));
  if (maxP - minP > 36) {
    minP = Math.max(24, Math.min(...list.map((e) => e.pitch)) - 1);
    maxP = Math.min(103, Math.max(...list.map((e) => e.pitch)) + 1);
  }
  const rowH = opts.rowH || 18;
  const labelW = opts.labelWidth || 64;
  const headerH = 22;
  const beatW = opts.beatWidth || 46;
  const totalBeats = Math.max(opts.beats || 0, Math.ceil(eventsEnd(list)));
  const cols = Math.max(1, totalBeats);
  const width = labelW + cols * beatW + 8;
  const rows = maxP - minP + 1;
  const height = headerH + rows * rowH + 8;
  const barBeats = (Array.isArray(opts.timeSig) ? opts.timeSig[0] : 4) || 4;

  const rowHtml = [];
  for (let p = maxP; p >= minP; p--) {
    const y = headerH + (maxP - p) * rowH;
    const black = !isWhiteKey(p);
    rowHtml.push(`<rect class="roll-row-bg ${black ? 'is-black-row' : ''}" x="${labelW}" y="${y}" width="${cols * beatW + 8}" height="${rowH}"/>`);
    rowHtml.push(`<line class="roll-row-sep" x1="${labelW}" x2="${width}" y1="${y + rowH}" y2="${y + rowH}"/>`);
    rowHtml.push(`<text class="roll-row-label ${pcOf(p) === 0 ? 'is-c' : ''}" x="${labelW - 7}" y="${y + rowH - 5}" text-anchor="end">${midiToName(p)} <tspan class="roll-row-num">${p}</tspan></text>`);
  }
  const grid = [];
  for (let b = 0; b <= cols; b++) {
    const x = labelW + b * beatW;
    const isBar = b % barBeats === 0;
    grid.push(`<line class="roll-beat-line ${isBar ? 'is-bar' : ''}" x1="${x}" x2="${x}" y1="${headerH}" y2="${height - 6}"/>`);
    if (b < cols) grid.push(`<text class="roll-beat-num ${isBar ? 'is-bar' : ''}" x="${x + 5}" y="15">${b + 1}</text>`);
  }
  const notes = list.map((e, i) => {
    const x = labelW + e.start * beatW + 1;
    const y = headerH + (maxP - e.pitch) * rowH + 1.5;
    const w = Math.max(7, e.dur * beatW - 2);
    const h = rowH - 3;
    const track = e.track || 'melody';
    const showLabel = w >= 32 && opts.showPitchInNote !== false;
    return `<g class="roll-note track-${esc(track)}" data-idx="${i}" data-pitch="${e.pitch}" data-start="${e.start}" data-dur="${e.dur}" tabindex="0" role="img" aria-label="${esc(midiToName(e.pitch))}，从第 ${e.start + 1} 拍开始，长 ${e.dur} 拍">
      <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="4"/>
      ${showLabel ? `<text class="roll-note-label" x="${(x + 5).toFixed(1)}" y="${(y + h - 4).toFixed(1)}">${opts.drumLabels && track === 'drum' ? drumShort(e.pitch) : midiToName(e.pitch)}</text>` : ''}
      ${opts.showNumbers !== false && w >= (showLabel ? 55 : 24) ? `<text class="roll-note-num" x="${(x + w - 4).toFixed(1)}" y="${(y + h - 4).toFixed(1)}" text-anchor="end">${e.pitch}</text>` : ''}
    </g>`;
  }).join('');

  return `<div class="roll-wrap ${opts.className || ''}" data-roll-wrap>
    <div class="roll-scroll">
      <svg class="roll-svg" data-roll data-lo="${minP}" data-hi="${maxP}" data-row-h="${rowH}" data-label-w="${labelW}" data-beat-w="${beatW}" data-header-h="${headerH}" data-cols="${cols}" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="group" aria-label="钢琴卷帘，纵向音高，横向时间">
        <rect class="roll-header-bg" x="0" y="0" width="${width}" height="${headerH}"/>
        <g class="roll-rows">${rowHtml.join('')}</g>
        <g class="roll-grid">${grid.join('')}</g>
        <g class="roll-notes">${notes}</g>
        <line class="roll-playhead" x1="${labelW}" x2="${labelW}" y1="${headerH}" y2="${height - 6}" style="opacity:0"/>
      </svg>
    </div>
    <div class="notation-legend"><span>纵向 = 音高</span><span>横向 = 先后</span><span>方块长度 = 时值</span></div>
  </div>`;
}

function drumShort(pitch) {
  const map = { 36: '底鼓', 38: '军鼓', 42: '闭镲', 46: '开镲', 39: '拍手', 37: '边击' };
  return map[pitch] || '';
}

export function setRollPlayhead(root, beat) {
  const svg = root.querySelector('[data-roll]');
  if (!svg) return;
  const line = svg.querySelector('.roll-playhead');
  if (!line) return;
  if (beat == null || beat < 0) { line.style.opacity = '0'; return; }
  const labelW = Number(svg.dataset.labelW) || 64;
  const beatW = Number(svg.dataset.beatW) || 46;
  const cols = Number(svg.dataset.cols) || 1;
  const clamped = Math.max(0, Math.min(cols, beat));
  const x = labelW + clamped * beatW;
  line.setAttribute('x1', x);
  line.setAttribute('x2', x);
  line.style.opacity = '0.9';
}

/** 高亮当前正在发声的事件（按事件索引） */
export function highlightByBeat(root, selector, events, beat, activeClass = 'is-active') {
  const els = root.querySelectorAll(selector);
  const active = new Set();
  if (beat != null && beat >= 0) {
    (events || []).forEach((e, i) => {
      if (beat >= e.start - 0.001 && beat < e.start + Math.max(e.dur, 0.08) - 0.001) active.add(i);
    });
  }
  els.forEach((el) => {
    const idx = Number(el.dataset.idx);
    if (Number.isFinite(idx)) el.classList.toggle(activeClass, active.has(idx));
  });
}

export function clearNotationHighlight(root, selector = '.is-active') {
  root.querySelectorAll(selector).forEach((el) => el.classList.remove('is-active'));
}

export function bindNotationClicks(root, handler) {
  const listener = (e) => {
    const el = e.target.closest ? e.target.closest('[data-idx]') : null;
    if (!el || !root.contains(el)) return;
    if (el.closest('input, textarea, select')) return;
    const idx = Number(el.dataset.idx);
    if (Number.isFinite(idx)) handler(idx, el, e);
  };
  root.addEventListener('click', listener);
  return () => root.removeEventListener('click', listener);
}

/** 常用的“只用一种视图”标签栏 */
export function buildViewTabsHTML(views, active, opts = {}) {
  const names = { keyboard: '琴键', jianpu: '简谱', staff: '五线谱', roll: '钢琴卷帘' };
  return `<div class="view-tabs" role="tablist" aria-label="${esc(opts.label || '记谱视图')}">
    ${views.map((v) => `<button type="button" role="tab" aria-selected="${v === active}" class="view-tab ${v === active ? 'is-active' : ''}" data-view="${v}">${names[v] || esc(v)}</button>`).join('')}
  </div>`;
}

export function buildVocabChip(term, extraAttrs = '') {
  return `<button type="button" class="term-chip" data-term="${esc(term)}" ${extraAttrs}>${icon('volume', 'ico-xs')}<span>${esc(term)}</span></button>`;
}



