// 声芽 · 学习页：左栏章节与作品进度、中间单步练习台、右栏老师

import { esc, icon, toast, formatDate, formatWhen, announce } from '../util.js';
import { DIRECTIONS } from '../music.js';
import {
  store, getSession, getCompleted, markStepSolved, recordError, completeLesson as storeCompleteLesson,
  save, saveNow, findWorkByLesson, getWork, getDueReviews,
} from '../store.js';
import { getLesson, getUnit, UNITS, LESSONS } from '../data/course.js';
import { getPlan } from '../data/plans.js';
import { mountEngine, engineTypeLabel } from '../engines/index.js';
import { mountLesson1 } from './lesson1.js';
import { TeacherController } from '../teacher.js';
import { openAudioTroubleshoot } from '../audioHelp.js';
import { unbindKeyboards } from '../notation.js';

const pad2 = (n) => String(n).padStart(2, '0');
const ERROR_TYPES = ['音高', '顺序', '起点', '长度', '节拍', '轨道', '输出'];
function normalizeErrorType(type) {
  if (ERROR_TYPES.includes(type)) return type;
  if (type === '节奏') return '节拍';
  if (type === '和声' || type === '调性') return '音高';
  if (type === '音色' || type === '混音') return '输出';
  if (type === '定位') return '起点';
  if (type === '软件') return '轨道';
  return type || '音高';
}

export function lessonActivityLabel(step, idx) {
  if (step && step.activity) return step.activity;
  const map = { 0: '盲听对比', 1: '看动作演示', 2: '跟做一遍', 3: '关掉提示换一题', 4: '用在自己的歌里', 5: '一句话总结' };
  return map[idx] || engineTypeLabel(step && step.type);
}

export function lessonModeLabel(idx) {
  if (idx === 0) return '先听 · 不急着答';
  if (idx === 1) return '先看 · 再动手';
  if (idx === 2) return '带着提示跟做';
  if (idx === 3) return '关掉提示 · 独立一题';
  if (idx === 4) return '用进自己的作品';
  return '反思 · 留下复习点';
}

