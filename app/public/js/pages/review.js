// 声芽 · 错题与耳训：到期复习、复习题、随机耳训与错题本

import { esc, icon, toast, formatDate, formatWhen, formatDue, announce } from '../util.js';
import {
  store, getDueReviews, getUpcomingReviews, passReview, failReview, recordError, toggleErrorResolved,
  touchStreak, save,
} from '../store.js';
import { ev, midiToName, midiToSolfege, DIRECTIONS } from '../music.js';
import { getLesson } from '../data/course.js';
import { getPlan } from '../data/plans.js';

const ERR_TYPES = [
  ['all', '全部'], ['音高', '音高'], ['顺序', '顺序'], ['起点', '起点'], ['长度', '长度'], ['节拍', '节拍'], ['轨道', '轨道'], ['输出', '输出'],
];
const ERR_ICONS = { 音高: 'music', 顺序: 'sliders', 起点: 'flag', 长度: 'clock', 节拍: 'drum', 轨道: 'monitor', 输出: 'volume', 默认: 'target' };
const pad2 = (n) => String(n).padStart(2, '0');
const EAR_MODES = [['highlow', '高低'], ['interval', '音程'], ['duration', '时值']];

function choose(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

function reviewQuestionFor(review) {
  const lesson = getLesson(review.lessonId);
  const plan = getPlan(review.lessonId);
  const q = (plan && plan.review) || null;
  if (q && Array.isArray(q.options) && q.options.length >= 2) {
    return { ...q, prompt: q.prompt || '复习这道题', explain: q.explain || '再听一遍，把注意力放在题目问的那一个线索上。' };
  }
  return {
    prompt: `第 ${review.lessonId} 课「${lesson ? lesson.title : review.skill}」：下面哪一句最接近本课的核心发现？`,
    options: [`${lesson ? lesson.goal : review.skill}`, '音乐只要更快就一定更好', '和弦越多越好，和旋律无关'],
    answer: 0, explain: lesson ? lesson.goal : '回到这一课，重新用耳朵验证一次。', bpm: 80, events: [],
  };
}

function makeEar(mode) {
  if (mode === 'interval') {
    const pool = [
      { label: '三度', semis: 4, name: '大三度' },
      { label: '五度', semis: 7, name: '纯五度' },
      { label: '八度', semis: 12, name: '纯八度' },
    ];
    const img = choose(pool);
    const root = randInt(55, 64);
    const opts = pool.map((p) => p.label);
    return {
      mode, prompt: '听两个音（先后播放），它们的音程是？', options: opts, answer: pool.indexOf(img),
      events: [ev(root, 0, 0.75, 0.8, 'melody'), ev(root + img.semis, 0.95, 0.9, 0.82, 'melody')],
      explain: `${midiToName(root)} → ${midiToName(root + img.semis)} 相隔 ${img.semis} 个半音，是${img.name}。`,
      errorType: '音高', bpm: 80, playHelp: '先听第一声，再听第二声，比较它们隔了多远。',
    };
  }
  if (mode === 'duration') {
    const pool = [0.6, 1.2, 2.4];
    let dA = choose(pool); let dB = choose(pool);
    while (dB === dA) dB = choose(pool);
    const secondLonger = dB > dA;
    return {
      mode, prompt: '两个同音高的声音，哪一个持续得更长？', options: ['第一声更长', '第二声更长'], answer: secondLonger ? 1 : 0,
      events: [ev(60, 0, dA - 0.06, 0.8, 'melody'), ev(60, dA + 0.35, dB - 0.06, 0.8, 'melody')],
      explain: `第一声与第二声保持的时间不同，${secondLonger ? '第二声' : '第一声'}持续更久。时值就是声音保持多久；看时间尺方块的横向长度就能验证。`,
      errorType: '长度', bpm: 80, playHelp: '把注意力放在声音“还在响”的时间上，不要被音高骗到。',
    };
  }
  const root = randInt(55, 65);
  const higher = Math.random() < 0.5;
  const jump = randInt(4, 12);
  const p2 = higher ? Math.min(84, root + jump) : Math.max(45, root - jump);
  return {
    mode: 'highlow', prompt: '听两个音，第二声比第一声更高，还是更低？', options: ['第二声更高', '第二声更低'], answer: p2 > root ? 0 : 1,
    events: [ev(root, 0, 0.72, 0.8, 'melody'), ev(p2, 0.95, 0.85, 0.82, 'melody')],
    explain: `第一声 ${midiToName(root)}，第二声 ${midiToName(p2)}；第二声${p2 > root ? '更高' : '更低'}。${p2 > root ? '声音更尖、更亮。' : '声音更厚、更沉。'}`,
    errorType: '音高', bpm: 80, playHelp: '可以先跟着哼：喉咙往上提就是更高，往下沉就是更低。',
  };
}

export function renderReviewPage(app) {
  const view = document.getElementById('view');
  let tab = 'review';
  let activeReviewId = null;
  let reviewResult = null;
  let reviewPlayed = false;
  let ear = { mode: 'highlow', question: null, selected: null, correct: null, score: { correct: 0, total: 0 } };
  let errorFilter = 'all';
  let showResolved = false;
  let disposed = false;
  let playSeq = 0;
  const timbre = () => (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre;

  function headerHTML() {
    const due = getDueReviews();
    const upcoming = getUpcomingReviews();
    const errs = store.state.progress.errors || [];
    const unresolved = errs.filter((e) => !e.resolved).length;
    const doneReviews = store.state.progress.reviews.filter((r) => (r.passes || 0) > 0).length;
    return `<header class="review-head">
      <div>
        <span class="eyebrow">${icon('target')} 错题与耳训 · 让会的更牢</span>
        <h1>忘掉一点，<em>很正常。</em></h1>
        <p>这里不是考试排名，而是“再看一眼”的地方。到期了就来听 3 分钟；答错会把错因记下来，之后换个方式再遇到。</p>
      </div>
      <div class="review-stats">
        <div class="rs-card ${due.length ? 'is-due' : ''}"><b>${due.length}</b><span>项到期复习</span>${due.length ? `<button type="button" class="btn btn-primary btn-sm" data-rv-tab="review">去复习</button>` : `<small>${upcoming.length ? `下一次：${formatDue(upcoming[0].dueAt)}` : '完成一课后自动安排'}</small>`}</div>
        <div class="rs-card"><b>${doneReviews}</b><span>项复习已听过</span></div>
        <div class="rs-card"><b>${unresolved}</b><span>条未订正错题</span></div>
      </div>
    </header>`;
  }

  function tabsHTML() {
    return `<div class="rv-tabs" role="tablist" aria-label="错题与耳训">
      ${[['review', '到期复习', 'target', getDueReviews().length], ['ear', '耳训小测', 'headphones', 0], ['errors', '错题本', 'book', (store.state.progress.errors || []).filter((e) => !e.resolved).length]].map(([id, label, ico, n]) => `<button type="button" role="tab" class="rv-tab ${tab === id ? 'is-on' : ''}" aria-selected="${tab === id}" data-rv-tab="${id}">${icon(ico)} ${label}${n ? `<i>${n}</i>` : ''}</button>`).join('')}
    </div>`;
  }

  function dueListHTML() {
    const due = getDueReviews();
    const upcoming = getUpcomingReviews();
    const reviews = store.state.progress.reviews || [];
    if (activeReviewId) {
      const r = reviews.find((x) => x.id === activeReviewId);
      if (r) return reviewSessionHTML(r);
      activeReviewId = null;
    }
    return `<div class="rv-review-layout">
      <section class="rv-panel">
        <div class="rv-panel-head"><h2>${icon('target')} 现在到期（${due.length}）</h2><span class="micro-note">每次约 3 分钟</span></div>
        ${due.length ? `<div class="rv-due-list">${due.map((r) => {
          const l = getLesson(r.lessonId);
          const plan = getPlan(r.lessonId);
          return `<div class="rv-due-card">
            <div class="rv-due-main"><span class="rv-due-num">${pad2(r.lessonId)}</span><div><b>第 ${r.lessonId} 课 · ${esc(l ? l.title : r.title)}</b><small>${esc(r.skill || '本课核心技能')} · 到期：${formatDue(r.dueAt)} · 已通过 ${r.passes || 0} 次</small><p>${esc(String((plan && plan.review && plan.review.prompt) || (l && l.goal) || '').slice(0, 72))}</p></div></div>
            <button type="button" class="btn btn-primary btn-sm" data-start-review="${esc(r.id)}">${icon('play')} 3 分钟复习</button>
          </div>`;
        }).join('')}</div>` : `<div class="home-empty compact">${icon('sparkles')}<p>现在没有到期复习。${upcoming.length ? '下面这些会在时间到了之后出现在这里。' : '完成一课后，声芽会在第 2 天前后安排第一次短复习。'}</p></div>`}
        ${upcoming.length ? `<div class="rv-upcoming"><h3>${icon('clock')} 接下来</h3>${upcoming.slice(0, 6).map((r) => {
          const l = getLesson(r.lessonId);
          return `<div class="rv-up-row"><span class="rv-up-dot"></span><span><b>第 ${r.lessonId} 课 · ${esc(l ? l.title : r.title)}</b><small>${formatDue(r.dueAt)} · 第 ${(r.stage || 0) + 1} 阶段 · 已通过 ${r.passes || 0} 次</small></span><span class="tag tag-soft">${esc(r.skill || '本课技能')}</span></div>`;
        }).join('')}</div>` : ''}
      </section>
      <aside class="rv-side">
        <section class="rv-card">
          <h3>${icon('headphones')} 复习是怎样安排的？</h3>
          <ul class="rv-tips"><li>第一次在学完后的<b>第 2 天</b>前后；通过后拉长到第 4 天、再第 8 天。</li><li>答错会回到更近的复习，并把错因记进错题本；这不是惩罚，是提醒。</li><li>看解析（看答案）也算跟练，会安排同技能再练一次。</li><li>独立完成同一技能两次，或复习通过，课程会标为<b>初步掌握</b>。</li></ul>
        </section>
        <section class="rv-card">
          <h3>${icon('check')} 已经通过的复习</h3>
          ${reviews.filter((r) => (r.passes || 0) > 0).length ? reviews.filter((r) => (r.passes || 0) > 0).slice(0, 6).map((r) => {
            const l = getLesson(r.lessonId);
            return `<div class="rv-done-row"><span>${icon('check')}</span><div><b>${esc(l ? l.title : r.title)}</b><small>通过 ${r.passes} 次 · 下次 ${formatDue(r.dueAt)}</small></div></div>`;
          }).join('') : `<p class="micro-note">还没有通过记录。完成第一次复习后，会在这里留下痕迹。</p>`}
        </section>
      </aside>
    </div>`;
  }

  function reviewSessionHTML(r) {
    const q = reviewQuestionFor(r);
    const l = getLesson(r.lessonId);
    const result = reviewResult && reviewResult.reviewId === r.id ? reviewResult : null;
    const hasEvents = Array.isArray(q.events) && q.events.length > 0;
    return `<section class="rv-session">
      <div class="rv-session-head">
        <button type="button" class="btn btn-ghost btn-sm" data-rv-back>${icon('arrowLeft')} 返回复习列表</button>
        <span class="tag tag-soft">第 ${r.lessonId} 课 · ${esc(l ? l.title : r.title)}</span>
        <span class="tag ${result ? (result.correct ? 'tag-green' : 'tag-warn') : 'tag-soft'}">${result ? (result.correct ? '已通过 · 记忆加深' : '这次没通过 · 已记错因') : '到期复习'}</span>
      </div>
      <div class="rv-quiz-card">
        <div class="rv-quiz-kicker">${icon('target')} ${esc(r.skill || '本课核心技能')} · 第 ${(r.stage || 0) + 1} 阶段 · 已通过 ${r.passes || 0} 次</div>
        <h2>${esc(q.prompt)}</h2>
        ${hasEvents ? `<div class="rv-audio-row">
          <button type="button" class="btn btn-primary" data-rv-play ${reviewPlayed ? '' : 'autofocus'}>${icon('play')} 听题目</button>
          <button type="button" class="btn btn-ghost btn-sm" data-rv-stop>${icon('stop')} 停止</button>
          <span class="micro-note">${icon('headphones')} ${esc(q.listenHint || '先听，再选；可以反复听。')}</span>
        </div>` : `<p class="micro-note rv-no-audio">${icon('book')} 这道题不靠听，回忆一下课程里的发现。</p>`}
        <div class="option-list ${q.options.length === 2 ? 'is-two' : ''} rv-options">
          ${q.options.map((opt, i) => {
            let cls = '';
            if (result) {
              if (i === q.answer && (result.correct || result.selected != null)) cls = 'is-correct';
              else if (i === result.selected && !result.correct) cls = 'is-wrong';
            }
            return `<button type="button" class="option-btn ${cls}" data-rv-answer="${i}" ${result ? 'disabled' : ''}><span class="opt-mark">${q.options.length === 2 ? esc(opt) : String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span>${result && i === q.answer ? `<span class="opt-check">${icon('check')}</span>` : ''}</button>`;
          }).join('')}
        </div>
        ${result ? `<div class="feedback-card ${result.correct ? 'is-correct' : 'is-wrong'}">
          <div class="fb-head">${icon(result.correct ? 'sparkles' : 'bulb')}<b>${result.correct ? '通过这次复习' : '这次没通过，但记忆正在被校准'}</b></div>
          <p>${esc(q.explain || '')}</p>
          <div class="rv-result-extra">
            ${result.correct ? `<span>${icon('check')} 下次复习：${result.nextDue || '已安排'}（记忆间隔又拉长了一点）</span>` : `<span>${icon('clock')} 已安排明天再复习，并把这次的错因放进了错题本。</span>`}
          </div>
          <div class="fb-actions">
            ${hasEvents ? `<button type="button" class="btn btn-soft btn-sm" data-rv-play>${icon('play')} 再听一遍</button>` : ''}
            <button type="button" class="btn btn-ghost btn-sm" data-rv-back>回到列表</button>
            ${getDueReviews().filter((x) => x.id !== r.id).length ? `<button type="button" class="btn btn-ghost btn-sm" data-rv-nextdue>继续下一项到期复习 ${icon('arrowRight')}</button>` : ''}
          </div>
        </div>` : `<p class="micro-note rv-hint">${hasEvents ? '先播放，再作答。选错不要紧：这正是大脑在重新校准。' : '想不起来也没关系，选一个最接近的；答完会给出解释。'}</p>`}
      </div>
    </section>`;
  }

  function earHTML() {
    if (!ear.question) ear.question = makeEar(ear.mode);
    const q = ear.question;
    const result = ear.correct;
    return `<div class="rv-ear-layout">
      <section class="rv-panel rv-ear-panel">
        <div class="rv-ear-modes" role="group" aria-label="耳训类型">
          ${EAR_MODES.map(([id, label]) => `<button type="button" class="filter-chip ${ear.mode === id ? 'is-on' : ''}" data-ear-mode="${id}" aria-pressed="${ear.mode === id}">${label}</button>`).join('')}
          <span class="rv-ear-score">本轮：<b>${ear.score.correct}</b> / ${ear.score.total}</span>
        </div>
        <div class="rv-ear-stage">
          <div class="rv-ear-orb ${ear.correct === true ? 'is-good' : ear.correct === false ? 'is-bad' : ''}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
          <h2>${esc(q.prompt)}</h2>
          <p class="micro-note">${esc(q.playHelp || '先听，再判断。')}</p>
          <div class="rv-audio-row">
            <button type="button" class="btn btn-primary" data-ear-play>${icon('play')} 播放题目</button>
            <button type="button" class="btn btn-ghost btn-sm" data-ear-stop>${icon('stop')} 停止</button>
            <button type="button" class="btn btn-ghost btn-sm" data-ear-next>${icon('refresh')} 换一题</button>
          </div>
          <div class="option-list ${q.options.length === 2 ? 'is-two' : ''} rv-options">
            ${q.options.map((opt, i) => {
              let cls = '';
              if (result != null) {
                if (i === q.answer) cls = 'is-correct';
                else if (i === ear.selected) cls = 'is-wrong';
              }
              return `<button type="button" class="option-btn ${cls}" data-ear-answer="${i}" ${result != null ? 'disabled' : ''}><span class="opt-mark">${q.options.length === 2 ? esc(opt) : String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span>${result != null && i === q.answer ? `<span class="opt-check">${icon('check')}</span>` : ''}</button>`;
            }).join('')}
          </div>
          ${result != null ? `<div class="feedback-card ${result ? 'is-correct' : 'is-wrong'}">
            <div class="fb-head">${icon(result ? 'sparkles' : 'bulb')}<b>${result ? '听对了' : '再听一次就更有把握'}</b></div>
            <p>${esc(q.explain)}</p>
            <div class="fb-actions"><button type="button" class="btn btn-soft btn-sm" data-ear-play>${icon('play')} 再听对照</button><button type="button" class="btn btn-primary btn-sm" data-ear-next>下一题 ${icon('arrowRight')}</button></div>
          </div>` : `<p class="micro-note rv-hint">耳训不记入课程完成；答错会作为“耳训”错因记入错题本，方便回来看。</p>`}
        </div>
      </section>
      <aside class="rv-side">
        <section class="rv-card">
          <h3>${icon('headphones')} 三种耳训练什么？</h3>
          <ul class="rv-tips">
            <li><b>高低</b>：只比较第二声更尖还是更沉，对应第 1 课的听辨方向。</li>
            <li><b>音程</b>：数两个音相隔三度、五度还是八度，对应第 15 课。</li>
            <li><b>时值</b>：哪个声音持续更久，对应第 2、9 课的“拍点与长短”。</li>
            <li>耳训可以天天来，一轮只需一两分钟。</li>
          </ul>
        </section>
        <section class="rv-card rv-card-soft">
          <h3>${icon('info')} 为什么答错还要记下来？</h3>
          <p class="micro-note">错题本不是档案罪证。它只是提醒你：哪类线索最容易溜走？下次在课里听到它，你会更快认出来。</p>
        </section>
      </aside>
    </div>`;
  }

  function errorsHTML() {
    const errs = store.state.progress.errors || [];
    const types = ['all', ...ERR_TYPES.map(([id]) => id).filter((x) => x !== 'all')];
    const shown = errs.filter((e) => (errorFilter === 'all' || e.type === errorFilter) && (showResolved || !e.resolved));
    const counts = {};
    errs.forEach((e) => { counts[e.type] = (counts[e.type] || 0) + 1; });
    return `<div class="rv-errors-layout">
      <section class="rv-panel">
        <div class="rv-error-tools">
          <div class="filter-chips">
            ${ERR_TYPES.map(([id, label]) => `<button type="button" class="filter-chip ${errorFilter === id ? 'is-on' : ''}" data-err-filter="${id}" aria-pressed="${errorFilter === id}">${label}<small>${id === 'all' ? errs.length : (counts[id] || 0)}</small></button>`).join('')}
          </div>
          <label class="rv-resolved-toggle"><input type="checkbox" data-show-resolved ${showResolved ? 'checked' : ''}> 显示已订正</label>
        </div>
        ${shown.length ? `<div class="rv-error-list">${shown.map((e) => {
          const l = e.lessonId ? getLesson(e.lessonId) : null;
          return `<div class="rv-error-row ${e.resolved ? 'is-resolved' : ''}">
            <span class="rv-err-ico">${icon(ERR_ICONS[e.type] || 'target')}</span>
            <div class="rv-err-copy">
              <div class="rv-err-head"><span class="tag tag-soft">${esc(e.type)}</span><b>${esc(e.skill || (l ? l.title : '练习'))}</b><small>${formatWhen(e.at)}</small></div>
              <p>${esc(e.detail || '')}</p>
              <div class="rv-err-actions">
                ${l ? `<a class="link-btn" href="#/learn/${l.id}">${icon('book')} 回看第 ${l.id} 课</a>` : ''}
                <button type="button" class="link-btn" data-err-toggle="${esc(e.id)}">${e.resolved ? `${icon('refresh')} 标记为未订正` : `${icon('check')} 已订正，收起来`}</button>
              </div>
            </div>
          </div>`;
        }).join('')}</div>` : `<div class="home-empty compact">${icon('check')}<p>${errs.length ? (showResolved ? '目前没有错题记录。' : '未订正的错题都处理完了。可以勾选“显示已订正”回看，或去耳训里练一练。') : '还没有错题。做了练习或耳训后，答错的地方会带着错因出现在这里。'}</p><div class="rv-empty-actions"><button type="button" class="btn btn-soft btn-sm" data-rv-tab="ear">${icon('headphones')} 去耳训</button><a class="btn btn-ghost btn-sm" href="#/learn/1">${icon('book')} 去第 1 课</a></div></div>`}
      </section>
      <aside class="rv-side">
        <section class="rv-card">
          <h3>${icon('bulb')} 错题本怎么用？</h3>
          <ul class="rv-tips"><li>错题按“音高、顺序、起点、长度、节拍、轨道、输出”分类，对应不同能力。</li><li>“已订正”只是你自己收起来；真正会了的标准，是在同类题里独立做对两次。</li><li>点“回看第 N 课”可以直接带着这道题的印象回去听一遍。</li></ul>
        </section>
      </aside>
    </div>`;
  }

  function draw() {
    view.innerHTML = `<div class="review-page">
      ${headerHTML()}
      ${tabsHTML()}
      <div class="rv-content">${tab === 'review' ? dueListHTML() : tab === 'ear' ? earHTML() : errorsHTML()}</div>
    </div>`;
    app.refreshTopbar();
  }

  function stopAudio() {
    playSeq++;
    try { app.engine.stop(); } catch (_) { /* 忽略 */ }
  }

  function playCurrent() {
    const my = ++playSeq;
    try { app.engine.stop(); } catch (_) { /* 忽略 */ }
    if (tab === 'review' && activeReviewId) {
      const r = (store.state.progress.reviews || []).find((x) => x.id === activeReviewId);
      if (!r) return;
      const q = reviewQuestionFor(r);
      if (!q.events || !q.events.length) return;
      reviewPlayed = true;
      app.engine.play(q.events, { bpm: q.bpm || 84, timeSig: [4, 4], countIn: 0, tailSeconds: 0.7, reverb: 0.12, timbre: timbre() }, {}).then(() => {
        if (my !== playSeq || disposed) return;
        const hint = view.querySelector('.rv-hint');
        if (hint) hint.textContent = '已经听完；再听一遍也可以，然后选择答案。';
      }).catch((err) => { if (my === playSeq && !disposed) app.handleAudioError(err); });
    } else if (tab === 'ear' && ear.question) {
      const q = ear.question;
      app.engine.play(q.events, { bpm: 80, timeSig: [4, 4], countIn: 0, tailSeconds: 0.8, reverb: 0.12, timbre: timbre() }, {}).catch((err) => { if (my === playSeq && !disposed) app.handleAudioError(err); });
    }
  }

  function startReview(id) {
    activeReviewId = id;
    reviewResult = null;
    reviewPlayed = false;
    stopAudio();
    draw();
  }

  function answerReview(idx) {
    const r = (store.state.progress.reviews || []).find((x) => x.id === activeReviewId);
    if (!r || reviewResult) return;
    const q = reviewQuestionFor(r);
    const correct = idx === q.answer;
    if (correct) {
      const updated = passReview(r.id);
      const dueStr = updated ? formatDue(updated.dueAt) : '已安排';
      reviewResult = { reviewId: r.id, correct: true, selected: idx, nextDue: dueStr };
      announce('复习通过');
      toast(`通过复习！下次复习：${dueStr}。`, { type: 'success', duration: 2600 });
    } else {
      const optText = q.options[idx];
      const rightText = q.options[q.answer];
      failReview(r.id, { type: q.errorType || '音高', detail: `第 ${r.lessonId} 课复习「${r.skill || '本课技能'}」：选了「${optText}」，正确是「${rightText}」。${q.explain || ''}`, independent: true });
      reviewResult = { reviewId: r.id, correct: false, selected: idx };
      announce('这次没有通过，已安排再复习');
    }
    touchStreak();
    draw();
  }

  function answerEar(idx) {
    if (!ear.question || ear.correct != null) return;
    const q = ear.question;
    const correct = idx === q.answer;
    ear.selected = idx;
    ear.correct = correct;
    ear.score.total += 1;
    if (correct) ear.score.correct += 1;
    else {
      recordError({
        type: q.errorType || '音高',
        detail: `耳训 · ${EAR_MODES.find(([m]) => m === ear.mode)?.[1] || '耳训'}：选了「${q.options[idx]}」，正确是「${q.options[q.answer]}」。${q.explain || ''}`,
        lessonId: ear.mode === 'duration' ? 2 : 1,
        skill: `耳训 · ${EAR_MODES.find(([m]) => m === ear.mode)?.[1] || '耳训'}`,
        independent: true,
      });
      touchStreak();
    }
    // 小结算时轻微确保存储
    save();
    draw();
  }

  function nextEar() {
    stopAudio();
    ear.question = makeEar(ear.mode);
    ear.selected = null;
    ear.correct = null;
    draw();
    playCurrent();
  }

  function onClick(e) {
    if (disposed) return;
    const t = e.target;
    const tabBtn = t.closest ? t.closest('[data-rv-tab]') : null;
    if (tabBtn) {
      const id = tabBtn.dataset.rvTab;
      if (id !== tab) {
        stopAudio();
        tab = id;
        activeReviewId = null; reviewResult = null;
        draw();
      }
      return;
    }
    if (t.closest('[data-start-review]')) { startReview(t.closest('[data-start-review]').dataset.startReview); return; }
    if (t.closest('[data-rv-back]')) { activeReviewId = null; reviewResult = null; stopAudio(); draw(); return; }
    if (t.closest('[data-rv-play]')) { playCurrent(); return; }
    if (t.closest('[data-rv-stop]')) { stopAudio(); return; }
    const ans = t.closest('[data-rv-answer]');
    if (ans) { answerReview(Number(ans.dataset.rvAnswer)); return; }
    if (t.closest('[data-rv-nextdue]')) {
      const next = getDueReviews()[0];
      if (next) startReview(next.id); else { activeReviewId = null; draw(); }
      return;
    }
    const em = t.closest('[data-ear-mode]');
    if (em) {
      const mode = em.dataset.earMode;
      if (mode !== ear.mode) {
        stopAudio();
        ear.mode = mode; ear.question = null; ear.selected = null; ear.correct = null; ear.score = { correct: 0, total: 0 };
        draw();
        playCurrent();
      }
      return;
    }
    if (t.closest('[data-ear-play]')) { playCurrent(); return; }
    if (t.closest('[data-ear-stop]')) { stopAudio(); return; }
    if (t.closest('[data-ear-next]')) { nextEar(); return; }
    const ea = t.closest('[data-ear-answer]');
    if (ea) { answerEar(Number(ea.dataset.earAnswer)); return; }
    const ef = t.closest('[data-err-filter]');
    if (ef) { errorFilter = ef.dataset.errFilter || 'all'; draw(); return; }
    const et = t.closest('[data-err-toggle]');
    if (et) {
      const res = toggleErrorResolved(et.dataset.errToggle);
      if (res) { toast(res.resolved ? '已订正，收进“显示已订正”里了。' : '已重新标记为未订正。', { type: 'info', duration: 2000 }); draw(); }
      return;
    }
  }

  function onChange(e) {
    if (disposed) return;
    const t = e.target;
    if (t.matches && t.matches('[data-show-resolved]')) {
      showResolved = !!t.checked;
      draw();
    }
  }

  function onHash() { if (!disposed) { /* 页面离开时会清理 */ } }

  if (!ear.question) { ear.question = makeEar('highlow'); }
  draw();
  view.addEventListener('click', onClick);
  view.addEventListener('change', onChange);
  window.addEventListener('hashchange', onHash);

  function cleanup() {
    disposed = true;
    stopAudio();
    view.removeEventListener('click', onClick);
    view.removeEventListener('change', onChange);
    window.removeEventListener('hashchange', onHash);
    try { app.engine.stopAll(); } catch (_) { /* 忽略 */ }
  }
  app.setPageCleanup(cleanup);
  return cleanup;
}
