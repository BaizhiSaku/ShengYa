// 声芽 · 为旋律配和弦（逐拍对照，非和弦音只作提示）

import { esc, icon, announce } from '../util.js';
import {
  ev, sortEvents, eventsEnd, midiToName, midiToSolfege, midiToJianpuParts, parseChordSymbol,
  chordRootMidi, chordBlockEvents, overlapExists,
} from '../music.js';
import { finishSolve, makeTransport, transportBlockHTML, resetTransports, bindFooter } from './core.js';

const DEFAULT_OPTIONS = ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'E', 'G7'];
const BASS_STYLES = [
  { id: 'root', label: '长音根音', desc: '每小节一个长根音，稳、留白多' },
  { id: 'rootfifth', label: '根音 + 五度', desc: '前半小节根音，后半小节五度' },
  { id: 'pulse', label: '四分脉动', desc: '每拍一下根音，推动感更强' },
];

function chordPcs(chord) {
  const spec = parseChordSymbol(chord);
  return spec.intervals.map((iv) => (spec.rootPc + iv) % 12);
}

function buildBassEvents(chord, start, barBeats, style, octave = 2) {
  if (!chord) return [];
  const spec = parseChordSymbol(chord);
  const root = (octave + 1) * 12 + spec.rootPc;
  const fifth = root + 7;
  const out = [];
  if (style === 'rootfifth') {
    out.push(ev(root, start, barBeats / 2, 0.64, 'bass', { instrument: 'bass' }));
    out.push(ev(fifth, start + barBeats / 2, barBeats / 2, 0.58, 'bass', { instrument: 'bass' }));
  } else if (style === 'pulse') {
    for (let b = 0; b < barBeats; b++) out.push(ev(root, start + b, 0.82, 0.62, 'bass', { instrument: 'bass' }));
  } else {
    out.push(ev(root, start, barBeats, 0.64, 'bass', { instrument: 'bass' }));
  }
  return out;
}

