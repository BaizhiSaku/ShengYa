// 声芽 · 看动作演示引擎（播放时多种记谱视图与琴键同步高亮；一次只显示当前视图）

import { esc, icon } from '../util.js';
import {
  sortEvents, eventsEnd, midiToName, midiToSolfege, DRUM_ROW_ORDER, DRUM_ROWS,
  patternFromDrumEvents, rangeOf, midiToJianpuText,
} from '../music.js';
import {
  buildKeyboardHTML, buildJianpuHTML, buildStaffHTML, buildRollHTML, buildViewTabsHTML,
  highlightByBeat, setRollPlayhead, setKeyActiveByEvents, clearKeyMarkers, clearNotationHighlight,
} from '../notation.js';
import { finishSolve, makeTransport, transportBlockHTML, resetTransports, bindFooter, bindClick } from './core.js';

const VIEW_NAMES = { keyboard: '琴键', jianpu: '简谱', staff: '五线谱', roll: '钢琴卷帘' };

function clearHighlights(root) {
  clearKeyMarkers(root, 'is-active');
  root.querySelectorAll('.jp-note.is-active, .staff-note.is-active, .roll-note.is-active').forEach((el) => el.classList.remove('is-active'));
  setRollPlayhead(root, null);
  root.querySelectorAll('.drum-demo .dd-cell.is-playhead').forEach((el) => el.classList.remove('is-playhead'));
}

function drumDemoHTML(events, bars = null, title = '') {
  const endBeat = eventsEnd(events);
  const barCount = bars || Math.max(1, Math.ceil(endBeat / 4 - 0.001));
  const pattern = patternFromDrumEvents(events, barCount);
  const rows = DRUM_ROW_ORDER.filter((r) => pattern[r].some(Boolean));
  if (!rows.length) return `<div class="notation-empty">${icon('drum')}<span>这段鼓点还没有音符。</span></div>`;
  const total = barCount * 16;
  const beatsHead = [];
  for (let bar = 0; bar < barCount; bar++) {
    for (let s = 0; s < 16; s++) {
      const beatNum = bar * 4 + Math.floor(s / 4) + 1;
      beatsHead.push(`<span class="dd-beat ${s % 16 === 0 ? 'is-bar' : ''} ${s % 4 === 0 ? 'is-beat' : ''}">${s % 4 === 0 ? beatNum : s % 4 === 2 ? '&' : '·'}</span>`);
    }
  }
  return `<div class="drum-demo" data-drum-demo data-bars="${barCount}">
    ${title ? `<div class="drum-demo-title">${esc(title)}</div>` : ''}
    <div class="dd-scroll">
      <div class="dd-grid" style="--steps:${total}">
        <div class="dd-row dd-head-row"><span class="dd-label">拍点</span><div class="dd-cells">${beatsHead.join('')}</div></div>
        ${rows.map((r) => `<div class="dd-row"><span class="dd-label"><b>${DRUM_ROWS[r].label}</b><small>${DRUM_ROWS[r].en}</small></span><div class="dd-cells">${Array.from({ length: total }, (_, i) => `<span class="dd-cell ${pattern[r][i] ? 'is-on' : ''} ${i % 16 === 0 ? 'is-bar' : ''} ${i % 4 === 0 ? 'is-beat' : ''}" data-step="${i}">${pattern[r][i] ? DRUM_ROWS[r].glyph : ''}</span>`).join('')}</div></div>`).join('')}
      </div>
    </div>
  </div>`;
}

