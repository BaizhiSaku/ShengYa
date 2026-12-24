// 声芽 · 通用问答/听辨引擎（选项、数字填空、可播放音频与多种谱面）

import { esc, icon } from '../util.js';
import { sortEvents, eventsEnd, rangeOf } from '../music.js';
import {
  buildKeyboardHTML, buildJianpuHTML, buildStaffHTML, buildRollHTML, buildViewTabsHTML,
  setKeyActiveByEvents, highlightByBeat, setRollPlayhead, clearKeyMarkers, clearNotationHighlight,
} from '../notation.js';
import { finishSolve, makeTransport, transportBlockHTML, resetTransports, bindFooter } from './core.js';

const VIEW_NAMES = { keyboard: '琴键', jianpu: '简谱', staff: '五线谱', roll: '钢琴卷帘', none: '纯听' };

function parseNumberInput(text) {
  const s = String(text == null ? '' : text).trim().replace(/，/g, '.').replace(/。/g, '.');
  if (!s) return NaN;
  if (/^-?\d+\s*\/\s*\d+$/.test(s)) {
    const [a, b] = s.split('/').map((x) => Number(x.trim()));
    return b === 0 ? NaN : a / b;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

export function mountQuiz(ctx, step) {
  const cfg = step.config || {};
  const questions = cfg.questions || [];
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('quiz');
  const state = slot.data;
  if (!Array.isArray(state.results)) state.results = [];
  if (state.qIndex == null) state.qIndex = 0;
  if (!state.usedAnswer) state.usedAnswer = false;
  if (state.qIndex >= questions.length) state.qIndex = questions.length - 1;

  let q = questions[state.qIndex] || {};
  let transport = null;
  let playbackRunning = false;

  function qViews() {
    if (Array.isArray(q.show)) return q.show;
    if (q.show) return [q.show];
    if (Array.isArray(q.views)) return q.views;
    if (q.views) return [q.views];
    if (q.events && q.events.length) return [q.show === false ? 'none' : (cfg.show || 'jianpu')];
    return ['none'];
  }
  const views = qViews();
  if (!state.showView || !views.includes(state.showView)) state.showView = views[0];
  const qEvents = sortEvents([...(q.events || []), ...(q.backingEvents || [])]);
  const primaryEvents = sortEvents((q.events || []).filter((e) => e.track !== 'drum'));
  const requirePlay = !!(q.requirePlay || (cfg.requirePlay && q.events && q.events.length && views[0] === 'none'));
  if (state.qKey !== `${state.qIndex}`) {
    state.qKey = `${state.qIndex}`;
    state.played = false;
    state.selected = null;
    state.wrongThis = 0;
    state.answered = false;
    state.inputValue = '';
    state.showView = views[0];
    state.attemptsThis = 0;
    state.revealedThis = false;
  }
  if (state.qIndex !== (state.lastRenderedIndex ?? state.qIndex)) {
    state.lastRenderedIndex = state.qIndex;
  }

  function visualHTML() {
    const view = state.showView;
    if (view === 'none' || !qEvents.length) {
      return `<div class="listen-visual ${playbackRunning ? 'is-playing' : ''}">
        <span class="sound-orb" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
        <div><b>${esc(q.listenTitle || '用耳朵听这一题')}</b><small>${esc(q.listenHint || '没有谱面提示。先播放，再作答。')}</small></div>
      </div>`;
    }
    const showEvents = primaryEvents.length ? primaryEvents : qEvents.filter((e) => e.track !== 'drum');
    if (view === 'keyboard') {
      const r = rangeOf(showEvents);
      return buildKeyboardHTML({ lo: q.keyboardRange ? q.keyboardRange[0] : Math.max(36, Math.min(48, r.lo - 2)), hi: q.keyboardRange ? q.keyboardRange[1] : Math.max(72, r.hi + 2), labels: q.labels !== false, mini: true });
    }
    if (view === 'jianpu') return buildJianpuHTML(showEvents, { interactive: false });
    if (view === 'staff') return buildStaffHTML(showEvents, { beatWidth: q.beatWidth || 78, timeSig: q.timeSig || cfg.timeSig || [4, 4], showNumbers: true });
    if (view === 'roll') return buildRollHTML(showEvents, { beatWidth: q.beatWidth || 56, rowH: 19, timeSig: q.timeSig || cfg.timeSig || [4, 4] });
    return '';
  }

  function optionsState() {
    return Array.isArray(state.wrongOpts) ? state.wrongOpts : [];
  }

  function questionHTML() {
    if (q.type === 'number') {
      const disabled = state.answered;
      return `<div class="question-block">
        <h3 class="q-title">${esc(q.prompt)}</h3>
        ${requirePlay && !state.played ? `<p class="q-lock">${icon('headphones')} 先点“播放题目”听一听，再填写。</p>` : ''}
        <div class="number-answer">
          <input type="text" inputmode="decimal" class="text-input num-input ${state.answered ? 'is-correct' : ''}" data-num-input placeholder="${esc(q.placeholder || '输入数字')}" value="${esc(state.inputValue || '')}" ${disabled ? 'disabled' : ''} aria-label="答案输入框">
          <span class="num-unit">${esc(q.unit || '')}</span>
          <button type="button" class="btn btn-primary" data-act="num-submit" ${disabled ? 'disabled' : ''}>确认答案</button>
        </div>
        ${q.hintText ? `<p class="micro-note">${esc(q.hintText)}</p>` : ''}
      </div>`;
    }
    const opts = q.options || [];
    const wrong = state.wrongThis > 0 && state.selected != null ? state.selected : null;
    return `<div class="question-block">
      <h3 class="q-title">${esc(q.prompt)}</h3>
      ${requirePlay && !state.played ? `<p class="q-lock">${icon('headphones')} 先点“播放题目”听一听，再选答案。</p>` : ''}
      <div class="option-list ${opts.length === 2 ? 'is-two' : ''}">
        ${opts.map((opt, i) => {
          let cls = '';
          if (state.answered && i === q.answer) cls = 'is-correct';
          else if (!state.answered && state.selected === i && state.wrongThis > 0) cls = 'is-wrong';
          return `<button type="button" class="option-btn ${cls}" data-opt="${i}" ${state.answered || (requirePlay && !state.played) ? 'disabled' : ''}>
            <span class="opt-mark">${opts.length === 2 && (opt === '对' || opt === '错' || opt === '是' || opt === '否') ? esc(opt) : String.fromCharCode(65 + i)}</span>
            <span>${esc(opt)}</span>
            ${state.answered && i === q.answer ? `<span class="opt-check">${icon('check')}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
    </div>`;
  }

  function feedbackHTML() {
    if (state.answered) {
      return `<div class="feedback-card is-correct">
        <div class="fb-head">${icon('sparkles')}<b>答对了</b></div>
        <p>${q.explain || cfg.explain || '很好，把这个发现带到下一题。'}</p>
        ${state.qIndex < questions.length - 1 ? `<button type="button" class="btn btn-soft btn-sm" data-act="next-q">下一题 ${icon('arrowRight')}</button>` : ''}
      </div>`;
    }
    if (state.wrongThis > 0) {
      const canReveal = state.wrongThis >= 1;
      return `<div class="feedback-card is-wrong">
        <div class="fb-head">${icon('headphones')}<b>${state.wrongThis === 1 ? '再听一次差异' : state.wrongThis === 2 ? '把范围缩小' : '慢慢来，先听示范'}</b></div>
        <p>${esc(q.retryTip || (state.wrongThis === 1 ? '刚才的方向不对。再播放一次，把注意力放在题目问的那一个线索上。' : '把选项逐个读一遍，每读一个就回到声音里核对：它真的变了吗？'))}</p>
        <div class="fb-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-act="retry-play">${icon('play')} 再听一次</button>
          ${canReveal ? `<button type="button" class="btn btn-ghost btn-sm" data-act="reveal">${icon('bulb')} 看解析（记为跟练）</button>` : ''}
          ${state.revealedThis ? `<span class="tag tag-soft">已看解析：本题算跟练</span>` : ''}
        </div>
        ${state.revealedThis ? `<div class="reveal-box"><p>${esc(typeof q.explain === 'string' ? q.explain.replace(/<[^>]+>/g, '') : (cfg.explain || '解析已展开。'))}</p></div>` : ''}
      </div>`;
    }
    return '';
  }

  function progressHTML() {
    return `<div class="quiz-progress">
      <div class="quiz-dots" aria-hidden="true">${questions.map((_, i) => `<span class="quiz-dot ${i < state.qIndex ? 'is-done' : ''} ${i === state.qIndex ? 'is-current' : ''} ${state.solved && i === state.qIndex ? 'is-done' : ''}"></span>`).join('')}</div>
      <span class="quiz-count">第 ${state.qIndex + 1} / ${questions.length} 题</span>
      <span class="quiz-kind">${step.title || '想一想'}</span>
    </div>`;
  }

  function fullHTML() {
    return `<div class="engine quiz-engine">
      ${progressHTML()}
      ${views.length > 1 ? buildViewTabsHTML(views, state.showView, { label: '题目视图' }) : ''}
      <div class="quiz-visual" data-quiz-visual>${visualHTML()}</div>
      ${qEvents.length ? transportBlockHTML({ playText: '播放题目', compact: true }) : ''}
      <div data-question-wrap>${questionHTML()}${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function updateQuestionArea() {
    const wrap = root.querySelector('[data-question-wrap]');
    if (wrap) {
      wrap.innerHTML = `${questionHTML()}${feedbackHTML()}`;
      bindQuestionArea();
    }
    const visual = root.querySelector('[data-quiz-visual]');
    if (visual) {
      if (views.length > 1) {
        root.querySelectorAll('.view-tab').forEach((b) => b.classList.toggle('is-active', b.dataset.view === state.showView));
      }
    }
    const dots = root.querySelectorAll('.quiz-dot');
    dots.forEach((d, i) => {
      d.classList.toggle('is-current', i === state.qIndex);
      d.classList.toggle('is-done', i < state.qIndex || (state.solved && i === state.qIndex));
    });
  }

  function applyHighlight(beat) {
    if (beat == null || beat < 0) { clearHighlights(); return; }
    const host = root.querySelector('[data-quiz-visual]');
    if (!host) return;
    if (state.showView === 'keyboard') setKeyActiveByEvents(host, primaryEvents, beat);
    else if (state.showView === 'jianpu') highlightByBeat(host, '.jp-note', primaryEvents, beat);
    else if (state.showView === 'staff') { highlightByBeat(host, '.staff-note', primaryEvents, beat); highlightByBeat(host, '.staff-num-g', primaryEvents, beat); }
    else if (state.showView === 'roll') { highlightByBeat(host, '.roll-note', primaryEvents, beat); setRollPlayhead(host, beat); }
    if (state.showView === 'none') {
      const orb = root.querySelector('.listen-visual');
      if (orb) orb.classList.toggle('is-playing', true);
    }
  }

  function clearHighlights() {
    clearKeyMarkers(root, 'is-active');
    root.querySelectorAll('.jp-note.is-active, .staff-note.is-active, .roll-note.is-active').forEach((el) => el.classList.remove('is-active'));
    setRollPlayhead(root, null);
    const orb = root.querySelector('.listen-visual');
    if (orb) orb.classList.remove('is-playing');
  }

  function markPlayed() {
    if (!state.played) {
      state.played = true;
      ctx.touch();
      const lock = root.querySelector('.q-lock');
      if (lock) lock.remove();
      root.querySelectorAll('.option-btn').forEach((b) => { if (!state.answered) b.disabled = false; });
      const orb = root.querySelector('.listen-visual');
      if (orb) orb.classList.remove('is-playing');
    }
  }

  function success() {
    state.answered = true;
    state.solvedCurrent = true;
    state.attemptsThis = (state.attemptsThis || 0) + 1;
    state.results[state.qIndex] = true;
    ctx.touch();
    updateQuestionArea();
    if (state.qIndex >= questions.length - 1) {
      state.solved = true;
      ctx.touch();
      const rec = { usedAnswer: !!state.usedAnswer };
      // 清理选项禁用态之外，保留最终反馈
      if (transport) transport.stop({ silent: true });
      finishSolve(ctx, rec, {
        title: cfg.solvedTitle || '全部答对',
        message: state.usedAnswer ? '看过解析后完成，本题组记为跟练。' : '独立完成这一组问题。',
      });
    }
    ctx.refreshTeacher();
  }

  function failChoice(i) {
    state.selected = i;
    state.wrongThis = (state.wrongThis || 0) + 1;
    state.attemptsThis = (state.attemptsThis || 0) + 1;
    state.totalAttempts = (state.totalAttempts || 0) + 1;
    ctx.touch();
    ctx.logError(q.errorType || cfg.errorType || '音高', `题目「${q.prompt}」答错：选择了「${q.options[i]}」`);
    updateQuestionArea();
    ctx.refreshTeacher();
  }

  function choose(i) {
    if (state.answered) return;
    if (requirePlay && !state.played) {
      ctx.teacher.flashTip('先播放题目听一听，再作答。');
      return;
    }
    if (i === q.answer) {
      state.selected = i;
      success();
    } else {
      failChoice(i);
    }
  }

  function submitNumber() {
    if (state.answered) return;
    const input = root.querySelector('[data-num-input]');
    if (!input) return;
    state.inputValue = input.value;
    if (requirePlay && !state.played) {
      ctx.teacher.flashTip('先播放题目听一听，再填写。');
      return;
    }
    const val = parseNumberInput(input.value);
    const target = Number(q.value);
    if (!Number.isFinite(val)) {
      input.classList.add('shake');
      setTimeout(() => input.classList.remove('shake'), 450);
      ctx.teacher.flashTip('请填写一个数字，例如 2 或 0.5。');
      return;
    }
    if (Math.abs(val - target) < 0.0005) {
      success();
    } else {
      state.wrongThis = (state.wrongThis || 0) + 1;
      state.attemptsThis = (state.attemptsThis || 0) + 1;
      state.totalAttempts = (state.totalAttempts || 0) + 1;
      ctx.touch();
      ctx.logError(q.errorType || cfg.errorType || '节拍', `题目「${q.prompt}」填了 ${input.value}，正确答案是 ${target}${q.unit || ''}`);
      input.classList.add('is-wrong', 'shake');
      setTimeout(() => input.classList.remove('shake'), 450);
      updateQuestionArea();
      ctx.refreshTeacher();
    }
  }

  function revealAnswer() {
    state.revealedThis = true;
    state.usedAnswer = true;
    ctx.markAnswerRevealed();
    ctx.touch();
    updateQuestionArea();
    ctx.refreshTeacher();
  }

  function goNextQuestion() {
    if (state.qIndex >= questions.length - 1) return;
    resetTransports(ctx);
    state.qIndex += 1;
    state.lastRenderedIndex = state.qIndex;
    q = questions[state.qIndex] || {};
    state.qKey = null;
    ctx.touch();
    renderCurrent();
  }

  function bindQuestionArea() {
    root.querySelectorAll('.option-btn').forEach((btn) => {
      if (btn._sgaQBound) return;
      btn._sgaQBound = true;
      btn.addEventListener('click', () => choose(Number(btn.dataset.opt)));
    });
    const numBtn = root.querySelector('[data-act="num-submit"]');
    if (numBtn) numBtn.addEventListener('click', submitNumber);
    const numInput = root.querySelector('[data-num-input]');
    if (numInput) {
      numInput.addEventListener('input', () => { state.inputValue = numInput.value; });
      numInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); state.inputValue = numInput.value; submitNumber(); }
      });
    }
    const nextQ = root.querySelector('[data-act="next-q"]');
    if (nextQ) nextQ.addEventListener('click', goNextQuestion);
    const retry = root.querySelector('[data-act="retry-play"]');
    if (retry) retry.addEventListener('click', () => { if (transport) transport.togglePlay(); });
    const reveal = root.querySelector('[data-act="reveal"]');
    if (reveal) reveal.addEventListener('click', revealAnswer);
  }

  function bindVisual() {
    bindQuestionArea();
    root.querySelectorAll('.view-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.view === state.showView) return;
        resetTransports(ctx);
        state.showView = btn.dataset.view;
        ctx.touch();
        renderCurrent();
      });
    });
  }

  function renderCurrent() {
    resetTransports(ctx);
    q = questions[state.qIndex] || {};
    if (!state.qKey) {
      state.qKey = `${state.qIndex}`;
      state.played = false;
      state.selected = null;
      state.wrongThis = 0;
      state.answered = false;
      state.inputValue = '';
      state.attemptsThis = 0;
      state.revealedThis = false;
      state.showView = qViews()[0];
    }
    const qv = qViews();
    if (!qv.includes(state.showView)) state.showView = qv[0];
    root.innerHTML = fullHTML();
    bindVisual();
    const all = sortEvents([...(q.events || []), ...(q.backingEvents || [])]);
    if (all.length) {
      transport = makeTransport(ctx, root, {
        events: all,
        bpm: q.bpm || cfg.bpm || ctx.plan.bpm || 90,
        timeSig: q.timeSig || cfg.timeSig || ctx.plan.timeSig || [4, 4],
        countIn: q.countIn === true,
        loop: false,
        playText: '播放题目',
        onProgress: (beat, info) => { if (info && info.counting) { clearHighlights(); return; } markPlayed(); applyHighlight(beat); },
        onEnd: () => { clearHighlights(); },
        onStop: () => { clearHighlights(); },
        onPlay: () => { markPlayed(); },
        onStep: (ev) => {
          clearHighlights();
          const idx = primaryEvents.findIndex((e) => e.start === ev.start && e.pitch === ev.pitch);
          if (idx >= 0 && root) {
            const host = root.querySelector('[data-quiz-visual]');
            if (host) {
              if (state.showView === 'keyboard') setKeyActiveByEvents(host, [{ ...ev, start: 0, dur: 100 }], 0);
              const el = host.querySelector(`[data-idx="${idx}"]`);
              if (el) el.classList.add('is-active');
            }
          }
        },
      });
    } else {
      transport = null;
    }
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.solvedTitle || '全部答对',
        message: state.usedAnswer ? '看过解析后完成，本题组记为跟练。' : '独立完成这一组问题。',
      });
    }
  }

  renderCurrent();

  return {
    destroy() {},
    replay() { if (transport) transport.togglePlay(); },
    revealAnswer() {
      if (state.solved || !q) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      state.revealedThis = true;
      if (state.answered) { updateQuestionArea(); return; }
      if (q.type === 'number') {
        state.inputValue = String(q.value);
        state.selected = null;
        success();
      } else {
        state.selected = q.answer;
        success();
      }
    },
    getTip() {
      if (state.solved) return { title: '这一组题完成了', text: q.explain || cfg.explain || '把刚才的判断方法记住，下次换一道题再用。' };
      if (state.wrongThis >= 2) return { title: '先把范围缩小', text: q.retryTip || '只比较一个线索。不确定时先点“再听一次”，也可以点“看解析”，那会记为跟练。' };
      if (state.wrongThis === 1) return { title: '再听一遍差异', text: q.retryTip || '刚才的选择不对。不要急，重新播放，把听到的和题目里的一个词对上。' };
      return { title: requirePlay && !state.played ? '先听，再答' : '读题，再听/看', text: requirePlay && !state.played ? '这道题没有谱面提示，先播放音频。' : (q.explain ? '先自己判断，再核对解析。' : '想清楚再选，答错也没关系，可以再试。') };
    },
    getDiagnostics() {
      return `题目：${q.prompt}\n当前题号：${state.qIndex + 1}/${questions.length}\n本题尝试：${state.wrongThis || 0}\n是否已看解析：${state.usedAnswer ? '是' : '否'}`;
    },
    getAIContext() {
      return {
        question: q.prompt,
        questionIndex: state.qIndex + 1,
        totalQuestions: questions.length,
        attempts: state.wrongThis || 0,
        currentAnswerType: q.type === 'number' ? '数字' : '选项',
        usedAnswer: !!state.usedAnswer,
      };
    },
    getVariants() { return null; },
  };
}
