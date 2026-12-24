// 声芽 · 反思总结与结课页（含毕业作品交付导出）

import { esc, icon, announce, todayKey } from '../util.js';
import { eventsEnd, midiToName } from '../music.js';
import { finishSolve } from './core.js';
import { exportMidi, exportWav, exportJson } from './exports.js';
import { getWork } from '../store.js';

function formatDueDay(ts) {
  const d = new Date(ts);
  const now = new Date();
  const diff = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  const date = `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
  if (diff <= 0) return `今天（${date}）`;
  if (diff === 1) return `明天（${date}）`;
  if (diff === 2) return `后天（${date}）`;
  return `${diff} 天后（${date}）`;
}

export function mountSummary(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('summary');
  const state = slot.data;
  const minLen = Number(cfg.minLength) || 6;
  if (state.summary == null) state.summary = '';
  if (!Array.isArray(state.usedStarters)) state.usedStarters = [];
  let feedback = state.feedback || null;
  if (ctx.isLessonDone()) state.solved = true;
  if (ctx.isSolved()) state.solved = true;

  function summaryText() { return String(state.summary || '').trim(); }

  function stepsDoneCount() {
    return ctx.flow.slice(0, ctx.flow.length - 1).filter((_, i) => ctx.isSolved(i)).length;
  }

  function bindTextarea() {
    const ta = root.querySelector('[data-summary-input]');
    if (!ta) return;
    ta.addEventListener('input', () => {
      state.summary = ta.value;
      const cnt = root.querySelector('[data-summary-count]');
      if (cnt) cnt.textContent = `已写 ${ta.value.trim().length} 字${ta.value.trim().length < minLen ? `，至少 ${minLen} 字` : '，可以提交了'}`;
      ctx.touch();
    });
  }

  function feedbackHTML() {
    if (!feedback) return '';
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>再写完整一点</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('info')}<b>还不能结课</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  function reflectHTML() {
    const done = stepsDoneCount();
    const total = ctx.flow.length - 1;
    return `<div class="engine summary-engine">
      <div class="reflect-card">
        <div class="reflect-head">
          <span class="task-tag">用一句话总结</span>
          <div class="reflect-progress">${icon('check')} 前面完成了 ${done} / ${total} 步</div>
        </div>
        <h3 class="reflect-prompt">${esc(cfg.prompt || '用一句话说说：这节课你发现了什么？')}</h3>
        ${cfg.recap && cfg.recap.length ? `<div class="recap-list">${cfg.recap.map((r) => `<span>${icon('check')} ${esc(r)}</span>`).join('')}</div>` : ''}
        <div class="starter-row">
          <span class="micro-note">不会开头？点一句，再改成自己的话：</span>
          ${(cfg.starters || ['我学会了…', '我听到…', '下次我想试试…']).map((s, i) => `<button type="button" class="starter-chip" data-starter="${i}">${esc(s)}</button>`).join('')}
        </div>
        <textarea class="text-area summary-text" rows="3" data-summary-input placeholder="${esc(cfg.placeholder || '例如：速度变了，但音高和拍数没有变，所以是“快慢”变了，不是“旋律”变了。')}" ${state.solved ? 'disabled' : ''}>${esc(state.summary || '')}</textarea>
        <div class="reflect-foot">
          <span class="micro-note" data-summary-count>已写 ${summaryText().length} 字${summaryText().length < minLen ? `，至少 ${minLen} 字` : '，可以提交了'}</span>
          <button type="button" class="btn btn-primary btn-lg" data-act="finish-lesson" ${state.solved ? 'disabled' : ''}>完成本课 ${icon('arrowRight')}</button>
        </div>
        <div data-reflect-feedback>${feedbackHTML()}</div>
      </div>
      ${state.solved ? '<div data-completion></div>' : `<div class="reflect-next-hint">${icon('info')} 结课后，这节课会自动留下一个复习点：明天先回忆一次，第 3 天、第 7 天再各巩固一次。随时可以停下来，进度已经保存。</div>`}
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function deliverablesHTML(work) {
    if (!work) return '';
    return `<div class="deliverables-card">
      <div class="deliv-head"><span class="deliv-icon">${icon('folder')}</span><div><b>毕业交付包</b><span>按下方按钮生成并交给本机服务保存；也可以单项导出。</span></div></div>
      <div class="deliv-grid">
        <button type="button" class="deliv-btn" data-deliv="project">${icon('save')} <span><b>工程</b><small>JSON · 结构、音符与说明</small></span></button>
        <button type="button" class="deliv-btn" data-deliv="melody">${icon('music')} <span><b>主旋律 MIDI</b><small>只有 melody 轨</small></span></button>
        <button type="button" class="deliv-btn" data-deliv="backing">${icon('download')} <span><b>伴奏 WAV</b><small>和弦 + 贝斯 + 鼓</small></span></button>
        <button type="button" class="deliv-btn" data-deliv="vocal">${icon('mic')} <span><b>人声 MIDI</b><small>主旋律转为人声导唱轨</small></span></button>
        <button type="button" class="deliv-btn is-primary" data-deliv="mix">${icon('headphones')} <span><b>成品 WAV</b><small>完整混音 + 混响尾巴</small></span></button>
      </div>
      <p class="micro-note">${icon('info')} 离线渲染可能需要几秒钟。“人声 MIDI”由主旋律生成，用于把旋律交给虚拟歌手；真实歌声请在软件里渲染。导出成功后，本机服务会返回保存路径。</p>
    </div>`;
  }

  function completionHTML(res) {
    const comp = res.completion || {};
    const lesson = res.lesson || ctx.lesson;
    const work = res.work;
    const isLast = Number(lesson.id) >= 48;
    const mastery = !!comp.mastery;
    const indCount = comp.independentCount || 0;
    let statusTitle = '本课完成';
    let statusText = '每一步都留下了练习记录。';
    if (comp.skipped) { statusTitle = '已跳过并标记为已会'; statusText = '本课记为跟练；复习时还会遇到它，用来检验是否真的掌握。'; }
    else if (indCount >= 2 || mastery) { statusTitle = '初步掌握'; statusText = '你已经在两道不同的题里独立完成；之后的间隔复习会帮你把它留得更久。'; }
    else if (indCount === 1) { statusTitle = '独立完成 1 / 2'; statusText = '独立题完成了一次。下一次复习通过后，就会升级为“初步掌握”。'; }
    else { statusTitle = '本课完成 · 跟练记录'; statusText = '这次借助了提示或答案，算跟练。下一次复习换一道题，再独立完成一次。'; }
    const nextLessonId = Math.min(48, Number(lesson.id) + 1);
    return `<div class="completion-card" data-completion-card>
      <div class="comp-burst" aria-hidden="true">${icon('sparkles')}</div>
      <p class="comp-kicker">第 ${lesson.id} 课 · ${esc(ctx.unit ? ctx.unit.title : '')}</p>
      <h2 class="comp-title">${esc(lesson.workTitle || lesson.title)} <span>完成了</span></h2>
      <p class="comp-sub">${esc(lesson.goal)}</p>
      <div class="comp-badges">
        <span class="comp-badge ${mastery || indCount >= 2 ? 'is-mastery' : indCount === 1 ? 'is-half' : 'is-guided'}">${icon(indCount >= 2 ? 'star' : 'check')} ${esc(statusTitle)}</span>
        ${comp.selfReported ? '<span class="comp-badge is-self">自评 · 软件操作未被检测</span>' : ''}
        ${comp.guided && indCount >= 1 ? '<span class="comp-badge is-soft">跟练也已完成</span>' : ''}
      </div>
      <p class="comp-status">${esc(statusText)}</p>
      ${work ? `<div class="comp-work">
        <div class="comp-work-icon">${icon('music')}</div>
        <div class="comp-work-meta"><small>本课留下、可以重听的作品</small><b>《${esc(work.title)}》</b><span>${work.events.length} 个音符 · ${work.bpm} BPM</span></div>
        <button type="button" class="btn btn-soft btn-sm" data-act="comp-play">${icon('play')} 试听成果</button>
      </div>` : ''}
      <div class="comp-review">
        <span class="comp-review-icon">${icon('clock')}</span>
        <div><b>下一次复习：${formatDueDay(res.review ? res.review.dueAt : Date.now() + 86400000)}</b><span>之后第 3 天、第 7 天再各复习一次；答错会回到最近一个难点。</span></div>
      </div>
      ${summaryText() || (res.summaryText) ? `<blockquote class="comp-quote">“${esc(summaryText() || res.summaryText || '')}”<footer>—— 你的一句话总结</footer></blockquote>` : ''}
      ${cfg.explain ? `<p class="comp-explain">${esc(cfg.explain)}</p>` : ''}
      ${lesson.id === 48 ? deliverablesHTML(work) : ''}
      <div class="comp-actions">
        <button type="button" class="btn btn-primary" data-act="comp-next">${isLast ? '毕业啦，回到今天' : `下一课：${esc(res.nextTitle || '继续学习')}`} ${icon('arrowRight')}</button>
        <button type="button" class="btn btn-ghost" data-act="comp-home">${isLast ? '打开作品夹' : '回到今天'}</button>
      </div>
    </div>`;
  }

  function bindDeliverables(work) {
    root.querySelectorAll('[data-deliv]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!work) return;
        const kind = btn.dataset.deliv;
        const base = work.title || '毕业作品';
        const events = work.events || [];
        if (btn.disabled) return;
        btn.disabled = true;
        try {
          if (kind === 'project') {
            await exportJson(ctx, `${base}-工程`, {
              app: '声芽', title: work.title, lessonId: work.lessonId, bpm: work.bpm, timeSig: work.timeSig, key: work.key,
              structure: work.structure || null, arrangement: work.arrangement || null, note: work.note || '',
              events, mix: work.mix || null, exportedAt: new Date().toISOString(),
            });
          } else if (kind === 'melody') {
            const melody = events.filter((e) => (e.track || 'melody') === 'melody');
            await exportMidi(ctx, `${base}-主旋律`, melody.length ? melody : events, { bpm: work.bpm, timeSig: work.timeSig, title: `${base} 主旋律` });
          } else if (kind === 'vocal') {
            const melody = events.filter((e) => (e.track || 'melody') === 'melody');
            const vocal = (melody.length ? melody : events.filter((e) => (e.track || 'melody') === 'vocal')).map((e) => ({ ...e, track: 'vocal' }));
            await exportMidi(ctx, `${base}-人声`, vocal, { bpm: work.bpm, timeSig: work.timeSig, title: `${base} 人声导唱` });
          } else if (kind === 'backing') {
            const backing = events.filter((e) => !['melody', 'vocal'].includes(e.track || 'melody'));
            await exportWav(ctx, `${base}-伴奏`, backing.length ? backing : events, { bpm: work.bpm, timeSig: work.timeSig, tailSeconds: 1.8, reverb: 0.14 });
          } else if (kind === 'mix') {
            await exportWav(ctx, `${base}-成品`, events, { bpm: work.bpm, timeSig: work.timeSig, tailSeconds: 2.2, reverb: 0.18 });
          }
        } finally {
          btn.disabled = false;
        }
      });
    });
  }

  function bindCompletion(res) {
    const play = root.querySelector('[data-act="comp-play"]');
    if (play && res.work) {
      play.addEventListener('click', () => {
        try { ctx.playWorkPreview(res.work); } catch (_) { /* 忽略 */ }
      });
    }
    const next = root.querySelector('[data-act="comp-next"]');
    if (next) {
      next.addEventListener('click', () => {
        if (Number(ctx.lesson.id) >= 48) {
          ctx.navigate('#/home');
        } else {
          ctx.goLesson(Number(ctx.lesson.id) + 1);
        }
      });
    }
    const home = root.querySelector('[data-act="comp-home"]');
    if (home) {
      home.addEventListener('click', () => {
        if (Number(ctx.lesson.id) >= 48) ctx.navigate('#/works'); else ctx.navigate('#/home');
      });
    }
    if (Number(ctx.lesson.id) === 48) bindDeliverables(res.work);
  }

  function showCompletion(res) {
    const host = root.querySelector('[data-completion]');
    if (!host) return;
    host.innerHTML = completionHTML(res);
    bindCompletion(res);
    const reflect = root.querySelector('.reflect-card');
    if (reflect) reflect.classList.add('is-complete');
    const footer = root.querySelector('[data-engine-footer]');
    if (footer) footer.innerHTML = '';
  }

  function finishClick() {
    if (state.solved) return;
    const text = summaryText();
    if (text.length < minLen) {
      feedback = { kind: 'info', text: `再写 ${minLen - text.length} 个字就可以了。用自己的话，说清一个发现或一个下一步。` };
      state.feedback = feedback;
      const fb = root.querySelector('[data-reflect-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      const ta = root.querySelector('[data-summary-input]');
      if (ta) ta.focus();
      return;
    }
    const missing = ctx.flow.slice(0, ctx.flow.length - 1).filter((_, i) => !ctx.isSolved(i)).length;
    if (missing > 0) {
      feedback = { kind: 'wrong', text: `前面还有 ${missing} 步没有完成。先在左侧步骤条里回到未完成的步骤，完成后再来总结。` };
      state.feedback = feedback;
      const fb = root.querySelector('[data-reflect-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      return;
    }
    let res;
    try {
      res = ctx.finishLesson({ summaryText: text });
    } catch (err) {
      res = { ok: false, message: err && err.message ? err.message : '结课记录没有保存成功，请再试一次。' };
    }
    if (!res || !res.ok) {
      feedback = { kind: 'wrong', text: (res && res.message) || '结课记录没有保存成功，请再试一次。' };
      state.feedback = feedback;
      const fb = root.querySelector('[data-reflect-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      return;
    }
    state.solved = true;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    announce('本课完成');
    root.innerHTML = reflectHTML();
    bindReflect();
    const host = root.querySelector('[data-completion]');
    if (host) host.innerHTML = completionHTML(res);
    bindCompletion(res);
    const reflect = root.querySelector('.reflect-card');
    if (reflect) reflect.classList.add('is-complete');
    ctx.refreshTeacher();
  }

  function bindReflect() {
    bindTextarea();
    root.querySelectorAll('[data-starter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.solved) return;
        const starter = (cfg.starters || ['我学会了…', '我听到…', '下次我想试试…'])[Number(btn.dataset.starter)] || '';
        const ta = root.querySelector('[data-summary-input]');
        if (!ta) return;
        let base = String(state.summary || '').trim();
        if (!base) base = starter;
        else if (!base.endsWith(starter)) base = `${base}${/[。！？.!?]$/.test(base) ? '' : ' '}${starter}`;
        ta.value = base;
        state.summary = base;
        ta.focus();
        try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (_) { /* 忽略 */ }
        const cnt = root.querySelector('[data-summary-count]');
        if (cnt) cnt.textContent = `已写 ${base.trim().length} 字${base.trim().length < minLen ? `，至少 ${minLen} 字` : '，可以提交了'}`;
        ctx.touch();
      });
    });
    const finish = root.querySelector('[data-act="finish-lesson"]');
    if (finish) finish.addEventListener('click', finishClick);
  }

  function fullRender() {
    root.innerHTML = reflectHTML();
    bindReflect();
    if (state.solved) {
      const res = ctx.finishLesson({ summaryText: summaryText(), revisit: true });
      if (res && res.ok) {
        const host = root.querySelector('[data-completion]');
        if (host) host.innerHTML = completionHTML(res);
        bindCompletion(res);
        const reflect = root.querySelector('.reflect-card');
        if (reflect) reflect.classList.add('is-complete');
        const footer = root.querySelector('[data-engine-footer]');
        if (footer) footer.innerHTML = '';
      } else {
        state.solved = false;
      }
    }
  }

  fullRender();

  return {
    destroy() {},
    replay() {
      const res = ctx.finishLesson({ summaryText: summaryText(), revisit: true });
      if (res && res.ok && res.work) {
        try { ctx.playWorkPreview(res.work); return; } catch (_) { /* 忽略 */ }
      }
      ctx.teacher.flashTip('这一步没有需要重播的演示，写下你的一句话总结就好。');
    },
    revealAnswer() {
      if (state.solved) return;
      // 总结题没有标准答案，给一个示范句并标记为跟练
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      const sample = cfg.sample || '速度变了，但音高和拍数没有变，所以变的是快慢，不是旋律。';
      state.summary = sample;
      ctx.touch();
      const ta = root.querySelector('[data-summary-input]');
      if (ta) ta.value = sample;
      const cnt = root.querySelector('[data-summary-count]');
      if (cnt) cnt.textContent = `已写 ${sample.length} 字，可以提交了（看示范记为跟练）`;
    },
    getTip() {
      if (state.solved) return { title: '这一课完成了', text: '看看下面的复习安排，然后带着今天的一个发现去休息或做作品吧。' };
      return { title: '把发现说成自己的话', text: cfg.tip || '不用写得像教科书。写“我原来以为……现在发现……”或者“下次我想试试……”，都算好总结。' };
    },
    getDiagnostics() {
      return `总结题：${cfg.prompt || ''}\n已写：${summaryText() || '（空）'}\n前面完成步骤：${stepsDoneCount()}/${ctx.flow.length - 1}`;
    },
    getAIContext() {
      return { task: cfg.prompt || '', summary: summaryText(), stepsDone: stepsDoneCount(), totalSteps: ctx.flow.length - 1, usedAnswer: !!state.usedAnswer };
    },
    getVariants() { return null; },
  };
}
