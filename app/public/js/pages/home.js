// 声芽 · 今天（首页）与课程地图

import { esc, icon, announce, formatWhen, formatDate, formatDue } from '../util.js';
import {
  store, getCompleted, getDueReviews, getUpcomingReviews, chooseDailyPlan, save, touchStreak, findWorkByLesson,
} from '../store.js';
import { UNITS, LESSONS, getLesson, getUnit } from '../data/course.js';
import { DIRECTIONS } from '../music.js';
import { getPlan } from '../data/plans.js';

const pad2 = (n) => String(n).padStart(2, '0');
const UNIT_COLORS = ['#3f7c6a', '#b56a3c', '#7a5ea8', '#c08a2e', '#4f6f9e', '#b2547a', '#2f7f86', '#586b3f'];
const PLAN_LABELS = { 3: '3 分钟 · 轻听一小段', 15: '15 分钟 · 练一课', 30: '30 分钟 · 深一点' };
const ERROR_ICONS = { 音高: 'music', 顺序: 'sliders', 起点: 'flag', 长度: 'clock', 节拍: 'drum', 轨道: 'monitor', 输出: 'volume' };

function errorIcon(type) { return ERROR_ICONS[type] || 'target'; }

function findNextLesson(state) {
  for (const l of LESSONS) if (!getCompleted(l.id)) return l;
  return null;
}

function dailyHTML(state) {
  const daily = state.progress.daily || {};
  const plan = daily.plan || 15;
  const dues = getDueReviews();
  const items = [
    { key: 'review', done: !!daily.didReview, label: '听一遍复习', sub: dues.length ? `${dues.length} 项到期，约 3 分钟` : '有到期复习时才需完成', href: '#/review', ico: 'target' },
    { key: 'lesson', done: !!daily.didLesson, label: '完成一课', sub: '哪怕只做一课 10–20 分钟', href: '#/learn', ico: 'book' },
    { key: 'create', done: !!daily.didCreate, label: '写下四拍或保存作品', sub: '自由写歌 · 或完成一课的保存步骤', href: '#/create', ico: 'edit' },
  ];
  return `<section class="home-card home-daily">
    <div class="home-card-head"><h2>${icon('sun')} 今天的计划</h2><span class="tag tag-soft">${esc(PLAN_LABELS[plan] || PLAN_LABELS[15])}</span></div>
    <div class="plan-switch" role="group" aria-label="每日计划时长">
      ${[3, 15, 30].map((m) => `<button type="button" class="plan-btn ${plan === m ? 'is-on' : ''}" data-plan="${m}" aria-pressed="${plan === m}"><b>${m}</b><span>分钟</span><small>${m === 3 ? '只复习' : m === 15 ? '练一课' : '课+自由写'}</small></button>`).join('')}
    </div>
    <div class="daily-checks">
      ${items.map((it) => `<a class="daily-check ${it.done ? 'is-done' : ''}" href="${it.href}">
        <span class="dc-box">${it.done ? icon('check') : ''}</span>
        <span class="dc-ico">${icon(it.ico)}</span>
        <span class="dc-copy"><b>${esc(it.label)}</b><small>${esc(it.sub)}</small></span>
        <span class="dc-go">${icon('chevronRight')}</span>
      </a>`).join('')}
    </div>
    <p class="micro-note">${plan === 3 ? '今天时间不多？听一遍到期复习就好，明天再接着往下写。' : '时间不够也没关系：计划只是方向，不是打卡任务。进度会自动保存。'}</p>
  </section>`;
}

