// 声芽 · 自由写歌：旋律卷帘、和弦与织体、贝斯、鼓机、保存与导出

import { esc, icon, toast, openModal, confirmDialog, closeAllModals, formatDate, announce } from '../util.js';
import {
  store, save, createWork, updateWork, restoreWorkVersion, getWork, saveCreateDraft, exportFile,
  setSetting,
} from '../store.js';
import {
  ev, sortEvents, eventsEnd, midiToName, midiToSolfege, isWhiteKey,
  backingEvents, parseChordSymbol, chordPitches,
} from '../music.js';
import { parseSMF, writeSMF, midiSummary } from '../midi.js';
import { renderWav } from '../audio.js';
import { DIRECTIONS } from '../music.js';

const PITCH_LO = 60;
const PITCH_HI = 84;
const ROWS = [];
for (let p = PITCH_HI; p >= PITCH_LO; p--) ROWS.push(p);
const ROW_H = 22;
const ALLOWED_BARS = [2, 4, 8];
const DURS = [0.5, 1, 2, 4];
const CHORD_OPTS = ['C', 'Dm', 'Em', 'F', 'G', 'Am'];
const DRUM_ROWS = [
  { id: 'kick', label: '底鼓', pitch: 36, vel: 0.9, color: '#b56a3c' },
  { id: 'snare', label: '军鼓', pitch: 38, vel: 0.82, color: '#5f6f89' },
  { id: 'hat', label: '闭镲', pitch: 42, vel: 0.52, color: '#3f7c6a' },
  { id: 'ohat', label: '开镲', pitch: 46, vel: 0.6, color: '#c08a2e' },
];
const TEXTURES = [
  ['arp8', '分解八分 · 流动'],
  ['arp', '分解四分 · 轻'],
  ['block', '柱式 · 节拍感'],
  ['pad', '长铺底 · 留白'],
  ['none', '不要和弦'],
];
const BASSES = [
  ['rootfifth', '根音 + 五度'],
  ['root', '长根音 · 稳'],
  ['pulse', '四分脉动'],
  ['sync', '切分 · 跟底鼓'],
  ['none', '不要贝斯'],
];
const DRUM_PRESETS = {
  clear: { kick: [], snare: [], hat: [], ohat: [] },
  basic: { kick: [0, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], ohat: [] },
  light: { kick: [0, 8], snare: [4, 12], hat: [0, 4, 8, 12], ohat: [] },
  fill: { kick: [0, 8, 10], snare: [4, 12, 14, 15], hat: [0, 2, 4, 6, 8, 10, 12], ohat: [14] },
};

function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
const pad2 = (n) => String(n).padStart(2, '0');
function barBeatText(start) {
  const bar = Math.floor(start / 4) + 1;
  const beat = start - (bar - 1) * 4;
  return `${bar}.${(beat + 1).toFixed(1).replace(/\.0$/, '')}`;
}
function cloneDrums(d) {
  const out = { kick: [], snare: [], hat: [], ohat: [] };
  for (const r of DRUM_ROWS) out[r.id] = Array.isArray(d && d[r.id]) ? d[r.id].map(Number).filter((n) => n >= 0 && n < 16) : [];
  return out;
}
function defaultDrums() { return clone(DRUM_PRESETS.basic); }
function exampleDraft() {
  const ps = [64, 67, 69, 67, 64, 62, 64, 60, 60, 64, 67, 65, 64, 62, 64, 60];
  return {
    title: '四拍小径', bpm: 96, bars: 4, chords: ['C', 'G', 'Am', 'F'],
    texture: 'arp8', bassStyle: 'rootfifth', drums: clone(DRUM_PRESETS.basic),
    melody: ps.map((p, i) => ev(p, i, 0.94, 0.8, 'melody')),
    lyrics: '', currentWorkId: null,
  };
}
function normalizeDraft(raw) {
  const base = exampleDraft();
  base.melody = [];
  if (!raw || typeof raw !== 'object') return base;
  const out = { ...base };
  out.title = typeof raw.title === 'string' && raw.title.trim() ? raw.title.slice(0, 40) : '未命名旋律';
  out.bpm = Math.max(40, Math.min(200, Math.round(Number(raw.bpm) || 96)));
  out.bars = ALLOWED_BARS.includes(Number(raw.bars)) ? Number(raw.bars) : 4;
  if (Array.isArray(raw.chords)) {
    out.chords = Array.from({ length: 4 }, (_, i) => (CHORD_OPTS.includes(raw.chords[i]) ? raw.chords[i] : base.chords[i]));
  }
  out.texture = TEXTURES.some(([v]) => v === raw.texture) ? raw.texture : 'arp8';
  out.bassStyle = BASSES.some(([v]) => v === raw.bassStyle) ? raw.bassStyle : 'rootfifth';
  out.drums = cloneDrums(raw.drums || base.drums);
  out.lyrics = typeof raw.lyrics === 'string' ? raw.lyrics.slice(0, 400) : '';
  out.currentWorkId = raw.currentWorkId || null;
  const total = out.bars * 4;
  const melody = Array.isArray(raw.melody) ? raw.melody : [];
  out.melody = sortEvents(melody.filter((e) => e && Number.isFinite(Number(e.pitch))).map((e) => ({
    pitch: Math.max(PITCH_LO, Math.min(PITCH_HI, Math.round(Number(e.pitch)))),
    start: Math.max(0, Math.round((Number(e.start) || 0) * 2) / 2),
    dur: DURS.includes(Number(e.dur)) ? Number(e.dur) : 1,
    vel: Math.max(0.2, Math.min(1, Number(e.vel) || 0.8)),
    track: 'melody', lyrics: e.lyrics || undefined,
  })).filter((e) => e.start < total).map((e) => ({ ...e, dur: Math.min(e.dur, total - e.start) || 0.5 })));
  return out;
}
function drumEvents(drums, bars) {
  const out = [];
  const pat = cloneDrums(drums);
  for (let b = 0; b < bars; b++) {
    for (const r of DRUM_ROWS) {
      for (const s of pat[r.id]) {
        out.push(ev(r.pitch, b * 4 + s * 0.25, 0.22, r.vel, 'drum'));
      }
    }
  }
  return out;
}
function melodyEvents(draft) {
  return sortEvents(draft.melody.map((e) => ev(e.pitch, e.start, e.dur, e.vel, 'melody', e.lyrics ? { lyrics: e.lyrics } : {})));
}
function backingFor(draft) {
  return backingEvents({
    bars: draft.bars, chords: draft.chords, texture: draft.texture, bassStyle: draft.bassStyle,
    drumEnergy: -1, octave: 4, barBeats: 4, bassVel: 0.64, chordVel: 0.46, bassOctave: 2,
  });
}
function fullEvents(draft) {
  return sortEvents([...melodyEvents(draft), ...backingFor(draft), ...drumEvents(draft.drums, draft.bars)]);
}
function overlapMelody(melody, start, dur, ignore) {
  return melody.some((n) => n !== ignore && n.start < start + dur - 0.011 && n.start + n.dur > start + 0.011);
}

