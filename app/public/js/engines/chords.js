// 声芽 · 和弦类练习引擎：柱式/分解、大小三和弦、调内三和弦、转位、和弦进行

import { esc, icon, announce } from '../util.js';
import {
  ev, sortEvents, eventsEnd, midiToName, midiToSolfege, midiToJianpuParts, pcOf, pcToName, pcToSolfege,
  chordBlockEvents, parseChordSymbol, chordPitches, backingEvents,
  sameEvents, shiftEvents, chordRootMidi,
} from '../music.js';
import {
  buildJianpuHTML, buildStaffHTML, setKeyActiveByEvents, clearKeyMarkers, markKeys, markKey, highlightByBeat,
  setRollPlayhead, buildRollHTML,
} from '../notation.js';
import {
  finishSolve, mountKeyboard, transportBlockHTML, makeTransport, resetTransports, bindFooter,
} from './core.js';

function token(pitch, extra = '') {
  const p = midiToJianpuParts(pitch);
  return `<span class="note-token ${extra}" data-pitch="${pitch}"><b>${esc(midiToName(pitch))}</b><span>${esc(midiToSolfege(pitch))} · ${p.accidental}${p.degree}</span><i>${pitch}</i></span>`;
}

function chordBlock(pitches, start = 0, dur = 2, opts = {}) {
  const { track = 'chord', instrument = 'keys', vel = 0.62 } = opts;
  return pitches.map((p) => ev(p, start, dur, vel, track, { instrument }));
}

function qualityOfPitches(pitches) {
  if (!pitches || pitches.length < 2) return '音组';
  const a = pitches[0]; const b = pitches[1]; const c = pitches[2];
  if (pitches.length === 3) {
    if (b - a === 4 && c - b === 3) return '大三和弦';
    if (b - a === 3 && c - b === 4) return '小三和弦';
    if (b - a === 3 && c - b === 3) return '减三和弦';
    if (b - a === 4 && c - b === 4) return '增三和弦';
  }
  return '三和弦';
}

function chordColor(gaps) {
  if (gaps[0] === 4 && gaps[1] === 3) return '明亮、开阔';
  if (gaps[0] === 3 && gaps[1] === 4) return '柔和、偏暗';
  return '有特别色彩';
}

/* ============================================================
 * 柱式与分解（chordStyle）
 * ============================================================ */
export function mountChordStyle(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('chordStyle');
  const state = slot.data;
  const chordName = cfg.chordName || 'C';
  const pitches = (cfg.pitches || chordPitches(chordName, { octave: 4 })).slice().sort((a, b) => a - b);
  const bpm = cfg.bpm || 84;
  if (!Array.isArray(state.tried)) state.tried = [];
  if (state.attempts == null) state.attempts = 0;
  if (ctx.isSolved()) state.solved = true;
  let feedback = state.feedback || null;
  let runId = 0;

  function ensureTried(mode) {
    if (!state.tried.includes(mode)) state.tried.push(mode);
  }
  function bothTried() { return state.tried.includes('block') && state.tried.includes('arp'); }

  function modeEvents(mode) {
    if (mode === 'block') return pitches.map((p) => ev(p, 0, 2, 0.64, 'chord', { instrument: 'keys' }));
    return pitches.map((p, i) => ev(p, i * 0.55, 0.95, 0.64, 'chord', { instrument: 'keys' }));
  }

  async function playMode(mode) {
    const id = ++runId;
    clearKeyMarkers(root, 'is-active');
    ensureTried(mode);
    state.playingMode = mode;
    ctx.touch();
    paintModes();
    updateArea();
    try {
      await ctx.engine.play(modeEvents(mode), { bpm, timbre: ctx.timbre, countIn: 0, tailSeconds: 0.35, reverb: 0.14 }, {
        onProgress: (beat) => {
          if (id !== runId) return;
          if (mode === 'block') markKeys(root, pitches, 'is-active');
          else {
            clearKeyMarkers(root, 'is-active');
            const idx = Math.min(pitches.length - 1, Math.floor((beat + 0.001) / 0.55));
            if (beat >= 0 && beat < pitches.length * 0.55 + 0.3) markKey(root, pitches[idx], 'is-active', true);
          }
          highlightByBeat(root, '.chord-tone.is-active', [], null);
        },
        onEnd: () => { if (id === runId) { clearKeyMarkers(root, 'is-active'); state.playingMode = null; paintModes(); } },
      });
      if (id === runId) ctx.refreshTeacher();
    } catch (err) {
      if (id === runId) { state.playingMode = null; paintModes(); ctx.handleAudioError(err); }
    }
  }

  function modeBtnHTML(mode, title, sub, glyph) {
    const on = state.tried.includes(mode);
    const playing = state.playingMode === mode;
    return `<button type="button" class="style-card ${on ? 'is-tried' : ''} ${playing ? 'is-playing' : ''}" data-mode="${mode}" ${state.solved ? 'disabled' : ''}>
      <span class="style-glyph">${glyph}</span>
      <span class="style-meta"><b>${title}</b><small>${sub}</small></span>
      <span class="style-state">${playing ? '播放中…' : on ? '已听 ✓' : '点我听'}</span>
    </button>`;
  }

  function questionHTML() {
    if (!cfg.options) return '';
    const unlocked = bothTried() || cfg.requireBoth === false;
    return `<div class="question-block">
      <h3 class="q-title">${esc(cfg.question || '切换之后，音高和用到的音变了吗？')}</h3>
      ${!unlocked && !state.solved ? `<p class="q-lock">${icon('headphones')} 先把“柱式”和“分解”都听一次。</p>` : ''}
      <div class="option-list">
        ${cfg.options.map((opt, i) => {
          let cls = '';
          if (state.solved && i === cfg.answer) cls = 'is-correct';
          else if (!state.solved && state.selected === i && feedback && feedback.kind === 'wrong') cls = 'is-wrong';
          return `<button type="button" class="option-btn ${cls}" data-opt="${i}" ${state.solved || (!unlocked && cfg.requireBoth !== false) ? 'disabled' : ''}><span class="opt-mark">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span>${state.solved && i === cfg.answer ? `<span class="opt-check">${icon('check')}</span>` : ''}</button>`;
        }).join('')}
      </div>
    </div>`;
  }

  function feedbackHTML() {
    if (state.solved) return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '听明白了')}</b></div><p>${cfg.explain || '柱式和分解用的是同一组音，只是发声时间不同。'}</p></div>`;
    if (!feedback) return '';
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>再切换听一次</b></div><p>${esc(feedback.text || '')}</p></div>`;
  }

  function fullHTML() {
    const chordEvents = chordBlock(pitches, 0, 2);
    return `<div class="engine chordstyle-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '同时响与依次响')} · ${esc(chordName)} 和弦</span>
        <div class="task-text">${cfg.task || '同一组三个音，换一种发声方式，听听声音的表情怎样变化。'}</div>
      </div>
      <div class="style-cards">
        ${modeBtnHTML('block', '柱式', '三个音同时按下，像一束光一起亮起', '<i></i><i></i><i></i>')}
        ${modeBtnHTML('arp', '分解', '三个音一个接一个响，像拆开的珠子', '<i></i><i></i><i></i>')}
      </div>
      <div class="chord-tokens" data-chord-tokens>${pitches.map((p) => token(p, 'chord-tone')).join('')}<span class="chord-name-tag">${esc(chordName)} 和弦</span></div>
      <div class="demo-view" data-style-view>${buildStaffHTML(chordEvents, { beatWidth: 110, timeSig: [4, 4], showNumbers: true })}</div>
      <div data-question-wrap>${questionHTML()}<div data-feedback>${feedbackHTML()}</div></div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function paintModes() {
    root.querySelectorAll('.style-card').forEach((btn) => {
      const mode = btn.dataset.mode;
      btn.classList.toggle('is-tried', state.tried.includes(mode));
      btn.classList.toggle('is-playing', state.playingMode === mode);
      btn.disabled = !!state.solved;
      const st = btn.querySelector('.style-state');
      if (st) st.textContent = state.playingMode === mode ? '播放中…' : state.tried.includes(mode) ? '已听 ✓' : '点我听';
    });
  }

  function updateArea() {
    const wrap = root.querySelector('[data-question-wrap]');
    if (wrap) {
      wrap.innerHTML = `${questionHTML()}<div data-feedback>${feedbackHTML()}</div>`;
      bindArea();
    } else {
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      const q = root.querySelector('.question-block');
      if (q) {
        bindArea();
      }
      // 更新未听提示/解锁按钮
      root.querySelectorAll('.option-btn').forEach((btn) => {
        const unlocked = bothTried() || cfg.requireBoth === false;
        btn.disabled = !!state.solved || (!unlocked && cfg.requireBoth !== false);
      });
      const lock = root.querySelector('.q-lock');
      if (lock && (bothTried() || cfg.requireBoth === false) && !state.solved) lock.remove();
    }
  }

  function solveNow() {
    if (state.solved) return;
    state.solved = true;
    state.solvedAt = Date.now();
    ctx.touch();
    updateArea();
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '听明白了',
      message: cfg.solvedMessage || '音高没有变，只是三个音从“一起响”变成了“依次响”。',
    });
    ctx.refreshTeacher();
  }

  function chooseOption(i) {
    if (state.solved) return;
    if ((!bothTried() && cfg.requireBoth !== false)) return;
    state.selected = i;
    if (i === cfg.answer) {
      state.feedback = null; feedback = null;
      ctx.touch();
      solveNow();
    } else {
      state.attempts = (state.attempts || 0) + 1;
      ctx.logError('音高', `柱式/分解题选了「${cfg.options[i]}」，正确答案是「${cfg.options[cfg.answer]}」`);
      feedback = { kind: 'wrong', text: cfg.retryTip || '再分别听一次：三个音的编号变了吗？还是只有开始的时间错开了？' };
      state.feedback = feedback;
      ctx.touch();
      updateArea();
      ctx.refreshTeacher();
    }
  }

  function bindArea() {
    root.querySelectorAll('.option-btn').forEach((btn) => {
      if (btn._sgaCSBound) return;
      btn._sgaCSBound = true;
      btn.addEventListener('click', () => chooseOption(Number(btn.dataset.opt)));
    });
  }

  function bindModes() {
    root.querySelectorAll('.style-card').forEach((btn) => btn.addEventListener('click', () => playMode(btn.dataset.mode)));
  }

  root.innerHTML = fullHTML();
  bindModes();
  bindArea();
  if (state.solved) {
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '听明白了',
      message: cfg.solvedMessage || '音高没有变，只是三个音从“一起响”变成了“依次响”。',
    });
  }

  return {
    destroy() { runId++; },
    replay() { playMode('block').then(() => { setTimeout(() => { if (root.isConnected) playMode('arp'); }, 1200); }); },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      ensureTried('block'); ensureTried('arp');
      state.selected = cfg.answer;
      paintModes();
      solveNow();
    },
    getTip() {
      if (state.solved) return { title: '听明白了', text: cfg.explain || '柱式：三个音同时响；分解：同样三个音一个接一个响，音高不变。' };
      if (feedback && feedback.kind === 'wrong') return { title: '再切一次', text: feedback.text };
      return { title: '同一组音，两种出场方式', text: cfg.tip || '先点“柱式”听三颗音一起响，再点“分解”听它们排队出现。留意三个音高有没有换。' };
    },
    getDiagnostics() {
      return `柱式/分解题：${cfg.question || ''}\n已试听模式：${state.tried.join('、') || '无'}\n错误次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { task: String(cfg.task || '').replace(/<[^>]+>/g, ''), question: cfg.question || '', triedModes: state.tried.slice(), options: cfg.options || [], attempts: state.attempts || 0 };
    },
    getVariants() {
      return [
        { label: '方案 A · 柱式铺底', desc: '三个音同时按下，和声饱满稳定。', events: modeEvents('block'), bpm },
        { label: '方案 B · 分解流动', desc: '三个音依次出现，伴奏更有流动感。', events: modeEvents('arp'), bpm },
      ];
    },
  };
}

