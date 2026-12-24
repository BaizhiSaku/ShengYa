// 声芽 · 应用外壳与路由：离线优先，无构建步骤

import {
  $, $$, esc, icon, toast, openModal, confirmDialog, closeAllModals, formatWhen, formatDate, announce,
} from './util.js';
import {
  store, initStore, flushOnUnload, setDirection, setVolumePercent, setSetting, save, saveNow,
  chooseDailyPlan, touchStreak, exportTextBackup, importBackupObject, resetLearningProgress, clearAllData,
  getDueReviews, getCompleted,
} from './store.js';
import { AudioEngine } from './audio.js';
import { DIRECTIONS } from './music.js';
import { getVocabExample, VOCAB, getLesson } from './data/course.js';
import { openAudioTroubleshoot } from './audioHelp.js';
import { renderWelcomePage } from './pages/welcome.js';
import { renderHomePage, renderLearnIndex } from './pages/home.js';
import { renderLessonPage } from './lessons/lessonView.js';
import { renderCreatePage } from './pages/create.js';
import { renderWorksPage } from './pages/works.js';
import { renderReviewPage } from './pages/review.js';
import { renderCasesPage } from './pages/cases.js';
import { renderSoftwarePage } from './pages/software.js';

const APP_AI_SCOPE = '只发送：本题目标、当前音符与时间位置、已试次数、主动输入的提问。不会发送工程、用户名、路径、截图、录音或历史聊天。';

class App {
  constructor() {
    this.engine = new AudioEngine();
    this.disposePage = null;
    this.routeToken = 0;
    this.currentRoute = null;
  }

  async init() {
    try {
      await initStore();
    } catch (err) {
      console.error('初始化失败', err);
      const appEl = $('#app');
      if (appEl) appEl.innerHTML = `<div class="empty-page"><h2>声芽没有成功启动</h2><p>${esc(err && err.message ? err.message : '读取存档失败')}</p><p>请刷新页面重试。你的本地进度可能仍然保存在这个浏览器里。</p></div>`;
      return;
    }
    this.applyAudioSettings();
    this.buildShell();
    window.addEventListener('hashchange', () => this.route());
    window.addEventListener('pagehide', () => flushOnUnload());
    window.addEventListener('beforeunload', () => flushOnUnload());
    window.addEventListener('unhandledrejection', (e) => {
      console.error('未处理的异步错误', e.reason);
      const message = (e.reason && e.reason.message) || '发生了一个小问题';
      // 音频错误已经在各自组件处理，这里只提示非音频的意外
      if (!/AudioContext|audio|播放|声音|not allowed|suspended/i.test(String(message))) {
        toast(`遇到一点问题：${String(message).slice(0, 80)}`, { type: 'error', duration: 4000 });
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) flushOnUnload();
    });
    this.route();
    if (!store.state.profile.onboarded) announce('欢迎来到声芽。先选择你的声音方向，再听听今天要做的十秒音乐。');
  }

  /* ---------- 外壳 ---------- */
  buildShell() {
    const appEl = $('#app');
    appEl.innerHTML = `<div class="app-shell">
      <header class="topbar" id="topbar">
        <a class="brand" href="#/home" aria-label="回到声芽首页">
          <span class="brand-mark" aria-hidden="true">芽</span>
          <span class="brand-word"><b>声芽</b><small>从第一颗音到第一首歌</small></span>
        </a>
        <nav class="main-nav" id="main-nav" aria-label="主导航">
          <a class="nav-link" href="#/home" data-nav="home">${icon('home')}<span>今天</span></a>
          <a class="nav-link" href="#/learn" data-nav="learn">${icon('book')}<span>课程</span></a>
          <a class="nav-link" href="#/create" data-nav="create">${icon('edit')}<span>自由写歌</span></a>
          <a class="nav-link" href="#/works" data-nav="works">${icon('folder')}<span>作品夹</span></a>
          <a class="nav-link" href="#/review" data-nav="review">${icon('target')}<span>错题与耳训</span><i class="nav-dot" id="nav-due-dot" hidden></i></a>
          <a class="nav-link" href="#/cases" data-nav="cases">${icon('flask')}<span>案例实验室</span></a>
          <a class="nav-link" href="#/software" data-nav="software">${icon('monitor')}<span>软件跟练</span></a>
        </nav>
        <div class="top-actions">
          <button type="button" class="icon-btn top-audio" data-top="audio" aria-label="音量与音色" title="音量与音色">${icon('volume')}<span class="top-vol" id="top-vol">32%</span></button>
          <button type="button" class="ai-chip" id="top-ai" data-top="ai" aria-label="AI 老师状态" title="AI 老师状态"><i></i><span>AI 关</span></button>
          <button type="button" class="icon-btn" data-top="settings" aria-label="设置" title="设置">${icon('settings')}</button>
        </div>
      </header>
      <main id="view" class="view" tabindex="-1"></main>
      <footer class="app-footer" id="app-footer">
        <span>${icon('sparkles')} 离线可用</span>
        <span>进度与作品保存在本机；需要分享时可在设置里导出备份。</span>
      </footer>
    </div>`;
    $('#topbar').addEventListener('click', (e) => {
      const btn = e.target.closest ? e.target.closest('[data-top]') : null;
      if (!btn) return;
      if (btn.dataset.top === 'audio') this.openAudioSettings();
      else if (btn.dataset.top === 'settings') this.openSettings();
      else if (btn.dataset.top === 'ai') this.openAIPanel();
    });
    this.refreshTopbar();
  }

