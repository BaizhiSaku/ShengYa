// 声芽 · 混音与交付引擎：推子与余量、声像、均衡与动态、空间、定位点与 WAV 导出

import { esc, icon, announce, toast } from '../util.js';
import {
  ev, sortEvents, eventsEnd, midiToName, midiToSolfege, chordRootMidi, chordBlockEvents, chordArpEvents,
  energyDrumPattern, patternForBars, drumPatternToEvents, parseChordSymbol, rangeOf,
} from '../music.js';
import { buildRollHTML, highlightByBeat, setRollPlayhead } from '../notation.js';
import { finishSolve, transportBlockHTML, resetTransports, bindFooter } from './core.js';
import { exportWav } from './exports.js';
import { findWorkByLesson, findLatestWork } from '../store.js';

export const LEVEL_WEIGHTS = { vocal: 0.34, drums: 0.40, bass: 0.32, chords: 0.26 };
export const TRACK_LABELS = { vocal: '人声', drums: '鼓', bass: '贝斯', chords: '和弦', guitar: '吉他', keys: '键盘' };

const VOCAL_MELODY_1 = [64, 67, 69, 67, 64, 67, 72, 69, 69, 67, 64, 62, 60, 62, 64, 67];
const VOCAL_MELODY_2 = [69, 72, 76, 72, 69, 72, 74, 72, 67, 69, 72, 67, 62, 64, 67, 71];

/** 混音练习素材（《开灯》副歌片段） */
export function buildMixMaterial(kind = 'levels', variant = 1) {
  const chords = variant === 2 ? ['Am', 'F', 'C', 'G'] : ['C', 'G', 'Am', 'F'];
  const melody = variant === 2 ? VOCAL_MELODY_2 : VOCAL_MELODY_1;
  const bpm = variant === 2 ? 84 : 80;
  const out = [];
  // 人声旋律：力度略有起伏，便于听出压缩前后
  melody.forEach((p, i) => {
    const vel = [0.72, 0.58, 0.78, 0.6, 0.7, 0.56, 0.82, 0.62, 0.74, 0.58, 0.76, 0.6, 0.66, 0.56, 0.72, 0.62][i] || 0.7;
    out.push(ev(p, i, 0.88, vel, 'vocal', { lyrics: '' }));
  });
  if (kind === 'pan') {
    for (let bar = 0; bar < 4; bar++) {
      const chord = chords[bar];
      out.push(...chordArpEvents(chord, bar * 4, 4, { octave: 4, vel: 0.46, step: 0.5, pattern: 'updown', track: 'guitar', instrument: 'guitar' }));
      out.push(...chordBlockEvents(chord, bar * 4, 4, { octave: 3, vel: 0.4, track: 'keys', instrument: 'keys' }));
      out.push(ev(chordRootMidi(chord, 2), bar * 4, 3.8, 0.6, 'bass', { instrument: 'bass' }));
    }
    return { events: sortEvents(out), bpm, timeSig: [4, 4], chords, title: '《开灯》副歌片段 · 声像练习', variant };
  }
  if (kind === 'space') {
    for (let bar = 0; bar < 4; bar++) {
      const chord = chords[bar];
      out.push(...chordBlockEvents(chord, bar * 4, 4, { octave: 3, vel: 0.4, track: 'chord', instrument: 'pad' }));
      out.push(ev(chordRootMidi(chord, 2), bar * 4, 3.8, 0.56, 'bass', { instrument: 'bass' }));
    }
    return { events: sortEvents(out), bpm, timeSig: [4, 4], chords, title: '《窗边》人声句 · 空间练习', variant };
  }
  for (let bar = 0; bar < 4; bar++) {
    const chord = chords[bar];
    const chordVel = kind === 'eq' ? 0.74 : 0.48;
    out.push(...chordBlockEvents(chord, bar * 4, 4, { octave: 3, vel: chordVel, track: 'chord', instrument: 'keys' }));
    out.push(ev(chordRootMidi(chord, 2), bar * 4, 3.8, kind === 'eq' ? 0.78 : 0.62, 'bass', { instrument: 'bass' }));
  }
  const drumPattern = patternForBars(energyDrumPattern(1), 4);
  out.push(...drumPatternToEvents(drumPattern, { bars: 4, startBeat: 0 }));
  return { events: sortEvents(out), bpm, timeSig: [4, 4], chords, title: '《开灯》副歌片段 · 混音练习', variant };
}

function panWord(v) {
  if (v === 0) return '居中';
  return `${v < 0 ? '左' : '右'} ${Math.abs(v)}`;
}
function beatPosLabel(beat) {
  const b = Math.max(0, Number(beat) || 0);
  const bar = Math.floor(b / 4) + 1;
  const rem = b - (bar - 1) * 4;
  return `第 ${bar} 小节第 ${Number((rem + 1).toFixed(2))} 拍`;
}