export function mountHarmony(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('harmony');
  const state = slot.data;
  const melody = sortEvents(cfg.melody || []);
  const barBeats = Number(cfg.barBeats) || 4;
  const barCount = Number(cfg.bars) || Math.max(1, Math.ceil(eventsEnd(melody) / barBeats - 0.001));
  const options = cfg.chordOptions || DEFAULT_OPTIONS;
  const bpm = cfg.bpm || ctx.plan.bpm || 80;
  if (!Array.isArray(state.chords) || state.chords.length !== barCount) {
    state.chords = Array.from({ length: barCount }, (_, i) => (cfg.initialChords && cfg.initialChords[i]) || null);
  }
  if (!state.bass) state.bass = cfg.initialBass || 'root';
  if (state.listened == null) state.listened = false;
  if (ctx.isSolved()) { state.solved = true; state.listened = true; }
  if (state.attempts == null) state.attempts = 0;
  let feedback = state.feedback || null;
  let transport = null;

  function bars() {
    return Array.from({ length: barCount }, (_, b) => {
      const notes = melody.filter((e) => e.start >= b * barBeats - 0.001 && e.start < (b + 1) * barBeats - 0.001);
      return { index: b, start: b * barBeats, notes, chord: state.chords[b] || null };
    });
  }
  function allAssigned() { return state.chords.every(Boolean); }
  function missingBars() { return state.chords.map((c, i) => (c ? null : i + 1)).filter(Boolean); }

  function nonChordHints(b) {
    const chord = state.chords[b];
    if (!chord) return [];
    const pcs = chordPcs(chord);
    const hints = [];
    for (const e of melody) {
      if (e.start < b * barBeats - 0.001 || e.start >= (b + 1) * barBeats - 0.001) continue;
      if (!pcs.includes(((e.pitch % 12) + 12) % 12)) {
        hints.push({ beat: Math.floor(e.start - b * barBeats) + 1, name: midiToName(e.pitch), sol: midiToSolfege(e.pitch), pitch: e.pitch });
      }
    }
    return hints;
  }

  function mixedEvents() {
    const evs = melody.map((e) => ({ ...e, track: 'melody' }));
    for (let b = 0; b < barCount; b++) {
      const chord = state.chords[b];
      if (!chord) continue;
      const start = b * barBeats;
      evs.push(...chordBlockEvents(chord, start, barBeats, { octave: 3, vel: 0.42, instrument: 'pad', track: 'chord' }));
      evs.push(...buildBassEvents(chord, start, barBeats, state.bass, 2));
    }
    return sortEvents(evs);
  }

  function barCardHTML(bar) {
    const hints = nonChordHints(bar.index);
    return `<div class="harmony-bar ${bar.chord ? 'has-chord' : ''}" data-bar="${bar.index}">
      <div class="hb-head">
        <span class="bar-num">第 ${bar.index + 1} 小节</span>
        <div class="hb-melody">${bar.notes.map((e, i) => `<span class="hb-note" data-midx="${melody.indexOf(e)}"><b>${esc(midiToName(e.pitch))}</b><small>${esc(midiToSolfege(e.pitch))} · ${midiToJianpuParts(e.pitch).degree}</small></span>`).join('')}</div>
        <span class="hb-chord-tag ${bar.chord ? 'is-set' : ''}">${bar.chord ? `和弦：${esc(bar.chord)}` : '还没选和弦'}</span>
      </div>
      <div class="hb-chords" role="group" aria-label="第 ${bar.index + 1} 小节和弦">
        ${options.map((c) => `<button type="button" class="chord-chip ${bar.chord === c ? 'is-on' : ''}" data-chord="${esc(c)}" data-bar="${bar.index}" aria-pressed="${bar.chord === c}">${esc(c)}</button>`).join('')}
      </div>
      ${bar.chord ? `<div class="hb-hints">${hints.length ? hints.map((h) => `<span class="nonchord-hint">${icon('info')} 第 ${h.beat} 拍 ${esc(h.name)}（${esc(h.sol)}）是和弦外音，只作提示</span>`).join('') : `<span class="chord-fit-ok">${icon('check')} 这一小节的旋律音都在 ${esc(bar.chord)} 和弦里。</span>`}</div>` : ''}
    </div>`;
  }

  function feedbackHTML() {
    if (state.solved) return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '伴奏底色铺好了')}</b></div><p>${esc(cfg.explain || '和弦给旋律铺了一层底色。旋律音不一定要全部属于和弦，非和弦音可以带来色彩和推动；重要的是你听过并做出了选择。')}</p></div>`;
    if (!feedback) return '';
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>再听一遍</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  function fullHTML() {
    const list = bars();
    return `<div class="engine harmony-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '为旋律配和弦')} · ${barCount} 小节 · ${esc(step.bpm || bpm)} BPM</span>
        <div class="task-text">${cfg.task || '给每一小节选一个和弦，再选择低音方式收听。非和弦音只作提示，不是错误。'}</div>
        ${cfg.subtask ? `<p class="task-sub">${esc(cfg.subtask)}</p>` : ''}
      </div>
      <div class="harmony-progress">
        <span class="tag ${allAssigned() ? 'tag-green' : 'tag-soft'}">已选和弦 ${state.chords.filter(Boolean).length} / ${barCount}</span>
        <span class="tag ${state.listened ? 'tag-green' : 'tag-soft'}">${state.listened ? '已完整试听' : '还没完整试听'}</span>
        <span class="micro-note">${missingBars().length ? `还差第 ${missingBars().join('、')} 小节` : '可以播放并逐拍对照了'}</span>
      </div>
      <div class="harmony-bars">${list.map(barCardHTML).join('')}</div>
      <div class="bass-picker">
        <span class="tool-label">低音方式</span>
        ${BASS_STYLES.map((s) => `<button type="button" class="bass-opt ${state.bass === s.id ? 'is-on' : ''}" data-bass="${s.id}" ${state.solved ? 'disabled' : ''}><b>${esc(s.label)}</b><small>${esc(s.desc)}</small></button>`).join('')}
      </div>
      ${transportBlockHTML({ playText: '播放并逐拍对照', compact: false })}
      <div class="compose-check"><span class="micro-note">${icon('info')} 选好所有小节并完整播放一次后自动完成。也可以用“逐音”模式一个一个检查。</span></div>
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function clearHighlights() {
    root.querySelectorAll('.harmony-bar.is-playing').forEach((el) => el.classList.remove('is-playing'));
    root.querySelectorAll('.hb-note.is-active').forEach((el) => el.classList.remove('is-active'));
  }

  function applyProgress(beat) {
    if (beat == null || beat < 0) { clearHighlights(); return; }
    const b = Math.floor(beat / barBeats + 1e-6);
    root.querySelectorAll('.harmony-bar').forEach((el) => {
      const active = Number(el.dataset.bar) === b;
      el.classList.toggle('is-playing', active);
    });
    root.querySelectorAll('.hb-note').forEach((el) => {
      const idx = Number(el.dataset.midx);
      const note = melody[idx];
      const active = note && beat >= note.start - 0.001 && beat < note.start + Math.max(note.dur, 0.08) - 0.001;
      el.classList.toggle('is-active', !!active);
    });
  }

  function bindControls() {
    root.querySelectorAll('.chord-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        const b = Number(btn.dataset.bar);
        const c = btn.dataset.chord;
        state.chords[b] = state.chords[b] === c ? null : c;
        state.listened = false;
        state.feedback = null; feedback = null;
        ctx.touch();
        hardRender();
        ctx.refreshTeacher();
      });
    });
    root.querySelectorAll('.bass-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        state.bass = btn.dataset.bass;
        state.listened = false;
        state.feedback = null; feedback = null;
        ctx.touch();
        hardRender();
        ctx.refreshTeacher();
      });
    });
  }

  function solveNow() {
    if (state.solved) return;
    state.solved = true;
    state.solvedAt = Date.now();
    state.listened = true;
    state.feedback = { kind: 'correct' };
    feedback = state.feedback;
    ctx.touch();
    if (step.saveWork) {
      ctx.saveWork(step, {
        events: mixedEvents(),
        bpm,
        timeSig: [4, 4],
        key: 'C',
        chords: state.chords.map((c, i) => ({ bar: i + 1, chord: c, bass: state.bass })),
        bassStyle: state.bass,
        melody: melody.map((e) => ({ ...e })),
        bars: barCount,
        ...(step.saveWork.extra || {}),
      });
    }
    hardRender();
    announce('和弦配置完成');
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '伴奏底色铺好了',
      message: step.saveWork ? `已保存到作品夹《${step.saveWork.title}》。` : (cfg.solvedMessage || '你已经为这段旋律铺好了和声底色。'),
    });
    bindFooter(root.querySelector('[data-engine-footer]') || root, ctx);
    if (step.saveWork) addExportButton();
    ctx.refreshTeacher();
  }

  function addExportButton() {
    // 作品夹里可以导出 MIDI / WAV；这里不重复加按钮，保持界面干净
  }

  function mountTransport() {
    transport = makeTransport(ctx, root, {
      events: mixedEvents(),
      bpm,
      timeSig: [4, 4],
      countIn: cfg.countIn !== false,
      loop: false,
      loopBeats: barCount * barBeats,
      endBeat: barCount * barBeats,
      tailSeconds: 0.55,
      playText: '播放并逐拍对照',
      onProgress: (beat, info) => {
        if (info && info.counting) { clearHighlights(); return; }
        if (beat >= barCount * barBeats + 0.02) { clearHighlights(); return; }
        applyProgress(beat);
      },
      onEnd: () => {
        clearHighlights();
        if (state.solved) return;
        state.listened = true;
        state.feedback = null; feedback = null;
        ctx.touch();
        if (allAssigned()) {
          setTimeout(() => { if (!state.solved) solveNow(); }, 40);
        } else {
          feedback = { kind: 'info', title: '还差几小节', text: `第 ${missingBars().join('、')} 小节还没有选和弦。已经听过的部分先保留，选完后再完整播放一次。` };
          state.feedback = feedback;
          ctx.touch();
          const fb = root.querySelector('[data-feedback]');
          if (fb) fb.innerHTML = feedbackHTML();
          const tags = root.querySelectorAll('.harmony-progress .tag');
          if (tags[1]) { tags[1].textContent = '还没完整试听'; tags[1].className = 'tag tag-soft'; }
          const note = root.querySelector('.harmony-progress .micro-note');
          if (note) note.textContent = `还差第 ${missingBars().join('、')} 小节`;
        }
      },
      onStop: () => clearHighlights(),
      onStep: (ev0) => {
        clearHighlights();
        if (!ev0) return;
        const b = Math.floor(ev0.start / barBeats + 1e-6);
        if (ev0.track === 'melody') {
          const noteEl = root.querySelector(`.hb-note[data-midx="${melody.indexOf(ev0)}"]`);
          if (noteEl) noteEl.classList.add('is-active');
        }
        const barEl = root.querySelector(`.harmony-bar[data-bar="${b}"]`);
        if (barEl) barEl.classList.add('is-playing');
      },
      onError: (err) => {
        if (err && /还没有可以播放/.test(String(err.message || ''))) {
          feedback = { kind: 'info', text: '旋律里还没有音符。' };
          const fb = root.querySelector('[data-feedback]');
          if (fb) fb.innerHTML = feedbackHTML();
        } else ctx.handleAudioError(err);
      },
    });
  }

  function hardRender() {
    resetTransports(ctx);
    root.innerHTML = fullHTML();
    bindControls();
    mountTransport();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '伴奏底色铺好了',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》。` : (cfg.solvedMessage || '你已经为这段旋律铺好了和声底色。'),
      });
    }
  }

  hardRender();

  return {
    destroy() {},
    replay() { if (transport) transport.togglePlay(); },
    revealAnswer() {
      if (state.solved || allAssigned()) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      const fills = cfg.suggestedChords || ['C', 'G', 'Am', 'F', 'C', 'G', 'F', 'C'];
      state.chords = state.chords.map((c, i) => c || fills[i % fills.length]);
      state.listened = false;
      state.feedback = null; feedback = null;
      ctx.touch();
      hardRender();
      ctx.refreshTeacher();
    },
    getTip() {
      if (state.solved) return { title: '伴奏底色铺好了', text: cfg.explain || '和弦不是判断题。先听旋律里最重要的音，选一个能让它安稳落下的和弦；和弦外音可以保留，它们让旋律更有颜色。' };
      if (feedback && feedback.kind === 'info') return { title: '补齐还没选的小节', text: feedback.text };
      if (missingBars().length) return { title: '听旋律里“落下来”的音', text: cfg.tip || `先看每一小节的旋律音，想一想它们最像属于哪个和弦；拿不准就点一个，播放对照一下。还差第 ${missingBars().join('、')} 小节。` };
      return { title: '完整播放一次', text: '所有小节都选好了。点“播放并逐拍对照”完整听一遍，留意和弦外音提示——它们只作提示，不是错。' };
    },
    getDiagnostics() {
      return `和弦配置：${barCount} 小节\n已选：${state.chords.map((c, i) => `第${i + 1}小节 ${c || '未选'}`).join('，')}\n低音：${(BASS_STYLES.find((s) => s.id === state.bass) || {}).label}\n完整试听：${state.listened ? '是' : '否'}`;
    },
    getAIContext() {
      return { task: String(cfg.task || '').replace(/<[^>]+>/g, ''), barCount, chords: state.chords, bassStyle: state.bass, listened: !!state.listened, melody: melody.map((e) => ({ midi: e.pitch, name: midiToName(e.pitch), startBeat: e.start })) };
    },
    getVariants() { return null; },
  };
}