export function mountDemo(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('demo');
  if (!Array.isArray(slot.data.wrong)) slot.data.wrong = [];
  const state = slot.data;
  const isDrum = cfg.kind === 'drums';
  const events = sortEvents(cfg.events || []);
  const backing = sortEvents(cfg.backingEvents || []);
  const allEvents = sortEvents([...events, ...backing]);
  const displayEvents = sortEvents(cfg.notationEvents || events.filter((e) => e.track !== 'drum'));
  const views = isDrum ? [] : (Array.isArray(cfg.views) && cfg.views.length ? cfg.views : ['keyboard']);
  if (!state.activeView || !views.includes(state.activeView)) state.activeView = views[0] || null;
  let transport = null;
  let lastBeat = null;

  function answered() { return state.solved; }

  function viewInnerHTML() {
    if (isDrum) return drumDemoHTML(events, cfg.bars, cfg.caption || '');
    if (state.activeView === 'keyboard') {
      const r = rangeOf(displayEvents.length ? displayEvents : events);
      const lo = cfg.keyboardRange ? cfg.keyboardRange[0] : Math.max(36, Math.min(48, r.lo - 2));
      const hi = cfg.keyboardRange ? cfg.keyboardRange[1] : Math.max(72, r.hi + 2);
      return buildKeyboardHTML({
        lo, hi, labels: cfg.labels !== false,
        frames: cfg.frames || [],
        caption: cfg.caption ? `<span>${esc(cfg.caption)}</span>` : '',
        mini: (hi - lo) > 19,
      });
    }
    if (state.activeView === 'jianpu') return buildJianpuHTML(displayEvents, { interactive: false, emptyText: '这里会出现简谱。' });
    if (state.activeView === 'staff') return buildStaffHTML(displayEvents, { beatWidth: cfg.beatWidth || 86, timeSig: cfg.timeSig || [4, 4], showNumbers: true, emptyText: '这里会出现五线谱。' });
    if (state.activeView === 'roll') return buildRollHTML(displayEvents, { beatWidth: cfg.rollBeatWidth || 58, rowH: 20, timeSig: cfg.timeSig || [4, 4], emptyText: '这里会出现钢琴卷帘。' });
    return '';
  }

  function questionHTML() {
    const options = cfg.options || [];
    if (!options.length) return '';
    return `<div class="question-block">
      <h3 class="q-title">${esc(cfg.question || '看演示时，你发现了什么？')}</h3>
      ${cfg.requirePlay !== false && !state.played ? `<p class="q-lock">${icon('headphones')} 先播放上面的演示，再作答。</p>` : ''}
      <div class="option-list" data-options>
        ${options.map((opt, i) => {
          let cls = '';
          if (state.solved && i === cfg.answer) cls = 'is-correct';
          else if (state.wrong.includes(i)) cls = 'is-wrong';
          return `<button type="button" class="option-btn ${cls}" data-opt="${i}" ${state.solved || (cfg.requirePlay !== false && !state.played) ? 'disabled' : ''}><span class="opt-mark">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span>${state.solved && i === cfg.answer ? `<span class="opt-check">${icon('check')}</span>` : ''}</button>`;
        }).join('')}
      </div>
      ${state.solved ? `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>看明白了</b></div><p>${cfg.explain || ''}</p></div>` : ''}
      ${!state.solved && state.wrong.length ? `<div class="feedback-card is-wrong"><div class="fb-head">${icon('bulb')}<b>再看一眼演示</b></div><p>${esc(cfg.retryTip || '注意高亮的音高和它的位置，再播放一次对照问题。')}</p></div>` : ''}
    </div>`;
  }

  function fullHTML() {
    return `<div class="engine demo-engine ${isDrum ? 'is-drum' : ''}">
      <div class="demo-top">
        ${views.length > 1 ? buildViewTabsHTML(views, state.activeView, { label: '演示视图' }) : ''}
        <span class="view-note">${isDrum ? '鼓机方格' : `当前只看：${VIEW_NAMES[state.activeView] || ''}`}</span>
      </div>
      <div class="demo-view" data-demo-view>${viewInnerHTML()}</div>
      ${transportBlockHTML({ metronome: cfg.metronome === true, playText: '播放演示' })}
      <div class="demo-note">${esc(cfg.tip || '播放时，同一时刻的音会在当前视图里一起亮起。一次只开一个视图，是为了不让你同时读四套符号。')}</div>
      ${questionHTML()}
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function applyHighlight(beat) {
    lastBeat = beat;
    const host = root.querySelector('[data-demo-view]');
    if (!host) return;
    if (beat == null || beat < 0) { clearHighlights(root); return; }
    if (isDrum) {
      const bars = Number(host.querySelector('[data-drum-demo]')?.dataset.bars) || Math.max(1, Math.ceil(eventsEnd(events) / 4 - 0.001));
      const stepPos = Math.floor(beat * 4 + 1e-6);
      const col = stepPos % (bars * 16);
      host.querySelectorAll('.dd-cell').forEach((cell) => {
        cell.classList.toggle('is-playhead', Number(cell.dataset.step) === col);
      });
      // 只保留一个单元格上的播放头，避免多小节重复高亮
      return;
    }
    if (state.activeView === 'keyboard') {
      setKeyActiveByEvents(host, displayEvents, beat);
      if (backing.length) {
        // 伴奏不强行画在琴键上，避免覆盖旋律的视觉线索
      }
    } else if (state.activeView === 'jianpu') {
      highlightByBeat(host, '.jp-note', displayEvents, beat);
    } else if (state.activeView === 'staff') {
      highlightByBeat(host, '.staff-note', displayEvents, beat);
      highlightByBeat(host, '.staff-num-g', displayEvents, beat);
    } else if (state.activeView === 'roll') {
      highlightByBeat(host, '.roll-note', displayEvents, beat);
      setRollPlayhead(host, beat);
    }
  }

  function updatePlayedUI() {
    // 第一次播放后解锁问题选项
    root.querySelectorAll('.option-btn').forEach((btn) => {
      if (!state.solved && state.played) btn.disabled = false;
    });
    const lock = root.querySelector('.q-lock');
    if (lock && state.played) lock.remove();
  }

  function mountTransport() {
    transport = makeTransport(ctx, root, {
      events: allEvents,
      bpm: cfg.bpm || ctx.plan.bpm || 90,
      timeSig: cfg.timeSig || ctx.plan.timeSig || [4, 4],
      countIn: cfg.countIn === true,
      loop: false,
      loopBeats: Math.max(eventsEnd(events), 1),
      endBeat: cfg.endBeat,
      tailSeconds: cfg.tailSeconds == null ? 0.5 : cfg.tailSeconds,
      onProgress: (beat, info) => {
        if (info && info.counting) { clearHighlights(root); return; }
        if (!state.played) {
          state.played = true;
          slot.data.played = true;
          ctx.touch();
          updatePlayedUI();
        }
        applyHighlight(beat);
      },
      onEnd: () => { applyHighlight(null); },
      onStop: () => { applyHighlight(null); },
      onPlay: () => {
        if (!state.played) { state.played = true; ctx.touch(); updatePlayedUI(); }
      },
      onStep: (ev) => {
        // 逐音模式：只让当前音亮起
        clearHighlights(root);
        if (isDrum) {
          const host = root.querySelector('[data-demo-view]');
          const stepIndex = Math.round(ev.start * 4);
          const cell = host && host.querySelector(`.dd-cell[data-step="${stepIndex}"]`);
          if (cell) cell.classList.add('is-playhead');
        } else {
          const host = root.querySelector('[data-demo-view]');
          if (host) {
            const idx = displayEvents.findIndex((e) => e.start === ev.start && e.pitch === ev.pitch);
            if (idx >= 0) {
              if (state.activeView === 'keyboard') setKeyActiveByEvents(host, [{ ...ev, start: 0, dur: 100 }], 0);
              const el = host.querySelector(`[data-idx="${idx}"]`);
              if (el) el.classList.add('is-active');
            }
          }
        }
      },
    });
  }

  function bindQuestion() {
    root.querySelectorAll('.option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        const i = Number(btn.dataset.opt);
        if (i === cfg.answer) {
          state.solved = true;
          state.selected = i;
          slot.data.solvedAt = Date.now();
          ctx.touch();
          // 重新渲染问题区域，但不重建播放器
          const q = root.querySelector('.question-block');
          if (q) {
            const wrap = document.createElement('div');
            wrap.innerHTML = questionHTML();
            q.replaceWith(wrap.firstElementChild);
            bindQuestion();
          }
          finishSolve(ctx, { usedHint: ctx.hintUsed, usedAnswer: false }, {
            title: '看明白了', message: cfg.solvedMessage || '演示看完了，下一步自己动手。',
          });
          ctx.refreshTeacher();
        } else {
          state.wrong.push(i);
          state.attempts = (state.attempts || 0) + 1;
          ctx.touch();
          ctx.logError(cfg.errorType || '音高', `演示题选了「${cfg.options?.[i]}」，正确答案是「${cfg.options?.[cfg.answer]}」`);
          const q = root.querySelector('.question-block');
          if (q) {
            const wrap = document.createElement('div');
            wrap.innerHTML = questionHTML();
            q.replaceWith(wrap.firstElementChild);
            bindQuestion();
          }
          ctx.refreshTeacher();
        }
      });
    });
  }

  function bindViewTabs() {
    root.querySelectorAll('.view-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.view === state.activeView) return;
        resetTransports(ctx);
        state.activeView = btn.dataset.view;
        ctx.touch();
        render();
      });
    });
  }

  function render() {
    resetTransports(ctx);
    root.innerHTML = fullHTML();
    mountTransport();
    bindViewTabs();
    bindQuestion();
    if (state.solved) {
      finishSolve(ctx, { usedHint: ctx.hintUsed }, { title: '看明白了', message: cfg.solvedMessage || '演示看完了，下一步自己动手。' });
    }
  }

  render();

  return {
    destroy() { /* transports 由 ctx 清理 */ },
    replay() { if (transport) transport.togglePlay(); },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      state.played = true;
      state.selected = cfg.answer;
      state.solved = true;
      state.wrong = [];
      ctx.touch();
      render();
      ctx.refreshTeacher();
    },
    getTip() {
      if (state.solved) return { title: '看明白了', text: cfg.explain || '演示里的动作和符号是对应的，下一步轮到你动手。' };
      return { title: '看一个，听一个', text: cfg.tip || '点击“播放演示”，留意亮起的顺序。可以切换视图，但一次只看一种记法，别让自己同时读四套符号。' };
    },
    getDiagnostics() {
      return `演示题：${cfg.question || ''}\n已播放：${state.played ? '是' : '否'}\n错误次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { question: cfg.question, played: !!state.played, attempts: state.attempts || 0, activeView: state.activeView };
    },
    getVariants() { return null; },
  };
}