/* ============================================================
 * 大与小（chordMove）
 * ============================================================ */
export function mountChordMove(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('chordMove');
  const state = slot.data;
  const rootName = cfg.rootName || 'C';
  const rootPc = cfg.rootPc != null ? cfg.rootPc : parseChordSymbol(rootName).rootPc;
  const rootMidi = cfg.rootMidi != null ? cfg.rootMidi : 60 + rootPc;
  const origThird = cfg.third != null ? cfg.third : rootMidi + 4;
  const fifth = cfg.fifth != null ? cfg.fifth : rootMidi + 7;
  const tasks = cfg.tasks || [];
  if (state.taskIndex == null) state.taskIndex = ctx.isSolved() ? tasks.length - 1 : 0;
  if (state.third == null) state.third = ctx.isSolved() ? (tasks.find((t) => t.type === 'moveThird') ? origThird + Number(tasks.find((t) => t.type === 'moveThird').delta || 0) : origThird) : origThird;
  if (state.answeredThis == null) state.answeredThis = !!ctx.isSolved();
  if (state.attempts == null) state.attempts = 0;
  if (ctx.isSolved()) state.solved = true;
  let feedback = state.feedback || null;
  let runId = 0;

  function task() { return tasks[Math.min(state.taskIndex, tasks.length - 1)] || {}; }
  function answered() { return !!state.answeredThis || state.solved; }
  function pitchesNow() { return [rootMidi, state.third, fifth].sort((a, b) => a - b); }
  function gapsNow() { const p = pitchesNow(); return [p[1] - p[0], p[2] - p[1]]; }
  function qualityNow() { return qualityOfPitches(pitchesNow()); }

  function feedbackHTML() {
    if (state.solved) return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '听出明暗了')}</b></div><p>${cfg.explain || '大三和弦是 4+3 个半音，听起来明亮；小三和弦是 3+4 个半音，听起来更柔和偏暗。'}</p></div>`;
    if (!feedback) return '';
    if (feedback.kind === 'correct') {
      const isLast = state.taskIndex >= tasks.length - 1;
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('check')}<b>完成了这一小问</b></div><p>${esc(feedback.text || '')}</p>${!isLast ? `<button type="button" class="btn btn-soft btn-sm" data-act="next-task">继续下一小问 ${icon('arrowRight')}</button>` : ''}</div>`;
    }
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>再听一次颜色</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  function taskAreaHTML() {
    const t = task();
    if (answered()) return '';
    if (t.type === 'choice') {
      return `<div class="question-block"><h3 class="q-title">${t.prompt || ''}</h3><div class="option-list ${(t.options || []).length <= 2 ? 'is-two' : ''}">${(t.options || []).map((opt, i) => `<button type="button" class="option-btn" data-opt="${i}"><span class="opt-mark">${(t.options || []).length <= 2 ? esc(opt) : String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span></button>`).join('')}</div></div>`;
    }
    if (t.type === 'gaps') {
      return `<div class="question-block"><h3 class="q-title">${t.prompt || '数一数两个间隔各有几个半音？'}</h3><div class="option-list is-two">${(t.options || []).map((opt, i) => `<button type="button" class="option-btn" data-opt="${i}"><span class="opt-mark">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span></button>`).join('')}</div></div>`;
    }
    return `<p class="micro-note task-hint">${icon('info')} ${esc(t.hint || '用中间音下面的按钮，把它降低一个半音，再听一听。')}</p>`;
  }

  function gapsHTML() {
    const p = pitchesNow();
    const g = gapsNow();
    return `<div class="gap-row">
      <span class="gap-note">${esc(midiToName(p[0]))}</span>
      <span class="gap-pill ${g[0] === 4 ? 'is-major' : g[0] === 3 ? 'is-minor' : ''}"><b>${g[0]}</b> 个半音</span>
      <span class="gap-note">${esc(midiToName(p[1]))}</span>
      <span class="gap-pill ${g[1] === 3 ? 'is-major' : g[1] === 4 ? 'is-minor' : ''}"><b>${g[1]}</b> 个半音</span>
      <span class="gap-note">${esc(midiToName(p[2]))}</span>
    </div>`;
  }

  function fullHTML() {
    const t = task();
    const p = pitchesNow();
    const allowMove = !state.solved && !answered() && t.type === 'moveThird';
    const thirdPitch = p[1] === state.third ? state.third : (p[0] === state.third ? state.third : p[2]);
    return `<div class="engine chordmove-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '大与小')} · ${esc(rootName)} 和弦</span>
        <div class="task-text">${t.prompt || cfg.task || '只移动中间一个音，听听和弦的颜色怎样改变。'}</div>
      </div>
      <div class="chord-move-board">
        <div class="cm-notes">
          <div class="cm-note"><small>根音 · 不动</small>${token(rootMidi)}</div>
          <div class="cm-note cm-mid ${state.third < origThird ? 'is-lowered' : ''}"><small>中间音 · 三音</small>${token(state.third)}</div>
          <div class="cm-note"><small>五音 · 不动</small>${token(fifth)}</div>
        </div>
        <div class="cm-quality"><span class="quality-badge ${qualityNow() === '大三和弦' ? 'is-major' : qualityNow() === '小三和弦' ? 'is-minor' : ''}" data-quality>${esc(qualityNow())}</span><span class="color-word">${esc(chordColor(gapsNow()))}</span></div>
        <div data-gaps>${gapsHTML()}</div>
        <div class="cm-controls">
          <button type="button" class="btn btn-ghost btn-sm" data-act="third-down" ${allowMove ? '' : 'disabled'}>${icon('arrowLeft')} 中间音降低半音</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="third-up" ${allowMove ? '' : 'disabled'}>中间音升高半音 ${icon('arrowRight')}</button>
          <button type="button" class="btn btn-soft btn-sm" data-act="play-block">${icon('play')} 听这个和弦</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="play-arp">${icon('play')} 依次听</button>
        </div>
      </div>
      ${taskAreaHTML()}
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  async function playNow(arp = false) {
    const id = ++runId;
    const p = pitchesNow();
    const evs = arp ? p.map((x, i) => ev(x, i * 0.5, 0.9, 0.65, 'chord', { instrument: 'keys' })) : chordBlock(p, 0, 1.7, { vel: 0.65 });
    try {
      await ctx.engine.play(evs, { bpm: 80, timbre: ctx.timbre, countIn: 0, tailSeconds: 0.3, reverb: 0.15 }, {
        onEnd: () => { if (id === runId) { /* 完成 */ } },
      });
    } catch (err) { if (id === runId) ctx.handleAudioError(err); }
  }

  function completeTask(text) {
    state.answeredThis = true;
    feedback = { kind: 'correct', text: text || task().explain || '' };
    state.feedback = feedback;
    ctx.touch();
    const isLast = state.taskIndex >= tasks.length - 1;
    if (isLast) {
      state.solved = true;
      state.solvedAt = Date.now();
      ctx.touch();
      if (step.saveWork) {
        if (cfg.saveBoth) {
          const majorBlock = chordBlock([rootMidi, origThird, fifth], 0, 2, { vel: 0.64 });
          const minorBlock = chordBlock([rootMidi, Math.min(rootMidi + 3, state.third), fifth], 2, 2, { vel: 0.64 });
          ctx.saveWork(step, {
            events: [...majorBlock, ...minorBlock], bpm: 80, timeSig: [4, 4], key: 'C',
            chords: [{ name: `${rootName} 大三和弦`, beats: 2 }, { name: `${rootName} 小三和弦`, beats: 2 }],
            ...(step.saveWork.extra || {}),
          });
        } else {
          ctx.saveWork(step, { events: chordBlock(pitchesNow(), 0, 2, { vel: 0.64 }), bpm: 80, timeSig: [4, 4], key: 'C', ...(step.saveWork.extra || {}) });
        }
      }
      renderAll();
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '听出明暗了',
        message: step.saveWork ? `已保存到作品夹《${step.saveWork.title}》。` : (cfg.solvedMessage || '你只用移动一个音，就改变了和弦的颜色。'),
      });
      ctx.refreshTeacher();
    } else {
      renderAll();
      ctx.refreshTeacher();
    }
  }

  function moveThird(delta) {
    const t = task();
    if (state.solved || answered() || t.type !== 'moveThird') return;
    state.third = Math.max(rootMidi + 1, Math.min(fifth - 1, state.third + delta));
    state.feedback = null; feedback = null;
    ctx.touch();
    const target = origThird + Number(t.delta || -1);
    renderBoardOnly();
    playNow(false);
    if (state.third === target) {
      completeTask(t.explain || `只把中间音移动了 ${Math.abs(t.delta || 1)} 个半音，和弦就变成了${qualityNow()}。`);
    } else {
      // 中间音跑到别处时给温和提示
      feedback = { kind: 'info', title: '再靠近一点', text: `现在中间音是 ${midiToName(state.third)}，两个间隔是 ${gapsNow().join(' + ')} 个半音。题目想让它${Number(t.delta) < 0 ? '降低' : '升高'} ${Math.abs(Number(t.delta) || 1)} 个半音。` };
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      ctx.refreshTeacher();
    }
  }

  function renderBoardOnly() {
    root.innerHTML = fullHTML();
    bindControls();
    bindTaskArea();
  }

  function chooseOption(i) {
    if (answered() || state.solved) return;
    const t = task();
    if (i === t.answer) {
      completeTask(t.explain || '');
    } else {
      state.attempts = (state.attempts || 0) + 1;
      ctx.logError('音高', `和弦小问选了「${t.options[i]}」，正确答案是「${t.options[t.answer]}」`);
      feedback = { kind: 'wrong', text: t.retryTip || `再看看 / 听听现在的和弦：它是 ${qualityNow()}，两个间隔是 ${gapsNow().join(' + ')} 个半音。` };
      state.feedback = feedback;
      ctx.touch();
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      ctx.refreshTeacher();
    }
  }

  function bindControls() {
    root.querySelectorAll('[data-act="third-down"]').forEach((b) => b.addEventListener('click', () => moveThird(-1)));
    root.querySelectorAll('[data-act="third-up"]').forEach((b) => b.addEventListener('click', () => moveThird(1)));
    root.querySelectorAll('[data-act="play-block"]').forEach((b) => b.addEventListener('click', () => playNow(false)));
    root.querySelectorAll('[data-act="play-arp"]').forEach((b) => b.addEventListener('click', () => playNow(true)));
  }

  function bindTaskArea() {
    const next = root.querySelector('[data-act="next-task"]');
    if (next) next.addEventListener('click', () => {
      if (state.taskIndex >= tasks.length - 1) return;
      state.taskIndex += 1;
      state.answeredThis = false;
      feedback = null; state.feedback = null;
      ctx.touch();
      renderAll();
    });
    root.querySelectorAll('.option-btn').forEach((btn) => btn.addEventListener('click', () => chooseOption(Number(btn.dataset.opt))));
  }

  function renderAll() {
    runId++;
    root.innerHTML = fullHTML();
    bindControls();
    bindTaskArea();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '听出明暗了',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》。` : (cfg.solvedMessage || '你只用移动一个音，就改变了和弦的颜色。'),
      });
    }
  }

  renderAll();

  return {
    destroy() { runId++; },
    replay() { playNow(false); },
    revealAnswer() {
      if (state.solved || answered()) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      const t = task();
      if (t.type === 'moveThird') {
        state.third = origThird + Number(t.delta || -1);
        completeTask(t.explain || '');
      } else {
        completeTask(t.explain || '');
      }
    },
    getTip() {
      if (state.solved) return { title: '听出明暗了', text: cfg.explain || '大三和弦是 4+3 个半音，听起来明亮；小三和弦是 3+4 个半音，听起来柔和。' };
      if (feedback && (feedback.kind === 'wrong' || feedback.kind === 'info')) return { title: feedback.title || '再听一次', text: feedback.text };
      return { title: '只动中间那个音', text: cfg.tip || '根音和五音不动，只把中间的三音降低半音：4+3 会变成 3+4，颜色也从明亮变得柔和。' };
    },
    getDiagnostics() {
      return `和弦题：${String(task().prompt || '').replace(/<[^>]+>/g, '')}\n当前和弦：${pitchesNow().map(midiToName).join(' ')}（${qualityNow()}，间隔 ${gapsNow().join('+')}）\n小问：${state.taskIndex + 1}/${tasks.length}\n错误次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { task: String(task().prompt || '').replace(/<[^>]+>/g, ''), chordNotes: pitchesNow().map((p) => ({ midi: p, name: midiToName(p) })), intervals: gapsNow(), quality: qualityNow(), taskIndex: state.taskIndex + 1, totalTasks: tasks.length, attempts: state.attempts || 0 };
    },
    getVariants() {
      const p = [rootMidi, origThird, fifth];
      const m = [rootMidi, origThird - 1, fifth];
      return [
        { label: '方案 A · 大三和弦', desc: '4 + 3 个半音，明亮开阔。', events: chordBlock(p, 0, 2), bpm: 80 },
        { label: '方案 B · 小三和弦', desc: '3 + 4 个半音，柔和偏暗。', events: chordBlock(m, 0, 2), bpm: 80 },
      ];
    },
  };
}

/* ============================================================
 * 调内三和弦搭建（triadBuild）
 * ============================================================ */
export function mountTriadBuild(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('triadBuild');
  const state = slot.data;
  const tasks = cfg.tasks || [];
  const range = cfg.range || [48, 72];
  const labels = cfg.labels !== false;
  if (state.taskIndex == null) state.taskIndex = ctx.isSolved() ? tasks.length - 1 : 0;
  if (!Array.isArray(state.selected)) state.selected = ctx.isSolved() ? (tasks[Math.min(state.taskIndex, tasks.length - 1)].target || []).slice() : [];
  if (state.answeredThis == null) state.answeredThis = !!ctx.isSolved();
  if (state.attempts == null) state.attempts = 0;
  if (ctx.isSolved()) state.solved = true;
  let feedback = state.feedback || null;
  let lastWrongSig = null;
  let kbReady = false;

  function task() { return tasks[Math.min(state.taskIndex, tasks.length - 1)] || { chord: 'C', target: [60, 64, 67], root: 60 }; }
  function answered() { return !!state.answeredThis || state.solved; }
  function sortedSel() { return state.selected.slice().sort((a, b) => a - b); }

  function slotsHTML() {
    const sel = sortedSel();
    return Array.from({ length: 3 }, (_, i) => sel[i] != null ? token(sel[i], sel[i] === task().root ? 'is-root-token' : '') : `<span class="triad-empty">第 ${i + 1} 个音</span>`).join('') + (sel.length > 3 ? `<span class="triad-extra">多了 ${sel.length - 3} 个音</span>` : '');
  }

  function feedbackHTML() {
    if (state.solved) return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '三和弦搭好了')}</b></div><p>${cfg.explain || '隔一个白键取一个音，就得到三和弦；最低的那个根音决定了和弦的名字。'}</p></div>`;
    if (!feedback) return '';
    if (feedback.kind === 'correct') {
      const isLast = state.taskIndex >= tasks.length - 1;
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('check')}<b>${esc(task().chord)} 和弦搭对了</b></div><p>${esc(feedback.text || '')}</p>${!isLast ? `<button type="button" class="btn btn-soft btn-sm" data-act="next-task">搭下一个和弦 ${icon('arrowRight')}</button>` : ''}</div>`;
    }
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>再调整一个音</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  function fullHTML() {
    const t = task();
    return `<div class="engine triad-engine ${state.solved ? 'is-solved' : ''}">
      <div class="quiz-progress"><div class="quiz-dots">${tasks.map((_, i) => `<span class="quiz-dot ${i < state.taskIndex ? 'is-done' : ''} ${i === state.taskIndex ? 'is-current' : ''}"></span>`).join('')}</div><span class="quiz-count">第 ${state.taskIndex + 1} / ${tasks.length} 个和弦</span></div>
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '调内三和弦')}</span>
        <div class="task-text">${t.prompt || `隔一个白键取一个，在琴键上点出 <b>${esc(t.chord)}</b> 和弦。`}</div>
        <p class="task-sub">${icon('info')} 选中的音再点一次可以取消。${t.chord && t.chord.endsWith('m') ? ' 带 m 的是小三和弦。' : ''}</p>
      </div>
      <div class="triad-slots ${answered() ? 'is-done' : ''}" data-slots>${slotsHTML()}</div>
      <div class="keyboard-host" data-keyboard-host></div>
      <div class="triad-actions">
        <button type="button" class="btn btn-ghost btn-sm" data-act="clear-tri" ${answered() ? 'disabled' : ''}>${icon('refresh')} 清空选择</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="listen-tri" ${sortedSel().length ? '' : 'disabled'}>${icon('play')} 听已选的三个音</button>
        <span class="micro-note">${answered() ? '' : '选中 3 个音后会自动核对。'}</span>
      </div>
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function paintKeys() {
    const host = root.querySelector('[data-keyboard-host]');
    if (!host) return;
    clearKeyMarkers(host, 'is-selected');
    clearKeyMarkers(host, 'is-good');
    clearKeyMarkers(host, 'is-bad');
    clearKeyMarkers(host, 'is-root');
    const sel = sortedSel();
    if (answered()) {
      markKeys(host, task().target, 'is-good');
      markKey(host, task().root, 'is-root', true);
    } else {
      sel.forEach((p) => markKey(host, p, 'is-selected', true));
      if (feedback && feedback.kind === 'wrong' && sortedSel().length >= 3) {
        const targetSet = new Set(task().target);
        sel.forEach((p) => { if (!targetSet.has(p)) markKey(host, p, 'is-bad', true); });
      }
    }
  }

  function refreshUI() {
    const slots = root.querySelector('[data-slots]');
    if (slots) { slots.innerHTML = slotsHTML(); slots.classList.toggle('is-done', answered()); }
    root.querySelectorAll('[data-act="clear-tri"]').forEach((b) => { b.disabled = answered(); });
    const listen = root.querySelector('[data-act="listen-tri"]');
    if (listen) listen.disabled = !sortedSel().length;
    const fb = root.querySelector('[data-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    bindTaskArea();
    paintKeys();
  }

  function completeCurrent() {
    state.answeredThis = true;
    feedback = { kind: 'correct', text: `根音是 ${midiToName(task().root)}（${midiToSolfege(task().root)}，MIDI ${task().root}）。${task().chord} 和弦由 ${task().target.map((p) => midiToName(p)).join('、')} 组成。` };
    state.feedback = feedback;
    state.selected = task().target.slice().sort((a, b) => a - b);
    ctx.touch();
    const isLast = state.taskIndex >= tasks.length - 1;
    if (isLast) {
      state.solved = true;
      state.solvedAt = Date.now();
      ctx.touch();
      if (step.saveWork) {
        const all = tasks.map((t, i) => chordBlock(t.target.slice().sort((a, b) => a - b), i * 2, 2, { vel: 0.62 }));
        ctx.saveWork(step, {
          events: all.flat(), bpm: 80, timeSig: [4, 4], key: cfg.key || 'C',
          chords: tasks.map((t) => ({ name: t.chord, notes: t.target.slice() })),
          ...(step.saveWork.extra || {}),
        });
      }
      refreshUI();
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '三和弦搭好了',
        message: step.saveWork ? `已保存到作品夹《${step.saveWork.title}》。` : (cfg.solvedMessage || '每个和弦的根音都找到了。'),
      });
      ctx.refreshTeacher();
    } else {
      refreshUI();
      ctx.refreshTeacher();
    }
  }

  function checkSelection() {
    if (answered()) return;
    const sel = sortedSel();
    const target = task().target.slice().sort((a, b) => a - b);
    if (sel.length < target.length) {
      feedback = null; state.feedback = null;
      return;
    }
    if (sel.length === target.length && sel.every((p, i) => p === target[i])) {
      completeCurrent();
      return;
    }
    const sig = sel.join(',');
    if (lastWrongSig === sig) return;
    lastWrongSig = sig;
    state.attempts = (state.attempts || 0) + 1;
    const samePc = sel.every((p) => target.some((t) => pcOf(t) === pcOf(p)));
    let text;
    if (sel.length > target.length) {
      text = `三和弦只有三个音，你现在选了 ${sel.length} 个。点一下多余的那个音（${sel.map(midiToName).join('、')}）取消它。`;
    } else if (samePc) {
      text = `和弦音的音名对了，但音区排得不一样。题目要的是原位：从根音 ${midiToName(task().root)} 开始，依次往上隔一个白键取一个。`;
    } else {
      const rootPc = pcOf(task().root);
      const extra = sel.filter((p) => !target.includes(p));
      text = `现在的三个音是 ${sel.map(midiToName).join('、')}。目标是 ${esc(task().chord)} 和弦：从根音 ${midiToName(task().root)}（${midiToSolfege(task().root)}）开始，隔一个白键取一个。${extra.length ? `先换掉 ${extra.map(midiToName).join('、')}。` : ''}`;
    }
    feedback = { kind: 'wrong', text };
    state.feedback = feedback;
    ctx.logError('音高', `搭 ${task().chord} 和弦时选了 ${sel.map(midiToName).join('、')}，目标是 ${target.map(midiToName).join('、')}`);
    ctx.touch();
    refreshUI();
    ctx.refreshTeacher();
  }

  function onKey(pitch) {
    if (answered()) return;
    const idx = state.selected.indexOf(pitch);
    if (idx >= 0) state.selected.splice(idx, 1);
    else state.selected.push(pitch);
    state.selected = state.selected.slice(0, 5);
    lastWrongSig = null;
    feedback = null; state.feedback = null;
    ctx.touch();
    refreshUI();
    checkSelection();
  }

  function bindTaskArea() {
    const next = root.querySelector('[data-act="next-task"]');
    if (next) next.addEventListener('click', () => {
      if (state.taskIndex >= tasks.length - 1) return;
      state.taskIndex += 1;
      state.answeredThis = false;
      state.selected = [];
      feedback = null; state.feedback = null;
      ctx.touch();
      renderAll();
    });
    const clear = root.querySelector('[data-act="clear-tri"]');
    if (clear && !clear._sgaBound) {
      clear._sgaBound = true;
      clear.addEventListener('click', () => {
        if (answered()) return;
        state.selected = [];
        lastWrongSig = null;
        feedback = null; state.feedback = null;
        ctx.touch();
        refreshUI();
      });
    }
    const listen = root.querySelector('[data-act="listen-tri"]');
    if (listen && !listen._sgaBound) {
      listen._sgaBound = true;
      listen.addEventListener('click', () => {
        if (!sortedSel().length) return;
        ctx.engine.playChord(sortedSel(), { dur: 1.5, instrument: 'keys', reverb: 0.14 })
          .catch((err) => ctx.handleAudioError(err));
      });
    }
  }

  function renderAll() {
    kbReady = false;
    root.innerHTML = fullHTML();
    const host = root.querySelector('[data-keyboard-host]');
    mountKeyboard(ctx, host, {
      lo: range[0], hi: range[1], labels, showKeymap: false, soundDur: 0.55,
      onPress: (pitch) => onKey(pitch),
    });
    kbReady = true;
    bindTaskArea();
    paintKeys();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '三和弦搭好了',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》。` : (cfg.solvedMessage || '每个和弦的根音都找到了。'),
      });
    }
  }

  renderAll();

  return {
    destroy() {},
    replay() {
      if (sortedSel().length) ctx.engine.playChord(sortedSel(), { dur: 1.4, instrument: 'keys', reverb: 0.14 }).catch((err) => ctx.handleAudioError(err));
    },
    revealAnswer() {
      if (answered() || state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      state.selected = task().target.slice().sort((a, b) => a - b);
      lastWrongSig = null;
      completeCurrent();
    },
    getTip() {
      if (state.solved) return { title: '三和弦搭好了', text: cfg.explain || 'C、F、G 是大三和弦，Am 是小三和弦；它们的根音分别是 C、F、G、A。' };
      if (feedback && feedback.kind === 'wrong') return { title: '调整一个音', text: feedback.text };
      return { title: '隔一个白键取一个', text: cfg.tip || '找到根音（和弦名字的那个字母），按住它，再往右隔一个白键点一下，再隔一个白键点一下。例如 C 和弦是 C–E–G。' };
    },
    getDiagnostics() {
      return `搭和弦：${task().chord}\n已选：${sortedSel().map(midiToName).join('、') || '无'}\n错误次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { task: `搭 ${task().chord} 和弦`, selectedNotes: sortedSel().map((p) => ({ midi: p, name: midiToName(p) })), taskIndex: state.taskIndex + 1, totalTasks: tasks.length, attempts: state.attempts || 0 };
    },
    getVariants() {
      const t = task();
      const rootP = t.target[0];
      return [
        { label: '方案 A · 原位', desc: '根音在最低处，最稳。', events: chordBlock(t.target.slice(), 0, 2), bpm: 80 },
        { label: '方案 B · 第一转位', desc: '把根音移高八度，最低音换成了三音。', events: chordBlock([t.target[1], t.target[2], t.target[0] + 12], 0, 2), bpm: 80 },
      ];
    },
  };
}