function reviewsHTML(state) {
  const due = getDueReviews();
  const upcoming = getUpcomingReviews().slice(0, 3);
  const list = due.length ? due : upcoming;
  const isDue = due.length > 0;
  return `<section class="home-card home-reviews">
    <div class="home-card-head"><h2>${icon('target')} ${isDue ? '该复习了' : '稍后的复习'}</h2>${isDue ? `<span class="tag tag-warn">${due.length} 项到期</span>` : '<span class="tag tag-soft">记忆正在变牢</span>'}</div>
    ${list.length ? `<div class="review-mini-list">${list.map((r) => {
      const l = getLesson(r.lessonId);
      return `<a class="review-mini" href="#/review">
        <span class="rm-ico">${icon(isDue ? 'headphones' : 'clock')}</span>
        <span class="rm-copy"><b>第 ${r.lessonId} 课 · ${esc(l ? l.title : r.title)}</b><small>${esc(r.skill || '本课技能')}${isDue ? ' · 现在可复习' : ` · ${formatDue(r.dueAt)}`}</small></span>
        <span class="rm-go">${icon('chevronRight')}</span>
      </a>`;
    }).join('')}</div>` : `<div class="home-empty compact">${icon('sparkles')}<p>还没有复习安排。完成一课后，声芽会在第 2 天、第 4 天、第 7 天前后安排 3 分钟短复习。</p></div>`}
    ${isDue ? `<a class="btn btn-primary btn-sm home-card-cta" href="#/review">${icon('target')} 开始 3 分钟短复习</a>` : `<a class="btn btn-ghost btn-sm home-card-cta" href="#/review">${icon('target')} 去错题与耳训</a>`}
  </section>`;
}

function lastWorkHTML(state, playingId) {
  const works = state.works.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  const w = works[0] || null;
  if (!w) {
    return `<section class="home-card home-lastwork">
      <div class="home-card-head"><h2>${icon('music')} 上次写的</h2></div>
      <div class="home-empty">
        <span class="empty-orbit">${icon('music')}</span>
        <p>还没有作品。完成第 1 课最后一步，就会得到能重听的《第一次四拍》；之后每一课都会往作品夹里放一首。</p>
        <a class="btn btn-soft btn-sm" href="#/learn/1">去第 1 课</a>
      </div>
    </section>`;
  }
  const lesson = w.lessonId ? getLesson(w.lessonId) : null;
  const playing = playingId === w.id;
  return `<section class="home-card home-lastwork">
    <div class="home-card-head"><h2>${icon('music')} 上次写的</h2><span class="tag tag-soft">${esc(w.kind === 'drum' ? '鼓循环' : w.kind === 'chord' ? '和弦 / 和声' : w.kind === 'project' ? '软件跟练记录' : w.kind === 'arrangement' ? '编配' : w.kind === 'mix' ? '混音' : '旋律')}</span></div>
    <div class="lastwork-main">
      <div class="lastwork-art" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="lastwork-copy">
        <b>《${esc(w.title)}》</b>
        <p>${lesson ? `第 ${lesson.id} 课 · ${esc(lesson.title)}` : esc(w.sourceType === 'create' ? '自由写歌' : '作品夹')} · ${formatDate(w.updatedAt || w.createdAt, false)} · ${w.bpm || 80} BPM · ${w.history ? w.history.length : 1} 个版本</p>
        <div class="lastwork-actions">
          <button type="button" class="btn btn-primary btn-sm" data-play-work="${esc(w.id)}">${icon(playing ? 'stop' : 'play')} ${playing ? '停止试听' : '试听这一首'}</button>
          <a class="btn btn-ghost btn-sm" href="#/works">${icon('folder')} 打开作品夹</a>
        </div>
      </div>
    </div>
  </section>`;
}

