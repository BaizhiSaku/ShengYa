// 声芽 · 盲听对比引擎
// 先听两版（或多版）并说出差异，再给出解释。

import { esc, icon, uid } from '../util.js';
import { finishSolve, bindFooter } from './core.js';
import { eventsEnd, shiftEvents, sortEvents } from '../music.js';

const LABELS = ['A 版', 'B 版', 'C 版', 'D 版'];
const RANDOM_TIMBRES = ['pop', 'piano', 'band'];

export function mountCompare(ctx, step) {
  const cfg = step.config || {};
  const variants = cfg.variants || [];
  const cleanName = (name) => String(name || '').replace(/^[A-Za-z]\s*版\s*[：:]\s*/, '');
  const options = cfg.options || [];
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('compare');
  if (!slot.data.played) slot.data.played = [];
  let state = slot.data;
  let localPlaying = -1;
  let currentController = null;
  let runId = 0;

  function persist() {
    ctx.touch();
  }

  function variantsHTML() {
    return variants.map((v, i) => {
      const revealed = state.solved && v.name;
      return `<button type="button" class="compare-card ${state.playing === i ? 'is-playing' : ''} ${state.played.includes(i) ? 'is-heard' : ''}" data-variant="${i}" aria-label="播放${LABELS[i] || `第 ${i + 1} 版`}">
        <span class="compare-disc">${icon('play')}</span>
        <span class="compare-meta">
          <b>${LABELS[i] || `第 ${i + 1} 版`}</b>
          <small>${state.played.includes(i) ? '再听一次' : '点击试听'}</small>
        </span>
        <span class="eq-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        ${revealed ? `<span class="compare-name">${esc(cleanName(v.name))}</span>` : ''}
      </button>`;
    }).join('');
  }

  function optionsHTML() {
    return options.map((opt, i) => {
      let cls = '';
      if (state.solved && i === cfg.answer) cls = 'is-correct';
      else if (state.wrong && state.wrong.includes(i)) cls = 'is-wrong';
      if (state.selected === i && state.solved === false) cls += ' is-selected';
      return `<button type="button" class="option-btn ${cls}" data-opt="${i}" ${state.solved ? 'disabled' : ''}>
        <span class="opt-mark">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span>
        ${state.solved && i === cfg.answer ? `<span class="opt-check">${icon('check')}</span>` : ''}
      </button>`;
    }).join('');
  }

  function feedbackHTML() {
    if (state.solved) {
      return `<div class="feedback-card is-correct">
        <div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '听出来了')}</b></div>
        <p>${cfg.explain || ''}</p>
        ${variants.some((v) => v.name) ? `<div class="fb-tags">${variants.map((v, i) => v.name ? `<span class="tag tag-soft">${LABELS[i]}：${esc(cleanName(v.name))}</span>` : '').join('')}</div>` : ''}
      </div>`;
    }
    if (state.wrong && state.wrong.length) {
      return `<div class="feedback-card is-wrong">
        <div class="fb-head">${icon('headphones')}<b>再听一次，把范围缩小</b></div>
        <p>${esc(cfg.retryTip || '刚才的判断还差一点。再点一次版本按钮，只盯住一个线索：音高变了、节奏变了，还是只有音色变了？')}</p>
      </div>`;
    }
    return '';
  }

  function fullHTML() {
    const solved = !!state.solved;
    return `<div class="engine compare-engine">
      <div class="blind-banner"><span class="tag tag-dark">盲听</span><span>${esc(cfg.blindTip || '先不看谱，只靠耳朵。每版都是同样的音量。')}</span></div>
      <div class="compare-cards">${variantsHTML()}</div>
      <div class="compare-actions">
        ${variants.length > 1 ? `<button type="button" class="btn btn-ghost btn-sm" data-act="play-all">${icon('play')} 连续听一遍</button>` : ''}
        <button type="button" class="btn btn-ghost btn-sm" data-act="stop" ${state.playing == null ? 'hidden' : ''}>${icon('stop')} 停止</button>
        <span class="hint-inline">${state.played.length ? `已听 ${new Set(state.played).size} / ${variants.length} 版` : '还没听？先点一张卡片'}</span>
      </div>
      <div class="question-block">
        <h3 class="q-title">${esc(cfg.question || '你听到了什么不同？')}</h3>
        <div class="option-list" data-options>${optionsHTML()}</div>
      </div>
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function render() {
    root.innerHTML = fullHTML();
    bindEvents();
    if (state.solved) {
      finishSolve(ctx, { usedHint: ctx.hintUsed, usedAnswer: false }, {
        title: cfg.successTitle || '听出来了',
        message: '盲听对比完成。',
      });
    }
  }

  function setPlaying(idx) {
    state.playing = idx;
    persist();
    root.querySelectorAll('.compare-card').forEach((el) => {
      const i = Number(el.dataset.variant);
      el.classList.toggle('is-playing', i === idx);
      if (state.played.includes(i)) {
        el.classList.add('is-heard');
        const small = el.querySelector('small');
        if (small) small.textContent = '再听一次';
      }
    });
    const stopBtn = root.querySelector('[data-act="stop"]');
    if (stopBtn) stopBtn.hidden = idx == null;
  }

  async function playVariant(i) {
    if (state.playing === i) { stopPlayback(); return; }
    const v = variants[i];
    if (!v) return;
    if (!state.played.includes(i)) { state.played.push(i); persist(); }
    const opts = {
      bpm: v.bpm || cfg.bpm || ctx.plan.bpm || 90,
      timeSig: cfg.timeSig || ctx.plan.timeSig || [4, 4],
      timbre: cfg.randomTimbre ? pickRandomTimbre() : (v.timbre || ctx.timbre),
      ...(v.opts || {}),
      countIn: 0,
      tailSeconds: 0.55,
      reverb: (v.opts && v.opts.reverb != null) ? v.opts.reverb : 0.12,
    };
    const id = ++runId;
    setPlaying(i);
    try {
      const ctrl = await ctx.engine.play(v.events, opts, {
        onEnd: () => { if (id === runId) setPlaying(null); },
      });
      if (id !== runId) { if (ctrl) ctrl.stop(); return; }
      currentController = ctrl;
    } catch (err) {
      setPlaying(null);
      ctx.handleAudioError(err);
    }
    refreshFooterFooterHint();
  }

  function pickRandomTimbre() {
    const prev = state.lastTimbre;
    const pool = RANDOM_TIMBRES.filter((t) => t !== prev);
    const t = pool[Math.floor(Math.random() * pool.length)];
    state.lastTimbre = t;
    return t;
  }

  function stopPlayback() {
    runId++;
    currentController = null;
    ctx.engine.stop();
    setPlaying(null);
  }

  async function playAll() {
    const all = [];
    let cursor = 0;
    variants.forEach((v, i) => {
      const evs = sortEvents(v.events || []);
      const shifted = shiftEvents(evs, { beats: cursor });
      all.push(...shifted);
      cursor += Math.max(eventsEnd(evs), 1) + 1.2;
    });
    if (state.playing === 'all') { stopPlayback(); return; }
    const id = ++runId;
    setPlaying('all');
    try {
      const ctrl = await ctx.engine.play(all, {
        bpm: cfg.bpm || ctx.plan.bpm || 90,
        timeSig: cfg.timeSig || ctx.plan.timeSig || [4, 4],
        timbre: cfg.randomTimbre ? pickRandomTimbre() : ctx.timbre,
        countIn: 0,
        tailSeconds: 0.7,
      }, {
        onProgress: (beat) => {
          // 连续听时，不改变两版标签，只让对应的卡片播报“播放中”
          let acc = 0;
          let idx = 0;
          variants.forEach((v, i) => {
            const len = Math.max(eventsEnd(v.events || []), 1) + 1.2;
            if (beat >= acc && beat < acc + len) idx = i;
            acc += len;
          });
          root.querySelectorAll('.compare-card').forEach((el) => el.classList.toggle('is-playing', Number(el.dataset.variant) === idx));
        },
        onEnd: () => { if (id === runId) { setPlaying(null); } },
      });
      if (id !== runId) { if (ctrl) ctrl.stop(); return; }
      currentController = ctrl;
      state.played = variants.map((_, i) => i);
      persist();
    } catch (err) {
      setPlaying(null);
      ctx.handleAudioError(err);
    }
  }

  function refreshFooterFooterHint() {
    // 仅刷新已听计数
    const hint = root.querySelector('.hint-inline');
    if (hint) hint.textContent = state.played.length ? `已听 ${new Set(state.played).size} / ${variants.length} 版` : '还没听？先点一张卡片';
  }

  function chooseOption(i) {
    if (state.solved) return;
    if (cfg.requireListen && !state.played.length) {
      ctx.teacher.flashTip('先点一张卡片听一听，再选答案。');
      return;
    }
    if (i === cfg.answer) {
      state.solved = true;
      state.selected = i;
      state.wrong = (state.wrong || []).filter((x) => x !== i);
      persist();
      // 重新渲染选项与解释，保留已听状态
      const optionsEl = root.querySelector('[data-options]');
      if (optionsEl) optionsEl.innerHTML = optionsHTML();
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      const answerOpt = root.querySelector(`.option-btn[data-opt="${cfg.answer}"]`);
      if (answerOpt) answerOpt.classList.add('is-correct');
      root.querySelectorAll('.option-btn').forEach((b) => { b.disabled = true; });
      ctx.touch();
      finishSolve(ctx, { usedHint: ctx.hintUsed, usedAnswer: false }, {
        title: cfg.successTitle || '听出来了',
        message: '盲听对比完成。',
      });
      ctx.refreshTeacher();
    } else {
      state.selected = i;
      state.wrong = Array.from(new Set([...(state.wrong || []), i]));
      state.attempts = (state.attempts || 0) + 1;
      persist();
      ctx.logError(cfg.errorType || '音高', `盲听对比选了「${options[i]}」，正确答案是「${options[cfg.answer]}」`);
      const optionsEl = root.querySelector('[data-options]');
      if (optionsEl) optionsEl.innerHTML = optionsHTML();
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      ctx.refreshTeacher();
    }
  }

  function bindEvents() {
    root.querySelectorAll('.compare-card').forEach((btn) => {
      btn.addEventListener('click', () => playVariant(Number(btn.dataset.variant)));
    });
    const allBtn = root.querySelector('[data-act="play-all"]');
    if (allBtn) allBtn.addEventListener('click', playAll);
    const stopBtn = root.querySelector('[data-act="stop"]');
    if (stopBtn) stopBtn.addEventListener('click', stopPlayback);
    root.querySelectorAll('.option-btn').forEach((btn) => {
      btn.addEventListener('click', () => chooseOption(Number(btn.dataset.opt)));
    });
    const footer = root.querySelector('[data-engine-footer]');
    if (footer) bindFooter(footer, ctx);
  }

  render();

  return {
    destroy() {
      runId++;
      stopPlayback();
    },
    replay() { playAll(); },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      state.solved = true;
      state.selected = cfg.answer;
      state.played = variants.map((_, i) => i);
      state.playing = null;
      persist();
      stopPlayback();
      runId++;
      render();
      ctx.refreshTeacher();
    },
    getTip() {
      if (state.solved) return { title: '听出来了', text: cfg.explain || '两版的差别就在你刚才选择的那个线索里。' };
      if (!state.played.length) return { title: '先听，不急着选', text: '点 A 版和 B 版各听一次。可以反复听，直到你抓住一个明确的差别。' };
      if ((state.attempts || 0) >= 1) return { title: '缩小米粒', text: cfg.retryTip || '把注意力只放在一个维度上：音高、节奏、速度，还是音色？再听一次，别同时想四件事。' };
      return { title: '听完再判断', text: cfg.blindTip || '两版音量一样。先听 A 版，再听 B 版，比较哪一个线索变了。' };
    },
    getDiagnostics() {
      return `对比题：${cfg.question}\n已听版本：${state.played.map((i) => LABELS[i]).join('、') || '无'}\n尝试次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return {
        question: cfg.question,
        options,
        attempts: state.attempts || 0,
        played: state.played.length,
        solved: !!state.solved,
      };
    },
    getVariants() { return null; },
  };
}