/* ============================================================
 * 低音与转位（inversion）
 * ============================================================ */
export function mountInversion(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('inversion');
  const state = slot.data;
  const chordName = cfg.chordName || 'C';
  const rootPc = cfg.rootPc != null ? cfg.rootPc : parseChordSymbol(chordName).rootPc;
  const rootMidi = cfg.rootMidi != null ? cfg.rootMidi : 60 + rootPc;
  const third = cfg.third != null ? cfg.third : rootMidi + 4;
  const fifth = cfg.fifth != null ? cfg.fifth : rootMidi + 7;
  const tasks = cfg.tasks || [];
  const voicings = {
    root: { name: '原位', label: '根音在最低', pitches: [rootMidi, third, fifth] },
    first: { name: '第一转位', label: '三音在最低', pitches: [third, fifth, rootMidi + 12] },
    second: { name: '第二转位', label: '五音在最低', pitches: [fifth, rootMidi + 12, third + 12] },
  };
  if (state.taskIndex == null) state.taskIndex = ctx.isSolved() ? tasks.length - 1 : 0;
  if (state.voicing == null) state.voicing = ctx.isSolved() ? (tasks.find((t) => t.type === 'voicing') ? tasks.find((t) => t.type === 'voicing').value : 'root') : (cfg.initialVoicing || 'root');
  if (state.answeredThis == null) state.answeredThis = !!ctx.isSolved();
  if (state.attempts == null) state.attempts = 0;
  if (ctx.isSolved()) state.solved = true;
  let feedback = state.feedback || null;
  let runId = 0;

  function task() { return tasks[Math.min(state.taskIndex, tasks.length - 1)] || {}; }
  function answered() { return !!state.answeredThis || state.solved; }
  function cur() { return voicings[state.voicing] || voicings.root; }
  function curPitches() { return cur().pitches; }

  function feedbackHTML() {
    if (state.solved) return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '转位弄明白了')}</b></div><p>${cfg.explain || '转位只改变最低音和音的排列，根音（和弦的名字）并没有变。'}</p></div>`;
    if (!feedback) return '';
    if (feedback.kind === 'correct') {
      const isLast = state.taskIndex >= tasks.length - 1;
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('check')}<b>完成了这一小问</b></div><p>${esc(feedback.text || '')}</p>${!isLast ? `<button type="button" class="btn btn-soft btn-sm" data-act="next-task">继续下一小问 ${icon('arrowRight')}</button>` : ''}</div>`;
    }
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>再听低音</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  function taskAreaHTML() {
    const t = task();
    if (answered()) return '';
    if (t.type === 'choice') {
      const opts = t.options || [];
      return `<div class="question-block"><h3 class="q-title">${t.prompt || ''}</h3><div class="option-list ${opts.length <= 3 ? 'is-three' : ''}">${opts.map((opt, i) => `<button type="button" class="option-btn" data-opt="${i}"><span class="opt-mark">${opts.length <= 2 ? esc(opt) : String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span></button>`).join('')}</div></div>`;
    }
    return `<p class="micro-note task-hint">${icon('info')} ${esc(t.hint || '点下面三个排列按钮切换，听一听最低音是谁。')}</p>`;
  }

  function fullHTML() {
    const p = curPitches();
    const bass = p[0];
    return `<div class="engine inversion-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '低音与转位')} · ${esc(chordName)} 和弦</span>
        <div class="task-text">${task().prompt || cfg.task || '把同一个和弦换一种排列，听听谁变成了最低音。'}</div>
      </div>
      <div class="inversion-board">
        <div class="inv-chord-name">${esc(chordName)} <span>根音：${esc(midiToName(rootMidi))}（${esc(midiToSolfege(rootMidi))}）</span></div>
        <div class="inv-voicing-btns">
          ${Object.entries(voicings).map(([key, v]) => `<button type="button" class="voicing-btn ${state.voicing === key ? 'is-on' : ''}" data-voicing="${key}"><b>${v.name}</b><span>${esc(v.label)}</span><small>${v.pitches.map(midiToName).join(' – ')}</small></button>`).join('')}
        </div>
        <div class="inv-notes" data-inv-notes>
          ${p.map((x, i) => `<div class="inv-note ${i === 0 ? 'is-bass' : ''} ${x === rootMidi || x === rootMidi + 12 ? 'is-root' : ''}"><small>${i === 0 ? '最低音' : `第 ${i + 1} 个音`}</small><b>${esc(midiToName(x))}</b><span>${esc(midiToSolfege(x))}</span><em>${x === rootMidi || x === rootMidi + 12 ? '根音' : (pcOf(x) === pcOf(third) ? '三音' : '五音')}</em><i>${x}</i></div>`).join('')}
        </div>
        <div class="inv-bass-line"><span>最低音：<b>${esc(midiToName(bass))}</b>（${esc(midiToSolfege(bass))}）</span><span class="tag tag-soft">根音仍是 ${esc(midiToName(rootMidi))}</span><span class="tag tag-dark">${bass === rootMidi ? '最低音 = 根音' : '最低音 ≠ 根音'}</span></div>
        <div class="inv-controls">
          <button type="button" class="btn btn-soft btn-sm" data-act="play-inv">${icon('play')} 听这个排列</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="play-bass">${icon('play')} 只听低音</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="play-arp-inv">${icon('play')} 依次听</button>
        </div>
      </div>
      ${taskAreaHTML()}
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  async function playCurrent(mode = 'block') {
    const id = ++runId;
    const p = curPitches();
    const evs = mode === 'bass'
      ? [ev(p[0], 0, 1.2, 0.78, 'bass', { instrument: 'bass' })]
      : mode === 'arp'
        ? p.map((x, i) => ev(x, i * 0.5, 0.95, 0.66, 'chord', { instrument: 'keys' }))
        : chordBlock(p, 0, 1.7, { vel: 0.64 });
    clearKeyMarkers(root, 'is-active');
    try {
      await ctx.engine.play(evs, { bpm: 80, timbre: ctx.timbre, countIn: 0, tailSeconds: 0.35, reverb: mode === 'bass' ? 0.04 : 0.15 }, {
        onProgress: (beat) => {
          if (id !== runId) return;
          highlightByBeat(root, '.inv-note.is-active', [], null);
          const nodes = root.querySelectorAll('.inv-note');
          if (mode === 'bass') { nodes.forEach((n) => n.classList.remove('is-active')); if (nodes[0]) nodes[0].classList.add('is-active'); return; }
          if (mode === 'block') nodes.forEach((n) => { if (beat >= 0 && beat < 1.7) n.classList.add('is-active'); });
          else nodes.forEach((n, i) => n.classList.toggle('is-active', beat >= i * 0.5 - 0.01 && beat < i * 0.5 + 0.9));
        },
        onEnd: () => { if (id === runId) root.querySelectorAll('.inv-note.is-active').forEach((n) => n.classList.remove('is-active')); },
      });
    } catch (err) { if (id === runId) ctx.handleAudioError(err); }
  }

  function completeTask(text) {
    state.answeredThis = true;
    feedback = { kind: 'correct', text: text || task().explain || '' };
    state.feedback = feedback;
    ctx.touch();
    const isLast = state.taskIndex >= tasks.length - 1;
    if (isLast) {
      state.solved = true;
      state.solvedAt = Date.now();
      ctx.touch();
      if (step.saveWork) {
        ctx.saveWork(step, {
          events: chordBlock(curPitches(), 0, 2, { vel: 0.64 }), bpm: 80, timeSig: [4, 4], key: 'C',
          chords: [{ name: `${chordName} ${cur().name}`, notes: curPitches().slice() }],
          ...(step.saveWork.extra || {}),
        });
      }
      renderAll();
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '转位弄明白了',
        message: step.saveWork ? `已保存到作品夹《${step.saveWork.title}》。` : (cfg.solvedMessage || '转位改变的是最低音，不是根音。'),
      });
      ctx.refreshTeacher();
    } else {
      renderAll();
      ctx.refreshTeacher();
    }
  }

  function selectVoicing(val) {
    if (state.solved || answered()) return;
    if (!voicings[val]) return;
    state.voicing = val;
    state.feedback = null; feedback = null;
    ctx.touch();
    root.innerHTML = fullHTML();
    bindControls();
    bindTaskArea();
    playCurrent('block');
    const t = task();
    if (t.type === 'voicing' && !answered() && val === t.value) {
      completeTask(t.explain || '');
    } else if (t.type === 'voicing' && !answered()) {
      feedback = { kind: 'info', title: '再换一个排列', text: `现在是${cur().name}（${curPitches().map(midiToName).join(' – ')}），最低音是 ${midiToName(curPitches()[0])}。题目想听的是：${t.hint || '另一个排列'}。` };
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      ctx.refreshTeacher();
    }
  }

  function chooseOption(i) {
    if (answered() || state.solved) return;
    const t = task();
    if (i === t.answer) completeTask(t.explain || '');
    else {
      state.attempts = (state.attempts || 0) + 1;
      ctx.logError('音高', `转位小问选了「${t.options[i]}」，正确答案是「${t.options[t.answer]}」`);
      feedback = { kind: 'wrong', text: t.retryTip || `现在这个排列是${cur().name}：${curPitches().map(midiToName).join(' – ')}。最低音是 ${midiToName(curPitches()[0])}，根音仍然是 ${midiToName(rootMidi)}。` };
      state.feedback = feedback;
      ctx.touch();
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      ctx.refreshTeacher();
    }
  }

  function bindControls() {
    root.querySelectorAll('[data-voicing]').forEach((b) => b.addEventListener('click', () => selectVoicing(b.dataset.voicing)));
    const p = root.querySelector('[data-act="play-inv"]');
    if (p) p.addEventListener('click', () => playCurrent('block'));
    const b = root.querySelector('[data-act="play-bass"]');
    if (b) b.addEventListener('click', () => playCurrent('bass'));
    const a = root.querySelector('[data-act="play-arp-inv"]');
    if (a) a.addEventListener('click', () => playCurrent('arp'));
  }

  function bindTaskArea() {
    const next = root.querySelector('[data-act="next-task"]');
    if (next) next.addEventListener('click', () => {
      if (state.taskIndex >= tasks.length - 1) return;
      state.taskIndex += 1;
      state.answeredThis = false;
      feedback = null; state.feedback = null;
      ctx.touch();
      renderAll();
    });
    root.querySelectorAll('.option-btn').forEach((b) => b.addEventListener('click', () => chooseOption(Number(b.dataset.opt))));
  }

  function renderAll() {
    runId++;
    root.innerHTML = fullHTML();
    bindControls();
    bindTaskArea();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '转位弄明白了',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》。` : (cfg.solvedMessage || '转位改变的是最低音，不是根音。'),
      });
    }
  }

  renderAll();

  return {
    destroy() { runId++; },
    replay() { playCurrent('block'); },
    revealAnswer() {
      if (state.solved || answered()) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      const t = task();
      if (t.type === 'voicing') {
        state.voicing = t.value;
        completeTask(t.explain || '');
      } else completeTask(t.explain || '');
    },
    getTip() {
      if (state.solved) return { title: '转位弄明白了', text: cfg.explain || '最低音不等于根音。根音是和弦的名字，转位只是把下面的音挪到上面去。' };
      if (feedback && (feedback.kind === 'wrong' || feedback.kind === 'info')) return { title: feedback.title || '听低音', text: feedback.text };
      return { title: '听最低的那个音', text: cfg.tip || '先点“只听低音”，确认现在最低的是谁；再和“根音”比一比。转位不会换掉根音，只改变排列。' };
    },
    getDiagnostics() {
      return `转位题：${String(task().prompt || '').replace(/<[^>]+>/g, '')}\n当前排列：${cur().name}（${curPitches().map(midiToName).join(' – ')}），根音 ${midiToName(rootMidi)}\n小问：${state.taskIndex + 1}/${tasks.length}\n错误次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { task: String(task().prompt || '').replace(/<[^>]+>/g, ''), chordName, voicing: cur().name, notes: curPitches().map((p) => ({ midi: p, name: midiToName(p) })), root: midiToName(rootMidi), taskIndex: state.taskIndex + 1, totalTasks: tasks.length, attempts: state.attempts || 0 };
    },
    getVariants() {
      return Object.entries(voicings).map(([key, v]) => ({ label: `${v.name} · ${v.pitches.map(midiToName).join(' ')}`, desc: v.label, events: chordBlock(v.pitches, 0, 2), bpm: 80 }));
    },
  };
}

/* ============================================================
 * 功能与和弦进行（progression）
 * ============================================================ */
const FALLBACK_MELODY = [60, 62, 64, 67, 67, 64, 62, 60];

export function mountProgression(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('progression');
  const state = slot.data;
  const isApply = !!cfg.apply || cfg.mode === 'apply';
  const tasks = isApply ? [{ type: 'apply' }] : (cfg.tasks || []);
  const chordBeats = Number(cfg.chordBeats) || 2;
  const melody = sortEvents(cfg.melody && cfg.melody.length ? cfg.melody : FALLBACK_MELODY.map((p, i) => ev(p, i, 1, 0.82, 'melody')));
  const progA = { id: 'A', ...(cfg.progA || { chords: ['C', 'F', 'G', 'C'] }), name: cfg.progA?.name || 'C–F–G–C', label: cfg.progA?.label || 'A 进行' };
  const progB = { id: 'B', ...(cfg.progB || { chords: ['C', 'G', 'Am', 'F'] }), name: cfg.progB?.name || 'C–G–Am–F', label: cfg.progB?.label || 'B 进行' };
  const progs = { A: progA, B: progB };
  const totalBeats = Math.max(eventsEnd(melody), cfg.progLength ? cfg.progLength * chordBeats : 8);
  if (state.taskIndex == null) state.taskIndex = ctx.isSolved() ? tasks.length - 1 : 0;
  if (state.answeredThis == null) state.answeredThis = !!ctx.isSolved();
  if (state.attempts == null) state.attempts = 0;
  if (state.played == null) state.played = { A: false, B: false };
  if (state.withMelody == null) state.withMelody = true;
  if (state.chosen == null) state.chosen = null;
  if (ctx.isSolved()) state.solved = true;
  let feedback = state.feedback || null;
  let runId = 0;

  function task() { return tasks[Math.min(state.taskIndex, tasks.length - 1)] || {}; }
  function answered() { return !!state.answeredThis || state.solved; }
  function backingFor(prog) {
    return backingEvents({
      bars: prog.chords.length, chords: prog.chords, texture: cfg.texture || 'block', bassStyle: cfg.bassStyle || 'root',
      drumEnergy: -1, barBeats: chordBeats, chordVel: 0.5, bassVel: 0.62, chordInstrument: 'keys', bassOctave: 2,
      startBeat: 0,
    });
  }
  function eventsFor(prog) { return sortEvents([...(state.withMelody ? melody : []), ...backingFor(prog)]); }

  function feedbackHTML() {
    if (state.solved) {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '和弦进行弄明白了')}</b></div><p>${cfg.explain || 'C–F–G–C 最后回到 C，停稳感更强；C–G–Am–F 停在 F，更开放，像还要接下一句。'}</p></div>`;
    }
    if (!feedback) return '';
    if (feedback.kind === 'correct') {
      const isLast = state.taskIndex >= tasks.length - 1;
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('check')}<b>答对了</b></div><p>${esc(feedback.text || '')}</p>${!isLast ? `<button type="button" class="btn btn-soft btn-sm" data-act="next-task">继续下一小问 ${icon('arrowRight')}</button>` : ''}</div>`;
    }
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>再听结尾的落点</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  function taskAreaHTML() {
    const t = task();
    if (isApply) {
      return `<div class="apply-progress-note">${icon('info')} 先分别听 A、B 两组，再选择你更想留给这首歌的一组。选择不会改动你的旋律原稿。</div>`;
    }
    if (answered()) return '';
    const opts = t.options || [];
    const needBoth = t.requireBoth && !(state.played.A && state.played.B);
    return `<div class="question-block">
      <h3 class="q-title">${t.prompt || ''}</h3>
      ${needBoth ? `<p class="q-lock">${icon('headphones')} 先把 A、B 两组和弦进行都完整听一次。</p>` : ''}
      <div class="option-list ${opts.length === 2 ? 'is-two' : ''}">
        ${opts.map((opt, i) => `<button type="button" class="option-btn" data-opt="${i}" ${needBoth ? 'disabled' : ''}><span class="opt-mark">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span></button>`).join('')}
      </div>
    </div>`;
  }

  function progCardHTML(prog, key) {
    const playing = state.playing === key;
    return `<div class="prog-card ${state.chosen === key ? 'is-chosen' : ''} ${playing ? 'is-playing' : ''}">
      <div class="prog-head"><div><span class="prog-label">${esc(prog.label || key)}</span><b>${esc(prog.name)}</b></div><button type="button" class="btn btn-soft btn-sm" data-play-prog="${key}" ${state.solved ? 'disabled' : ''}>${icon('play')} 播放</button></div>
      <div class="prog-chords" data-prog-chords="${key}">${prog.chords.map((c, i) => `<span class="prog-chord ${state.played[key] ? '' : ''}" data-chord-index="${i}">${esc(c)}</span>`).join('')}</div>
      <div class="prog-foot"><span class="micro-note">${esc(prog.desc || '')}</span>${isApply ? `<button type="button" class="btn ${state.chosen === key ? 'btn-primary' : 'btn-ghost'} btn-sm" data-choose-prog="${key}" ${state.solved ? 'disabled' : ''}>${state.chosen === key ? '已选这组' : '用这组伴奏'}</button>` : ''}</div>
    </div>`;
  }

  function fullHTML() {
    return `<div class="engine progression-engine ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '功能与进行')} · ${cfg.chordBeats || 2} 拍一个和弦</span>
        <div class="task-text">${isApply ? (cfg.task || '为这段旋律选择一组和弦进行作为伴奏，并保存下来。') : (task().prompt || cfg.task || '同一段旋律，换一组伴奏，听听结尾的心情有什么不同。')}</div>
      </div>
      <div class="melody-strip">${buildJianpuHTML(melody, { interactive: false })}</div>
      <div class="prog-options">
        <button type="button" class="toggle-pill ${state.withMelody ? 'is-on' : ''}" data-act="toggle-melody">${icon('music')} ${state.withMelody ? '旋律 + 伴奏' : '只播伴奏'}</button>
        <span class="micro-note">同一段旋律，和弦进行每和弦 ${cfg.chordBeats || 2} 拍。</span>
      </div>
      <div class="prog-cards">
        ${progCardHTML(progA, 'A')}
        ${progCardHTML(progB, 'B')}
      </div>
      ${!isApply ? taskAreaHTML() : ''}
      <div data-feedback>${feedbackHTML()}</div>
      ${isApply && !state.solved ? `<div class="apply-save-row"><button type="button" class="btn btn-primary" data-act="apply-save" ${state.solved ? 'disabled' : ''}>${icon('save')} 保存我的选择</button><span class="micro-note">${state.chosen ? `将保存：旋律 + ${progs[state.chosen].name} 伴奏` : '先选一组伴奏。'}</span></div>` : ''}
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function clearHighlights() {
    root.querySelectorAll('.prog-chord.is-active').forEach((el) => el.classList.remove('is-active'));
    root.querySelectorAll('.prog-card.is-playing').forEach((el) => el.classList.remove('is-playing'));
  }

  function applyHighlightTo(key, beat) {
    const card = root.querySelector(`[data-play-prog="${key}"]`)?.closest('.prog-card');
    if (!card) return;
    card.classList.add('is-playing');
    const idx = Math.floor(beat / chordBeats + 1e-6);
    card.querySelectorAll('.prog-chord').forEach((el, i) => {
      el.classList.toggle('is-active', i === idx && beat >= 0 && beat < totalBeats + 0.05);
    });
  }

  async function playProg(key) {
    if (state.solved) return;
    const prog = progs[key];
    const id = ++runId;
    state.playing = key;
    state.played[key] = true;
    state.feedback = null; feedback = null;
    ctx.touch();
    refreshPlayUI();
    const evs = eventsFor(prog);
    try {
      await ctx.engine.play(evs, { bpm: cfg.bpm || ctx.plan.bpm || 84, timeSig: [4, 4], timbre: ctx.timbre, countIn: 0, tailSeconds: 0.5, reverb: 0.15 }, {
        onProgress: (beat) => { if (id === runId) { clearHighlights(); applyHighlightTo(key, beat); } },
        onEnd: () => { if (id === runId) { clearHighlights(); state.playing = null; ctx.touch(); refreshPlayUI(); } },
      });
    } catch (err) {
      if (id === runId) { state.playing = null; refreshPlayUI(); ctx.handleAudioError(err); }
    }
  }

  function refreshPlayUI() {
    clearHighlights();
    root.querySelectorAll('[data-play-prog]').forEach((btn) => {
      const key = btn.dataset.playProg;
      btn.innerHTML = `${icon('play')} 播放`;
      btn.closest('.prog-card')?.classList.toggle('is-chosen', state.chosen === key);
    });
    const toggle = root.querySelector('[data-act="toggle-melody"]');
    if (toggle) {
      toggle.classList.toggle('is-on', state.withMelody);
      toggle.innerHTML = `${icon('music')} ${state.withMelody ? '旋律 + 伴奏' : '只播伴奏'}`;
    }
    // 任务区整体可能因“已播两版”解锁而更新，这里保守地刷新题目按钮与反馈
    const fb = root.querySelector('[data-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    if (!isApply && !answered()) {
      const t = task();
      const needBoth = t.requireBoth && !(state.played.A && state.played.B);
      root.querySelectorAll('.option-btn').forEach((b) => { b.disabled = !!needBoth; });
      const lock = root.querySelector('.q-lock');
      if (lock && !needBoth) lock.remove();
      const wrap = root.querySelector('.question-block');
      if (wrap) {
        // 若解锁前被禁用，重新绑定
        bindTaskArea();
      }
    }
    // 更新底部选择按钮状态
    root.querySelectorAll('[data-choose-prog]').forEach((btn) => {
      const key = btn.dataset.chooseProg;
      btn.classList.toggle('btn-primary', state.chosen === key);
      btn.classList.toggle('btn-ghost', state.chosen !== key);
      btn.textContent = state.chosen === key ? '已选这组' : '用这组伴奏';
    });
    const note = root.querySelector('.apply-save-row .micro-note');
    if (note) note.textContent = state.chosen ? `将保存：旋律 + ${progs[state.chosen].name} 伴奏` : '先选一组伴奏。';
    bindPlayButtons();
  }

  function solveNow() {
    if (state.solved) return;
    state.solved = true;
    state.solvedAt = Date.now();
    const chosenKey = state.chosen || 'A';
    const prog = progs[chosenKey];
    ctx.touch();
    if (step.saveWork) {
      ctx.saveWork(step, {
        events: eventsFor(prog), bpm: cfg.bpm || ctx.plan.bpm || 84, timeSig: [4, 4], key: 'C',
        chords: prog.chords,
        melody: melody,
        backing: backingFor(prog),
        ...(step.saveWork.extra || {}),
      });
    }
    root.innerHTML = fullHTML();
    bindPlayButtons();
    bindTaskArea();
    if (isApply) {
      const saveRow = root.querySelector('.apply-save-row');
      if (saveRow) saveRow.remove();
    }
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '和弦进行弄明白了',
      message: step.saveWork ? `已保存到作品夹《${step.saveWork.title}》。` : (cfg.solvedMessage || '同一段旋律，可以和不同的和弦进行搭配。'),
    });
    ctx.refreshTeacher();
  }

  function chooseTaskOption(i) {
    if (answered() || state.solved) return;
    const t = task();
    if (t.requireBoth && !(state.played.A && state.played.B)) return;
    if (i === t.answer) {
      state.answeredThis = true;
      feedback = { kind: 'correct', text: t.explain || '' };
      state.feedback = feedback;
      ctx.touch();
      if (state.taskIndex >= tasks.length - 1) {
        solveNow();
      } else {
        // 重新渲染任务区
        renderAll(true);
        ctx.refreshTeacher();
      }
    } else {
      state.attempts = (state.attempts || 0) + 1;
      ctx.logError('音高', `和弦进行小问选了「${t.options[i]}」，正确答案是「${t.options[t.answer]}」`);
      feedback = { kind: 'wrong', text: t.retryTip || '回到播放按钮，把那组进行的最后一个和弦再听一次，注意它落在主和弦还是别的和弦上。' };
      state.feedback = feedback;
      ctx.touch();
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      ctx.refreshTeacher();
    }
  }

  function chooseProg(key) {
    if (state.solved) return;
    state.chosen = key;
    state.feedback = null; feedback = null;
    ctx.touch();
    refreshPlayUI();
    ctx.refreshTeacher();
  }

  function applySave() {
    if (state.solved) return;
    if (!state.chosen) {
      feedback = { kind: 'info', text: '先点一组伴奏下面的“用这组伴奏”，听完再保存。' };
      state.feedback = feedback;
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      ctx.refreshTeacher();
      return;
    }
    solveNow();
  }

  function bindPlayButtons() {
    root.querySelectorAll('[data-play-prog]').forEach((btn) => {
      if (btn._sgaPB) return;
      btn._sgaPB = true;
      btn.addEventListener('click', () => playProg(btn.dataset.playProg));
    });
    root.querySelectorAll('[data-choose-prog]').forEach((btn) => {
      if (btn._sgaCB) return;
      btn._sgaCB = true;
      btn.addEventListener('click', () => chooseProg(btn.dataset.chooseProg));
    });
    const toggle = root.querySelector('[data-act="toggle-melody"]');
    if (toggle && !toggle._sgaTB) {
      toggle._sgaTB = true;
      toggle.addEventListener('click', () => {
        if (state.solved) return;
        state.withMelody = !state.withMelody;
        ctx.touch();
        refreshPlayUI();
      });
    }
  }

  function bindTaskArea() {
    const next = root.querySelector('[data-act="next-task"]');
    if (next) next.addEventListener('click', () => {
      if (state.taskIndex >= tasks.length - 1) return;
      state.taskIndex += 1;
      state.answeredThis = false;
      feedback = null; state.feedback = null;
      ctx.touch();
      renderAll();
    });
    root.querySelectorAll('.option-btn').forEach((b) => {
      if (b._sgaOB) return;
      b._sgaOB = true;
      b.addEventListener('click', () => chooseTaskOption(Number(b.dataset.opt)));
    });
    const save = root.querySelector('[data-act="apply-save"]');
    if (save) save.addEventListener('click', applySave);
  }

  function renderAll(keepSolved = false) {
    runId++;
    try { ctx.engine.stop(); } catch (_) { /* 忽略 */ }
    root.innerHTML = fullHTML();
    bindPlayButtons();
    bindTaskArea();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '和弦进行弄明白了',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》。` : (cfg.solvedMessage || '同一段旋律，可以和不同的和弦进行搭配。'),
      });
    }
  }

  renderAll();

  return {
    destroy() { runId++; },
    replay() { playProg('A'); },
    revealAnswer() {
      if (state.solved || answered()) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      if (isApply) {
        state.played.A = true; state.played.B = true;
        state.chosen = 'A';
        solveNow();
        return;
      }
      const t = task();
      if (t.requireBoth) { state.played.A = true; state.played.B = true; }
      state.answeredThis = true;
      feedback = { kind: 'correct', text: t.explain || '' };
      state.feedback = feedback;
      ctx.touch();
      if (state.taskIndex >= tasks.length - 1) solveNow(); else { renderAll(); ctx.refreshTeacher(); }
    },
    getTip() {
      if (state.solved) return { title: '和弦进行弄明白了', text: cfg.explain || '回到 I 级（C）时，停稳感更强；停在别的和弦上，音乐还会想继续往前走。' };
      if (isApply) return { title: '同一旋律，两件外衣', text: cfg.tip || '分别点 A、B 的播放键，完整听到最后一个和弦；再选一组你更喜欢的，原来的旋律不会被改动。' };
      if (feedback && (feedback.kind === 'wrong' || feedback.kind === 'info')) return { title: '听最后的落点', text: feedback.text };
      return { title: '先听完整，再看结尾', text: cfg.tip || '先播放 A 和 B，把注意力放到最后两个和弦：它落在了主和弦 C，还是停在别的和弦上？' };
    },
    getDiagnostics() {
      return `和弦进行题：${isApply ? '选择伴奏' : String(task().prompt || '').replace(/<[^>]+>/g, '')}\n已听：${Object.entries(state.played).filter(([, v]) => v).map(([k]) => k).join('、') || '无'}\n当前选择：${state.chosen || '无'}\n小问：${state.taskIndex + 1}/${tasks.length}\n错误次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { task: isApply ? '为旋律选择和弦进行伴奏' : String(task().prompt || '').replace(/<[^>]+>/g, ''), progressions: { A: progA.chords, B: progB.chords }, played: state.played, chosen: state.chosen, taskIndex: state.taskIndex + 1, totalTasks: tasks.length, attempts: state.attempts || 0 };
    },
    getVariants() {
      return [
        { label: `方案 A · ${progA.name}`, desc: '回到 C，停稳、收束。', events: eventsFor(progA), bpm: cfg.bpm || 84 },
        { label: `方案 B · ${progB.name}`, desc: '停在 F，开放、想继续。', events: eventsFor(progB), bpm: cfg.bpm || 84 },
      ];
    },
  };
}