export function renderLessonPage(app, lessonId) {
  const container = document.getElementById('view');
  let currentCtx = null;
  let currentEngine = null;
  let currentTeacher = null;
  let currentStepIndex = 0;
  let currentLesson = null;
  let disposed = false;
  const openUnits = new Set();

  function cleanupCurrent() {
    if (currentTeacher) {
      try { currentTeacher.destroy(); } catch (_) { /* 忽略 */ }
      currentTeacher = null;
    }
    if (currentEngine) {
      try { currentEngine.destroy(); } catch (err) { console.warn('engine destroy:', err); }
      currentEngine = null;
    }
    if (currentCtx) {
      for (const fn of currentCtx.cleanups) {
        try { fn(); } catch (_) { /* 忽略 */ }
      }
      for (const tr of currentCtx.transports) {
        try { tr.destroy(); } catch (_) { /* 忽略 */ }
      }
      try { unbindKeyboards(currentCtx.stageEl || document); } catch (_) { /* 忽略 */ }
      currentCtx = null;
    }
    try { app.engine.stopAll(); } catch (_) { /* 忽略 */ }
  }

  function leftPanelHTML(lesson, currentIdx) {
    const state = store.state;
    const completedCount = Object.keys(state.progress.completed).filter((k) => Number(k) >= 1 && Number(k) <= 48).length;
    const masteryCount = Object.values(state.progress.completed).filter((c) => c && c.mastery).length;
    const worksCount = state.works.length;
    const capDone = UNITS.filter((u) => state.works.some((w) => Number(w.lessonId) === u.workLessonId)).length;
    const pct = Math.round((completedCount / 48) * 100);
    const unitHtml = UNITS.map((u) => {
      const open = openUnits.has(u.id);
      const unitDone = u.lessons.filter((id) => getCompleted(id)).length;
      return `<section class="syl-unit ${open ? 'is-open' : ''} ${u.id === lesson.unit ? 'is-current' : ''}">
        <button type="button" class="syl-unit-head" data-unit-toggle="${u.id}" aria-expanded="${open}">
          <span class="syl-unit-num">${u.num}</span>
          <span class="syl-unit-title"><b>${esc(u.title)}</b><small>${unitDone} / ${u.lessons.length} 课完成</small></span>
          <span class="syl-unit-chev">${icon('chevronDown')}</span>
        </button>
        ${open ? `<div class="syl-lessons">${u.lessons.map((id) => {
          const l = getLesson(id);
          const done = getCompleted(id);
          const cur = l.id === lesson.id;
          const hasWork = state.works.some((w) => Number(w.lessonId) === l.id);
          return `<button type="button" class="syl-lesson ${cur ? 'is-current' : ''} ${done ? 'is-done' : ''}" data-lesson-open="${l.id}" ${cur ? 'aria-current="true"' : ''}>
            <span class="syl-lesson-num">${done ? icon('check') : pad2(l.id)}</span>
            <span class="syl-lesson-title">${esc(l.title)}</span>
            <span class="syl-lesson-tags">${done && done.mastery ? `<i class="mini-star" title="初步掌握">${icon('star')}</i>` : ''}${hasWork ? `<i class="mini-work" title="有作品">${icon('music')}</i>` : ''}</span>
          </button>`;
        }).join('')}</div>` : ''}
      </section>`;
    }).join('');
    const workHtml = UNITS.map((u) => {
      const done = state.works.some((w) => Number(w.lessonId) === u.workLessonId);
      return `<button type="button" class="wprog-item ${done ? 'is-done' : ''}" data-lesson-open="${u.workLessonId}">
        <span class="wprog-dot">${done ? icon('check') : pad2(u.id)}</span>
        <span class="wprog-meta"><b>《${esc(u.workTitle)}》</b><small>${esc(u.title)}</small></span>
        <span class="wprog-state">${done ? '已完成' : '待完成'}</span>
      </button>`;
    }).join('');
    return `<div class="syl-top">
        <div class="syl-kicker">${icon('book')} 学习地图</div>
        <div class="syl-progress-card">
          <div class="syl-ring" style="--p:${pct}" role="img" aria-label="课程完成度 ${pct}%"><span><b>${completedCount}</b><small>/ 48 课</small></span></div>
          <div class="syl-progress-meta">
            <b>从第一颗音到第一首歌</b>
            <span>已完成 ${completedCount} 课 · 初步掌握 ${masteryCount} 课</span>
            <div class="syl-mini-stats"><span>${icon('folder')} 作品 ${worksCount}</span><span>${icon('music')} 单元作品 ${capDone}/8</span></div>
          </div>
        </div>
      </div>
      <div class="syl-scroll">
        <div class="syl-section-label"><span>8 个单元 · 48 节短课</span><small>课次可自由预览</small></div>
        <div class="syl-units">${unitHtml}</div>
        <div class="syl-section-label syl-work-label"><span>作品进度</span><small>${capDone} / 8 个单元作品</small></div>
        <div class="wprog-list">${workHtml}</div>
        <div class="syl-tip">${icon('info')} 每课约 10–20 分钟，随时可以停下来。进度会自动保存在本机。</div>
      </div>`;
  }

  function draw(stepOverride) {
    cleanupCurrent();
    if (disposed) return;
    const lesson = getLesson(Number(lessonId));
    if (!lesson) {
      container.innerHTML = `<div class="empty-page"><h2>没有找到这一课</h2><p>它可能不在课程地图里。</p><a class="btn btn-primary" href="#/learn">回到课程</a></div>`;
      return;
    }
    const unit = getUnit(lesson.unit);
    const plan = getPlan(lesson.id);
    const flow = (plan && plan.flow) || [];
    const session = getSession(lesson.id);
    let idx = stepOverride == null ? (Number(session.step) || 0) : Number(stepOverride);
    idx = Math.max(0, Math.min(flow.length - 1, Number.isFinite(idx) ? idx : 0));
    const step = flow[idx];
    session.step = idx;
    store.state.progress.lastLesson = lesson.id;
    store.save();
    currentLesson = lesson;
    currentStepIndex = idx;
    if (!openUnits.size) openUnits.add(lesson.unit);
    else openUnits.add(lesson.unit);

    const state = store.state;
    const direction = state.profile.direction || 'pop';
    const timbre = (DIRECTIONS[direction] || DIRECTIONS.pop).timbre;

    container.innerHTML = `<div class="learn-layout">
      <aside class="learn-left" id="learn-left" aria-label="章节与作品进度"></aside>
      <main class="learn-center" id="learn-center">
        <header class="lesson-head" id="lesson-head"></header>
        <div class="collapsed-list" id="collapsed-before"></div>
        <section class="step-card is-active" id="active-step" data-active-step aria-label="当前步骤">
          <header class="step-card-head" id="active-step-head"></header>
          <div class="engine-body" data-engine-body></div>
        </section>
        <div class="collapsed-list" id="collapsed-after"></div>
      </main>
      <aside class="learn-right" id="teacher-panel" aria-label="老师"></aside>
    </div>`;
    const learnLeft = container.querySelector('#learn-left');
    const learnCenter = container.querySelector('#learn-center');
    const lessonHead = container.querySelector('#lesson-head');
    const activeStepEl = container.querySelector('#active-step');
    const activeHeadEl = container.querySelector('#active-step-head');
    const beforeEl = container.querySelector('#collapsed-before');
    const afterEl = container.querySelector('#collapsed-after');
    const teacherRoot = container.querySelector('#teacher-panel');

    const ctx = {
      app, engine: app.engine, state, lesson, unit, plan, flow, step, stepIndex: idx, session, activeStepEl,
      stageEl: activeStepEl, cleanups: [], transports: [],
      direction, timbre,
      engineHandle: null, teacher: null,
      hintUsed: !!session.data[`hint_${idx}`],
      answerRevealed: !!session.data[`ans_${idx}`],
      touch() { store.save(); },
      touchDebounced() { store.save(); },
      getEngineState(type) {
        const key = `s${idx}`;
        const old = session.data[key];
        if (!old || typeof old !== 'object' || !old.data || typeof old.data !== 'object' || (old.type && old.type !== type)) {
          session.data[key] = { type, data: {} };
        }
        return session.data[key];
      },
      isSolved(i = idx) { return !!session.solved[String(i)]; },
      getSolved(i = idx) { return session.solved[String(i)] || null; },
      isLessonDone(id = lesson.id) { return !!store.state.progress.completed[String(id)]; },
      markHintUsed() {
        ctx.hintUsed = true;
        session.data[`hint_${idx}`] = true;
        store.save();
      },
      markAnswerRevealed() {
        ctx.answerRevealed = true;
        session.data[`ans_${idx}`] = true;
        store.save();
      },
      solveStep(record = {}) {
        if (ctx.isSolved()) return ctx.getSolved();
        const usedHint = record.usedHint != null ? !!record.usedHint : ctx.hintUsed;
        const usedAnswer = record.usedAnswer != null ? !!record.usedAnswer : ctx.answerRevealed;
        let independent;
        if (idx === 3) independent = record.independent != null ? !!record.independent : (!usedHint && !usedAnswer && !record.guided);
        else independent = record.independent != null ? !!record.independent : false;
        const clean = { ...record };
        delete clean.usedHint; delete clean.usedAnswer; delete clean.independent; delete clean.guided; delete clean.selfReported;
        const guided = record.guided != null ? !!record.guided : (idx === 2 ? true : (idx === 3 ? (usedHint || usedAnswer) : false));
        const rec = {
          ...JSON.parse(JSON.stringify(clean)),
          usedHint, usedAnswer, independent, guided,
          selfReported: !!(record.selfReported || plan.selfReported || step.selfReported),
        };
        const saved = markStepSolved(lesson.id, idx, rec);
        updateChrome();
        if (teacher) teacher.refreshTip();
        return saved;
      },
      logError(type, detail, extra = {}) {
        return recordError({
          type: normalizeErrorType(type), detail: String(detail || ''),
          lessonId: lesson.id, skill: step.title || lesson.title,
          independent: idx === 3, ...(extra && typeof extra === 'object' ? extra : {}),
        });
      },
      handleAudioError(err) {
        if (err && err.code === 'unsupported') toast((err && err.message) || '当前浏览器不支持音频播放。', { type: 'error', duration: 4200 });
        try { openAudioTroubleshoot(app.engine); } catch (_) { /* 忽略 */ }
      },
      playOne(pitch, opts = {}) {
        try {
          return app.engine.playOne(pitch, {
            dur: opts.dur == null ? 0.55 : opts.dur, vel: opts.vel == null ? 0.82 : opts.vel,
            instrument: opts.instrument, track: opts.track, timbre: opts.timbre || ctx.timbre,
            reverb: opts.reverb == null ? 0.1 : opts.reverb,
          }).catch((err) => { ctx.handleAudioError(err); });
        } catch (err) { ctx.handleAudioError(err); return Promise.resolve(); }
      },
      saveWork(stepCfg, fields = {}) {
        const workIds = session.data.workIds && typeof session.data.workIds === 'object' ? session.data.workIds : (session.data.workIds = {});
        const existingId = workIds[idx];
        if (existingId) {
          const existing = getWork(existingId);
          if (existing) return existing;
        }
        const title = (stepCfg && stepCfg.saveWork && stepCfg.saveWork.title) || fields.title || lesson.workTitle || `${lesson.title} · 作品`;
        const kind = (stepCfg && stepCfg.saveWork && stepCfg.saveWork.kind) || fields.kind || 'melody';
        const rest = { ...fields };
        delete rest.title; delete rest.kind;
        const work = store.createWork({ ...rest, title, kind, lessonId: lesson.id, sourceType: 'lesson' });
        workIds[idx] = work.id;
        session.data[`work_${idx}`] = work.id;
        if (!session.data.workId) session.data.workId = work.id;
        store.save();
        refreshLeft();
        refreshDropdownWorks(work);
        return work;
      },
      exportFile(name, data, opts) { return store.exportFile(name, data, opts); },
      refreshTeacher() { if (teacher) teacher.refreshTip(); },
      navigate(hash) { app.navigate(hash); },
      goLesson(id) { app.navigate(`#/learn/${id}`); },
      findLatestWork(pred) { return store.state.works.find(pred) || null; },
      playWorkPreview(work) {
        if (!work || !work.events || !work.events.length) return;
        app.engine.play(work.events, {
          bpm: work.bpm || 80, timeSig: work.timeSig || [4, 4], countIn: 0, tailSeconds: 1.4,
          reverb: 0.16, timbre: ctx.timbre, loop: false,
        }, {}).catch((err) => ctx.handleAudioError(err));
      },
      finishLesson(record = {}) {
        const lessonKey = String(lesson.id);
        const existing = getCompleted(lesson.id);
        const getReview = () => store.state.progress.reviews.find((r) => r.lessonId === lesson.id) || null;
        const getWorkFor = () => {
          const comp = getCompleted(lesson.id);
          if (comp && comp.workId) { const w = getWork(comp.workId); if (w) return w; }
          const candidates = store.state.works.filter((w) => Number(w.lessonId) === lesson.id).sort((a, b) => b.updatedAt - a.updatedAt);
          if (candidates.length) return candidates[0];
          const ids = Object.values(session.data.workIds || {});
          for (const id of ids.reverse()) { const w = getWork(id); if (w) return w; }
          return null;
        };
        const makeResult = (completion, review) => {
          const nextL = lesson.id < 48 ? getLesson(lesson.id + 1) : null;
          const work = getWorkFor();
          return {
            ok: true, completion, review, work, lesson, unit,
            summaryText: session.data.summaryText || record.summaryText || '',
            nextTitle: nextL ? `${pad2(nextL.id)} ${nextL.title}` : '', nextLessonId: nextL ? nextL.id : null,
          };
        };
        if (existing) {
          if (record.summaryText) { session.data.summaryText = record.summaryText; store.save(); }
          updateChrome();
          return makeResult(existing, getReview());
        }
        const missing = [];
        for (let i = 0; i < flow.length - 1; i++) if (!ctx.isSolved(i)) missing.push(i + 1);
        if (missing.length) {
          return { ok: false, message: `还有第 ${missing.join('、')} 步没有完成，先回到前面的步骤完成它，再来结课。` };
        }
        const lastIndex = flow.length - 1;
        if (!ctx.isSolved(lastIndex)) {
          ctx.solveStep({
            usedAnswer: record.usedAnswer != null ? record.usedAnswer : ctx.answerRevealed,
            guided: record.guided,
            independent: record.independent != null ? record.independent : undefined,
            selfReported: record.selfReported,
          });
        }
        const solved3 = session.solved['3'] || null;
        const independent = record.independent != null
          ? !!record.independent
          : !!(solved3 && solved3.independent && !solved3.usedAnswer && !solved3.usedHint && !solved3.guided);
        const selfReported = !!(plan.selfReported || record.selfReported || (solved3 && solved3.selfReported));
        const summaryText = record.summaryText || session.data.summaryText || '';
        if (summaryText) session.data.summaryText = summaryText;
        session.data.completedAt = Date.now();
        store.save();
        const work = getWorkFor();
        const out = storeCompleteLesson(lesson.id, {
          independent, guided: !independent, selfReported,
          workId: work ? work.id : null, skill: lesson.title || step.title,
        });
        // completeLesson 会把 review 存在 state 里；同时把 workId 写入
        save();
        updateChrome();
        if (teacher) teacher.refreshTip();
        if (teacher) teacher.flashTip(`第 ${lesson.id} 课完成！已安排${formatReviewDue(out.review)}的短复习。`, 4800);
        return makeResult(out.completion, out.review);
      },
    };
    currentCtx = ctx;

    let teacher = null;

    function updateChrome() {
      lessonHead.innerHTML = lessonHeadHTML(lesson, unit, plan, idx, flow);
      activeHeadEl.innerHTML = activeStepHeadHTML(lesson, plan, step, idx, flow);
      beforeEl.innerHTML = flow.slice(0, idx).map((s, i) => collapsedRowHTML(s, i, flow)).join('');
      afterEl.innerHTML = flow.slice(idx + 1).map((s, k) => collapsedRowHTML(s, idx + 1 + k, flow)).join('');
      refreshLeft();
      try { document.title = '声芽'; } catch (_) { /* 忽略 */ }
    }

    function refreshLeft() {
      learnLeft.innerHTML = leftPanelHTML(lesson, idx);
    }
    function refreshDropdownWorks(work) {
      // 作品进度与章节里的“有作品”小标记在左侧面板，重新渲染即可
      refreshLeft();
    }

    function collapsedRowHTML(s, i, fl) {
      const done = ctx.isSolved(i);
      const locked = i > idx && !done;
      const clickable = done || i < idx;
      return `<button type="button" class="collapsed-step ${done ? 'is-done' : ''} ${i < idx ? 'is-past' : 'is-future'} ${clickable ? 'is-clickable' : ''}" data-goto-step="${i}" ${locked ? 'disabled' : ''} aria-label="步骤 ${i + 1} ${esc(s.title)}${done ? '，已完成' : locked ? '，未解锁' : ''}">
        <span class="cs-index">${done ? icon('check') : locked ? icon('lock') : (i + 1)}</span>
        <span class="cs-main"><b>${esc(s.title)}</b><small>步骤 ${i + 1} / ${fl.length} · ${esc(lessonActivityLabel(s, i))}</small></span>
        <span class="cs-tail">${done ? (i < idx ? '已完成 · 点击回看' : '已完成') : locked ? '先完成上一步' : '待开始'}${clickable ? icon('chevronRight') : ''}</span>
      </button>`;
    }

    function goStep(n) {
      const target = Math.max(0, Math.min(flow.length - 1, Number(n) || 0));
      if (target === idx) return;
      draw(target);
    }
    ctx.setStep = goStep;
    ctx.goStep = goStep;
    ctx.goNext = () => {
      if (idx < flow.length - 1) draw(idx + 1);
    };

    // 事件委托：章节与作品
    learnLeft.addEventListener('click', (e) => {
      const target = e.target.closest ? e.target.closest('button') : null;
      if (!target) return;
      if (target.dataset.unitToggle != null) {
        const id = Number(target.dataset.unitToggle);
        if (openUnits.has(id)) openUnits.delete(id); else openUnits.add(id);
        refreshLeft();
        return;
      }
      if (target.dataset.lessonOpen != null) {
        const id = Number(target.dataset.lessonOpen);
        if (id === lesson.id) return;
        ctx.navigate(`#/learn/${id}`);
      }
    });
    // 事件委托：词语卡与折叠步骤
    learnCenter.addEventListener('click', (e) => {
      const termBtn = e.target.closest ? e.target.closest('[data-term]') : null;
      if (termBtn) {
        const term = termBtn.dataset.term;
        if (term && typeof app.openVocab === 'function') app.openVocab(term, { engine: ctx.engine, timbre: ctx.timbre });
        return;
      }
      const stepBtn = e.target.closest ? e.target.closest('[data-goto-step]') : null;
      if (stepBtn && !stepBtn.disabled) {
        const i = Number(stepBtn.dataset.gotoStep);
        if (Number.isFinite(i) && i !== idx) {
          goStep(i);
        }
      }
    });

    updateChrome();
    // 右栏老师：先建控制器，再挂载练习引擎
    teacher = new TeacherController(ctx, teacherRoot);
    ctx.teacher = teacher;
    currentTeacher = teacher;
    let engineObj = null;
    try {
      engineObj = (lesson.id === 1 && step.type === 'lesson1') ? mountLesson1(ctx, step) : mountEngine(ctx, step);
    } catch (err) {
      console.error('练习引擎加载失败：', err);
      const body = activeStepEl.querySelector('[data-engine-body]');
      if (body) {
        body.innerHTML = `<div class="engine"><div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>这一步没有成功打开</b></div><p>练习组件遇到了一个错误：${esc(err && err.message ? err.message : '未知错误')}。你的进度没有丢失，可以点左下角章节回到其他步骤，或刷新页面再试。</p></div></div>`;
      }
      engineObj = {
        destroy() {}, replay() {}, getTip() { return { title: '这一步没有成功打开', text: '请刷新页面再试；你的进度已经保存。' }; },
        getDiagnostics() { return '练习组件加载失败。'; }, getAIContext() { return {}; }, getVariants() { return null; },
      };
    }
    currentEngine = engineObj;
    ctx.engineHandle = engineObj;
    teacher.refreshTip();
    window.scrollTo(0, 0);
  }

  function dispose() {
    disposed = true;
    cleanupCurrent();
  }

  draw(undefined);
  return dispose;
}

