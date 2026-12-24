// 声芽 · 右栏老师：本地引导 + 可选 AI 老师（默认离线，主动开启并确认数据范围后才提问）

import { esc, icon, openModal, confirmDialog, toast } from './util.js';
import { store, askAI, setSetting } from './store.js';
import { ev, sortEvents, eventsEnd } from './music.js';

const AI_SCOPE_NOTE = '只发送：本题目标、当前音符与时间位置、已试次数、你的提问。不会发送工程文件、用户名、文件路径、截图、录音或历史聊天。';

function stripTags(html) {
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function safeClone(obj) {
  try { return JSON.parse(JSON.stringify(obj == null ? {} : obj)); } catch (_) { return {}; }
}

export class TeacherController {
  constructor(ctx, root) {
    this.ctx = ctx;
    this.root = root;
    this.plan = ctx.plan;
    this.lesson = ctx.lesson;
    this.step = ctx.step;
    this.hintIdx = 0;
    this.altOn = false;
    this.logs = [];
    this.aiBusy = false;
    this.aiAbort = null;
    this.writeOpen = false;
    this.wish = '';
    this.variants = null;
    this.variantNote = '';
    this.playingVariant = null;
    this._hintTimer = null;
    this._flashTimer = null;
    this._logSeq = 0;
    this._onClick = (e) => {
      const t = e.target.closest ? e.target.closest('button') : null;
      if (!t || !this.root.contains(t)) return;
      if (t.dataset.teacher) { this.onTeacher(t.dataset.teacher); return; }
      if (t.dataset.aiAction) { this.handleAIAction(t.dataset.aiAction); return; }
      if (t.hasAttribute('data-ai-toggle')) { this.toggleAI(); return; }
      if (t.hasAttribute('data-ai-cancel')) { this.cancelAI(); return; }
      if (t.dataset.variantPlay != null) { this.playVariant(Number(t.dataset.variantPlay)); return; }
      if (t.hasAttribute('data-wish-submit')) { this.submitWish(); return; }
      if (t.hasAttribute('data-wish-cancel')) { this.closeWrite(); return; }
      if (t.hasAttribute('data-wish-edit')) { this.openWrite();
      }
    };
    this._onKeydown = (e) => {
      if (e.key === 'Enter' && e.target && e.target.matches && e.target.matches('[data-wish-input]')) {
        e.preventDefault();
        this.submitWish();
      }
    };
    this.root.innerHTML = this.template();
    this.root.addEventListener('click', this._onClick);
    this.root.addEventListener('keydown', this._onKeydown);
    this.refreshMeta();
    this.renderLog();
  }

  get eng() { return this.ctx.engineHandle || null; }

  template() {
    return `<div class="teacher-head">
        <div class="teacher-avatar" aria-hidden="true"><span>芽</span></div>
        <div class="teacher-id"><b>老师</b><span class="teacher-mode" data-ai-status>离线 · 本地引导</span></div>
        <button type="button" class="ai-switch" data-ai-toggle role="switch" aria-checked="false" aria-label="AI 老师开关"><span>AI</span><i></i></button>
      </div>
      <div class="teacher-tip" id="teacher-tip" aria-live="polite"></div>
      <div class="teacher-hint" id="teacher-hint" hidden></div>
      <section class="teacher-block">
        <div class="teacher-block-title"><span>本地引导</span><small>随时可用</small></div>
        <div class="teacher-tools">
          <button type="button" class="tool-btn" data-teacher="replay">${icon('play')}<span>再演示一遍</span></button>
          <button type="button" class="tool-btn" data-teacher="rephrase">${icon('refresh')}<span>换个说法</span></button>
          <button type="button" class="tool-btn" data-teacher="stuck">${icon('bulb')}<span>我卡住了</span></button>
          <button type="button" class="tool-btn" data-teacher="answer">${icon('target')}<span>直接看答案</span></button>
        </div>
      </section>
      <section class="teacher-block">
        <div class="teacher-block-title"><span>问老师</span><small data-ai-note>未开启 AI · 本地引导</small></div>
        <div class="teacher-tools teacher-ai-tools">
          <button type="button" class="tool-btn tool-ai" data-ai-action="simpler">${icon('sparkles')}<span>再讲简单点</span></button>
          <button type="button" class="tool-btn tool-ai" data-ai-action="diagnose">${icon('headphones')}<span>听我哪里错了</span></button>
          <button type="button" class="tool-btn tool-ai" data-ai-action="lookup">${icon('monitor')}<span>我在软件里找不到</span></button>
          <button type="button" class="tool-btn tool-ai" data-ai-action="write">${icon('edit')}<span>陪我写</span></button>
        </div>
      </section>
      <div id="ai-write-slot"></div>
      <div class="ai-log" id="ai-log" aria-live="polite"></div>
      <div class="teacher-foot">
        <button type="button" class="skip-learn-btn" data-teacher="skip">${icon('chevronRight')} 跳过已会的内容</button>
        <span>跳过只记为跟练，不会算独立掌握。</span>
      </div>`;
  }

  aiOn() {
    return !!(store.state.settings.aiEnabled && store.state.settings.aiConsent);
  }

  refreshMeta() {
    const on = this.aiOn();
    const status = this.root.querySelector('[data-ai-status]');
    if (status) status.textContent = on ? 'AI 已开启 · 提问时才发送' : '离线 · 本地引导';
    const sw = this.root.querySelector('[data-ai-toggle]');
    if (sw) {
      sw.classList.toggle('is-on', on);
      sw.setAttribute('aria-checked', String(on));
      sw.setAttribute('aria-label', on ? '关闭 AI 老师' : '开启 AI 老师');
    }
    const note = this.root.querySelector('[data-ai-note]');
    if (note) note.textContent = on ? '已开启 · 必要时发送题目与提问' : '未开启 AI · 仍可使用本地引导';
    this.root.classList.toggle('is-ai-on', on);
  }

  altText() {
    const step = this.ctx.step;
    const plan = this.plan;
    return step.alt || plan.altExplain || this.lesson.alt || '换个说法：先把目标读成一句动作——听一听、点一点、改一处，再看结果有没有更接近你想要的声音。';
  }

  refreshTip() {
    const tipEl = this.root.querySelector('#teacher-tip');
    if (!tipEl) return;
    let tip;
    const eng = this.eng;
    try { tip = eng && typeof eng.getTip === 'function' ? eng.getTip() : null; } catch (_) { tip = null; }
    if (!tip) tip = { title: this.ctx.step.title || '老师提示', text: this.ctx.step.brief || this.lesson.goal || '慢慢来，一次只看一个地方。' };
    if (this.altOn) tip = { title: '换个说法', text: this.altText() };
    this._tip = tip;
    tipEl.innerHTML = `<span class="tip-label">${icon('bulb')} ${esc(tip.title || '老师提示')}</span>
      <p>${esc(String(tip.text || '')).replace(/\n/g, '<br>')}</p>
      ${this.altOn ? `<span class="tag tag-soft tip-alt-tag">已切换到另一种说法</span>` : ''}`;
  }

  flashTip(message, ms = 4200) {
    const el = this.root.querySelector('#teacher-hint');
    if (!el) return;
    el.hidden = false;
    el.className = 'teacher-hint is-flash';
    el.innerHTML = `${icon('info')}<span>${esc(message)}</span>`;
    clearTimeout(this._flashTimer);
    this._flashTimer = setTimeout(() => {
      if (el.classList.contains('is-flash')) {
        if (this._lastHint) this.showHint(this._lastHint.title, this._lastHint.text, this._lastHint.tag, true);
        else { el.hidden = true; el.innerHTML = ''; el.className = 'teacher-hint'; }
      }
    }, ms);
  }

  showHint(title, text, tag = '', keep = false) {
    const el = this.root.querySelector('#teacher-hint');
    if (!el) return;
    clearTimeout(this._flashTimer);
    el.hidden = false;
    el.className = 'teacher-hint is-result';
    el.innerHTML = `<div class="th-head"><b>${icon('bulb')} ${esc(title)}</b>${tag ? `<span class="tag tag-soft">${esc(tag)}</span>` : ''}</div>
      <p>${esc(String(text || '')).replace(/\n/g, '<br>')}</p>`;
    if (!keep) this._lastHint = { title, text, tag };
    else this._lastHint = null;
  }

  getStepHints() {
    const step = this.ctx.step;
    if (Array.isArray(step.hints) && step.hints.length) return step.hints.slice();
    return [this.altText(), this.plan.hintFallback || '先只改一个地方，再听或看一次结果。不要同时改三处，那样就听不出是谁在起作用。'];
  }

  onTeacher(action) {
    if (action === 'replay') this.doReplay();
    else if (action === 'rephrase') this.doRephrase();
    else if (action === 'stuck') this.doStuck();
    else if (action === 'answer') this.doAnswer();
    else if (action === 'skip') this.doSkip();
  }

  doReplay() {
    const eng = this.eng;
    if (eng && typeof eng.replay === 'function') {
      try {
        const r = eng.replay();
        if (r && typeof r.catch === 'function') r.catch((err) => this.ctx.handleAudioError(err));
      } catch (err) { this.ctx.handleAudioError(err); }
    } else {
      this.flashTip('这一步没有可重播的演示。再读一遍题目里的动作要求，然后试一次。');
    }
  }

  doRephrase() {
    this.altOn = !this.altOn;
    this.refreshTip();
    if (this.altOn) this.flashTip('换了一种说法。没有新的知识点，只是换一条路理解同一件事。', 3200);
  }

  doStuck() {
    const hints = this.getStepHints();
    this.hintIdx = (this.hintIdx % hints.length) + 1;
    const text = hints[this.hintIdx - 1];
    this.ctx.markHintUsed();
    this.showHint(`提示 ${this.hintIdx} / ${hints.length}`, text, this.ctx.stepIndex === 3 ? '使用提示后，本步记为跟练' : '');
  }

  doAnswer() {
    const eng = this.eng;
    if (!eng || typeof eng.revealAnswer !== 'function') {
      this.flashTip('这一步没有“整句答案”可以亮出。可以先用“我卡住了”看一条提示，再自己试一次。');
      return;
    }
    this.ctx.markAnswerRevealed();
    try {
      const r = eng.revealAnswer();
      if (r && typeof r.then === 'function') {
        r.then(() => { this.refreshTip(); }).catch((err) => { this.flashTip((err && err.message) || '看答案时遇到问题，请再试一次。'); });
      }
    } catch (err) {
      this.flashTip((err && err.message) || '看答案时遇到问题，请再试一次。');
    }
    this.refreshTip();
    setTimeout(() => this.refreshTip(), 60);
    this.flashTip('已亮出答案或正确示范。这一步会记为跟练，下一次复习再自己独立完成。', 4200);
  }

  async doSkip() {
    const lesson = this.lesson;
    const nextId = Number(lesson.id) + 1;
    const ok = await confirmDialog({
      title: '跳过已会的内容？',
      body: `<p>将把《第 ${lesson.id} 课 · ${esc(lesson.title)}》标记为<b>「已会（跟练）」</b>${nextId <= 48 ? `，并前往第 ${nextId} 课` : '，并回到今天'}。</p>
        <p class="micro-note">跳过不会计入独立掌握，之后仍会在复习里遇到本课；本课的作品步骤也不会自动生成作品。随时可以回来重新做。</p>`,
      confirmText: '我已会，跳过本课',
      cancelText: '再想想',
    });
    if (!ok) return;
    this.cancelAI();
    try {
      store.completeLesson(lesson.id, { independent: false, guided: true, skipped: true, selfReported: false, workId: null, skill: lesson.title });
      await store.saveNow();
      toast(`已跳过并记为跟练${nextId <= 48 ? '，前往下一课' : ''}。`, { type: 'info' });
      if (nextId <= 48) this.ctx.navigate(`#/learn/${nextId}`);
      else this.ctx.navigate('#/home');
    } catch (err) {
      toast('跳过记录保存失败，请再试一次。', { type: 'error' });
    }
  }

  toggleAI() {
    if (this.aiOn()) {
      this.cancelAI();
      setSetting('aiEnabled', false);
      setSetting('aiConsent', false);
      store.save();
      this.addLog({ role: 'system', title: 'AI 老师已关闭', text: '已断开 AI 老师。之后的四个入口都只使用本地引导；你的作答和作品没有变化。AI 模型配置由本机服务管理，密钥从未写入网页或学习记录。' });
      this.refreshMeta();
      this.refreshTip();
      return;
    }
    const modal = openModal({
      title: '开启 AI 老师？',
      subtitle: '先确认发送范围',
      size: 'md',
      body: `<div class="consent-body">
        <p>AI 老师默认关闭，声芽本身只做本地判定。开启后，只有当你在右栏点击 <b>再讲简单点 / 听我哪里错了 / 我在软件里找不到 / 陪我写</b> 时，才会向<b>本机 AI 适配服务</b>发出一次请求。</p>
        <div class="consent-cols">
          <div class="consent-col is-send"><h4>${icon('send')} 会发送</h4><ul><li>本课目标与当前步骤的名称</li><li>当前音符、时间位置、已试次数等题目状态</li><li>你主动写下或点击的提问（例如“想要的效果”）</li><li>当前练习里的收和弦/鼓点等状态摘要</li></ul></div>
          <div class="consent-col is-never"><h4>${icon('lock')} 不会发送</h4><ul><li>工程文件、作品夹里的其他作品</li><li>用户名、文件路径、目录名</li><li>截图、录音或麦克风声音</li><li>历史聊天、学习档案或过往问答记录</li></ul></div>
        </div>
        <ul class="consent-notes">
          <li>AI 是否真的可用，取决于本机服务有没有配置模型；未配置、超时或出错时，声芽会保留编辑状态并自动退回本地引导。</li>
          <li>AI 没有实际听到你的声音，回答不会声称听过录音；数值对错仍由本地程序判定。</li>
          <li>模型密钥只保存在本机服务配置里，不写入网页或教学记录。你可以随时在开关处断开，或取消正在等待的请求。</li>
        </ul>
      </div>`,
      footer: `<button type="button" class="btn btn-ghost" data-consent-cancel>暂时不用 AI</button><button type="button" class="btn btn-primary" data-consent-ok autofocus>${icon('check')} 同意这个范围并开启</button>`,
      onMount: (el) => {
        el.querySelector('[data-consent-cancel]').addEventListener('click', () => modal.close());
        el.querySelector('[data-consent-ok]').addEventListener('click', () => {
          setSetting('aiEnabled', true);
          setSetting('aiConsent', true);
          store.save();
          modal.close();
          this.refreshMeta();
          this.addLog({ role: 'system', title: 'AI 老师已开启', text: '同意范围已记录。现在点击四个入口时才会发送题目与提问；如果本机 AI 服务未配置，会自动用本地引导回答。' });
          this.refreshTip();
        });
      },
    });
  }

  cancelAI() {
    if (this.aiAbort) {
      try { this.aiAbort.abort(); } catch (_) { /* 忽略 */ }
    }
  }

  addLog(entry) {
    const item = { id: `lg_${++this._logSeq}`, role: 'assistant', title: '', text: '', ...entry };
    this.logs.push(item);
    if (this.logs.length > 12) this.logs = this.logs.slice(-12);
    this.renderLog();
    return item;
  }

  renderLog() {
    const el = this.root.querySelector('#ai-log');
    if (!el) return;
    if (!this.logs.length) {
      el.innerHTML = `<div class="ai-log-empty">${icon('sparkles')}<span>问老师的回答会显示在这里。离线时使用本地引导；提问与回答只保留在本页，不写入存档。</span></div>`;
      return;
    }
    el.innerHTML = this.logs.map((m) => {
      if (m.role === 'system') {
        return `<div class="ai-msg is-system"><span>${icon('info')} ${esc(m.title)}：${esc(m.text)}</span></div>`;
      }
      if (m.role === 'user') {
        return `<div class="ai-msg is-user"><span class="ai-msg-role">${esc(m.title || '你')}</span><p>${esc(m.text || '').replace(/\n/g, '<br>')}</p></div>`;
      }
      if (m.pending) {
        return `<div class="ai-msg is-assistant is-pending"><span class="ai-msg-role">AI 老师 <i class="ai-spinner" aria-hidden="true"></i></span><p>${esc(m.text || '正在思考…')}</p><button type="button" class="link-btn" data-ai-cancel>${icon('close')} 取消请求</button></div>`;
      }
      const tags = [];
      if (m.ai) tags.push('<span class="tag tag-green">AI 回答</span>');
      if (m.local) tags.push('<span class="tag tag-soft">本地引导</span>');
      if (m.fallback) tags.push('<span class="tag tag-warn">AI 不可用 · 已降级</span>');
      if (m.cancelled) tags.push('<span class="tag tag-soft">已取消</span>');
      return `<div class="ai-msg is-assistant ${m.fallback ? 'is-fallback' : ''}"><span class="ai-msg-role">${esc(m.title || '老师')} ${tags.join('')}</span><p>${esc(m.text || '').replace(/\n/g, '<br>')}</p></div>`;
    }).join('');
    el.scrollTop = el.scrollHeight;
  }

  stripBrief(step) {
    return stripTags(step.brief || '');
  }

  softwareLookup() {
    const step = this.ctx.step;
    const cfg = step.config || {};
    const plan = this.plan;
    if (step.type === 'software') {
      const appName = cfg.app || (cfg.appKey === 'vocaloid' ? 'VOCALOID 7' : 'Cubase Pro 13');
      const steps = cfg.steps || [];
      const lines = [`软件：${appName}。这一步是「${step.title}」，如果在真实软件里找不到，只先做下面这一个动作：`];
      const idx = cfg.mode === 'demo' ? Math.min(this.ctx.session.data?.['s' + this.ctx.stepIndex]?.data?.viewedStep || 0, steps.length - 1) : 0;
      const s = steps[idx] || steps[0];
      if (s) {
        lines.push(`【动作】${s.title}`);
        if (s.menuOriginal) lines.push(`【原文菜单】${s.menuOriginal}`);
        if (s.menuZh) lines.push(`【中文解释】${s.menuZh}`);
        if (s.action) lines.push(`【手上动作】${stripTags(s.action)}`);
        if (s.expected) lines.push(`【预期画面】${stripTags(s.expected)}`);
        if (s.fail) lines.push(`【失败时的退路】${stripTags(s.fail)}`);
        if (s.check) lines.push(`【自评检查】${stripTags(s.check)}`);
      }
      lines.push('找不到时不要一次试很多项：先确认你切换到了正确的软件窗口与工程，再按上面的菜单路径逐级打开。勾选自评只会记作自评，声芽无法检测你的软件。');
      return lines.join('\n');
    }
    if (step.type === 'handoff') {
      const lines = [`这是交接台，不需要在声芽外面找菜单：在页面里点“导入我的 MIDI”或“导出这版 MIDI”就能完成真实的文件读写。`];
      if (cfg.app) lines.push(`如果要带着文件去 ${cfg.app}：先确认文件导出成功，再在对应软件里用导入菜单打开；本页右侧清单里的真实软件操作由你自评。`);
      if (Array.isArray(cfg.checklist)) lines.push(`清单要点：${cfg.checklist.map((c) => typeof c === 'string' ? c : c.label).join('；')}`);
      return lines.join('\n');
    }
    if (plan.softwareHelp) return plan.softwareHelp;
    const isCubaseUnit = this.lesson.unit >= 5 && this.lesson.unit <= 6;
    if (isCubaseUnit) {
      return `这一步本身是在声芽里完成的，不需要同时打开其他软件。如果你正在 ${this.lesson.unit === 5 ? 'Cubase Pro 13' : 'VOCALOID 7'} 里对照练习：先按“窗口标题 / 工程名”确认没有切错窗口，再按当前步骤的“原文菜单 → 中文解释 → 预期画面 → 失败退路”检查一处。软件里默认真实的操作由你自评，声芽只读取你导入的 MIDI。`;
    }
    return `这一步是在声芽里完成的，不需要打开其他软件。如果你指的是页面上的按钮找不到：向上看题目区域，按钮通常紧跟在题目下面。如果是电脑上别的软件的问题，请先切到那个软件窗口，再按“原文菜单 → 中文解释 → 预期画面 → 失败退路”的顺序检查。`;
  }

  localAnswer(action) {
    const step = this.ctx.step;
    const eng = this.eng;
    if (action === 'simpler') {
      let text = step.simpler || this.altText();
      if (!text || text === step.brief) {
        const tip = eng && typeof eng.getTip === 'function' ? eng.getTip() : null;
        text = tip ? tip.text : '把目标读成一句动作：先听一听，再只改一个地方。';
      }
      return { title: '再讲简单点', text, logText: '用更简单的话再讲一遍当前这一步。' };
    }
    if (action === 'diagnose') {
      const diag = eng && typeof eng.getDiagnostics === 'function' ? eng.getDiagnostics() : '当前步骤还没有可诊断的记录。';
      const hint = this.getStepHints()[0] || '';
      return {
        title: '听我哪里错了（本地诊断）',
        text: `本地程序只根据题目和你的提交记录判断，并没有实际听到声音。\n${diag}\n\n下一步先做这一件事：${hint}`,
        logText: '帮我根据当前练习状态，找出最先需要改的地方。',
      };
    }
    if (action === 'lookup') {
      return { title: '我在软件里找不到', text: this.softwareLookup(), logText: '我在软件里找不到下一步操作。' };
    }
    return { title: '老师', text: '', logText: '' };
  }

  buildQuestion(action, wish) {
    if (action === 'simpler') return '请用更生活化的语言，把当前这一步再讲简单一点。先打一个生活里的比方，再给术语；一次只讲一个重点，不要增加新知识。';
    if (action === 'diagnose') return '请根据提供的练习状态，指出最先需要改的一处，并为初学者给出一个可操作的小步骤。不要声称你听到了实际声音，也不要直接给整句答案；若状态不足，请说明需要先听/先看什么。';
    if (action === 'lookup') return `我在 ${this.ctx.step.config?.app || (this.lesson.unit === 6 ? 'VOCALOID 7' : 'Cubase Pro 13')} 里找不到下一步操作。请给一个具体动作：原文菜单（若适用）、中文含义、预期画面，以及找不到时的退路。如果这一步不是真软件操作，请直接告诉我。`;
    if (action === 'write') return `我想达到的效果是：「${wish}」。请先复述你理解的效果，再给两个可试听的改写建议，并说明每个建议改了什么。只提供试听方案，绝不覆盖原稿。`;
    return '请结合当前步骤帮助我。';
  }

  buildContext(action, wish) {
    const eng = this.eng;
    const step = this.ctx.step;
    const engineState = eng && typeof eng.getAIContext === 'function' ? safeClone(eng.getAIContext()) : {};
    const payload = {
      lesson: { id: this.lesson.id, title: this.lesson.title, goal: this.lesson.goal, unit: this.lesson.unit },
      step: {
        index: this.ctx.stepIndex + 1,
        total: this.ctx.flow.length,
        title: step.title || '',
        kind: step.type || '',
        brief: stripTags(step.brief || ''),
        usedHint: !!this.ctx.hintUsed,
        usedAnswer: !!this.ctx.answerRevealed,
      },
      exercise: engineState,
      request: { action, wish: wish || undefined, scope: AI_SCOPE_NOTE },
    };
    // 双保险：剔除任何路径 / 用户 / 历史类字段
    const forbidden = /(path|file|user|name|history|screenshot|record|工程文件|用户名|路径|截图|录音|历史)/i;
    const prune = (obj, depth = 0) => {
      if (depth > 6 || obj == null) return obj;
      if (Array.isArray(obj)) return obj.map((x) => prune(x, depth + 1));
      if (typeof obj === 'object') {
        const out = {};
        for (const [k, v] of Object.entries(obj)) {
          if (k === 'material' || k === 'materialTitle' || k === 'exportPath' || k === 'currentSelection' || k === 'audioFile') continue;
          if (forbidden.test(k)) continue;
          out[k] = prune(v, depth + 1);
        }
        return out;
      }
      return obj;
    };
    return prune(payload);
  }

  async handleAIAction(action) {
    if (action === 'write') { this.openWrite(); return; }
    const local = this.localAnswer(action);
    const titles = { simpler: '再讲简单点', diagnose: '听我哪里错了', lookup: '我在软件里找不到' };
    this.addLog({ role: 'user', title: titles[action] || '提问', text: local.logText });
    if (!this.aiOn()) {
      this.addLog({ role: 'assistant', local: true, title: '本地老师', text: local.text });
      this.showHint(local.title, local.text, '离线本地引导');
      return;
    }
    if (this.aiBusy) { this.flashTip('上一个问题还在等待回答。可以点“取消请求”，或稍等一下。'); return; }
    const ctrl = new AbortController();
    this.aiAbort = ctrl;
    this.aiBusy = true;
    this.refreshMeta();
    const pending = this.addLog({ role: 'assistant', pending: true, title: 'AI 老师', text: '已发送题目目标、当前音符/状态、尝试次数与提问，等待回答…' });
    this.showHint('AI 老师正在思考', '已按你同意的范围发送题目与提问。等待时可以继续编辑或试听，随时可以点“取消请求”。', 'AI');
    try {
      const question = this.buildQuestion(action, null);
      const context = this.buildContext(action, null);
      const answer = await askAI(question, context, { signal: ctrl.signal });
      pending.pending = false;
      pending.ai = true;
      pending.text = answer;
      pending.title = 'AI 老师';
      this.showHint(`AI 老师 · ${titles[action]}`, answer, 'AI 回答');
    } catch (err) {
      pending.pending = false;
      if (err && err.code === 'aborted') {
        pending.cancelled = true;
        pending.text = '已取消这次 AI 请求。题目、作答和作品都没有变化，可以继续用本地引导。';
        this.flashTip('已取消 AI 请求，编辑状态保留。');
      } else {
        pending.fallback = true;
        pending.local = true;
        pending.title = '本地老师';
        pending.text = `AI 服务暂时不可用（${(err && err.message) || '未配置或连接失败'}）。\n\n已自动切换为本地引导：\n${local.text}`;
        this.showHint(`${local.title} · 已降级为本地引导`, local.text, 'AI 不可用');
      }
    } finally {
      if (this.aiAbort === ctrl) this.aiAbort = null;
      this.aiBusy = false;
      this.renderLog();
      this.refreshMeta();
    }
  }

  fallbackVariants() {
    const step = this.ctx.step || {};
    const cfg = step.config || {};
    let base = null;
    const tryList = (list) => {
      if (!base && Array.isArray(list) && list.length) {
        const norm = list.filter((e) => e && Number.isFinite(Number(e.pitch))).map((e) => ({ ...e }));
        if (norm.length) base = sortEvents(norm);
      }
    };
    tryList(cfg.events);
    tryList(cfg.phrase);
    tryList(cfg.target);
    if (cfg.targets && Array.isArray(cfg.targets) && cfg.targets[0]) tryList(cfg.targets[0].target);
    if (cfg.melody && Array.isArray(cfg.melody)) tryList(cfg.melody);
    tryList(this.plan.demoEvents);
    if (!base) {
      base = [ev(60, 0, 1, 0.8, 'melody'), ev(62, 1, 1, 0.8, 'melody'), ev(64, 2, 1, 0.8, 'melody'), ev(60, 3, 1, 0.8, 'melody')];
    }
    base = base.filter((e) => (e.track || 'melody') !== 'drum').slice(0, 12);
    if (!base.length) base = [ev(60, 0, 1, 0.8, 'melody'), ev(64, 1, 1, 0.8, 'melody')];
    const bpm = cfg.bpm || this.plan.bpm || 80;
    const last = base[base.length - 1];
    const A = sortEvents(base.map((e) => (e === last ? { ...e, dur: Number(e.dur || 1) + 0.5 } : { ...e })));
    const B = sortEvents(base.map((e, i) => (i === base.length - 1 ? { ...e, pitch: Math.min(84, Number(e.pitch) + 2) } : { ...e })));
    return [
      { label: `方案 A · 尾音多留一点`, desc: '音高不动，让最后一个音多响一点，收束更从容。', events: A, bpm },
      { label: `方案 B · 结尾抬起两个半音`, desc: '把最后一个音抬高一点，让结尾更有向上的劲。', events: B, bpm },
    ];
  }

  getVariants() {
    const eng = this.eng;
    let list = null;
    try { if (eng && typeof eng.getVariants === 'function') list = eng.getVariants(); } catch (_) { list = null; }
    if (!Array.isArray(list) || list.length < 2 || list.some((v) => !v || !Array.isArray(v.events) || !v.events.length)) {
      const fb = this.fallbackVariants();
      if (Array.isArray(list) && list.length) {
        // 保留一个真实方案，缺的一个用保底方案补齐
        const merged = list.filter((v) => v && Array.isArray(v.events) && v.events.length);
        for (const f of fb) { if (merged.length >= 2) break; merged.push(f); }
        list = merged.slice(0, 2);
      } else list = fb;
    }
    return list.slice(0, 2);
  }

  variantsHTML() {
    if (!Array.isArray(this.variants) || !this.variants.length) return '';
    return `<div class="ai-variants">
      ${this.variants.map((v, i) => `<div class="ai-variant ${this.playingVariant === i ? 'is-playing' : ''}">
        <div class="av-meta"><b>${esc(v.label || `方案 ${String.fromCharCode(65 + i)}`)}</b><small>${esc(v.desc || '')}</small></div>
        <button type="button" class="btn btn-soft btn-sm" data-variant-play="${i}">${icon('play')} 试听</button>
      </div>`).join('')}
      <p class="micro-note">${icon('info')} 这两个方案只用来试听比较，不会覆盖或改动你的原稿。</p>
    </div>`;
  }

  renderWriteSlot() {
    const slot = this.root.querySelector('#ai-write-slot');
    if (!slot) return;
    if (!this.writeOpen) { slot.innerHTML = ''; return; }
    if (!this.variants) {
      slot.innerHTML = `<div class="ai-write-card">
        <div class="aw-head"><b>${icon('edit')} 陪我写</b><small>先说说你想要的效果</small></div>
        <label class="sr-only" for="ai-wish">想要的效果</label>
        <input id="ai-wish" class="text-input" type="text" data-wish-input maxlength="80" placeholder="例如：想让结尾更稳 / 想更活泼 / 想留一点空白" value="${esc(this.wish || '')}">
        <div class="aw-actions"><button type="button" class="btn btn-primary btn-sm" data-wish-submit>生成两个试听方案</button><button type="button" class="btn btn-ghost btn-sm" data-wish-cancel>取消</button></div>
        <p class="micro-note">先说效果，声芽再给两个可试听的方案；无论是否开启 AI，都不会改动原稿。</p>
      </div>`;
    } else {
      slot.innerHTML = `<div class="ai-write-card is-result">
        <div class="aw-head"><b>${icon('edit')} 陪我写</b><small>想要的效果：${esc(this.wish || '')}</small></div>
        ${this.variantsHTML()}
        <div class="aw-actions"><button type="button" class="btn btn-ghost btn-sm" data-wish-edit>重新描述想要的效果</button><button type="button" class="btn btn-ghost btn-sm" data-wish-cancel>收起</button></div>
      </div>`;
    }
    const input = slot.querySelector('[data-wish-input]');
  }

  openWrite() {
    this.writeOpen = true;
    this.wish = this.wish || '';
    this.variants = null;
    this.variantNote = '';
    this.renderWriteSlot();
    const inputNow = this.root.querySelector('[data-wish-input]');
    if (inputNow) setTimeout(() => { if (inputNow.isConnected) inputNow.focus({ preventScroll: true }); }, 30);
    if (!this.logs.length) this.addLog({ role: 'assistant', local: true, title: '陪我写', text: '先告诉我你想要的效果，哪怕只是一句“想更安静”或“想更亮一点”。我会给两个可以试听的方案，绝不改动你的原稿。' });
    else this.addLog({ role: 'assistant', local: true, title: '陪我写', text: '先说说你想要的效果，再点“生成两个试听方案”。我只给试听建议，不会覆盖原稿。' });
  }

  closeWrite() {
    this.writeOpen = false;
    this.writeSlotReset();
    this.renderWriteSlot();
  }

  writeSlotReset() {
    this.variants = null;
    this.playingVariant = null;
  }

  submitWish() {
    const input = this.root.querySelector('[data-wish-input]');
    const wish = String(input ? input.value : this.wish || '').trim();
    if (!wish) { this.flashTip('先说说你想要的效果吧，比如“想更安静一点”或“结尾更稳”。'); if (input) input.focus(); return; }
    this.wish = wish;
    this.variants = this.getVariants();
    this.playingVariant = null;
    this.addLog({ role: 'user', title: '陪我写', text: `我想要的效果：${wish}` });
    const summary = `想要的效果：“${wish}”。下面两个方案只供试听，不改动原稿：\n${this.variants.map((v, i) => `${i === 0 ? 'A' : 'B'} · ${v.label}：${v.desc || '试听比较一下。'}`).join('\n')}\n点“试听”比较它们，再决定要不要自己动手改；无论是否开启 AI，原稿都保持不变。`;
    this.renderWriteSlot();
    this.showHint('陪你写：两个可试听的方案', summary, '只试听 · 不覆盖原稿');
    if (this.aiOn()) {
      this.runWriteAI(wish, summary);
    } else {
      this.addLog({ role: 'assistant', local: true, title: '本地老师', text: summary });
    }
  }

  async runWriteAI(wish, localSummary) {
    if (this.aiBusy) { this.flashTip('上一个 AI 请求还在等待，先取消或等它回答。'); return; }
    const ctrl = new AbortController();
    this.aiAbort = ctrl;
    this.aiBusy = true;
    this.refreshMeta();
    const pending = this.addLog({ role: 'assistant', pending: true, title: 'AI 老师', text: '正在根据你想要的效果，给出两个可试听的改写建议…' });
    try {
      const answer = await askAI(this.buildQuestion('write', wish), this.buildContext('write', wish), { signal: ctrl.signal });
      pending.pending = false; pending.ai = true; pending.text = answer;
      this.showHint('AI 老师 · 陪你写', answer, 'AI 回答 · 只提供建议');
    } catch (err) {
      pending.pending = false;
      if (err && err.code === 'aborted') {
        pending.cancelled = true;
        pending.text = '已取消这次 AI 请求。两个本地试听方案仍可使用，原稿没有变化。';
      } else {
        pending.fallback = true; pending.local = true; pending.title = '本地老师';
        pending.text = `AI 服务暂时不可用（${(err && err.message) || '未配置或连接失败'}）。\n\n已继续使用本地试听方案：\n${localSummary}`;
        this.showHint('陪你写 · 已降级为本地引导', localSummary, 'AI 不可用');
      }
    } finally {
      if (this.aiAbort === ctrl) this.aiAbort = null;
      this.aiBusy = false;
      this.renderLog();
      this.refreshMeta();
    }
  }

  playVariant(idx) {
    const v = this.variants && this.variants[idx];
    if (!v) return;
    this.playingVariant = idx;
    this.renderWriteSlot();
    try {
      const p = this.ctx.engine.play(v.events, {
        bpm: v.bpm || this.ctx.plan.bpm || 80,
        timeSig: v.timeSig || [4, 4],
        timbre: v.timbre || this.ctx.timbre,
        countIn: 0, tailSeconds: 0.6, reverb: 0.12,
        ...(v.opts || {}),
      }, {
        onEnd: () => { if (this.playingVariant === idx) { this.playingVariant = null; this.renderWriteSlot(); } },
      });
      if (p && typeof p.catch === 'function') p.catch((err) => this.ctx.handleAudioError(err));
      this.flashTip(`正在试听${idx === 0 ? '方案 A' : '方案 B'} · 只用于比较，不会覆盖原稿。`, 2800);
      this.addLog({ role: 'assistant', local: true, title: '试听', text: `正在试听${v.label || (idx === 0 ? '方案 A' : '方案 B')}。${v.desc || ''}` });
    } catch (err) {
      this.ctx.handleAudioError(err);
    }
  }

  destroy() {
    this.cancelAI();
    clearTimeout(this._flashTimer);
    if (this._onClick) this.root.removeEventListener('click', this._onClick);
    if (this._onKeydown) this.root.removeEventListener('keydown', this._onKeydown);
  }
}