export function mountMixer(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('mixer');
  const state = slot.data;
  const kind = cfg.kind || 'levels';
  const material = buildMixMaterial(kind === 'space' ? 'space' : kind === 'pan' ? 'pan' : 'levels', cfg.variant || 1);
  const events = material.events;
  const bpm = material.bpm;
  if (ctx.isSolved()) state.solved = true;
  if (state.usedAnswer == null) state.usedAnswer = false;
  if (state.attempts == null) state.attempts = 0;
  let feedback = state.feedback || null;

  /* ---------------- 状态初始化 ---------------- */
  if (kind === 'levels') {
    if (!state.faders) state.faders = { ...(cfg.initial?.faders || { vocal: 100, drums: 100, bass: 100, chords: 100 }) };
    if (state.master == null) state.master = cfg.initial?.master == null ? 100 : cfg.initial.master;
  } else if (kind === 'pan') {
    if (!state.pan) state.pan = { ...(cfg.initialPan || { vocal: 0, guitar: 0, keys: 0, bass: 0 }) };
    if (state.monoChecked == null) state.monoChecked = false;
    if (state.playedStereo == null) state.playedStereo = false;
    if (state.playedMono == null) state.playedMono = false;
  } else if (kind === 'eq') {
    if (state.mudCut == null) state.mudCut = cfg.initialEq?.mudCut || false;
    if (state.compress == null) state.compress = cfg.initialEq?.compress || false;
    if (state.makeupDb == null) state.makeupDb = cfg.initialEq?.makeupDb || 0;
    if (!state.ab) state.ab = { aProcessed: Math.random() < 0.5, heardA: false, heardB: false, vote: null, correct: false, wrong: 0 };
    if (state.ab.wrong == null) state.ab.wrong = 0;
  } else if (kind === 'space') {
    if (!state.space) state.space = cfg.initialSpace || 'dry';
    if (state.returnPct == null) state.returnPct = cfg.initialReturn == null ? 100 : cfg.initialReturn;
    if (!state.tried) state.tried = { dry: false, short: false, long: false };
  }

  const target = cfg.target || {};

  /* ---------------- 通用 ---------------- */
  function levelPeak(faders = state.faders, master = state.master) {
    const sum = Object.entries(LEVEL_WEIGHTS).reduce((n, [k, w]) => n + w * ((faders[k] || 0) / 100), 0);
    return sum * ((master || 0) / 100) * 1.05;
  }
  function dbText(peak) {
    if (peak <= 0.0001) return '-∞ dB';
    const db = 20 * Math.log10(peak);
    return `${db >= 0 ? '+' : ''}${db.toFixed(1)} dB`;
  }
  function levelsChecklist() {
    const peak = levelPeak();
    const items = [];
    const maxPeak = target.maxPeak == null ? 0.92 : target.maxPeak;
    const minPeak = target.minPeak == null ? 0.5 : target.minPeak;
    items.push({ ok: peak <= maxPeak + 1e-9, text: `削波指示熄灭：峰值不超过 ${maxPeak.toFixed(2)}` });
    items.push({ ok: peak >= minPeak - 1e-9, text: `保留余量：峰值不低于 ${minPeak.toFixed(2)}` });
    Object.entries(target.mins || {}).forEach(([k, v]) => {
      items.push({ ok: (state.faders[k] || 0) >= v, text: `${TRACK_LABELS[k]}推子 ≥ ${v}` });
    });
    Object.entries(target.maxs || {}).forEach(([k, v]) => {
      items.push({ ok: (state.faders[k] || 0) <= v, text: `${TRACK_LABELS[k]}推子 ≤ ${v}` });
    });
    return items;
  }
  function panChecklist() {
    const p = state.pan;
    const req = target;
    const items = [];
    if (req.vocalCenter !== false) items.push({ ok: Math.abs(p.vocal) <= 5, text: '主唱居中（声像在 −5 到 +5 之间）' });
    const minAbs = req.minAbs == null ? 25 : req.minAbs;
    const sep = req.minSep == null ? 50 : req.sep;
    items.push({ ok: Math.abs(p.guitar) >= minAbs && Math.abs(p.keys) >= minAbs, text: `吉他与键盘都离开中间（各自至少偏 ${minAbs}）` });
    items.push({ ok: p.guitar * p.keys < 0 && Math.abs(p.guitar - p.keys) >= sep, text: '吉他、键盘分居左右两侧' });
    if (req.bassCenter !== false) items.push({ ok: Math.abs(p.bass) <= 15, text: '贝斯留在中间附近（−15 到 +15）' });
    if (req.requireStereoPlayed !== false) items.push({ ok: !!state.playedStereo, text: '用立体声播放听过一遍' });
    if (req.requireMonoPlayed !== false) items.push({ ok: !!state.playedMono, text: '切到单声道检查过主唱能否辨认' });
    return items;
  }
  function eqChecklist() {
    const req = cfg.require || { tech: 'eq', makeupMin: 1, makeupMax: 4 };
    const items = [];
    let techLabel = '';
    if (req.tech === 'eq') { techLabel = '只开启“清理低频浑浊”，关闭压缩'; items.push({ ok: state.mudCut && !state.compress, text: techLabel }); }
    else if (req.tech === 'compress') { techLabel = '只开启“温和压缩”，关闭 EQ'; items.push({ ok: state.compress && !state.mudCut, text: techLabel }); }
    else { techLabel = '只开启一项小处理（EQ 或压缩，二选一）'; items.push({ ok: state.mudCut !== state.compress, text: techLabel }); }
    const minM = req.makeupMin == null ? 1 : req.makeupMin;
    const maxM = req.makeupMax == null ? 4 : req.makeupMax;
    items.push({ ok: state.makeupDb >= minM - 1e-9 && state.makeupDb <= maxM + 1e-9, text: `增益补偿在 +${minM} 到 +${maxM} dB 之间` });
    items.push({ ok: !!state.ab.correct, text: '盲听 A / B 两版，选出处理后的那一版' });
    return items;
  }
  function spaceChecklist() {
    const req = cfg.require || { allowed: ['short'], returnMin: 10, returnMax: 45, needTriedAll: true };
    const items = [];
    if (req.needTriedAll !== false) items.push({ ok: state.tried.dry && state.tried.short && state.tried.long, text: '干声、短混响、长混响三种都试听并比较过' });
    items.push({ ok: (req.allowed || ['short']).includes(state.space), text: `选择：${(req.allowed || ['short']).map(spaceName).join(' 或 ')}` });
    items.push({ ok: state.returnPct >= (req.returnMin == null ? 0 : req.returnMin) && state.returnPct <= (req.returnMax == null ? 45 : req.returnMax), text: `效果返回在 ${req.returnMin == null ? 0 : req.returnMin}% 到 ${req.returnMax == null ? 45 : req.returnMax}% 之间` });
    return items;
  }
  function spaceName(id) { return id === 'dry' ? '干声' : id === 'short' ? '短混响' : '长混响'; }
  function checklistOk(items) { return items.every((i) => i.ok); }

  function checklistHTML(items) {
    return `<div class="mix-checklist" data-mix-checklist>${items.map((i) => `<span class="mix-check ${i.ok ? 'is-ok' : ''}">${icon(i.ok ? 'check' : 'info')}<span>${esc(i.text)}</span></span>`).join('')}</div>`;
  }
  function checklistPlain(items) { return items.map((i) => i.text).join('；'); }
  function failedItems(items) { return items.filter((i) => !i.ok); }

  function refreshChecklistUI(items) {
    const host = root.querySelector(`${'[data-mix-checklist]'}`);
    if (host) host.outerHTML = checklistHTML(items);
  }

  function setFeedback(fb) {
    feedback = fb;
    state.feedback = fb;
    const el = root.querySelector('[data-mix-feedback]');
    if (el) el.innerHTML = feedbackHTML();
  }

  function feedbackHTML() {
    if (state.solved) {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '混音这一步完成了')}</b></div><p>${esc(cfg.explain || '先建立平衡，再检查削波与余量；每次只动一处，再复听确认。')}</p></div>`;
    }
    if (!feedback) return '';
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text)}</p></div>`;
    if (feedback.kind === 'correct') return `<div class="feedback-card is-correct"><div class="fb-head">${icon('check')}<b>${esc(feedback.title || '对了')}</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '再调整一点')}</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  /* ---------------- 播放 ---------------- */
  let playCount = 0;
  async function playCurrent(mode = 'mix') {
    const id = ++playCount;
    try {
      if (kind === 'levels') {
        await ctx.engine.play(events, {
          bpm, timeSig: material.timeSig, timbre: ctx.timbre, countIn: 0, tailSeconds: 0.45, reverb: 0.12,
          trackGain: { vocal: state.faders.vocal / 100, drum: state.faders.drums / 100, bass: state.faders.bass / 100, chord: state.faders.chords / 100 },
          masterGain: state.master / 100,
        }, { onEnd: () => {} });
      } else if (kind === 'pan') {
        const panObj = mode === 'mono' || state.monoMode
          ? { vocal: 0, guitar: 0, keys: 0, bass: 0 }
          : { vocal: state.pan.vocal / 100, guitar: state.pan.guitar / 100, keys: state.pan.keys / 100, bass: state.pan.bass / 100 };
        await ctx.engine.play(events, { bpm, timeSig: material.timeSig, timbre: ctx.timbre, countIn: 0, tailSeconds: 0.45, reverb: 0.12, pan: panObj }, { onEnd: () => {} });
      } else if (kind === 'eq') {
        let processed;
        if (mode === 'processed') processed = true;
        else if (mode === 'original') processed = false;
        else if (mode === 'A') processed = state.ab.aProcessed;
        else processed = !state.ab.aProcessed;
        await ctx.engine.play(events, {
          bpm, timeSig: material.timeSig, timbre: ctx.timbre, countIn: 0, tailSeconds: 0.45,
          reverb: processed ? 0.13 : 0.13,
          fx: processed ? { mudCut: !!state.mudCut, compress: !!state.compress } : {},
          makeupDb: processed ? state.makeupDb : 0,
        }, { onEnd: () => {} });
      } else if (kind === 'space') {
        const wetMap = { dry: 0, short: 0.32, long: 0.72 };
        const wet = (wetMap[state.space] || 0) * (state.returnPct / 100);
        await ctx.engine.play(events, {
          bpm, timeSig: material.timeSig, timbre: ctx.timbre, countIn: 0,
          reverb: wet, tailSeconds: state.space === 'dry' ? 0.3 : 1.1,
        }, { onEnd: () => {} });
      }
    } catch (err) {
      if (id === playCount) ctx.handleAudioError(err);
    }
  }

  /* ---------------- 求解 ---------------- */
  function saveMixWork(items) {
    if (!step.saveWork) return;
    let mix = null;
    if (kind === 'levels') mix = { kind: 'levels', faders: { ...state.faders }, master: state.master, peak: Math.round(levelPeak() * 1000) / 1000 };
    else if (kind === 'pan') mix = { kind: 'pan', pan: { ...state.pan }, monoChecked: !!state.monoChecked };
    else if (kind === 'eq') mix = { kind: 'eq', mudCut: !!state.mudCut, compress: !!state.compress, makeupDb: state.makeupDb };
    else if (kind === 'space') mix = { kind: 'space', space: state.space, returnPct: state.returnPct };
    ctx.saveWork(step, {
      events, bpm, timeSig: material.timeSig, key: cfg.key || 'C', mix,
      ...(step.saveWork.extra || {}),
    });
  }

  function solveNow() {
    if (state.solved) return;
    state.solved = true;
    state.solvedAt = Date.now();
    state.feedback = null;
    feedback = null;
    ctx.touch();
    saveMixWork();
    hardRender();
    announce('混音完成');
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '混音这一步完成了',
      message: step.saveWork ? `已保存到作品夹《${step.saveWork.title}》。` : (cfg.solvedMessage || '设置和试听都已记录。'),
    });
    ctx.refreshTeacher();
  }

  function confirmBlocked(items) {
    state.attempts = (state.attempts || 0) + 1;
    const bad = failedItems(items);
    ctx.logError('输出', `混音核对未通过：${bad.map((i) => i.text).join('；')}`);
    setFeedback({ kind: 'wrong', title: '还有几项没准备好', text: `${bad.map((i) => i.text).join('；')}。` });
    ctx.touch();
    ctx.refreshTeacher();
  }

  /* ============================================================
   * 分支渲染：levels
   * ============================================================ */
  function levelsBodyHTML() {
    const peak = levelPeak();
    const clipped = peak > 1.0;
    const items = levelsChecklist();
    const pct = Math.min(100, (peak / 1.3) * 100);
    const faderRows = Object.keys(LEVEL_WEIGHTS).map((k) => `<div class="fader-row">
      <span class="fader-name">${TRACK_LABELS[k]}</span>
      <input type="range" class="range fader" data-fader="${k}" min="0" max="100" step="5" value="${state.faders[k]}" ${state.solved ? 'disabled' : ''} aria-label="${TRACK_LABELS[k]}推子">
      <output class="fader-val" data-fader-val="${k}">${state.faders[k]}</output>
    </div>`).join('');
    return `<div class="mix-panel levels-panel">
      <div class="level-meter-card">
        <div class="meter-head"><span>主输出峰值（混音模型）</span><span class="clip-lamp ${clipped ? 'is-clip' : peak > 0.92 ? 'is-warn' : 'is-ok'}" data-clip-lamp>${clipped ? '● 削波 CLIP' : peak > 0.92 ? '▲ 接近上限' : '● 正常'}</span></div>
        <div class="meter-bar"><div class="meter-fill ${clipped ? 'is-clip' : ''}" data-meter-fill style="width:${pct.toFixed(1)}%"></div><span class="meter-mark" style="left:${(0.92 / 1.3 * 100).toFixed(1)}%"></span><span class="meter-mark is-zero" style="left:${(1 / 1.3 * 100).toFixed(1)}%"></span></div>
        <div class="meter-scale"><span>0</span><span>0.5</span><span>0.92 余量线</span><span>1.0 削波</span></div>
        <div class="meter-read"><b data-peak-db>${dbText(peak)}</b><span>峰值线性值 <em data-peak-val>${peak.toFixed(3)}</em></span></div>
      </div>
      <div class="faders">
        <div class="faders-title"><b>轨道推子</b><span class="micro-note">先人声与鼓，再加入低音与和弦</span></div>
        ${faderRows}
        <div class="fader-row master-row">
          <span class="fader-name">主输出</span>
          <input type="range" class="range fader" data-master min="40" max="100" step="5" value="${state.master}" ${state.solved ? 'disabled' : ''} aria-label="主输出推子">
          <output class="fader-val" data-master-val>${state.master}</output>
        </div>
      </div>
    </div>`;
  }

  function levelsRefresh() {
    const peak = levelPeak();
    const clipped = peak > 1.0;
    const fill = root.querySelector('[data-meter-fill]');
    if (fill) {
      fill.style.width = `${Math.min(100, (peak / 1.3) * 100).toFixed(1)}%`;
      fill.classList.toggle('is-clip', clipped);
    }
    const lamp = root.querySelector('[data-clip-lamp]');
    if (lamp) {
      lamp.className = `clip-lamp ${clipped ? 'is-clip' : peak > 0.92 ? 'is-warn' : 'is-ok'}`;
      lamp.textContent = clipped ? '● 削波 CLIP' : peak > 0.92 ? '▲ 接近上限' : '● 正常';
      if (clipped) state.sawClip = true;
    }
    const db = root.querySelector('[data-peak-db]');
    if (db) db.textContent = dbText(peak);
    const pv = root.querySelector('[data-peak-val]');
    if (pv) pv.textContent = peak.toFixed(3);
    Object.keys(LEVEL_WEIGHTS).forEach((k) => {
      const v = root.querySelector(`[data-fader-val="${k}"]`);
      if (v) v.textContent = state.faders[k];
      const inp = root.querySelector(`[data-fader="${k}"]`);
      if (inp) inp.value = state.faders[k];
    });
    const mv = root.querySelector('[data-master-val]');
    if (mv) mv.textContent = state.master;
    const mi = root.querySelector('[data-master]');
    if (mi) mi.value = state.master;
    refreshChecklistUI(levelsChecklist());
  }

  function bindLevels() {
    root.querySelectorAll('[data-fader]').forEach((inp) => {
      inp.addEventListener('input', () => {
        if (state.solved) return;
        state.faders[inp.dataset.fader] = Number(inp.value);
        ctx.touch();
        levelsRefresh();
        ctx.refreshTeacher();
      });
    });
    const mi = root.querySelector('[data-master]');
    if (mi) mi.addEventListener('input', () => {
      if (state.solved) return;
      state.master = Number(mi.value);
      ctx.touch();
      levelsRefresh();
      ctx.refreshTeacher();
    });
  }

  /* ============================================================
   * 分支渲染：pan
   * ============================================================ */
  function panMarkerHTML(k, p) {
    return `<span class="pan-marker pan-${k}" data-pan-marker="${k}" style="left:${((p + 100) / 2).toFixed(1)}%"><i></i><b>${TRACK_LABELS[k]}</b></span>`;
  }
  function panBodyHTML() {
    const p = state.pan;
    const rows = ['vocal', 'guitar', 'keys', 'bass'].map((k) => `<div class="pan-row ${k === 'guitar' || k === 'keys' ? 'is-other' : ''}">
      <span class="pan-name">${TRACK_LABELS[k]}</span>
      <span class="pan-edge">左</span>
      <input type="range" class="range pan-range" data-pan="${k}" min="-100" max="100" step="5" value="${p[k]}" ${state.solved ? 'disabled' : ''} aria-label="${TRACK_LABELS[k]}声像">
      <span class="pan-edge">右</span>
      <output class="pan-val" data-pan-val="${k}">${panWord(p[k])}</output>
    </div>`).join('');
    return `<div class="mix-panel pan-panel">
      <div class="pan-field">
        <div class="pan-field-head"><span>左 L</span><span>舞台声像</span><span>右 R</span></div>
        <div class="pan-stage">
          <span class="pan-center-line" aria-hidden="true"></span>
          ${['vocal', 'guitar', 'keys', 'bass'].map((k) => panMarkerHTML(k, p[k])).join('')}
        </div>
        <div class="pan-stage-foot"><small>把你的耳朵放在舞台正前方：中间的歌手，左右各一件伴奏。</small></div>
      </div>
      <div class="pan-controls">
        ${rows}
        <div class="pan-actions">
          <button type="button" class="btn btn-soft btn-sm" data-act="pan-stereo">${icon('play')} 立体声播放</button>
          <button type="button" class="btn ${state.monoMode ? 'btn-primary' : 'btn-ghost'} btn-sm" data-act="pan-mono" ${state.solved ? 'disabled' : ''}>${icon('headphones')} ${state.monoMode ? '单声道监听中（点此切回）' : '切到单声道检查'}</button>
        </div>
        <div class="micro-note">立体声里能靠位置分辨乐器；切到单声道后左右合并，如果主唱还能被听清，说明声像没有把旋律遮住。</div>
      </div>
    </div>`;
  }
  function panRefresh() {
    const p = state.pan;
    ['vocal', 'guitar', 'keys', 'bass'].forEach((k) => {
      const inp = root.querySelector(`[data-pan="${k}"]`);
      if (inp) inp.value = p[k];
      const val = root.querySelector(`[data-pan-val="${k}"]`);
      if (val) val.textContent = panWord(p[k]);
      const mk = root.querySelector(`[data-pan-marker="${k}"]`);
      if (mk) mk.style.left = `${((p[k] + 100) / 2).toFixed(1)}%`;
    });
    refreshChecklistUI(panChecklist());
  }
  function bindPan() {
    root.querySelectorAll('[data-pan]').forEach((inp) => {
      inp.addEventListener('input', () => {
        if (state.solved) return;
        state.pan[inp.dataset.pan] = Number(inp.value);
        ctx.touch();
        panRefresh();
        ctx.refreshTeacher();
      });
    });
    const st = root.querySelector('[data-act="pan-stereo"]');
    if (st) st.addEventListener('click', () => {
      state.monoMode = false;
      state.playedStereo = true;
      ctx.touch();
      hardRender();
      playCurrent('stereo');
      ctx.refreshTeacher();
    });
    const mono = root.querySelector('[data-act="pan-mono"]');
    if (mono) mono.addEventListener('click', () => {
      state.monoMode = !state.monoMode;
      if (state.monoMode) { state.playedMono = true; state.monoChecked = true; }
      ctx.touch();
      hardRender();
      playCurrent(state.monoMode ? 'mono' : 'stereo');
      ctx.refreshTeacher();
    });
  }

  /* ============================================================
   * 分支渲染：eq
   * ============================================================ */
  function eqBodyHTML() {
    const items = eqChecklist();
    const ab = state.ab;
    return `<div class="mix-panel eq-panel">
      <div class="eq-chain">
        <div class="eq-block">
          <div class="eq-block-head"><span class="eq-dot"></span><b>均衡 EQ</b><small>清理 250 Hz 附近的浑浊</small></div>
          <button type="button" class="toggle-row ${state.mudCut ? 'is-on' : ''}" data-eq-toggle="mudCut" aria-pressed="${state.mudCut}" ${state.solved ? 'disabled' : ''}><span class="toggle-track"><i></i></span><span><b>清理低频浑浊</b><small>250 Hz 小幅衰减（约 −6.5 dB）</small></span></button>
        </div>
        <div class="eq-arrow">${icon('arrowRight')}</div>
        <div class="eq-block">
          <div class="eq-block-head"><span class="eq-dot"></span><b>动态压缩</b><small>把过大的音量波动收小一点</small></div>
          <button type="button" class="toggle-row ${state.compress ? 'is-on' : ''}" data-eq-toggle="compress" aria-pressed="${state.compress}" ${state.solved ? 'disabled' : ''}><span class="toggle-track"><i></i></span><span><b>温和压缩</b><small>平抑人声与伴奏之间的起伏</small></span></button>
        </div>
        <div class="eq-arrow">${icon('arrowRight')}</div>
        <div class="eq-block">
          <div class="eq-block-head"><span class="eq-dot"></span><b>增益补偿</b><small>把处理后的音量补回来再比较</small></div>
          <div class="makeup-control">
            <input type="range" class="range" data-makeup min="0" max="6" step="0.5" value="${state.makeupDb}" ${state.solved ? 'disabled' : ''} aria-label="增益补偿">
            <output data-makeup-val>+${Number(state.makeupDb).toFixed(1)} dB</output>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" data-act="eq-play-proc">${icon('play')} 试听处理版</button>
        </div>
      </div>
      <div class="ab-panel">
        <div class="ab-head"><b>A / B 盲听</b><span class="micro-note">先听 A、B 两版，再判断哪一版是经过了上面的处理。</span></div>
        <div class="ab-cards">
          <div class="ab-card ${ab.heardA ? 'is-heard' : ''} ${ab.correct && ab.aProcessed ? 'is-winning' : ''}">
            <button type="button" class="ab-play" data-ab="A">${icon('play')} 听 A 版</button>
            <small>${ab.correct ? (ab.aProcessed ? '处理版' : '原版') : ab.heardA ? '已听 ✓' : '还没听'}</small>
          </div>
          <div class="ab-card ${ab.heardB ? 'is-heard' : ''} ${ab.correct && !ab.aProcessed ? 'is-winning' : ''}">
            <button type="button" class="ab-play" data-ab="B">${icon('play')} 听 B 版</button>
            <small>${ab.correct ? (!ab.aProcessed ? '处理版' : '原版') : ab.heardB ? '已听 ✓' : '还没听'}</small>
          </div>
        </div>
        <div class="ab-vote">
          <span class="micro-note">${ab.heardA && ab.heardB ? '两版都听过了，哪一版是处理版？' : '两版都听过之后才能判断。'}</span>
          <button type="button" class="btn btn-ghost btn-sm" data-vote="A" ${(!ab.heardA || !ab.heardB) || state.solved ? 'disabled' : ''}>A 版是处理版</button>
          <button type="button" class="btn btn-ghost btn-sm" data-vote="B" ${(!ab.heardA || !ab.heardB) || state.solved ? 'disabled' : ''}>B 版是处理版</button>
        </div>
      </div>
    </div>`;
  }
  function eqRefresh() {
    const mk = root.querySelector('[data-makeup-val]');
    if (mk) mk.textContent = `+${Number(state.makeupDb).toFixed(1)} dB`;
    const inp = root.querySelector('[data-makeup]');
    if (inp) inp.value = state.makeupDb;
    refreshChecklistUI(eqChecklist());
  }
  function bindEq() {
    root.querySelectorAll('[data-eq-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        const key = btn.dataset.eqToggle;
        state[key] = !state[key];
        state.ab.correct = false;
        state.ab.vote = null;
        state.ab.heardA = false; state.ab.heardB = false;
        state.feedback = null; feedback = null;
        ctx.touch();
        hardRender();
        playCurrent('processed');
        ctx.refreshTeacher();
      });
    });
    const mk = root.querySelector('[data-makeup]');
    if (mk) mk.addEventListener('input', () => {
      if (state.solved) return;
      state.makeupDb = Number(mk.value);
      ctx.touch();
      eqRefresh();
    });
    const proc = root.querySelector('[data-act="eq-play-proc"]');
    if (proc) proc.addEventListener('click', () => playCurrent('processed'));
    root.querySelectorAll('[data-ab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        const choice = btn.dataset.ab;
        if (choice === 'A') state.ab.heardA = true; else state.ab.heardB = true;
        state.ab.vote = null;
        ctx.touch();
        hardRender();
        playCurrent(choice);
        ctx.refreshTeacher();
      });
    });
    root.querySelectorAll('[data-vote]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        if (!(state.ab.heardA && state.ab.heardB)) {
          ctx.teacher.flashTip('先把 A、B 两版都听完，再判断。');
          return;
        }
        const choice = btn.dataset.vote;
        const saysProcessed = choice === 'A' ? state.ab.aProcessed : !state.ab.aProcessed;
        if (saysProcessed) {
          state.ab.correct = true;
          state.ab.vote = choice;
          state.feedback = null; feedback = null;
          ctx.touch();
          hardRender();
          setFeedback({ kind: 'correct', title: '听对了', text: state.mudCut || state.compress ? '你辨认出了处理后更干净或更平稳的那一版。' : '不过记得先开启一项处理，再完成这一步。' });
          ctx.refreshTeacher();
        } else {
          state.ab.wrong = (state.ab.wrong || 0) + 1;
          state.attempts = (state.attempts || 0) + 1;
          state.ab.correct = false;
          state.ab.heardA = false; state.ab.heardB = false;
          ctx.logError('输出', `A/B 盲听判断错误：选择了 ${choice} 版为处理版`);
          state.feedback = { kind: 'wrong', title: '还不是处理版', text: '先确认两项处理开关与增益补偿是否已经设置好，再重新听 A、B 两版。注意处理后哪一版听起来更干净或更平顺。' };
          feedback = state.feedback;
          ctx.touch();
          hardRender();
          ctx.refreshTeacher();
        }
      });
    });
  }

  /* ============================================================
   * 分支渲染：space
   * ============================================================ */
  function spaceBodyHTML() {
    const items = spaceChecklist();
    const modes = [['dry', '干声', '没有混响，字音最清楚，但可能显得干'], ['short', '短混响', '像小房间，保留一点空气感'], ['long', '长混响', '像大厅，空间大但歌词容易糊']];
    return `<div class="mix-panel space-panel">
      <div class="space-modes">
        ${modes.map(([id, name, desc]) => `<button type="button" class="space-card ${state.space === id ? 'is-on' : ''} ${state.tried[id] ? 'is-tried' : ''}" data-space="${id}" aria-pressed="${state.space === id}" ${state.solved ? 'disabled' : ''}>
          <span class="space-icon space-${id}">${id === 'dry' ? icon('mic') : id === 'short' ? icon('sparkles') : icon('flask')}</span>
          <span class="space-meta"><b>${name}</b><small>${desc}</small></span>
          <span class="space-state">${state.space === id ? '当前选择' : state.tried[id] ? '已试听' : '点我听'}</span>
        </button>`).join('')}
      </div>
      <div class="fx-return">
        <div class="fx-return-head"><span class="tool-label">效果返回</span><b data-return-val>${state.returnPct}%</b></div>
        <input type="range" class="range" data-return min="0" max="100" step="5" value="${state.returnPct}" ${state.solved ? 'disabled' : ''} aria-label="混响效果返回量">
        <div class="fx-scale"><span>0% 全干</span><span>50%</span><span>100%</span></div>
        <p class="micro-note">返回越小，人声越靠前、歌词越清楚；返回太大，长混响的尾巴会盖住下一个字。</p>
      </div>
      <div class="space-meter"><span class="space-meter-label">当前空间：${esc(spaceName(state.space))} · 效果返回 ${state.returnPct}%</span></div>
    </div>`;
  }
  function spaceRefresh() {
    const lbl = root.querySelector('[data-return-val]');
    if (lbl) lbl.textContent = `${state.returnPct}%`;
    const inp = root.querySelector('[data-return]');
    if (inp) inp.value = state.returnPct;
    const sm = root.querySelector('.space-meter-label');
    if (sm) sm.textContent = `当前空间：${spaceName(state.space)} · 效果返回 ${state.returnPct}%`;
    refreshChecklistUI(spaceChecklist());
  }
  function bindSpace() {
    root.querySelectorAll('[data-space]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        const id = btn.dataset.space;
        state.space = id;
        state.tried[id] = true;
        state.feedback = null; feedback = null;
        ctx.touch();
        hardRender();
        playCurrent('space');
        ctx.refreshTeacher();
      });
    });
    const inp = root.querySelector('[data-return]');
    if (inp) inp.addEventListener('input', () => {
      if (state.solved) return;
      state.returnPct = Number(inp.value);
      ctx.touch();
      spaceRefresh();
    });
    root.querySelectorAll('[data-space]').forEach((btn) => {
      // 在已选状态下再次点击也可重听
      btn.addEventListener('dblclick', () => { if (!state.solved) playCurrent('space'); });
    });
  }

  /* ---------------- 总装 ---------------- */
  function branchHTML() {
    if (kind === 'levels') return levelsBodyHTML();
    if (kind === 'pan') return panBodyHTML();
    if (kind === 'eq') return eqBodyHTML();
    return spaceBodyHTML();
  }
  function scoreLine() {
    if (kind === 'levels') return '当前峰值 ' + levelPeak().toFixed(3) + '（' + dbText(levelPeak()) + '）';
    if (kind === 'pan') return `主唱 ${panWord(state.pan.vocal)} · 吉他 ${panWord(state.pan.guitar)} · 键盘 ${panWord(state.pan.keys)} · 贝斯 ${panWord(state.pan.bass)}`;
    if (kind === 'eq') return `EQ：${state.mudCut ? '开' : '关'} · 压缩：${state.compress ? '开' : '关'} · 补偿 +${Number(state.makeupDb).toFixed(1)} dB`;
    return `空间：${spaceName(state.space)} · 效果返回 ${state.returnPct}%`;
  }

  function fullHTML() {
    const items = kind === 'levels' ? levelsChecklist() : checkListForKind();
    const confirmLabel = step.saveWork ? '确认混音并保存' : '确认混音并复听';
    return `<div class="engine mixer-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '混音')} · ${esc(material.title)}</span>
        <div class="task-text">${cfg.task || ''}</div>
        ${cfg.subtask ? `<p class="task-sub">${esc(cfg.subtask)}</p>` : ''}
      </div>
      ${branchHTML()}
      <div class="mix-play-row">
        <button type="button" class="btn btn-primary btn-sm" data-act="mix-play">${icon('play')} ${kind === 'space' ? `试听${spaceName(state.space)}版` : kind === 'pan' ? (state.monoMode ? '单声道试听' : '立体声试听') : '试听当前混音'}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="mix-stop">${icon('stop')} 停止</button>
        <span class="micro-note">${cfg.listenNote || '每次只改一个地方，再听一遍比较。'}</span>
      </div>
      <div data-mix-checklist-host>${checklistHTML(items)}</div>
      <div class="apply-save-row">
        <button type="button" class="btn btn-primary" data-act="mix-confirm" ${state.solved ? 'disabled' : ''}>${icon('check')} ${confirmLabel}</button>
        <span class="micro-note">${state.solved ? '这一步已记录。' : '全部满足后再确认；不确定就先试听比较。'}</span>
      </div>
      <div data-mix-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }
  function checkListForKind() {
    if (kind === 'pan') return panChecklist();
    if (kind === 'eq') return eqChecklist();
    if (kind === 'space') return spaceChecklist();
    return levelsChecklist();
  }

  function confirmAction() {
    if (state.solved) return;
    const items = checkListForKind();
    if (!checklistOk(items)) {
      confirmBlocked(items);
      return;
    }
    solveNow();
    playCurrent(kind === 'pan' ? (state.monoMode ? 'mono' : 'stereo') : kind === 'space' ? 'space' : kind === 'eq' ? 'processed' : 'mix');
  }

  function bindCommon() {
    const play = root.querySelector('[data-act="mix-play"]');
    if (play) play.addEventListener('click', () => {
      if (kind === 'pan' && state.monoMode) { state.playedMono = true; ctx.touch(); panRefresh(); ctx.refreshTeacher(); playCurrent('mono'); return; }
      if (kind === 'pan') { state.playedStereo = true; ctx.touch(); if (!state.solved) { hardRender(); ctx.refreshTeacher(); } playCurrent('stereo'); return; }
      playCurrent('mix');
    });
    const stop = root.querySelector('[data-act="mix-stop"]');
    if (stop) stop.addEventListener('click', () => { try { ctx.engine.stop(); } catch (_) { /* 忽略 */ } });
    const confirm = root.querySelector('[data-act="mix-confirm"]');
    if (confirm) confirm.addEventListener('click', confirmAction);
  }

  function hardRender() {
    resetTransports(ctx);
    if (kind === 'levels') state.sawClip = state.sawClip || levelPeak() > 1.0;
    root.innerHTML = fullHTML();
    bindCommon();
    if (kind === 'levels') bindLevels();
    else if (kind === 'pan') bindPan();
    else if (kind === 'eq') bindEq();
    else bindSpace();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '混音这一步完成了',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》。` : (cfg.solvedMessage || '设置和试听都已记录。'),
      });
    }
  }

  function levelSolution() {
    if (cfg.solution) return cfg.solution;
    return { faders: { vocal: 75, drums: 65, bass: 45, chords: 35 }, master: 90 };
  }

  hardRender();

  return {
    destroy() { playCount++; },
    replay() {
      if (kind === 'pan') playCurrent(state.monoMode ? 'mono' : 'stereo');
      else if (kind === 'space') playCurrent('space');
      else if (kind === 'eq') playCurrent('processed');
      else playCurrent('mix');
    },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      if (kind === 'levels') {
        const sol = levelSolution();
        state.faders = { ...state.faders, ...sol.faders };
        state.master = sol.master == null ? state.master : sol.master;
      } else if (kind === 'pan') {
        state.pan = { vocal: 0, guitar: -45, keys: 45, bass: 0, ...(cfg.solutionPan || {}) };
        state.playedStereo = true; state.playedMono = true; state.monoChecked = true; state.monoMode = false;
      } else if (kind === 'eq') {
        const req = cfg.require || { tech: 'eq' };
        state.mudCut = req.tech === 'eq' || req.tech === 'anyOne';
        state.compress = req.tech === 'compress';
        state.makeupDb = req.makeupMin != null ? req.makeupMin : 2;
        state.ab.correct = true;
      } else if (kind === 'space') {
        state.space = (cfg.require?.allowed || ['short'])[0];
        state.returnPct = cfg.require?.returnMax != null ? Math.min(cfg.require.returnMax, 30) : 30;
        state.tried = { dry: true, short: true, long: true };
      }
      state.feedback = null; feedback = null;
      ctx.touch();
      hardRender();
      const items = checkListForKind();
      if (checklistOk(items)) solveNow();
      else {
        const bad = failedItems(items);
        setFeedback({ kind: 'info', title: '已经填入一组可行设置', text: `还差：${bad.map((i) => i.text).join('；')}` });
      }
    },
    getTip() {
      if (state.solved) {
        const tips = {
          levels: cfg.explain || '混音先留余量：峰值不要超过 0.92 左右，削波灯熄灭，再让人声和鼓清楚，低音与和弦托住它们。',
          pan: cfg.explain || '主唱放在中间最稳；伴奏分居左右后，即使合并成单声道，也要让主唱仍然能辨认。',
          eq: cfg.explain || '每次只做一个小处理，并把音量补回来再盲听比较，才不会被音量差骗到。',
          space: cfg.explain || '混响是给声音加一个空间，不是加得越多越好；让歌词清楚，才是空间为歌服务。',
        };
        return { title: '这一步完成了', text: tips[kind] || '' };
      }
      if (feedback && feedback.kind === 'wrong') return { title: feedback.title || '再调整一点', text: feedback.text };
      const tips = {
        levels: cfg.tip || '先把四个和弦/贝斯/和弦推子拉低，只留人声和鼓；再一点点把它们加回来，盯着削波灯和峰值。',
        pan: cfg.tip || '先把主唱留在正中，再把吉他、键盘分到左右两边；切到单声道听一遍，主唱还清楚吗？',
        eq: cfg.tip || '题目只要求做一项小处理：先选对开关，再把补偿调到 1～4 dB，最后靠盲听找出处理版。',
        space: cfg.tip || '依次试听干声、短混响、长混响，再回到短混响并把效果返回调低。听歌词，而不是只听空间大小。',
      };
      return { title: '一次只动一处', text: tips[kind] || '' };
    },
    getDiagnostics() {
      return `混音任务（${kind}）：${String(cfg.task || '').replace(/<[^>]+>/g, '')}\n当前：${scoreLine()}\n核对次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return {
        task: String(cfg.task || '').replace(/<[^>]+>/g, ''), kind, material: material.title, bpm,
        currentSetting: scoreLine(), requirements: checkListForKind().map((i) => ({ text: i.text, met: i.ok })),
        attempts: state.attempts || 0, usedAnswer: !!state.usedAnswer,
      };
    },
    getVariants() {
      if (kind === 'levels') {
        const a = { faders: { vocal: 80, drums: 70, bass: 45, chords: 35 }, master: 90 };
        return [
          { label: '方案 A · 人声更靠前', desc: '人声 80、鼓 70、贝斯 40、和弦 30，主输出 90。', events, bpm, mix: a },
          { label: '方案 B · 鼓组更有推动力', desc: '人声 75、鼓 80、贝斯 45、和弦 35，主输出 85。', events, bpm, mix: { faders: { vocal: 75, drums: 80, bass: 45, chords: 35 }, master: 85 } },
        ];
      }
      if (kind === 'space') {
        return [
          { label: '方案 A · 短混响轻返回', desc: '短混响，效果返回 30%。', events, bpm, opts: { reverb: 0.32 * 0.3, tailSeconds: 1.1 } },
          { label: '方案 B · 长混响少一点', desc: '长混响，效果返回 22%。', events, bpm, opts: { reverb: 0.72 * 0.22, tailSeconds: 1.4 } },
        ];
      }
      return null;
    },
  };
}