function formatReviewDue(review) {
  if (!review) return '明天';
  const d = new Date(review.dueAt);
  const now = new Date();
  const diffDays = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  if (diffDays <= 0) return '今天';
  if (diffDays === 1) return '明天';
  return `${diffDays} 天后（${d.getMonth() + 1} 月 ${d.getDate()} 日）`;
}

function lessonHeadHTML(lesson, unit, plan, idx, flow) {
  const state = store.state;
  const comp = getCompleted(lesson.id);
  const vocab = Array.isArray(lesson.vocab) ? lesson.vocab : [];
  const mins = plan.minutes || 15;
  return `<div class="lesson-crumb">
      <span class="crumb-unit">第 ${pad2(unit.id)} 单元 · ${esc(unit.title)}</span>
      <span class="crumb-sep">/</span>
      <span>第 ${lesson.id} 课</span>
      ${comp ? `<span class="tag ${comp.mastery ? 'tag-green' : 'tag-soft'}">${comp.mastery ? icon('star') + ' 初步掌握' : comp.skipped ? '已跳过 · 跟练' : '已完成'}</span>` : ''}
    </div>
    <div class="lesson-title-row">
      <h1 class="lesson-title"><span class="lesson-num">${pad2(lesson.id)}</span>${esc(lesson.title)}</h1>
      <div class="lesson-meta-pills">
        <span class="pill">${icon('clock')} 建议 ${mins} 分钟 · 随时可停</span>
        <span class="pill pill-accent">步骤 ${idx + 1} / ${flow.length}</span>
      </div>
    </div>
    <p class="lesson-goal">${icon('target')} <span>${esc(lesson.goal)}</span></p>
    <div class="lesson-vocab-row">
      <span class="vocab-label">${icon('volume')} 本课新词 · 点一下听例子</span>
      <div class="vocab-chips">${vocab.map((term) => `<button type="button" class="term-chip" data-term="${esc(term)}">${icon('volume', 'ico-xs')}<span>${esc(term)}</span></button>`).join('')}</div>
    </div>
    <div class="lesson-prereq-row">
      <span>${icon('info')} 先修：${esc(lesson.prereq || '无需先修，零基础也可以开始')}</span>
      <span class="dot">·</span>
      <span>${icon('music')} 本课成果：可重听的《${esc(lesson.workTitle || '练习作品')}》</span>
    </div>`;
}

function activeStepHeadHTML(lesson, plan, step, idx, flow) {
  const modeClass = idx === 3 ? 'is-independent' : idx === 2 ? 'is-guided' : idx === 4 ? 'is-apply' : idx === 5 ? 'is-summary' : 'is-listen';
  return `<div class="step-kicker">
      <span class="step-badge">步骤 ${idx + 1} / ${flow.length}</span>
      <span class="step-kind">${esc(lessonActivityLabel(step, idx))}</span>
      <span class="step-mode ${modeClass}">${esc(lessonModeLabel(idx))}</span>
    </div>
    <h2 class="step-title">${esc(step.title || '')}</h2>
    ${step.brief ? `<p class="step-brief">${esc(step.brief)}</p>` : ''}`;
}