  refreshTopbar() {
    if (!store.state) return;
    const state = store.state;
    const nav = document.querySelectorAll('#main-nav [data-nav]');
    const active = this.currentRoute ? this.currentRoute.nav : '';
    nav.forEach((a) => {
      const on = a.dataset.nav === active;
      const entering = on && !a.classList.contains('is-active');
      a.classList.toggle('is-active', on);
      if (entering) requestAnimationFrame(() => {
        const rail = a.parentElement;
        if (!rail) return;
        const item = a.getBoundingClientRect(), box = rail.getBoundingClientRect();
        if (item.left < box.left) rail.scrollLeft += item.left - box.left;
        if (item.right > box.right) rail.scrollLeft += item.right - box.right;
      });
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const vol = $('#top-vol'); if (vol) vol.textContent = `${Math.round(state.profile.volume)}%`;
    const due = getDueReviews().length;
    const dot = $('#nav-due-dot');
    if (dot) { dot.hidden = due <= 0; dot.textContent = due > 99 ? '99+' : String(due); dot.title = `${due} 个复习到期`; }
    const ai = $('#top-ai');
    if (ai) {
      const on = !!(state.settings.aiEnabled && state.settings.aiConsent);
      ai.classList.toggle('is-on', on);
      ai.querySelector('span').textContent = on ? 'AI 开' : 'AI 关';
      ai.title = on ? 'AI 老师已开启（提问时才发送）' : 'AI 老师关闭，本地引导可用';
    }
    const avatarSet = state.profile.onboarded;
    $('#app').classList.toggle('is-welcome', !avatarSet);
  }

  applyAudioSettings() {
    const state = store.state;
    if (!state) return;
    const dir = DIRECTIONS[state.profile.direction] || DIRECTIONS.pop;
    this.engine.setVolume((Number(state.profile.volume) || 0) / 100);
    this.engine.setTimbre(dir.timbre);
    this.refreshTopbar();
  }

  handleAudioError(err) {
    if (err && err.code === 'unsupported') {
      toast('当前浏览器不支持音频播放，可以试试较新的 Chrome、Edge 或 Firefox。', { type: 'error', duration: 4800 });
    }
    openAudioTroubleshoot(this.engine, { onRecovered: () => toast('声音回来了，可以继续练习。', { type: 'success' }) });
  }

  setPageCleanup(fn) {
    this.disposePage = typeof fn === 'function' ? fn : null;
  }

  dispose() {
    if (this.disposePage) {
      try { this.disposePage(); } catch (err) { console.warn('清理页面失败', err); }
      this.disposePage = null;
    }
  }

  navigate(hash) {
    const target = String(hash || '#/home');
    if (location.hash === target) this.route();
    else location.hash = target;
  }

  rerender() {
    this.route();
  }

  parseRoute() {
    const raw = (location.hash || '#/home').replace(/^#\/?/, '');
    const [pathPart, queryPart] = raw.split('?');
    const seg = pathPart.split('/').filter(Boolean);
    const query = {};
    if (queryPart) {
      queryPart.split('&').forEach((kv) => {
        const [k, v] = kv.split('=');
        if (k) query[decodeURIComponent(k)] = decodeURIComponent(v || '');
      });
    }
    return { seg, query };
  }

  route() {
    if (!store.state) return;
    closeAllModals();
    this.dispose();
    const token = ++this.routeToken;
    const { seg, query } = this.parseRoute();
    const state = store.state;
    let route = { nav: 'home', render: null, title: '声芽' };
    let view = seg[0] || 'home';
    if (!state.profile.onboarded || view === 'welcome') {
      route = { nav: '', title: '欢迎来到声芽', render: () => renderWelcomePage(this) };
    } else if (view === 'learn') {
      const lid = Number(seg[1]);
      if (Number.isFinite(lid) && lid >= 1 && lid <= 48 && getLesson(lid)) {
        route = { nav: 'learn', title: `第 ${lid} 课 · ${getLesson(lid).title}`, render: () => renderLessonPage(this, lid) };
      } else {
        route = { nav: 'learn', title: '课程地图', render: () => renderLearnIndex(this) };
      }
    } else if (view === 'create') {
      route = { nav: 'create', title: '自由写歌', render: () => renderCreatePage(this) };
    } else if (view === 'works') {
      route = { nav: 'works', title: '作品夹', render: () => renderWorksPage(this) };
    } else if (view === 'review') {
      route = { nav: 'review', title: '错题与耳训', render: () => renderReviewPage(this) };
    } else if (view === 'cases') {
      route = { nav: 'cases', title: '案例实验室', render: () => renderCasesPage(this, query) };
    } else if (view === 'software') {
      route = { nav: 'software', title: '软件跟练', render: () => renderSoftwarePage(this) };
    } else {
      route = { nav: 'home', title: '今天', render: () => renderHomePage(this) };
    }
    this.currentRoute = route;
    this.refreshTopbar();
    document.title = '声芽';
    const viewEl = $('#view');
    if (viewEl) {
      try {
        const ret = route.render();
        if (typeof ret === 'function') this.setPageCleanup(ret);
      } catch (err) {
        console.error('页面渲染失败', err);
        viewEl.innerHTML = `<div class="empty-page"><h2>这个页面遇到了一点问题</h2><p>${esc(err && err.message ? err.message : '未知错误')}</p><div class="empty-actions"><button type="button" class="btn btn-primary" id="route-retry">再试一次</button><a class="btn btn-ghost" href="#/home">回到今天</a></div></div>`;
        const retry = document.getElementById('route-retry');
        if (retry) retry.addEventListener('click', () => this.route());
        this.setPageCleanup(null);
      }
    }
    try { window.scrollTo({ top: 0, behavior: 'instant' }); } catch (_) { window.scrollTo(0, 0); }
    refreshOnReturn();
    const tokenCheck = setTimeout(() => { if (token !== this.routeToken) return; this.refreshTopbar(); }, 0);
    void tokenCheck;
  }

  /* ---------- 新词卡 ---------- */
  openVocab(term, opts = {}) {
    const entry = VOCAB[term];
    if (!entry) { toast('这个词语卡暂时没有找到。', { type: 'info' }); return; }
    const example = getVocabExample(term);
    let modal = null;
    modal = openModal({
      title: `词语卡 · ${term}`,
      subtitle: '点一下听例子',
      size: 'sm',
      className: 'vocab-modal',
      body: `<div class="vocab-card">
        <div class="vocab-term-row"><span class="vocab-sprout">${icon('volume')}</span><h3>${esc(term)}</h3></div>
        <p class="vocab-def">${esc(entry.def)}</p>
        <div class="vocab-example">
          <div class="vocab-ex-head"><span>${icon('headphones')} 听一个声音例子</span><span class="tag tag-soft">新词试听</span></div>
          <p class="micro-note">${example && example.bpm ? `约 ${example.bpm} BPM · 40 秒内听完 · 不写入作业记录` : '这个词主要靠听感受'}</p>
          <button type="button" class="btn btn-primary btn-sm" data-vocab-play>${icon('play')} 试听这个词的例子</button>
        </div>
        <p class="vocab-foot">${icon('bulb')} 关闭后回到原来的练习，不会改变你的进度或答案。</p>
      </div>`,
      footer: `<button type="button" class="btn btn-ghost" data-modal-close>知道了，回到练习</button>`,
      onMount: (el) => {
        const btn = el.querySelector('[data-vocab-play]');
        if (btn) btn.addEventListener('click', () => {
          if (!example || !example.events || !example.events.length) {
            toast('这个词没有固定的声音例子，可以回到练习里听它出现的样子。', { type: 'info' });
            return;
          }
          const timbre = (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre;
          const exOpts = { ...(example.opts || {}) };
          const playOpts = {
            bpm: example.bpm || 80, timeSig: [4, 4], countIn: 0, tailSeconds: 0.6,
            reverb: exOpts.reverb == null ? 0.12 : exOpts.reverb, timbre, ...exOpts,
          };
          announce(`正在试听词语：${term}`);
          this.engine.play(example.events, playOpts, {}).catch((err) => {
            if (err && err.code === 'unsupported') this.handleAudioError(err);
            else openAudioTroubleshoot(this.engine);
          });
        });
        if (opts && opts.autoplay) setTimeout(() => { const b = el.querySelector('[data-vocab-play]'); if (b) b.click(); }, 60);
      },
    });
    void modal;
  }

  /* ---------- 音量与音色 ---------- */
  openAudioSettings() {
    const state = store.state;
    const dirs = Object.values(DIRECTIONS);
    openModal({
      title: '音量与音色',
      subtitle: '先把耳朵放在舒服的位置',
      size: 'md',
      className: 'settings-modal',
      body: `<div class="settings-section">
          <div class="settings-row">
            <label for="audio-vol" class="settings-label">${icon('volume')} 总音量 <b id="audio-vol-read">${Math.round(state.profile.volume)}%</b></label>
            <input type="range" id="audio-vol" class="range" min="0" max="100" step="1" value="${Math.round(state.profile.volume)}" aria-label="总音量">
            <p class="micro-note">建议先调到刚好能听清、不刺耳的位置。左下角“重新启用并试听”可以检查声音。</p>
          </div>
          <div class="settings-sub-title">练习音色（整个应用一起换）</div>
          <div class="dir-radio-grid" role="group" aria-label="音色方向">
            ${dirs.map((d) => `<button type="button" class="dir-radio ${state.profile.direction === d.id ? 'is-on' : ''}" data-audio-dir="${d.id}" aria-pressed="${state.profile.direction === d.id}">
              <span class="dir-glyph" style="--d:${d.color}">${d.id === 'piano' ? icon('music') : d.id === 'band' ? icon('drum') : icon('sparkles')}</span>
              <span><b>${esc(d.name)}</b><small>${esc(d.desc)}</small></span>
              <span class="dir-check">${state.profile.direction === d.id ? icon('check') : ''}</span>
            </button>`).join('')}
          </div>
        </div>`,
      footer: `<button type="button" class="btn btn-ghost" data-modal-close>关闭</button><button type="button" class="btn btn-soft" data-audio-test>${icon('play')} 试听 Do → Sol</button><button type="button" class="btn btn-primary" data-audio-reenable>${icon('refresh')} 重新启用并试听</button>`,
      onMount: (el, modal) => {
        const slider = el.querySelector('#audio-vol');
        const read = el.querySelector('#audio-vol-read');
        slider.addEventListener('input', () => {
          const val = Number(slider.value) || 0;
          read.textContent = `${val}%`;
          setVolumePercent(val);
          this.engine.setVolume(val / 100);
          this.refreshTopbar();
        });
        el.querySelectorAll('[data-audio-dir]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.audioDir;
            setDirection(id);
            this.applyAudioSettings();
            el.querySelectorAll('[data-audio-dir]').forEach((b) => {
              const on = b.dataset.audioDir === id;
              b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on));
              b.querySelector('.dir-check').innerHTML = on ? icon('check') : '';
            });
            toast(`已换成「${(DIRECTIONS[id] || DIRECTIONS.pop).name}」音色`, { type: 'success' });
            save();
          });
        });
        el.querySelector('[data-audio-test]').addEventListener('click', () => {
          this.playTestPair();
        });
        el.querySelector('[data-audio-reenable]').addEventListener('click', async () => {
          try {
            await this.engine.reenable();
            await this.playTestPair();
            toast('音频已重新启用。', { type: 'success' });
          } catch (err) {
            openAudioTroubleshoot(this.engine);
          }
        });
        void modal;
      },
    });
  }

  async playTestPair() {
    try {
      const seq = [
        { pitch: 60, start: 0, dur: 0.75, vel: 0.82, track: 'melody' },
        { pitch: 67, start: 1.0, dur: 0.95, vel: 0.82, track: 'melody' },
      ];
      await this.engine.play(seq, { bpm: 80, timeSig: [4, 4], countIn: 0, tailSeconds: 0.4, reverb: 0.12, timbre: (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre }, {});
    } catch (err) {
      openAudioTroubleshoot(this.engine);
    }
  }

  /* ---------- 设置 ---------- */
  openSettings() {
    const state = store.state;
    const dirs = Object.values(DIRECTIONS);
    let modal = null;
    modal = openModal({
      title: '设置',
      subtitle: '声音、AI 与学习存档',
      size: 'lg',
      className: 'settings-modal',
      body: `<div class="settings-grid">
        <section class="settings-section">
          <h3 class="settings-title">${icon('music')} 练习方向与音量</h3>
          <div class="dir-radio-grid compact" role="group" aria-label="练习方向">
            ${dirs.map((d) => `<button type="button" class="dir-radio ${state.profile.direction === d.id ? 'is-on' : ''}" data-set-dir="${d.id}" aria-pressed="${state.profile.direction === d.id}">
              <span class="dir-glyph" style="--d:${d.color}">${d.id === 'piano' ? icon('music') : d.id === 'band' ? icon('drum') : icon('sparkles')}</span>
              <span><b>${esc(d.name)}</b><small>${esc(d.short)}</small></span>
              <span class="dir-check">${state.profile.direction === d.id ? icon('check') : ''}</span>
            </button>`).join('')}
          </div>
          <div class="settings-row">
            <label for="set-vol" class="settings-label">${icon('volume')} 总音量 <b id="set-vol-read">${Math.round(state.profile.volume)}%</b></label>
            <input type="range" id="set-vol" class="range" min="0" max="100" step="1" value="${Math.round(state.profile.volume)}" aria-label="总音量">
          </div>
        </section>

        <section class="settings-section">
          <h3 class="settings-title">${icon('sparkles')} AI 老师</h3>
          <p class="micro-note">AI 默认关闭，关着时右栏的四个入口仍可用本地引导回答。开启前必须同意数据范围：${esc(APP_AI_SCOPE)}</p>
          <div class="settings-ai-row">
            <span class="ai-state-pill" id="set-ai-pill">${state.settings.aiEnabled && state.settings.aiConsent ? 'AI 老师已开启' : 'AI 老师关闭'}</span>
            <button type="button" class="btn ${state.settings.aiEnabled && state.settings.aiConsent ? 'btn-ghost' : 'btn-soft'} btn-sm" id="set-ai-toggle">${state.settings.aiEnabled && state.settings.aiConsent ? '断开 AI 老师' : '开启 AI 老师（先确认范围）'}</button>
          </div>
          <div class="ai-consent-mini" id="set-ai-consent" hidden>
            <p>开启后，只有你在学习页右栏主动点击“再讲简单点 / 听我哪里错了 / 我在软件里找不到 / 陪我写”时，才会向本机 AI 服务发送题目目标、当前音符与时间位置、尝试次数和你的提问。模型密钥由本机服务保存，不写入网页或学习存档；可随时断开或取消请求。</p>
            <button type="button" class="btn btn-primary btn-sm" id="set-ai-consent-ok">同意数据范围并开启</button>
          </div>
        </section>

        <section class="settings-section">
          <h3 class="settings-title">${icon('save')} 备份与迁移</h3>
          <p class="micro-note">进度、作品与历史都在你的存档里。导出备份是一个 JSON 文件；导入会替换当前存档，请先导出备份。</p>
          <div class="settings-btn-row">
            <button type="button" class="btn btn-soft btn-sm" id="set-backup-export">${icon('download')} 导出备份</button>
            <label class="btn btn-ghost btn-sm file-btn">${icon('upload')} 导入备份<input type="file" id="set-backup-import" accept=".json,application/json" hidden></label>
          </div>
          <p class="micro-note" id="set-backup-note"></p>
        </section>

        <section class="settings-section is-danger">
          <h3 class="settings-title">${icon('refresh')} 重新开始</h3>
          <div class="settings-btn-row">
            <button type="button" class="btn btn-ghost btn-sm" id="set-reset-progress">重置学习进度（保留作品）</button>
            <button type="button" class="btn btn-danger btn-sm" id="set-clear-all">清除全部数据</button>
          </div>
          <p class="micro-note">重置进度会清空课程完成、复习、错题和打卡记录；作品夹会保留。清除全部数据包括作品、草稿和设置，且不可恢复。</p>
        </section>
      </div>`,
      footer: `<span class="micro-note settings-version">离线优先，你主动导入/导出的文件才离开本机</span><button type="button" class="btn btn-primary" data-modal-close>完成</button>`,
      onMount: (el) => {
        el.querySelectorAll('[data-set-dir]').forEach((btn) => btn.addEventListener('click', () => {
          const id = btn.dataset.setDir;
          setDirection(id);
          this.applyAudioSettings();
          el.querySelectorAll('[data-set-dir]').forEach((b) => {
            const on = b.dataset.setDir === id;
            b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on));
            b.querySelector('.dir-check').innerHTML = on ? icon('check') : '';
          });
          save();
        }));
        const vol = el.querySelector('#set-vol');
        const volRead = el.querySelector('#set-vol-read');
        vol.addEventListener('input', () => {
          const val = Number(vol.value) || 0;
          volRead.textContent = `${val}%`;
          setVolumePercent(val);
          this.engine.setVolume(val / 100);
          this.refreshTopbar();
        });
        const pill = el.querySelector('#set-ai-pill');
        const toggle = el.querySelector('#set-ai-toggle');
        const consent = el.querySelector('#set-ai-consent');
        const refreshAI = () => {
          const on = !!(state.settings.aiEnabled && state.settings.aiConsent);
          pill.textContent = on ? 'AI 老师已开启' : 'AI 老师关闭';
          pill.classList.toggle('is-on', on);
          toggle.textContent = on ? '断开 AI 老师' : '开启 AI 老师（先确认范围）';
          toggle.className = `btn ${on ? 'btn-ghost' : 'btn-soft'} btn-sm`;
          consent.hidden = true;
          this.refreshTopbar();
        };
        toggle.addEventListener('click', () => {
          const on = !!(state.settings.aiEnabled && state.settings.aiConsent);
          if (on) {
            setSetting('aiEnabled', false); setSetting('aiConsent', false);
            save();
            refreshAI();
            toast('已断开 AI 老师。之后的四个入口只用本地引导。', { type: 'info' });
          } else {
            consent.hidden = false;
            consent.scrollIntoView({ block: 'nearest' });
          }
        });
        el.querySelector('#set-ai-consent-ok').addEventListener('click', () => {
          setSetting('aiEnabled', true); setSetting('aiConsent', true);
          save();
          refreshAI();
          toast('AI 老师已开启。只有你点击右栏的口时才发送题目与提问。', { type: 'success' });
        });
        el.querySelector('#set-backup-export').addEventListener('click', async () => {
          const note = el.querySelector('#set-backup-note');
          try {
            const res = await exportTextBackup();
            note.textContent = res && res.ok ? `备份已导出：${res.path}` : (res && res.fallback ? '本机导出服务不可用，已通过浏览器下载备份文件。' : '备份没有导出成功，请再试一次。');
          } catch (err) { note.textContent = `导出失败：${err.message || '请再试一次'}`; }
        });
        const importInput = el.querySelector('#set-backup-import');
        importInput.addEventListener('change', async () => {
          const file = importInput.files && importInput.files[0];
          if (!file) return;
          try {
            const text = await file.text();
            const obj = JSON.parse(text);
            const ok = await confirmDialog({
              title: '导入备份并替换当前存档？',
              body: `<p>将用 <b>${esc(file.name)}</b> 替换当前学习进度、作品与设置。</p><p class="micro-note">此操作不可撤销。导入后页面会自动刷新。</p>`,
              confirmText: '导入并替换', cancelText: '先不导入', danger: true,
            });
            if (!ok) { importInput.value = ''; return; }
            const res = await importBackupObject(obj);
            if (res && res.ok === false) throw new Error(res.message || '备份格式无法识别');
            toast('备份已导入，正在刷新…', { type: 'success' });
            setTimeout(() => { closeAllModals(); location.reload(); }, 500);
          } catch (err) {
            toast(`导入失败：${err.message || '请确认这是声芽导出的备份 JSON'}`, { type: 'error', duration: 4200 });
            importInput.value = '';
          }
        });
        el.querySelector('#set-reset-progress').addEventListener('click', async () => {
          const ok = await confirmDialog({
            title: '重置学习进度？',
            body: '<p>将清空 48 课完成情况、复习安排、错题、打卡和案例进度；<b>作品夹与自由写歌草稿会保留</b>。设置与 AI 开关不变。</p><p class="micro-note">重置后从课程地图重新开始，已保存的作品仍可重听。</p>',
            confirmText: '确认重置进度', cancelText: '取消', danger: true,
          });
          if (!ok) return;
          resetLearningProgress();
          await saveNow();
          toast('学习进度已重置，作品仍保留。', { type: 'success' });
          closeAllModals();
          this.navigate('#/home');
          this.rerender();
        });
        el.querySelector('#set-clear-all').addEventListener('click', async () => {
          const first = await confirmDialog({
            title: '清除全部数据？',
            body: '<p>这会删除本机存档中的<b>全部内容</b>：学习进度、作品、历史版本、自由写歌草稿、设置、AI 开关与打卡记录。</p><p class="micro-note">此操作不可恢复。建议先关闭并导出一份备份。</p>',
            confirmText: '我了解，继续', cancelText: '取消', danger: true,
          });
          if (!first) return;
          const second = await confirmDialog({
            title: '最后确认：真的要清空吗？',
            body: '<p>清除后无法找回。声芽会回到首次欢迎页，所有作品也会消失。</p>',
            confirmText: '清除全部并回到欢迎页', cancelText: '还是算了', danger: true,
          });
          if (!second) return;
          try {
            await clearAllData();
            toast('全部数据已清除。', { type: 'info' });
            closeAllModals();
            location.hash = '#/welcome';
            location.reload();
          } catch (err) {
            toast(`清除失败：${err.message || '请再试一次'}`, { type: 'error' });
          }
        });
        void modal;
      },
    });
  }

  openAIPanel() {
    const state = store.state;
    const on = !!(state.settings.aiEnabled && state.settings.aiConsent);
    openModal({
      title: 'AI 老师状态',
      subtitle: on ? '已开启 · 提问时才发送' : '已关闭 · 本地引导仍可用',
      size: 'sm',
      body: `<div class="ai-info-card">
        <div class="ai-info-head"><span class="ai-orb ${on ? 'is-on' : ''}"></span><b>${on ? 'AI 老师已开启' : 'AI 老师已关闭'}</b></div>
        <p>学习页右栏的四个入口（再讲简单点 / 听我哪里错了 / 我在软件里找不到 / 陪我写）始终可用。${on ? '开启时，点击入口才会向本机 AI 适配服务发送题目与提问。' : '关闭时，它们直接用本地引导回答，不联网。'}</p>
        <p class="micro-note">${esc(APP_AI_SCOPE)}</p>
        <p class="micro-note">AI 是否可用取决于本机服务是否配置了模型；失败会自动降级为本地引导，不会改动你的作答或作品。可在学习页右栏或设置里开启、断开与取消请求。</p>
        <div class="modal-inline-actions">
          <a class="btn btn-soft btn-sm" href="#/learn/${Math.min(48, Math.max(1, Number(state.progress.lastLesson) || 1))}" data-modal-close>去学习页找老师</a>
          <button type="button" class="btn btn-ghost btn-sm" id="ai-panel-settings">打开设置</button>
        </div>
      </div>`,
      footer: `<button type="button" class="btn btn-primary" data-modal-close>知道了</button>`,
      onMount: (el, modal) => {
        el.querySelector('#ai-panel-settings').addEventListener('click', () => { modal.close(); this.openSettings(); });
      },
    });
  }
}

/* 首页等页面用的小工具：按当前可见路由刷新顶部导航上的到期点 */
function refreshOnReturn() {
  // 顶部状态由 route 渲染后统一刷新一次；此处留给页面内跳转后调用
  if (window.__syaApp) window.__syaApp.refreshTopbar();
}

const app = new App();
window.__syaApp = app;
app.init();