export function renderCreatePage(app) {
  const view = document.getElementById('view');
  let rawStored = store.state.drafts.create;
  let draft = normalizeDraft(rawStored);
  let selectedIdx = -1;
  let newDur = 1;
  let playMode = 'full';
  let loopOn = false;
  let playing = false;
  let playRun = 0;
  let dirty = false;
  let disposed = false;
  const undoStack = [];
  let redoStack = [];
  let saveTimer = null;

  function snapshot() {
    return clone({
      title: draft.title, bpm: draft.bpm, bars: draft.bars, chords: draft.chords,
      texture: draft.texture, bassStyle: draft.bassStyle, drums: draft.drums, melody: draft.melody, lyrics: draft.lyrics,
    });
  }
  function pushUndo() {
    undoStack.push(snapshot());
    if (undoStack.length > 30) undoStack.shift();
    redoStack = [];
  }
  function markDirty() {
    dirty = true;
    updateWorkBadge();
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveTimer = null; if (!disposed) persistDraft(); }, 240);
  }
  function persistDraft() {
    saveCreateDraft(clone(draft));
    dirty = false;
    updateWorkBadge();
  }
  function currentWork() { return draft.currentWorkId ? getWork(draft.currentWorkId) : null; }
  function updateWorkBadge() {
    const el = view.querySelector('#cr-save-state');
    if (!el) return;
    const w = currentWork();
    if (w) el.innerHTML = `${icon(dirty ? 'edit' : 'check')} ${dirty ? '草稿有改动（自动保存中）·' : '草稿已保存 ·'} 原稿《${esc(w.title)}》${dirty ? '还未写回作品夹，记得点“保存原稿”' : '已同步'}`;
    else el.innerHTML = `${icon('info')} 草稿自动保存 · 还没保存进作品夹，写完点“保存原稿”`;
  }

  function selectedNote() { return selectedIdx >= 0 && selectedIdx < draft.melody.length ? draft.melody[selectedIdx] : null; }
  function sortKeep(note) {
    draft.melody.sort((a, b) => a.start - b.start || a.pitch - b.pitch);
    selectedIdx = note ? draft.melody.indexOf(note) : -1;
  }

  function chordSummary() {
    return draft.chords.slice(0, 4).map((c) => c || '—').join(' – ');
  }

  function gridHTML() {
    const total = draft.bars * 4;
    const cols = total * 2;
    const ruler = Array.from({ length: cols }, (_, s) => `<span class="cr-ruler-cell ${s % 2 === 0 ? 'is-beat' : ''}" style="grid-column:${s + 1}">${s % 2 === 0 ? `${Math.floor(s / 8) + 1}.${(s % 8) / 2 + 1}` : ''}</span>`).join('');
    const keys = ROWS.map((p) => `<div class="cr-key ${isWhiteKey(p) ? '' : 'is-black'} ${p % 12 === 0 ? 'is-c' : ''}" style="height:${ROW_H}px"><span>${p % 12 === 0 ? esc(midiToName(p)) : ''}</span></div>`).join('');
    const notes = draft.melody.map((n, i) => {
      const left = (n.start / total) * 100;
      const width = (n.dur / total) * 100;
      const top = (PITCH_HI - n.pitch) * ROW_H + 1;
      const sel = i === selectedIdx;
      return `<button type="button" class="cr-note ${sel ? 'is-selected' : ''} ${i === 0 ? '' : ''}" data-note="${i}" style="left:${left.toFixed(4)}%;width:${Math.max(1.1, width).toFixed(4)}%;top:${top}px;height:${ROW_H - 2}px" title="${esc(midiToName(n.pitch))} ${esc(midiToSolfege(n.pitch))} · 第 ${barBeatText(n.start)} 拍开始 · ${n.dur} 拍 · 力度 ${Math.round(n.vel * 127)}" aria-label="音符 ${midiToName(n.pitch)} ${midiToSolfege(n.pitch)}，第 ${barBeatText(n.start)} 拍开始，持续 ${n.dur} 拍${sel ? '，已选中' : ''}">${esc(midiToSolfege(n.pitch))}</button>`;
    }).join('');
    return `<div class="cr-editor">
      <div class="cr-ruler" style="grid-template-columns:repeat(${cols},1fr)">${ruler}</div>
      <div class="cr-body">
        <div class="cr-keys" aria-hidden="true">${keys}</div>
        <div class="cr-lanes" data-lanes style="--cols:${cols};--rowh:${ROW_H}px" aria-label="钢琴卷帘编辑区：点击格子添加音符，点击音符选中">
          ${notes}
          <div class="cr-playhead" data-playhead hidden></div>
        </div>
      </div>
      <p class="micro-note cr-gesture-note">${icon('info')} 点空白格添加音符；点已有音符选中。网格每一小格是半拍；卷帘可横向滚动看更长的小节。音域 C4–C6。</p>
    </div>`;
  }

  function inspectorHTML() {
    const n = selectedNote();
    if (!n) return `<div class="cr-inspector is-empty">${icon('bulb')} <span>点一个已有音符选中，就能改音高、起点、时值、力度或删除。</span></div>`;
    const pct = ((n.vel - 0.2) / 0.8) * 100;
    return `<div class="cr-inspector">
      <div class="cr-insp-head"><span class="task-tag">已选中</span><b>${esc(midiToName(n.pitch))} · ${esc(midiToSolfege(n.pitch))}</b><small>第 ${barBeatText(n.start)} 拍开始 · ${n.dur} 拍 · 力度 ${Math.round(n.vel * 127)}</small></div>
      <div class="cr-insp-grid">
        <div class="cr-insp-group"><span class="cr-insp-label">音高</span><button type="button" class="mini-btn" data-note-act="pitch-down" aria-label="降低半音">−1</button><button type="button" class="mini-btn" data-note-act="pitch-up" aria-label="升高半音">+1</button></div>
        <div class="cr-insp-group"><span class="cr-insp-label">起点</span><button type="button" class="mini-btn" data-note-act="start-left" aria-label="提前半拍">← 半拍</button><button type="button" class="mini-btn" data-note-act="start-right" aria-label="推后半拍">半拍 →</button></div>
        <div class="cr-insp-group"><span class="cr-insp-label">时值</span>${DURS.map((d) => `<button type="button" class="mini-btn ${Math.abs(n.dur - d) < 0.01 ? 'is-on' : ''}" data-note-dur="${d}">${d} 拍</button>`).join('')}</div>
        <div class="cr-insp-group cr-insp-vel"><span class="cr-insp-label">力度</span><input type="range" class="range" data-note-vel min="0.2" max="1" step="0.02" value="${n.vel}" aria-label="选中音符力度"><output data-vel-out>${Math.round(n.vel * 127)}</output></div>
        <button type="button" class="btn btn-ghost btn-sm cr-del-note" data-note-act="delete">${icon('trash')} 删除这个音</button>
      </div>
    </div>`;
  }

  function drumHTML() {
    return `<div class="cr-drum-grid" role="group" aria-label="16 步鼓机（每小节重复）">
      <div class="cr-drum-corner"><span>格=十六分</span><small>第 1 小节重复</small></div>
      ${Array.from({ length: 16 }, (_, i) => `<span class="cr-drum-stepnum ${i % 4 === 0 ? 'is-beat' : ''}">${i % 4 === 0 ? (i / 4) + 1 : '·'}</span>`).join('')}
      ${DRUM_ROWS.map((r) => `<div class="cr-drum-row-label"><i style="--dc:${r.color}"></i><b>${r.label}</b><small>${r.pitch}</small></div>${Array.from({ length: 16 }, (_, s) => {
        const on = draft.drums[r.id].includes(s);
        return `<button type="button" class="cr-drum-cell ${on ? 'is-on' : ''} ${s % 4 === 0 ? 'is-beat' : ''}" style="--dc:${r.color}" data-drum-row="${r.id}" data-drum-step="${s}" aria-pressed="${on}" aria-label="${r.label} 第 ${Math.floor(s / 4) + 1} 拍${s % 4 === 0 ? '' : '后半'}，${on ? '已开' : '关闭'}"></button>`;
      }).join('')}`).join('')}
    </div>`;
  }

  function rulesHTML() {
    const notes = draft.melody;
    const end = eventsEnd(melodyEvents(draft));
    const total = draft.bars * 4;
    const show = !!store.state.settings.freeHints;
    if (!show) return `<div class="cr-rules is-off">${icon('info')} 规则提示已关闭。可以在右侧“规则提示”开关里重新打开。</div>`;
    const lines = [];
    if (!notes.length) lines.push({ kind: 'tip', text: '还没有音符。先在卷帘里点一个格子，或者点“还原范例”看看一句现成的四拍旋律。' });
    if (notes.length) {
      const last = notes[notes.length - 1];
      lines.push({ kind: 'ok', text: `现在有 ${notes.length} 个音，占 ${end.toFixed(1)} / ${total} 拍。` });
      if (last.pitch % 12 === 0) lines.push({ kind: 'ok', text: `最后一个音是 ${midiToName(last.pitch)}（Do），停在主音上，收束比较稳。` });
      else lines.push({ kind: 'tip', text: `最后一个音停在 ${midiToName(last.pitch)}（${midiToSolfege(last.pitch)}）。停在 Do 更像句号；停在 Re 等其他音更开放——不是错，听你想要的感觉。` });
      const chordPcs = new Set(draft.chords.flatMap((c) => { try { return chordPitches(c, { octave: 4 }).map((p) => p % 12); } catch (_) { return []; } }));
      const outside = notes.filter((n) => !chordPcs.has(n.pitch % 12));
      if (outside.length) lines.push({ kind: 'tip', text: `有 ${outside.length} 个音不属于四小节的和弦音，它们会带来色彩或张力；如果听着别扭，就换和弦或挪一个音。` });
      const rests = total - end;
      if (rests >= 1) lines.push({ kind: 'ok', text: `结尾留了约 ${rests.toFixed(1)} 拍空白，给这句话一点呼吸。` });
      else lines.push({ kind: 'tip', text: '旋律一直排到最后一拍。如果想让耳朵休息一下，可以删掉最后一个音或留一点空白。' });
      lines.push({ kind: 'info', text: `当前和弦循环：${chordSummary()}；织体：${TEXTURES.find(([v]) => v === draft.texture)?.[1] || draft.texture}；贝斯：${BASSES.find(([v]) => v === draft.bassStyle)?.[1] || draft.bassStyle}。` });
    }
    return `<div class="cr-rules"><div class="cr-rules-head">${icon('bulb')} <b>规则提示（只是提示，不会拦住你）</b></div>${lines.map((l) => `<p class="cr-rule-line is-${l.kind}">${icon(l.kind === 'ok' ? 'check' : l.kind === 'info' ? 'info' : 'bulb')} <span>${esc(l.text)}</span></p>`).join('')}</div>`;
  }

  function pageHTML() {
    const state = store.state;
    const work = currentWork();
    return `<div class="create-page">
      <header class="create-head">
        <div>
          <span class="eyebrow">${icon('edit')} 自由写歌 · 不按课表，随时来写</span>
          <h1>今天想写一点什么声音？</h1>
          <p>不用一次写完整首歌。先在卷帘上放四个音，听一听；再加一点和弦或脚步。草稿会自动保存，只有点“保存原稿”才会进作品夹。</p>
        </div>
        <div class="create-head-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-cr="example">${icon('refresh')} 还原范例</button>
          <button type="button" class="btn btn-soft btn-sm" data-cr="save-copy">${icon('copy')} 另存副本</button>
          <button type="button" class="btn btn-primary btn-sm" data-cr="save">${icon('save')} ${work ? '保存原稿' : '保存原稿到作品夹'}</button>
        </div>
      </header>

      <div class="cr-title-row">
        <label for="cr-title" class="sr-only">作品标题</label>
        <input id="cr-title" class="cr-title-input" data-cr-field="title" type="text" maxlength="30" value="${esc(draft.title)}" placeholder="给这段音乐起个名字">
        <div class="cr-meta-controls">
          <label class="cr-meta-item">速度 <input type="number" class="num-small" data-cr-field="bpm" min="40" max="200" step="1" value="${draft.bpm}" aria-label="速度 BPM"> BPM</label>
          <label class="cr-meta-item">长度 <select data-cr-field="bars" aria-label="小节数">${ALLOWED_BARS.map((b) => `<option value="${b}" ${draft.bars === b ? 'selected' : ''}>${b} 小节（${b * 4} 拍）</option>`).join('')}</select></label>
          <span class="cr-save-state" id="cr-save-state"></span>
        </div>
      </div>

      <div class="create-layout">
        <div class="create-main">
          <section class="cr-card cr-editor-card">
            <div class="cr-card-head">
              <div><h2>${icon('keyboard')} 旋律卷帘</h2><small>点格子加音，点音符选中；半拍网格</small></div>
              <div class="cr-toolbar">
                <span class="cr-tool-label">新音符时值</span>
                ${DURS.map((d) => `<button type="button" class="mini-btn ${newDur === d ? 'is-on' : ''}" data-newdur="${d}">${d} 拍</button>`).join('')}
                <span class="cr-tool-sep"></span>
                <button type="button" class="mini-btn" data-cr="undo" title="撤销（Ctrl/Cmd+Z）" ${undoStack.length ? '' : 'disabled'}>${icon('undo')} 撤销</button>
                <button type="button" class="mini-btn" data-cr="redo" title="重做（Ctrl/Cmd+Shift+Z）" ${redoStack.length ? '' : 'disabled'}>${icon('redo')} 重做</button>
              </div>
            </div>
            <div data-cr-grid>${gridHTML()}</div>
            <div data-cr-inspector>${inspectorHTML()}</div>
          </section>

          <section class="cr-card cr-transport-card">
            <div class="cr-transport">
              <button type="button" class="btn btn-primary" data-cr="play">${icon(playing ? 'stop' : 'play')} ${playing ? '停止' : '播放'}</button>
              <button type="button" class="btn btn-ghost btn-sm" data-cr="play-mode">${icon('music')} ${playMode === 'full' ? '旋律 + 伴奏' : '只听旋律'}</button>
              <button type="button" class="toggle-pill ${loopOn ? 'is-on' : ''}" data-cr="loop" aria-pressed="${loopOn}">${icon('refresh')} 循环</button>
              <span class="cr-step-tag" data-cr-step>${draft.bars * 4} 拍 · ${draft.bpm} BPM</span>
              <span class="micro-note">播放时先数两拍预备；播放头会走过卷帘。</span>
            </div>
            <div class="cr-transport-note">${icon('info')} 和弦、贝斯和鼓机只用于伴奏试听与导出；旋律卷帘里永远只编辑主旋律。</div>
          </section>

          <section class="cr-card">
            <div class="cr-card-head">
              <div><h2>${icon('drum')} 鼓机 · 16 步</h2><small>每格四分之一拍；每一小节重复同一型；点格子开关</small></div>
              <div class="cr-drum-presets">
                <button type="button" class="mini-btn" data-drum-preset="clear">清空</button>
                <button type="button" class="mini-btn" data-drum-preset="light">轻脚步</button>
                <button type="button" class="mini-btn" data-drum-preset="basic">基础八分</button>
                <button type="button" class="mini-btn" data-drum-preset="fill">加花</button>
              </div>
            </div>
            <div data-cr-drum>${drumHTML()}</div>
            <p class="micro-note">${icon('bulb')} 底鼓管站稳，军鼓管回应，闭镲管密度；开镲放句尾会像一次呼吸。</p>
          </section>
        </div>

        <aside class="create-side">
          <section class="cr-card cr-chords-card">
            <div class="cr-card-head"><div><h2>${icon('music')} 和弦与伴奏</h2><small>四小节一循环，作用到整首歌</small></div></div>
            <div class="cr-chord-selects">
              ${Array.from({ length: 4 }, (_, i) => `<label class="cr-chord-slot"><span>第 ${i + 1} 小节</span><select data-chord-slot="${i}" aria-label="第 ${i + 1} 小节和弦">${CHORD_OPTS.map((c) => `<option value="${c}" ${draft.chords[i] === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`).join('')}
            </div>
            <label class="cr-select-row"><span>${icon('sliders')} 和弦织体</span><select data-cr-field="texture">${TEXTURES.map(([v, n]) => `<option value="${v}" ${draft.texture === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <label class="cr-select-row"><span>${icon('music')} 贝斯方式</span><select data-cr-field="bassStyle">${BASSES.map(([v, n]) => `<option value="${v}" ${draft.bassStyle === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
            <div class="cr-rule-toggle"><label><input type="checkbox" data-cr-rule-toggle ${state.settings.freeHints ? 'checked' : ''}> 规则提示</label><button type="button" class="link-btn" data-cr="preview-chords">试听伴奏</button></div>
            <div data-cr-rules>${rulesHTML()}</div>
          </section>

          <section class="cr-card">
            <div class="cr-card-head"><div><h2>${icon('edit')} 歌词 / 想说的话</h2><small>只是记下灵感，不会自动生成音符</small></div></div>
            <textarea class="text-area" data-cr-field="lyrics" rows="3" maxlength="400" placeholder="想给这段旋律写什么词？或者只记一句“周五的窗边”。">${esc(draft.lyrics)}</textarea>
          </section>

          <section class="cr-card cr-export-card">
            <div class="cr-card-head"><div><h2>${icon('download')} 带走它</h2><small>导出的是当前这版</small></div></div>
            <div class="cr-export-grid">
              <button type="button" class="btn btn-ghost btn-sm" data-cr="export-midi">${icon('download')} 导出 MIDI</button>
              <button type="button" class="btn btn-ghost btn-sm" data-cr="import-midi">${icon('upload')} 导入 MIDI</button>
              <button type="button" class="btn btn-ghost btn-sm" data-cr="export-wav">${icon('wave')} 导出 WAV</button>
              <button type="button" class="btn btn-ghost btn-sm" data-cr="export-json">${icon('save')} 工程 JSON</button>
              <button type="button" class="btn btn-ghost btn-sm" data-cr="history">${icon('clock')} 原稿历史</button>
            </div>
            <input type="file" accept=".mid,.midi,audio/midi" data-cr-midi-file hidden>
            <p class="micro-note">${icon('info')} 导出会优先写入本机作品目录；本机服务不可用时自动改为浏览器下载。导入 MIDI 会替换当前编辑器内的旋律（草稿会先留撤销）。</p>
          </section>
        </aside>
      </div>
    </div>`;
  }

  function renderAll() {
    view.innerHTML = pageHTML();
    updateWorkBadge();
    // 每次整页重建后重新接上卷帘点击
    const lanes = view.querySelector('[data-lanes]');
    if (lanes) lanes.addEventListener('click', onLaneClick);
    app.refreshTopbar();
  }

  function refreshEditor() {
    const g = view.querySelector('[data-cr-grid]');
    if (g) { g.innerHTML = gridHTML(); const lanes = view.querySelector('[data-lanes]'); if (lanes) lanes.addEventListener('click', onLaneClick); }
    const insp = view.querySelector('[data-cr-inspector]');
    if (insp) insp.innerHTML = inspectorHTML();
    refreshRulesAndStats();
    const undoBtn = view.querySelector('[data-cr="undo"]');
    if (undoBtn) undoBtn.disabled = !undoStack.length;
    const redoBtn = view.querySelector('[data-cr="redo"]');
    if (redoBtn) redoBtn.disabled = !redoStack.length;
    updateWorkBadge();
  }
  function refreshRulesAndStats() {
    const r = view.querySelector('[data-cr-rules]');
    if (r) r.innerHTML = rulesHTML();
    const tag = view.querySelector('[data-cr-step]');
    if (tag && !playing) tag.textContent = `${draft.bars * 4} 拍 · ${draft.bpm} BPM · ${draft.melody.length} 个音`;
  }
  function refreshDrum() {
    const d = view.querySelector('[data-cr-drum]');
    if (d) d.innerHTML = drumHTML();
    refreshRulesAndStats();
  }
  function refreshFields(syncValues = false) {
    if (syncValues) {
      const t = view.querySelector('[data-cr-field="title"]'); if (t) t.value = draft.title;
      const b = view.querySelector('[data-cr-field="bpm"]'); if (b) b.value = draft.bpm;
      const bars = view.querySelector('[data-cr-field="bars"]'); if (bars) bars.value = String(draft.bars);
      const lyrics = view.querySelector('[data-cr-field="lyrics"]'); if (lyrics) lyrics.value = draft.lyrics;
      view.querySelectorAll('[data-chord-slot]').forEach((sel) => { sel.value = draft.chords[Number(sel.dataset.chordSlot)] || 'C'; });
      const tex = view.querySelector('[data-cr-field="texture"]'); if (tex) tex.value = draft.texture;
      const bs = view.querySelector('[data-cr-field="bassStyle"]'); if (bs) bs.value = draft.bassStyle;
    }
    view.querySelectorAll('[data-newdur]').forEach((b) => b.classList.toggle('is-on', Number(b.dataset.newdur) === newDur));
    const saveBtn = view.querySelector('[data-cr="save"]');
    if (saveBtn) saveBtn.innerHTML = `${icon('save')} ${currentWork() ? '保存原稿' : '保存原稿到作品夹'}`;
    refreshRulesAndStats();
  }

  function noteAudio(pitch, dur) {
    try {
      const p = app.engine.playOne(pitch, { dur: Math.max(0.25, Math.min(1.2, dur)), vel: 0.82, instrument: 'piano', timbre: (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre });
      if (p && p.catch) p.catch(() => {});
    } catch (_) { /* 忽略试听小错 */ }
  }

  function stopPlayback(silent = false) {
    playRun++;
    playing = false;
    try { app.engine.stop(); } catch (_) { /* 忽略 */ }
    const playBtn = view.querySelector('[data-cr="play"]');
    if (playBtn) playBtn.innerHTML = `${icon('play')} 播放`;
    const head = view.querySelector('[data-playhead]');
    if (head) head.hidden = true;
    const tag = view.querySelector('[data-cr-step]');
    if (tag) tag.textContent = `${draft.bars * 4} 拍 · ${draft.bpm} BPM · ${draft.melody.length} 个音`;
    void silent;
  }

  async function startPlayback() {
    const mel = melodyEvents(draft);
    if (!mel.length) { toast('卷帘里还没有音符，先点一个格子加个音。', { type: 'info' }); return; }
    stopPlayback();
    const run = ++playRun;
    const events = playMode === 'full' ? fullEvents(draft) : mel;
    const total = draft.bars * 4;
    playing = true;
    const playBtn = view.querySelector('[data-cr="play"]');
    if (playBtn) playBtn.innerHTML = `${icon('stop')} 停止`;
    const head = view.querySelector('[data-playhead]');
    try {
      await app.engine.play(events, {
        bpm: draft.bpm, timeSig: [4, 4], countIn: 2, loop: loopOn, loopBeats: total,
        tailSeconds: loopOn ? 0 : 1.3, reverb: 0.15, timbre: (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre,
      }, {
        onProgress: (beat, info) => {
          if (run !== playRun || !head) return;
          const tag = view.querySelector('[data-cr-step]');
          if (info && info.counting) {
            head.hidden = true;
            if (tag) tag.textContent = '预备…';
            return;
          }
          if (beat < 0) { head.hidden = true; return; }
          head.hidden = false;
          head.style.left = `${Math.max(0, Math.min(1, beat / total)) * 100}%`;
          if (tag) tag.textContent = `第 ${Math.floor(beat / 4) + 1} 小节 · 第 ${(beat % 4 + 1).toFixed(2)} 拍`;
        },
        onEnd: () => {
          if (run !== playRun) return;
          stopPlayback();
        },
        onError: (err) => {
          if (run !== playRun) return;
          stopPlayback();
          app.handleAudioError(err);
        },
      });
    } catch (err) {
      if (run !== playRun) return;
      stopPlayback();
      app.handleAudioError(err);
    }
  }

  /* ---------- 编辑动作 ---------- */
  function chooseNote(idx) {
    selectedIdx = idx;
    refreshEditor();
    const n = selectedNote();
    if (n) noteAudio(n.pitch, Math.min(0.7, n.dur));
  }
  function addAtPitch(pitch, step) {
    const start = step / 2;
    const total = draft.bars * 4;
    if (start < 0 || start >= total) return;
    const sel = selectedNote();
    if (sel && Math.abs(sel.start - start) < 0.001) {
      if (sel.pitch === pitch) { noteAudio(pitch, 0.5); return; }
      pushUndo();
      stopPlayback();
      sel.pitch = pitch;
      markDirty();
      refreshEditor();
      noteAudio(pitch, Math.min(0.8, sel.dur));
      return;
    }
    if (overlapMelody(draft.melody, start, newDur)) {
      toast('这里和已有音符重叠了。先选中那个音改时值或删掉，再加新的。', { type: 'info', duration: 2600 });
      return;
    }
    if (start + newDur > total + 0.001) {
      toast('这个时值会超出最后一小节。把时值改短，或者把长度加到 8 小节。', { type: 'info', duration: 2800 });
      return;
    }
    pushUndo();
    stopPlayback();
    const n = ev(pitch, start, newDur, 0.8, 'melody');
    draft.melody.push(n);
    sortKeep(n);
    selectedIdx = draft.melody.indexOf(n);
    markDirty();
    refreshEditor();
    noteAudio(pitch, Math.min(0.8, newDur));
  }
  function onLaneClick(e) {
    if (disposed) return;
    const noteBtn = e.target.closest ? e.target.closest('[data-note]') : null;
    if (noteBtn) { chooseNote(Number(noteBtn.dataset.note)); return; }
    const lanes = view.querySelector('[data-lanes]');
    if (!lanes) return;
    const rect = lanes.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const fx = (e.clientX - rect.left) / rect.width;
    const fy = (e.clientY - rect.top) / rect.height;
    const cols = draft.bars * 8;
    const step = Math.max(0, Math.min(cols - 1, Math.floor(fx * cols)));
    const row = Math.max(0, Math.min(ROWS.length - 1, Math.floor(fy * ROWS.length)));
    addAtPitch(ROWS[row], step);
  }
  function mutateSelected(fn, msg) {
    const n = selectedNote();
    if (!n) return;
    pushUndo();
    stopPlayback();
    const ok = fn(n);
    if (ok === false) { undoStack.pop(); return; }
    if (msg) toast(msg, { type: 'info', duration: 2000 });
    markDirty();
    refreshEditor();
  }
  function pitchStep(delta) {
    mutateSelected((n) => {
      const p = n.pitch + delta;
      if (p < PITCH_LO || p > PITCH_HI) { toast('已经到卷帘音域边缘（C4–C6）了。', { type: 'info' }); return false; }
      n.pitch = p;
      noteAudio(p, 0.4);
      return true;
    });
  }
  function startStep(delta) {
    mutateSelected((n) => {
      const ns = Math.round((n.start + delta) * 2) / 2;
      if (ns < 0) { toast('已经在开头了。', { type: 'info' }); return false; }
      if (ns + n.dur > draft.bars * 4 + 0.001) { toast('会超出最后一小节，先把长度加到 8 小节或把时值改短。', { type: 'info' }); return false; }
      if (overlapMelody(draft.melody, ns, n.dur, n)) { toast('那边已经有音在响了，先挪开或删掉它。', { type: 'info' }); return false; }
      n.start = ns;
      return true;
    });
  }
  function durStep(d) {
    mutateSelected((n) => {
      if (n.start + d > draft.bars * 4 + 0.001) { toast('这个时值会超出最后一小节。', { type: 'info' }); return false; }
      if (overlapMelody(draft.melody, n.start, d, n)) { toast('会盖住后面的音。先缩短/挪开后面的音，或选更短的时值。', { type: 'info' }); return false; }
      n.dur = d;
      return true;
    });
  }
  function deleteSelected() {
    const n = selectedNote();
    if (!n) return;
    pushUndo();
    stopPlayback();
    draft.melody = draft.melody.filter((x) => x !== n);
    selectedIdx = -1;
    markDirty();
    refreshEditor();
    toast('已删除这个音。可以用“撤销”找回。', { type: 'info', duration: 1800 });
  }
  function undo() {
    if (!undoStack.length) return;
    stopPlayback();
    redoStack.push(snapshot());
    const snap = undoStack.pop();
    applySnap(snap);
    saveDraftNow();
    renderAll();
  }
  function redo() {
    if (!redoStack.length) return;
    stopPlayback();
    undoStack.push(snapshot());
    const snap = redoStack.pop();
    applySnap(snap);
    saveDraftNow();
    renderAll();
  }
  function applySnap(snap) {
    const prevId = draft.currentWorkId;
    const merged = { ...clone(snap), currentWorkId: prevId };
    draft = normalizeDraft(merged);
    selectedIdx = -1;
  }
  function saveDraftNow() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    saveCreateDraft(clone(draft));
    dirty = false;
  }

  function syncDraftFieldsFromInputs() {
    // 撤销或长度改变后，保证输入框同步
    refreshFields(true);
  }

  /* ---------- 保存 / 历史 / 导入导出 ---------- */
  function workFields() {
    return {
      title: draft.title || '未命名旋律', bpm: draft.bpm, timeSig: [4, 4], key: 'C',
      events: fullEvents(draft), bars: draft.bars, chords: draft.chords.slice(),
      drumPattern: clone(draft.drums), melody: clone(draft.melody),
      backing: { texture: draft.texture, bassStyle: draft.bassStyle, chords: draft.chords.slice() },
      lyrics: draft.lyrics || '',
    };
  }
  function validateForSave() {
    if (!String(draft.title || '').trim()) { toast('先给这段音乐起个名字吧。', { type: 'info' }); return false; }
    if (!draft.melody.length) { toast('卷帘里还没有音符，先写一点旋律再保存。', { type: 'info' }); return false; }
    return true;
  }
  function saveOriginal() {
    if (!validateForSave()) return;
    const fields = workFields();
    const work = currentWork();
    let saved;
    if (work) {
      saved = updateWork(work.id, fields, '自由写歌 · 修改保存');
      toast(`已保存回《${saved.title}》。`, { type: 'success' });
    } else {
      saved = createWork({ ...fields, kind: 'melody', sourceType: 'create' });
      draft.currentWorkId = saved.id;
      toast(`已保存《${saved.title}》到作品夹。`, { type: 'success' });
    }
    saveDraftNow();
    refreshFields(true);
    updateUndoButtons();
    app.refreshTopbar();
    announce(`《${saved.title}》已保存`);
    return saved;
  }
  function saveCopy() {
    if (!validateForSave()) return;
    const fields = workFields();
    const src = currentWork();
    const copyTitle = `${draft.title || '未命名旋律'} 副本`.slice(0, 34);
    const copy = createWork({ ...fields, title: copyTitle, kind: 'melody', sourceType: 'create', originalId: src ? src.id : undefined });
    draft.currentWorkId = copy.id;
    draft.title = copy.title;
    saveDraftNow();
    renderAll();
    toast(`已另存副本《${copy.title}》到作品夹。`, { type: 'success' });
    announce(`已另存副本《${copy.title}》`);
  }
  function openHistory() {
    const w = currentWork();
    if (!w) { toast('先点“保存原稿”，保存之后每次修改都会留下历史版本。', { type: 'info', duration: 3000 }); return; }
    const list = (w.history || []).slice().reverse();
    let modal = null;
    modal = openModal({
      title: `原稿历史 · 《${w.title}》`,
      subtitle: list.length ? `共 ${list.length} 个版本 · 最近 ${list.length} 个` : '还没有历史版本',
      size: 'md',
      body: `<div class="history-list">${list.length ? list.map((h) => {
        const snap = h.snapshot || {};
        return `<div class="history-row">
          <div class="history-meta"><b>${esc(h.label || '版本')}</b><small>${formatDate(h.at, true)} · ${esc(String(snap.title || ''))} · ${Array.isArray(snap.events) ? snap.events.filter((e) => (e.track || 'melody') === 'melody').length : 0} 个旋律音</small></div>
          <button type="button" class="btn btn-soft btn-sm" data-restore-ver="${esc(h.id)}">${icon('refresh')} 载入并恢复</button>
        </div>`;
      }).join('') : `<p class="micro-note">每次保存或修改都会自动留下一个版本。恢复历史版本前，当前内容还会自动留一份“恢复前版本”。</p>`}</div>`,
      footer: `<button type="button" class="btn btn-ghost" data-modal-close>关闭</button>`,
      onMount(el) {
        el.querySelectorAll('[data-restore-ver]').forEach((btn) => btn.addEventListener('click', () => {
          const res = restoreWorkVersion(w.id, btn.dataset.restoreVer);
          if (!res) { toast('这个历史版本找不到了。', { type: 'error' }); return; }
          stopPlayback();
          loadFromWork(res, false);
          modal.close();
          toast(`已恢复到历史版本，并载入编辑器。恢复前的内容已自动留存。`, { type: 'success', duration: 3200 });
        }));
      },
    });
  }
  function loadFromWork(work, selectFirst = true) {
    const total = work.bars || 4;
    const chords = Array.isArray(work.chords) && work.chords.length ? work.chords : (work.backing && Array.isArray(work.backing.chords) ? work.backing.chords : ['C', 'G', 'Am', 'F']);
    const mel = Array.isArray(work.melody) && work.melody.length ? work.melody : work.events.filter((e) => (e.track || 'melody') === 'melody' || e.track === 'vocal').map((e) => ({ pitch: e.pitch, start: e.start, dur: e.dur, vel: e.vel, track: 'melody', lyrics: e.lyrics }));
    const raw = {
      title: work.title, bpm: work.bpm || 96, bars: ALLOWED_BARS.includes(Number(total)) ? Number(total) : (total <= 2 ? 2 : total <= 4 ? 4 : 8),
      chords: Array.from({ length: 4 }, (_, i) => chords[i % chords.length] || 'C'),
      texture: (work.backing && work.backing.texture) || 'arp8',
      bassStyle: (work.backing && work.backing.bassStyle) || 'rootfifth',
      drums: work.drumPattern || defaultDrums(),
      melody: mel, lyrics: work.lyrics || '', currentWorkId: work.id,
    };
    draft = normalizeDraft(raw);
    selectedIdx = selectFirst && draft.melody.length ? 0 : -1;
    undoStack.length = 0; redoStack.length = 0;
    saveDraftNow();
  }
  function onRestoreExample() {
    confirmDialog({
      title: '把编辑器还原成范例？',
      body: '<p>编辑器会变成 4 小节、96 BPM 的《四拍小径》范例（原稿关联会解除）。<b>已经保存到作品夹里的作品不会被改动或删除。</b></p>',
      confirmText: '还原范例', cancelText: '保留现在的', danger: true,
    }).then((ok) => {
      if (!ok) return;
      stopPlayback();
      draft = exampleDraft();
      draft.title = '四拍小径（范例）';
      selectedIdx = -1;
      undoStack.length = 0; redoStack.length = 0;
      newDur = 1;
      saveDraftNow();
      renderAll();
      toast('已还原范例《四拍小径》。原稿没有保存时仍可重新写一首。', { type: 'info', duration: 3200 });
    });
  }
  async function exportMidiNow() {
    if (!draft.melody.length) { toast('还没有音符可以导出。', { type: 'info' }); return; }
    try {
      const bytes = writeSMF(fullEvents(draft), { bpm: draft.bpm, timeSig: [4, 4], title: draft.title || '未命名旋律' });
      await exportFile(`${draft.title || '未命名旋律'}.mid`, bytes, { mime: 'audio/midi' });
    } catch (err) {
      toast(`导出 MIDI 失败：${err.message || '请再试一次'}`, { type: 'error' });
    }
  }
  async function exportJsonNow() {
    try {
      const data = {
        format: 'shengyan-create', version: 1, exportedAt: new Date().toISOString(),
        title: draft.title, bpm: draft.bpm, timeSig: [4, 4], bars: draft.bars,
        chords: draft.chords, texture: draft.texture, bassStyle: draft.bassStyle,
        drums: draft.drums, melody: draft.melody, lyrics: draft.lyrics,
        events: fullEvents(draft),
      };
      await exportFile(`${draft.title || '未命名旋律'}-工程.json`, JSON.stringify(data, null, 2), { mime: 'application/json' });
    } catch (err) {
      toast(`导出工程 JSON 失败：${err.message || '请再试一次'}`, { type: 'error' });
    }
  }
  async function exportWavNow() {
    if (!draft.melody.length) { toast('还没有音符可以导出。', { type: 'info' }); return; }
    const btn = view.querySelector('[data-cr="export-wav"]');
    if (btn) btn.disabled = true;
    stopPlayback();
    toast('正在离线渲染 WAV，请稍等…', { type: 'info', duration: 2000 });
    try {
      const rendered = await renderWav(fullEvents(draft), {
        bpm: draft.bpm, timeSig: [4, 4], endBeat: draft.bars * 4, tailSeconds: 1.8, reverb: 0.18,
        timbre: (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre, masterGain: 0.9,
      });
      await exportFile(`${draft.title || '未命名旋律'}.wav`, rendered.bytes, { mime: 'audio/wav' });
    } catch (err) {
      toast(`导出 WAV 失败：${err.message || '请稍后再试一次'}`, { type: 'error', duration: 3600 });
    } finally {
      if (btn) btn.disabled = false;
    }
  }
  async function onMidiFile(file) {
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseSMF(buf);
      const melodyTracks = parsed.tracks.filter((t) => t.notes && t.notes.length && !/drum|鼓/i.test(t.name || ''));
      const chosen = melodyTracks.length ? melodyTracks : parsed.tracks.filter((t) => t.notes && t.notes.length);
      const notes = [];
      const seen = new Set();
      for (const t of chosen) {
        for (const n of t.notes) {
          const key = `${n.pitch}|${Math.round(n.start * 100)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          notes.push({ pitch: n.pitch, start: n.start, dur: n.dur, vel: n.vel, track: 'melody' });
        }
        if (notes.length) break; // 只导入一条主旋律，避免把伴奏和鼓叠进来
      }
      if (!notes.length) throw new Error('这个 MIDI 里没有找到音符。');
      const endBeat = eventsEnd(notes);
      const bars = ALLOWED_BARS.find((b) => b * 4 >= endBeat - 0.011) || 8;
      const total = bars * 4;
      const trimmed = notes.filter((n) => n.start < total).map((n) => ({ ...n, start: Math.round(n.start * 2) / 2, dur: Math.min(4, Math.max(0.5, Math.round(n.dur * 2) / 2)), durAdjusted: true }))
        .filter((n) => n.start + n.dur <= total + 0.011)
        .map(({ pitch, start, dur, vel }) => ({ pitch, start, dur, vel, track: 'melody' }));
      if (!trimmed.length) throw new Error('导入的音符不在可编辑音域 C4–C6 或前 8 小节内。');
      const outOfRange = notes.length - trimmed.length;
      pushUndo();
      stopPlayback();
      draft.title = (parsed.title && parsed.title !== '导入的 MIDI') ? parsed.title.slice(0, 30) : (draft.title || '导入的旋律');
      draft.bpm = Math.max(40, Math.min(200, Math.round(parsed.bpm || 96)));
      draft.bars = bars;
      draft.melody = normalizeDraft({ ...draft, melody: trimmed, bars, bpm: draft.bpm }).melody;
      draft.currentWorkId = null;
      selectedIdx = -1;
      markDirty();
      renderAll();
      saveDraftNow();
      toast(`已导入：${midiSummary(parsed)}。只取了第一轨主旋律；${outOfRange > 0 ? `有 ${outOfRange} 个音超出 C4–C6 或前 8 小节，未放入卷帘。` : ''}`, { type: 'success', duration: 5000 });
      announce('MIDI 已导入编辑器');
    } catch (err) {
      toast(`导入 MIDI 失败：${err.message || '请确认文件是标准 MIDI'}`, { type: 'error', duration: 4200 });
    }
  }

  function updateUndoButtons() {
    const u = view.querySelector('[data-cr="undo"]'); if (u) u.disabled = !undoStack.length;
    const r = view.querySelector('[data-cr="redo"]'); if (r) r.disabled = !redoStack.length;
  }

  /* ---------- 事件 ---------- */
  function onClick(e) {
    if (disposed) return;
    const t = e.target.closest ? e.target.closest('button,label,input') : null;
    const noteBtn = e.target.closest ? e.target.closest('[data-note]') : null;
    if (noteBtn) { chooseNote(Number(noteBtn.dataset.note)); return; }
    const act = e.target.closest ? e.target.closest('[data-cr]') : null;
    const a = e.target.closest ? e.target.closest('[data-note-act]') : null;
    if (a) {
      const kind = a.dataset.noteAct;
      if (kind === 'pitch-down') pitchStep(-1);
      else if (kind === 'pitch-up') pitchStep(1);
      else if (kind === 'start-left') startStep(-0.5);
      else if (kind === 'start-right') startStep(0.5);
      else if (kind === 'delete') deleteSelected();
      return;
    }
    const durBtn = e.target.closest ? e.target.closest('[data-note-dur]') : null;
    if (durBtn) { durStep(Number(durBtn.dataset.noteDur)); return; }
    const dcell = e.target.closest ? e.target.closest('[data-drum-row]') : null;
    if (dcell) {
      const row = dcell.dataset.drumRow; const step = Number(dcell.dataset.drumStep);
      if (!draft.drums[row]) return;
      pushUndo(); stopPlayback();
      const arr = draft.drums[row];
      const i = arr.indexOf(step);
      if (i >= 0) arr.splice(i, 1); else arr.push(step);
      arr.sort((x, y) => x - y);
      markDirty(); refreshDrum();
      const info = DRUM_ROWS.find((r) => r.id === row);
      if (info) noteAudio(info.pitch, 0.18);
      return;
    }
    const preset = e.target.closest ? e.target.closest('[data-drum-preset]') : null;
    if (preset) {
      pushUndo(); stopPlayback();
      draft.drums = clone(DRUM_PRESETS[preset.dataset.drumPreset] || DRUM_PRESETS.basic);
      markDirty(); refreshDrum();
      return;
    }
    const nd = e.target.closest ? e.target.closest('[data-newdur]') : null;
    if (nd) {
      newDur = Number(nd.dataset.newdur) || 1;
      view.querySelectorAll('[data-newdur]').forEach((b) => b.classList.toggle('is-on', Number(b.dataset.newdur) === newDur));
      return;
    }
    if (!act) return;
    const id = act.dataset.cr;
    if (id === 'play') { if (playing) stopPlayback(); else startPlayback(); }
    else if (id === 'play-mode') {
      playMode = playMode === 'full' ? 'melody' : 'full';
      act.innerHTML = `${icon('music')} ${playMode === 'full' ? '旋律 + 伴奏' : '只听旋律'}`;
      if (playing) startPlayback();
    } else if (id === 'loop') {
      loopOn = !loopOn;
      act.classList.toggle('is-on', loopOn);
      act.setAttribute('aria-pressed', String(loopOn));
      if (playing) startPlayback();
    } else if (id === 'undo') undo();
    else if (id === 'redo') redo();
    else if (id === 'save') saveOriginal();
    else if (id === 'save-copy') saveCopy();
    else if (id === 'example') onRestoreExample();
    else if (id === 'history') openHistory();
    else if (id === 'export-midi') exportMidiNow();
    else if (id === 'import-midi') { const inp = view.querySelector('[data-cr-midi-file]'); if (inp) { inp.value = ''; inp.click(); } }
    else if (id === 'export-wav') exportWavNow();
    else if (id === 'export-json') exportJsonNow();
    else if (id === 'preview-chords') {
      stopPlayback();
      const b = backingFor(draft);
      if (!b.length) { toast('现在没有和弦或贝斯在响，可以在右侧选一种织体或贝斯。', { type: 'info' }); return; }
      app.engine.play(b, { bpm: draft.bpm, timeSig: [4, 4], countIn: 0, tailSeconds: 0.5, reverb: 0.14, timbre: (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre }, {}).catch((err) => app.handleAudioError(err));
    }
  }

  function onChange(e) {
    if (disposed) return;
    const t = e.target;
    const f = t.dataset ? t.dataset.crField : null;
    if (t.matches && t.matches('[data-cr-midi-file]')) {
      onMidiFile(t.files && t.files[0]);
      return;
    }
    if (t.matches && t.matches('[data-chord-slot]')) {
      const i = Number(t.dataset.chordSlot);
      draft.chords[i] = CHORD_OPTS.includes(t.value) ? t.value : draft.chords[i];
      markDirty(); refreshRulesAndStats();
      return;
    }
    if (f === 'title') {
      draft.title = String(t.value || '').slice(0, 30);
      markDirty();
      return;
    }
    if (f === 'lyrics') {
      draft.lyrics = String(t.value || '').slice(0, 400);
      markDirty();
      return;
    }
    if (f === 'bpm') {
      const v = Math.max(40, Math.min(200, Math.round(Number(t.value) || draft.bpm)));
      draft.bpm = v; t.value = v;
      stopPlayback();
      markDirty(); refreshRulesAndStats();
      return;
    }
    if (f === 'bars') {
      const v = Number(t.value);
      const bars = ALLOWED_BARS.includes(v) ? v : draft.bars;
      const total = bars * 4;
      const kept = draft.melody.filter((n) => n.start + n.dur <= total + 0.011);
      const removed = draft.melody.length - kept.length;
      pushUndo();
      draft.bars = bars;
      draft.melody = kept;
      selectedIdx = -1;
      stopPlayback();
      markDirty();
      renderAll();
      toast(`长度改为 ${bars} 小节（${total} 拍）。${removed > 0 ? `有 ${removed} 个超出范围的音被移出，可以用“撤销”找回。` : ''}`, { type: 'info', duration: 3000 });
      return;
    }
    if (f === 'texture') {
      if (TEXTURES.some(([v]) => v === t.value)) draft.texture = t.value;
      markDirty(); refreshRulesAndStats();
      return;
    }
    if (f === 'bassStyle') {
      if (BASSES.some(([v]) => v === t.value)) draft.bassStyle = t.value;
      markDirty(); refreshRulesAndStats();
      return;
    }
    if (t.matches && t.matches('[data-cr-rule-toggle]')) {
      setSetting('freeHints', !!t.checked);
      save();
      refreshRulesAndStats();
      return;
    }
  }

  function onInput(e) {
    if (disposed) return;
    const t = e.target;
    if (t.matches && t.matches('[data-note-vel]')) {
      const n = selectedNote();
      if (!n) return;
      n.vel = Math.max(0.2, Math.min(1, Number(t.value) || 0.8));
      const out = view.querySelector('[data-vel-out]');
      if (out) out.textContent = String(Math.round(n.vel * 127));
      markDirty();
      const headSmall = view.querySelector('.cr-insp-head small');
      if (headSmall) headSmall.textContent = `第 ${barBeatText(n.start)} 拍开始 · ${n.dur} 拍 · 力度 ${Math.round(n.vel * 127)}`;
      return;
    }
    const f = t.dataset ? t.dataset.crField : null;
    if (f === 'title') { draft.title = String(t.value || '').slice(0, 30); markDirty(); }
    else if (f === 'lyrics') { draft.lyrics = String(t.value || '').slice(0, 400); markDirty(); }
  }

  function onKeydown(e) {
    if (disposed) return;
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !typing && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (e.shiftKey) redo(); else undo();
    } else if (!typing && (e.key === 'Delete' || e.key === 'Backspace') && selectedNote()) {
      e.preventDefault();
      deleteSelected();
    } else if (!typing && e.key === ' ' && e.target.closest && e.target.closest('.create-page')) {
      e.preventDefault();
      if (playing) stopPlayback(); else startPlayback();
    }
  }

  // 初始整页渲染与首次绑定
  renderAll();
  view.addEventListener('click', onClick);
  view.addEventListener('change', onChange);
  view.addEventListener('input', onInput);
  document.addEventListener('keydown', onKeydown);

  if (!rawStored) { saveDraftNow(); }
  else if (dirty) updateWorkBadge();

  function cleanup() {
    disposed = true;
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    try { persistDraft(); } catch (_) { /* 忽略 */ }
    playRun++;
    playing = false;
    view.removeEventListener('click', onClick);
    view.removeEventListener('change', onChange);
    view.removeEventListener('input', onInput);
    document.removeEventListener('keydown', onKeydown);
    try { app.engine.stopAll(); } catch (_) { /* 忽略 */ }
  }
  app.setPageCleanup(cleanup);
  return cleanup;
}