function nextLessonHTML(state) {
  const next = findNextLesson(state) || getLesson(48);
  const doneAll = !findNextLesson(state);
  const lesson = next;
  const unit = getUnit(lesson.unit);
  const plan = getPlan(lesson.id);
  const lastId = Math.min(48, Math.max(1, Number(state.progress.lastLesson) || lesson.id));
  const resumeLesson = getLesson(lastId) || lesson;
  const target = doneAll ? resumeLesson : lesson;
  const tunit = getUnit(target.unit);
  const w = findWorkByLesson(lesson.id);
  return `<section class="home-next">
    <div class="home-next-glow" aria-hidden="true"></div>
    <div class="home-next-copy">
      <span class="eyebrow">${icon('flag')} ${doneAll ? '48 课全部完成' : '下一课'}</span>
      <h2>${doneAll ? '把学到的，写成你的歌。' : `第 ${target.id} 课 · ${esc(target.title)}`}</h2>
      <p>${doneAll ? '课程地图已经走完。去自由写歌写一首完整的，或回到《毕业作品》改一处、再听一遍。' : esc(target.goal)}</p>
      <div class="home-next-meta">
        <span class="pill">${icon('book')} 第 ${pad2(tunit.id)} 单元 · ${esc(tunit.title)}</span>
        <span class="pill">${icon('clock')} 约 ${plan ? plan.minutes || 15 : 15} 分钟</span>
        <span class="pill">${icon('music')} 成果：${w ? `《${esc(w.title)}》已保存` : `《${esc(target.workTitle || '练习作品')}》`}</span>
      </div>
      <div class="home-next-actions">
        <a class="btn btn-primary" href="#/learn/${target.id}">${doneAll ? `${icon('book')} 回看最近一课` : `${icon('play')} 开始第 ${target.id} 课`} ${icon('arrowRight')}</a>
        <a class="btn btn-ghost" href="#/learn">课程地图</a>
      </div>
    </div>
    <div class="home-next-visual" aria-hidden="true">
      <div class="hnv-sheet">
        <div class="hnv-lines"><i></i><i></i><i></i><i></i><i></i></div>
        <div class="hnv-notes"><span>♪</span><span>♫</span><span>♪</span></div>
        <div class="hnv-label">${esc(unit ? unit.title : '')}</div>
      </div>
    </div>
  </section>`;
}