/* ============================================================
 * 输出与复核（outputLab）
 * ============================================================ */
export function mountOutputLab(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('output');
  const state = slot.data;
  let source = null;
  if (cfg.workLessonId) {
    const w = findWorkByLesson(cfg.workLessonId);
    if (w && w.events && w.events.length) {
      source = { events: w.events, bpm: w.bpm, timeSig: w.timeSig, title: `《${w.title}》（来自作品夹）`, workId: w.id, fromWork: true };
    }
  }
  if (!source && cfg.workTitleLookup) {
    const w = findLatestWork((x) => x.title === cfg.workTitleLookup);
    if (w && w.events && w.events.length) source = { events: w.events, bpm: w.bpm, timeSig: w.timeSig, title: `《${w.title}》（来自作品夹）`, workId: w.id, fromWork: true };
  }
  if (!source) {
    const material = buildMixMaterial('levels', cfg.variant || 1);
    source = { events: material.events, bpm: material.bpm, timeSig: material.timeSig, title: material.title, workId: null, fromWork: false };
  }
  const events = sortEvents(source.events);
  const bpm = source.bpm || 80;
  const timeSig = source.timeSig || [4, 4];
  const noteEnd = eventsEnd(events);
  const totalBeats = Math.max(4, Math.ceil(noteEnd / 4 - 0.001) * 4);
  const requiredRight = cfg.require?.minRight === 'total' ? totalBeats : Math.max(noteEnd, cfg.require?.minRight != null ? Number(cfg.require.minRight) : 0);
  const qcList = (cfg.qc || []).map((q, i) => (typeof q === 'string' ? { id: `q${i}`, label: q } : q));
  const require = { left: 0, tail: true, qc: qcList.length > 0, ...(cfg.require || {}) };

  if (!state.initialized) {
    state.initialized = true;
    state.left = 0;
    state.right = totalBeats;
    state.tail = true;
    state.qc = {};
    state.exported = false;
    state.exportPath = null;
    state.solved = !!ctx.isSolved();
  }
  if (state.left == null) state.left = 0;
  if (state.right == null) state.right = totalBeats;
  if (state.tail == null) state.tail = true;
  if (!state.qc) state.qc = {};
  if (state.exported == null) state.exported = false;
  if (ctx.isSolved()) state.solved = true;
  if (state.attempts == null) state.attempts = 0;
  let feedback = state.feedback || null;
  let playingCtrl = null;

  function qcOK() {
    if (!require.qc) return true;
    return qcList.every((q) => !!state.qc[q.id]);
  }
  function checks() {
    const items = [];
    items.push({ ok: state.left <= 0.001, text: `左定位点在开头（第 1 拍）` });
    items.push({ ok: state.right >= requiredRight - 0.001, text: `右定位点在第 ${Number(requiredRight.toFixed(2))} 拍或之后，不截断任何音` });
    if (require.tail !== false) items.push({ ok: !!state.tail, text: '保留混响尾巴（不把尾音一刀切掉）' });
    items.push({ ok: !!state.exported, text: '把所选范围导出为 WAV' });
    if (require.qc) items.push({ ok: qcOK(), text: '在工程外重听并完成下面的复核清单' });
    return items;
  }
  function conditionsOk() { return checks().every((i) => i.ok); }

  function feedbackHTML() {
    if (state.solved) return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '交付完成')}</b></div><p>${esc(cfg.explain || '导出前检查开头、结尾、杂音与失真；导出后再在工程外重听一遍，才算真正完成。')}</p></div>`;
    if (!feedback) return '';
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text)}</p></div>`;
    if (feedback.kind === 'correct') return `<div class="feedback-card is-correct"><div class="fb-head">${icon('check')}<b>${esc(feedback.title || '导出完成')}</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '还不能交付')}</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  function stripHTML() {
    const l = Math.max(0, Math.min(totalBeats, state.left));
    const r = Math.max(l, Math.min(totalBeats, state.right));
    return `<div class="locator-strip">
      <div class="locator-track">
        <div class="locator-range" style="left:${((l / totalBeats) * 100).toFixed(3)}%;width:${(((r - l) / totalBeats) * 100).toFixed(3)}%"></div>
        <span class="locator-handle is-left" style="left:${((l / totalBeats) * 100).toFixed(3)}%"><b>L</b></span>
        <span class="locator-handle is-right" style="left:${((r / totalBeats) * 100).toFixed(3)}%"><b>R</b></span>
      </div>
      <div class="locator-caption"><span>左定位点：${esc(beatPosLabel(state.left))}</span><span>右定位点：${esc(beatPosLabel(state.right))}</span><span>所有音在第 ${Number(requiredRight.toFixed(2))} 拍前结束</span></div>
    </div>`;
  }

  function qcHTML() {
    if (!qcList.length) return '';
    return `<div class="qc-items">${qcList.map((q) => `<button type="button" class="qc-item ${state.qc[q.id] ? 'is-on' : ''}" data-qc="${esc(q.id)}" aria-pressed="${!!state.qc[q.id]}" ${state.solved ? 'disabled' : ''}><span class="sw-check-box">${state.qc[q.id] ? icon('check') : ''}</span><span>${esc(q.label)}</span></button>`).join('')}</div>`;
  }

  function fullHTML() {
    return `<div class="engine output-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '输出与复核')} · ${esc(source.title)} · ${source.fromWork ? '使用你的作品' : '练习片段'}</span>
        <div class="task-text">${cfg.task || '设好左右定位点，保留混响尾巴，导出 WAV，再在工程外重听检查。'}</div>
        ${cfg.subtask ? `<p class="task-sub">${esc(cfg.subtask)}</p>` : ''}
      </div>
      <div class="output-board">
        <div data-locator-strip>${stripHTML()}</div>
        <div class="locator-controls">
          <label class="locator-input"><span>左定位点 L</span><input type="range" class="range" data-loc="left" min="0" max="${totalBeats}" step="0.5" value="${state.left}" ${state.solved ? 'disabled' : ''}><b data-loc-val="left">${esc(beatPosLabel(state.left))}</b></label>
          <label class="locator-input"><span>右定位点 R</span><input type="range" class="range" data-loc="right" min="0" max="${totalBeats}" step="0.5" value="${state.right}" ${state.solved ? 'disabled' : ''}><b data-loc-val="right">${esc(beatPosLabel(state.right))}</b></label>
          <button type="button" class="toggle-pill ${state.tail ? 'is-on' : ''}" data-act="out-tail" aria-pressed="${state.tail}" ${state.solved ? 'disabled' : ''}>${icon('sparkles')} ${state.tail ? '保留混响尾巴：开' : '保留混响尾巴：关'}</button>
        </div>
      </div>
      <div class="demo-view" data-output-view>${buildRollHTML(events, { beatWidth: 42, rowH: 17, timeSig, beats: totalBeats, showNumbers: true })}</div>
      <div class="output-actions">
        <button type="button" class="btn btn-soft btn-sm" data-act="out-play">${icon('play')} 试听所选范围</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="out-stop">${icon('stop')} 停止</button>
        <button type="button" class="btn btn-primary btn-sm" data-act="out-export" data-exporting="0">${icon('download')} 导出所选范围 WAV</button>
        <span class="micro-note" data-export-status>${state.exported ? `已导出：${esc(state.exportPath || '已保存')}` : '尚未导出'}</span>
      </div>
      <div class="output-checklists">
        <div data-out-checks>${checklistHTMLOut(checks())}</div>
        ${qcHTML() ? `<div class="qc-box"><h4>${icon('headphones')} 在工程外重听，逐项核对（自评）</h4>${qcHTML()}</div>` : ''}
      </div>
      <div class="apply-save-row">
        <button type="button" class="btn btn-primary" data-act="out-confirm" ${state.solved ? 'disabled' : ''}>${icon('check')} ${step.saveWork ? '核对并保存成品' : '核对并完成这一步'}</button>
        <span class="micro-note">${state.solved ? '这一步已记录。' : '导出成功并完成必要复核后，再点这里。'}</span>
      </div>
      <div data-out-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function checklistHTMLOut(items) {
    return `<div class="mix-checklist" data-mix-checklist>${items.map((i) => `<span class="mix-check ${i.ok ? 'is-ok' : ''}">${icon(i.ok ? 'check' : 'info')}<span>${esc(i.text)}</span></span>`).join('')}</div>`;
  }

  function refreshOutUI() {
    const strip = root.querySelector('[data-locator-strip]');
    if (strip) strip.innerHTML = stripHTML();
    ['left', 'right'].forEach((k) => {
      const inp = root.querySelector(`[data-loc="${k}"]`);
      if (inp) inp.value = state[k];
      const lbl = root.querySelector(`[data-loc-val="${k}"]`);
      if (lbl) lbl.textContent = beatPosLabel(state[k]);
    });
    const chk = root.querySelector('[data-out-checks]');
    if (chk) chk.innerHTML = checklistHTMLOut(checks());
    const tailBtn = root.querySelector('[data-act="out-tail"]');
    if (tailBtn) {
      tailBtn.classList.toggle('is-on', !!state.tail);
      tailBtn.setAttribute('aria-pressed', String(!!state.tail));
      tailBtn.innerHTML = `${icon('sparkles')} ${state.tail ? '保留混响尾巴：开' : '保留混响尾巴：关'}`;
    }
    const status = root.querySelector('[data-export-status]');
    if (status) status.textContent = state.exporting ? '正在离线渲染 WAV，请稍等…' : state.exported ? `已导出：${state.exportPath || '已保存'}` : '尚未导出';
    const expBtn = root.querySelector('[data-act="out-export"]');
    if (expBtn) {
      expBtn.disabled = !!state.exporting;
      expBtn.dataset.exporting = state.exporting ? '1' : '0';
      expBtn.innerHTML = state.exporting ? `${icon('clock')} 正在渲染…` : `${icon('download')} 导出所选范围 WAV`;
    }
    const fb = root.querySelector('[data-out-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    root.querySelectorAll('[data-qc]').forEach((b) => {
      b.classList.toggle('is-on', !!state.qc[b.dataset.qc]);
      b.setAttribute('aria-pressed', String(!!state.qc[b.dataset.qc]));
      const box = b.querySelector('.sw-check-box');
      if (box) box.innerHTML = state.qc[b.dataset.qc] ? icon('check') : '';
    });
  }

  function clearHighlight() {
    const host = root.querySelector('[data-output-view]');
    if (!host) return;
    host.querySelectorAll('.roll-note.is-active').forEach((el) => el.classList.remove('is-active'));
    setRollPlayhead(root, null);
  }

  function applyProgress(relBeat, info) {
    if (info && info.counting) { clearHighlight(); return; }
    const beat = state.left + relBeat;
    if (relBeat < 0 || beat > state.right + 0.05) { clearHighlight(); return; }
    const host = root.querySelector('[data-output-view]');
    if (!host) return;
    highlightByBeat(host, '.roll-note', events, beat);
    setRollPlayhead(root, beat);
  }

  async function playRange() {
    if (!events.length) { ctx.handleAudioError(new Error('还没有可播放的音符。')); return; }
    try {
      if (playingCtrl) { try { playingCtrl.stop(); } catch (_) { /* 忽略 */ } }
      const left = Math.max(0, state.left);
      const right = Math.max(left + 0.5, state.right);
      const ctrl = await ctx.engine.play(events, {
        bpm, timeSig, timbre: ctx.timbre, countIn: 1,
        startBeat: left, endBeat: right, loopBeats: right - left, loop: false,
        tailSeconds: state.tail ? 1.2 : 0.15, reverb: 0.18,
      }, {
        onProgress: (rel, info) => applyProgress(rel, info),
        onEnd: () => { clearHighlight(); playingCtrl = null; },
        onStep: (ev0) => {
          clearHighlight();
          const host = root.querySelector('[data-output-view]');
          if (!host) return;
          const idx = sortEvents(events).findIndex((e) => e.start === ev0.start && e.pitch === ev0.pitch);
          if (idx >= 0) { const el = host.querySelector(`.roll-note[data-idx="${idx}"]`); if (el) el.classList.add('is-active'); }
          setRollPlayhead(root, ev0.start);
        },
      });
      playingCtrl = ctrl;
    } catch (err) {
      playingCtrl = null;
      ctx.handleAudioError(err);
    }
  }

  async function exportNow() {
    if (state.exporting) return;
    state.exporting = true;
    refreshOutUI();
    const name = (step.saveWork?.title || cfg.exportName || source.title || '成品').replace(/[《》]/g, '');
    const useTail = state.tail ? (cfg.tailSeconds == null ? 1.8 : cfg.tailSeconds) : 0.15;
    const res = await exportWav(ctx, name, events, {
      bpm, timeSig, startBeat: Math.max(0, state.left), endBeat: Math.max(state.left + 0.5, state.right), tailSeconds: useTail, reverb: 0.18, masterGain: 0.9,
    });
    state.exporting = false;
    if (res && (res.ok || res.fallback)) {
      state.exported = true;
      state.exportPath = res.path || res.fallback || '已导出';
      state.feedback = { kind: 'correct', title: '导出完成', text: res.ok ? `已保存到：${res.path}` : `本机导出服务不可用，已改为浏览器下载：${res.path || name + '.wav'}` };
      feedback = state.feedback;
      ctx.touch();
      refreshOutUI();
      ctx.refreshTeacher();
    } else {
      state.feedback = { kind: 'wrong', title: '导出没有成功', text: (res && res.error) || '请稍后再试一次，或先检查本机服务是否在运行。' };
      feedback = state.feedback;
      ctx.touch();
      refreshOutUI();
      ctx.refreshTeacher();
    }
  }

  function saveWork() {
    if (!step.saveWork) return;
    ctx.saveWork(step, {
      events, bpm, timeSig, key: cfg.key || 'C',
      mix: { kind: 'output', leftBeat: state.left, rightBeat: state.right, tail: !!state.tail, tailSeconds: state.tail ? (cfg.tailSeconds == null ? 1.8 : cfg.tailSeconds) : 0.15, reverb: 0.18, exported: !!state.exported, exportPath: state.exportPath || null, sourceTitle: source.title, sourceWorkId: source.workId || null },
      ...(step.saveWork.extra || {}),
    });
  }

  function solveNow() {
    if (state.solved) return;
    state.solved = true;
    state.solvedAt = Date.now();
    state.feedback = null;
    feedback = null;
    ctx.touch();
    saveWork();
    hardRender();
    announce('输出复核完成');
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '交付完成',
      message: step.saveWork ? `已保存《${step.saveWork.title}》到作品夹。` : (cfg.solvedMessage || '定位点、尾巴、导出和复核都已完成。'),
    });
    ctx.refreshTeacher();
  }

  function confirmOut() {
    if (state.solved) return;
    const items = checks();
    if (!conditionsOk()) {
      const bad = items.filter((i) => !i.ok);
      state.attempts = (state.attempts || 0) + 1;
      ctx.logError('输出', `输出核对未通过：${bad.map((i) => i.text).join('；')}`);
      state.feedback = { kind: 'wrong', title: '还差几步才能交付', text: bad.map((i) => i.text).join('；') + '。' };
      feedback = state.feedback;
      ctx.touch();
      refreshOutUI();
      ctx.refreshTeacher();
      return;
    }
    solveNow();
    playRange();
  }

  function bindOut() {
    root.querySelectorAll('[data-loc]').forEach((inp) => {
      inp.addEventListener('input', () => {
        if (state.solved) return;
        const which = inp.dataset.loc;
        let v = Number(inp.value);
        if (which === 'left') {
          v = Math.max(0, Math.min(v, state.right - 0.5));
          state.left = v;
        } else {
          v = Math.min(totalBeats, Math.max(v, state.left + 0.5));
          state.right = v;
        }
        ctx.touch();
        refreshOutUI();
        ctx.refreshTeacher();
      });
    });
    const tail = root.querySelector('[data-act="out-tail"]');
    if (tail) tail.addEventListener('click', () => {
      if (state.solved) return;
      state.tail = !state.tail;
      ctx.touch();
      refreshOutUI();
      ctx.refreshTeacher();
    });
    root.querySelectorAll('[data-qc]').forEach((b) => b.addEventListener('click', () => {
      if (state.solved) return;
      state.qc[b.dataset.qc] = !state.qc[b.dataset.qc];
      ctx.touch();
      refreshOutUI();
      ctx.refreshTeacher();
    }));
    const play = root.querySelector('[data-act="out-play"]');
    if (play) play.addEventListener('click', playRange);
    const stop = root.querySelector('[data-act="out-stop"]');
    if (stop) stop.addEventListener('click', () => {
      if (playingCtrl) { try { playingCtrl.stop(); } catch (_) { /* 忽略 */ } playingCtrl = null; }
      clearHighlight();
    });
    const exp = root.querySelector('[data-act="out-export"]');
    if (exp) exp.addEventListener('click', exportNow);
    const conf = root.querySelector('[data-act="out-confirm"]');
    if (conf) conf.addEventListener('click', confirmOut);
  }

  function hardRender() {
    resetTransports(ctx);
    playingCtrl = null;
    root.innerHTML = fullHTML();
    bindOut();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '交付完成',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》。` : (cfg.solvedMessage || '定位点、尾巴、导出和复核都已完成。'),
      });
    }
  }

  hardRender();

  return {
    destroy() { if (playingCtrl) { try { playingCtrl.stop(); } catch (_) { /* 忽略 */ } } },
    replay() { playRange(); },
    async revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      state.left = 0;
      state.right = totalBeats;
      state.tail = true;
      qcList.forEach((q) => { state.qc[q.id] = true; });
      state.feedback = null; feedback = null;
      ctx.touch();
      refreshOutUI();
      if (!state.exported) await exportNow();
      if (state.exported) solveNow();
      else refreshOutUI();
    },
    getTip() {
      if (state.solved) return { title: '交付完成', text: cfg.explain || '导出前检查定位点、尾巴和复核清单；导出后，在工程外重听是最后一道保险。' };
      if (feedback && feedback.kind === 'wrong') return { title: feedback.title || '还不能交付', text: feedback.text };
      return { title: '先定范围，再留尾巴', text: cfg.tip || '左定位点放在开头，右定位点放到所有音结束之后，别剪掉混响尾巴。导出后在工程外听开头、结尾、杂音和失真。' };
    },
    getDiagnostics() {
      return `输出任务：${String(cfg.task || '').replace(/<[^>]+>/g, '')}\n素材：${source.title}，总长 ${totalBeats} 拍，音符结束于 ${noteEnd.toFixed(2)} 拍\n定位点：L ${state.left} / R ${state.right}\n尾巴：${state.tail ? '保留' : '关闭'}\n已导出：${state.exported ? '是' : '否'}\n复核项：${qcList.filter((q) => state.qc[q.id]).length}/${qcList.length}`;
    },
    getAIContext() {
      return { task: String(cfg.task || '').replace(/<[^>]+>/g, ''), material: source.title, bpm, leftBeat: state.left, rightBeat: state.right, requiredRightBeat: requiredRight, tailKept: !!state.tail, exported: !!state.exported, reviewChecks: qcList.map((q) => ({ label: q.label, done: !!state.qc[q.id] })), attempts: state.attempts || 0 };
    },
    getVariants() { return null; },
  };
}