export function renderHomePage(app) {
  const view = document.getElementById('view');
  let playingId = null;
  let runId = 0;
  let disposed = false;

  function draw() {
    const state = store.state;
    const completedCount = Object.keys(state.progress.completed).filter((k) => Number(k) >= 1 && Number(k) <= 48).length;
    const mastery = Object.values(state.progress.completed).filter((c) => c && c.mastery).length;
    const errs = state.progress.errors || [];
    const unresolved = errs.filter((e) => !e.resolved);
    const kindCount = {};
    unresolved.forEach((e) => { kindCount[e.type] = (kindCount[e.type] || 0) + 1; });
    const topErr = Object.entries(kindCount).sort((a, b) => b[1] - a[1])[0];
    const dir = DIRECTIONS[state.profile.direction] || DIRECTIONS.pop;
    view.innerHTML = `<div class="home-page">
      <section class="home-hero">
        <div class="home-hero-copy">
          <span class="eyebrow">${icon('sparkles')} ${esc(dir.name)} · ${formatDate(Date.now(), false)}</span>
          <h1>今天，也来听一点<br><em>自己的声音</em>。</h1>
          <p>不用一次做很多。听一句、点一下、改一个地方，再听一遍——这就是全部的秘诀。</p>
          <div class="home-hero-stats">
            <div class="stat"><b>${completedCount}<small>/48</small></b><span>完成课程</span></div>
            <div class="stat"><b>${mastery}<small> 课</small></b><span>初步掌握</span></div>
            <div class="stat"><b>${state.works.length}<small> 首</small></b><span>作品夹</span></div>
            <div class="stat"><b>${state.profile.streak ? state.profile.streak.count || 0 : 0}<small> 天</small></b><span>连续练习</span></div>
          </div>
        </div>
        <div class="home-hero-art" aria-hidden="true">
          <div class="hero-disc"><span>♪</span><i></i><i></i><i></i></div>
          <div class="hero-tag">${icon('headphones')} 先听 · 再懂 · 再动手</div>
        </div>
      </section>

      <section class="home-grid">
        <div class="home-col">
          ${nextLessonHTML(state)}
          ${lastWorkHTML(state, playingId)}
          <section class="home-card home-quick">
            <div class="home-card-head"><h2>${icon('sparkles')} 想换个方式练？</h2></div>
            <div class="quick-grid">
              <a class="quick-tile" href="#/create"><span class="qt-ico">${icon('edit')}</span><span><b>自由写歌</b><small>不按课表，直接在时间尺上写四拍</small></span>${icon('chevronRight')}</a>
              <a class="quick-tile" href="#/works"><span class="qt-ico">${icon('folder')}</span><span><b>作品夹</b><small>重听、改一改、导出 MIDI 或 WAV</small></span>${icon('chevronRight')}</a>
              <a class="quick-tile" href="#/cases"><span class="qt-ico">${icon('flask')}</span><span><b>案例实验室</b><small>先猜、再拆、最后自己改写</small></span>${icon('chevronRight')}</a>
              <a class="quick-tile" href="#/software"><span class="qt-ico">${icon('monitor')}</span><span><b>软件跟练</b><small>Cubase Pro 13 与 VOCALOID 7 操作卡</small></span>${icon('chevronRight')}</a>
            </div>
          </section>
        </div>
        <div class="home-col home-col-side">
          ${dailyHTML(state)}
          ${reviewsHTML(state)}
          <section class="home-card home-errors">
            <div class="home-card-head"><h2>${icon('bulb')} 最近要多看一眼</h2>${unresolved.length ? `<a class="link-btn" href="#/review">全部 ${unresolved.length} 个</a>` : ''}</div>
            ${unresolved.length ? `<div class="error-mini-list">${unresolved.slice(0, 3).map((e) => {
              const l = e.lessonId ? getLesson(e.lessonId) : null;
              return `<button type="button" class="error-mini" data-err-lesson="${e.lessonId || ''}"><span class="em-ico">${icon(errorIcon(e.type))}</span><span class="em-copy"><b>${esc(e.type)}${topErr && topErr[0] === e.type ? ' · 近期最常见' : ''}</b><small>${esc(e.skill || (l ? l.title : '练习'))} · ${esc(String(e.detail || '').slice(0, 28))}${String(e.detail || '').length > 28 ? '…' : ''}</small></span>${icon('chevronRight')}</button>`;
            }).join('')}</div>` : `<div class="home-empty compact">${icon('sparkles')}<p>还没有记下需要多看一眼的地方。做练习时答错，声芽会把错因轻轻放进这里，方便你回来再试。</p></div>`}
          </section>
        </div>
      </section>
    </div>`;
  }

  function refreshWorkButton() {
    const btn = view.querySelector('[data-play-work]');
    if (!btn) return;
    const playing = playingId && btn.dataset.playWork === playingId;
    const w = store.state.works.find((x) => x.id === btn.dataset.playWork);
    btn.innerHTML = `${icon(playing ? 'stop' : 'play')} ${playing ? '停止试听' : '试听这一首'}`;
    if (!playing && w) btn.setAttribute('aria-label', `试听《${w.title}》`);
  }

  function stopPlayback() {
    runId++;
    playingId = null;
    try { app.engine.stop(); } catch (_) { /* 忽略 */ }
    refreshWorkButton();
  }

  async function playWork(id) {
    if (playingId === id) { stopPlayback(); return; }
    const w = store.state.works.find((x) => x.id === id);
    if (!w || !w.events || !w.events.length) return;
    stopPlayback();
    const my = ++runId;
    playingId = id;
    refreshWorkButton();
    try {
      await app.engine.play(w.events, {
        bpm: w.bpm || 80, timeSig: w.timeSig || [4, 4], countIn: 0, tailSeconds: 1.3, reverb: 0.16,
        timbre: (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre,
      }, { onEnd: () => { if (my === runId && !disposed) { playingId = null; refreshWorkButton(); } } });
    } catch (err) {
      if (my !== runId) return;
      playingId = null;
      refreshWorkButton();
      app.handleAudioError(err);
    }
  }

  function onClick(e) {
    const planBtn = e.target.closest ? e.target.closest('[data-plan]') : null;
    if (planBtn) {
      chooseDailyPlan(Number(planBtn.dataset.plan));
      save();
      app.rerender();
      return;
    }
    const playBtn = e.target.closest ? e.target.closest('[data-play-work]') : null;
    if (playBtn) { playWork(playBtn.dataset.playWork); return; }
    const errBtn = e.target.closest ? e.target.closest('[data-err-lesson]') : null;
    if (errBtn) {
      const id = Number(errBtn.dataset.errLesson) || 0;
      if (id >= 1 && id <= 48) app.navigate(`#/learn/${id}`);
      else app.navigate('#/review');
      return;
    }
  }

  draw();
  if (store.state.profile.volume == null) app.applyAudioSettings();
  app.refreshTopbar();
  view.addEventListener('click', onClick);

  function cleanup() {
    disposed = true;
    runId++;
    playingId = null;
    view.removeEventListener('click', onClick);
    try { app.engine.stopAll(); } catch (_) { /* 忽略 */ }
  }
  app.setPageCleanup(cleanup);
  return cleanup;
}

/* ============================================================
 * 课程地图
 * ============================================================ */
export function renderLearnIndex(app) {
  const view = document.getElementById('view');
  let disposed = false;
  const state = store.state;
  const completedCount = Object.keys(state.progress.completed).filter((k) => Number(k) >= 1 && Number(k) <= 48).length;
  const mastery = Object.values(state.progress.completed).filter((c) => c && c.mastery).length;
  const next = findNextLesson(state);
  const resumeId = next ? next.id : Math.min(48, Math.max(1, Number(state.progress.lastLesson) || 1));
  const resumeL = getLesson(resumeId);
  const pct = Math.round((completedCount / 48) * 100);

  view.innerHTML = `<div class="learn-index">
    <section class="li-hero">
      <div class="li-hero-copy">
        <span class="eyebrow">${icon('map')} 课程地图 · 8 单元 48 课</span>
        <h1>把“会听”，一步步变成<br><em>“会写”。</em></h1>
        <p>每一课都只有 6 步：先听出差别，再看演示，跟着做一次，关掉提示自己完成一题，把发现用进一句自己的音乐，最后用一句话说清。每课 10–20 分钟，随时可以停。</p>
        <div class="li-hero-actions">
          <a class="btn btn-primary" href="#/learn/${resumeId}">${next ? `${icon('play')} 继续第 ${resumeId} 课` : `${icon('book')} 回看最近一课`} ${icon('arrowRight')}</a>
          <a class="btn btn-ghost" href="#/create">${icon('edit')} 去自由写歌</a>
        </div>
      </div>
      <div class="li-progress-card">
        <div class="li-ring" style="--p:${pct}" role="img" aria-label="课程完成 ${pct}%"><span><b>${completedCount}</b><small>/ 48</small></span></div>
        <div class="li-progress-meta"><b>${next ? `下一课：${next.title}` : '全部 48 课已完成'}</b><span>已完成 ${completedCount} 课 · 初步掌握 ${mastery} 课</span><span class="micro-note">独立完成同一技能两次，或复习通过，就会亮起“初步掌握”。</span></div>
      </div>
    </section>

    <div class="li-legend">
      <span><i class="lg-dot is-done">${icon('check')}</i> 已完成</span>
      <span><i class="lg-dot is-mastery">${icon('star')}</i> 初步掌握</span>
      <span><i class="lg-dot is-work">${icon('music')}</i> 已有作品</span>
      <span><i class="lg-dot is-open">${icon('play')}</i> 可回看</span>
    </div>

    <div class="unit-grid">
      ${UNITS.map((u, ui) => {
        const uLessons = u.lessons.map((id) => getLesson(id));
        const done = u.lessons.filter((id) => getCompleted(id)).length;
        const capWork = findWorkByLesson(u.workLessonId);
        const color = UNIT_COLORS[ui] || '#3f7c6a';
        return `<section class="unit-card" style="--uc:${color}">
          <div class="unit-card-head">
            <div class="unit-num">${u.num}</div>
            <div class="unit-title"><h2>${esc(u.title)}</h2><p>${esc(u.tagline || '')}</p></div>
            <div class="unit-meter" title="${done} / 6 课完成"><b>${done}<small>/6</small></b><span>课完成</span></div>
          </div>
          <div class="unit-bar"><i style="width:${Math.round((done / u.lessons.length) * 100)}%"></i></div>
          <div class="unit-lessons">
            ${uLessons.map((l) => {
              const comp = getCompleted(l.id);
              const w = findWorkByLesson(l.id);
              return `<a class="unit-lesson ${comp ? 'is-done' : ''}" href="#/learn/${l.id}">
                <span class="ul-num">${comp ? icon(comp.mastery ? 'star' : 'check') : pad2(l.id)}</span>
                <span class="ul-copy"><b>第 ${l.id} 课 · ${esc(l.title)}</b><small>${esc(l.goal).slice(0, 46)}${esc(l.goal).length > 46 ? '…' : ''}</small></span>
                <span class="ul-tags">${comp ? `<i class="tag tag-soft">${comp.mastery ? '初步掌握' : comp.skipped ? '已跳过' : '已完成'}</i>` : ''}${w ? `<i class="ul-work" title="已保存作品">${icon('music')}</i>` : ''}</span>
                <span class="ul-go">${icon('chevronRight')}</span>
              </a>`;
            }).join('')}
          </div>
          <div class="unit-capstone">
            <span class="uc-ico">${icon('music')}</span>
            <span class="uc-copy"><small>单元作品</small><b>《${esc(u.workTitle)}》</b></span>
            <span class="uc-state">${capWork ? `${icon('check')} 已保存` : '待完成'}</span>
            <a class="btn btn-ghost btn-sm" href="#/learn/${u.workLessonId}">${capWork ? '回看' : '去这一课'}</a>
          </div>
        </section>`;
      }).join('')}
    </div>

    <section class="li-how" aria-label="一课怎样上">
      <h2>每一课的 6 步节奏</h2>
      <div class="li-steps">
        ${[
          ['1', '盲听对比', '先只靠耳朵，说出差别在哪里'],
          ['2', '看动作演示', '看一遍正确的样子，再回答一个小问题'],
          ['3', '跟做一遍', '带着提示做一次，错了可以重来'],
          ['4', '关掉提示换一题', '独立完成一道同技能的新题'],
          ['5', '用在自己的歌里', '把今天学的用进一句自己的音乐，留下作品'],
          ['6', '一句话总结', '用自己的话说清发现；系统安排之后的短复习'],
        ].map(([n, t, d]) => `<div class="li-step"><span>${n}</span><div><b>${t}</b><small>${d}</small></div></div>`).join('')}
      </div>
      <p class="micro-note">${icon('info')} 软件跟练（第 25–36 课）里的真实 Cubase / VOCALOID 操作由你自己完成并自评；声芽只真实读写你主动导入或导出的 MIDI，不会检测你的软件工程。</p>
    </section>
  </div>`;

  app.refreshTopbar();

  function onClick(e) {
    // 卡片主要是普通链接；保留委托以便未来添加“展开单元”
    const more = e.target.closest ? e.target.closest('[data-noop]') : null;
    if (more) e.preventDefault();
  }
  view.addEventListener('click', onClick);
  function cleanup() {
    disposed = true;
    view.removeEventListener('click', onClick);
  }
  app.setPageCleanup(cleanup);
  void disposed;
  return cleanup;
}
