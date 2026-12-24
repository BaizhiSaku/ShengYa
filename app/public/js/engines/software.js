// 声芽 · 真软件跟练引擎（Cubase Pro 13 / VOCALOID 7，自评边界清晰）
// 以及 handoff：把主旋律 / 完整编配导出为 MIDI，或导入自己的 MIDI 进入作品夹。

import { esc, icon, toast, announce } from '../util.js';
import {
  sortEvents, eventsEnd, normalizeEvents, midiToName, midiToSolfege, ev,
} from '../music.js';
import { parseSMF, midiSummary } from '../midi.js';
import { buildRollHTML, highlightByBeat, setRollPlayhead } from '../notation.js';
import { finishSolve, makeTransport, transportBlockHTML, resetTransports, bindFooter, bindClick } from './core.js';
import { exportMidiFromEvents } from './exports.js';

/* ---------------- 预期画面示意图（HTML/CSS，非真实软件截图） ---------------- */
function mockScreenHTML(kind, appKey, label = '') {
  const appName = appKey === 'vocaloid' ? 'VOCALOID 7' : 'Cubase Pro 13';
  let inner = '';
  const k = kind || 'generic';
  if (k === 'new-project') {
    inner = `<div class="mk-dialog"><div class="mk-dtitle">New Project · 新建工程</div>
      <div class="mk-row"><span>Empty</span><span class="mk-pill is-on">空白工程</span></div>
      <div class="mk-row"><span>Location · 位置</span><code>作品 / …</code></div>
      <div class="mk-row"><span>Project Name</span><span class="mk-input">第一次工程</span></div>
      <div class="mk-btns"><span class="mk-btn">Cancel</span><span class="mk-btn is-primary">Create</span></div></div>`;
  } else if (k === 'studio') {
    inner = `<div class="mk-cols"><div class="mk-side"><span class="is-on">Audio System</span><span>MIDI</span><span>Control Room</span><span>VST Audio System</span></div>
      <div class="mk-main"><div class="mk-row"><span>ASIO Driver</span><span class="mk-select">你的声卡驱动（可用项）</span></div>
      <div class="mk-row"><span>Outputs</span><span class="mk-ok">Stereo Out · 立体声输出 ✓</span></div>
      <div class="mk-row"><span>状态</span><span class="mk-ok">Audio Driver 已连接</span></div></div></div>`;
  } else if (k === 'metronome') {
    inner = `<div class="mk-transport"><span class="mk-play">▶</span><span class="mk-loc">1.1.1.0</span><span class="mk-tempo">90.000 BPM · 4/4</span><span class="mk-metro is-on">♩ 节拍器</span></div>
      <div class="mk-timeline"><span></span><span></span><span class="mk-cursor"></span><span></span></div>
      <div class="mk-rule">节拍器图标亮起，播放时轨道区节拍线随拍点闪动。</div>`;
  } else if (k === 'instrument') {
    inner = `<div class="mk-dialog"><div class="mk-dtitle">Add Track · 添加轨道</div>
      <div class="mk-row"><span>类型</span><span><span class="mk-pill is-on">Instrument</span> <span class="mk-pill">Audio</span> <span class="mk-pill">MIDI</span></span></div>
      <div class="mk-row"><span>音源</span><span class="mk-select">可用钢琴音源（如 HALion Sonic）</span></div>
      <div class="mk-row"><span>预置</span><span class="mk-select">Piano / Grand Piano</span></div></div>
      <div class="mk-keys">${Array.from({ length: 14 }, (_, i) => `<i class="${[1, 3, 6, 8, 10].includes(i % 12) ? 'is-black' : ''}"></i>`).join('')}</div>
      <div class="mk-rule">点虚拟琴键时，轨道电平表跳动并听到钢琴声。</div>`;
  } else if (k === 'keyeditor') {
    inner = `<div class="mk-editor"><div class="mk-side mk-keys-col">${['C5', 'B4', 'A4', 'G4', 'F4', 'E4', 'D4', 'C4'].map((n) => `<span>${n}</span>`).join('')}</div>
      <div class="mk-grid"><div class="mk-bars"><span>第 1 小节</span><span>第 2 小节</span><span>第 3 小节</span></div>
      <div class="mk-notes-row"><span style="left:6%">C4</span><span style="left:27%">D4</span><span style="left:48%">E4</span><span style="left:69%">C4</span></div>
      <div class="mk-snap">吸附：1/4（四分音符） · Quantize 1/4</div></div></div>`;
  } else if (k === 'arrange') {
    const rows = [['旋律', 'melody', 'M S'], ['和弦', 'chord', 'M S'], ['贝斯', 'bass', 'M S'], ['鼓', 'drum', 'M S']];
    inner = `<div class="mk-tracks">${rows.map(([name, cls, ms]) => `<div class="mk-track"><span class="mk-track-name">${name}</span><span class="mk-ms">${ms.split(' ').map((m) => `<i>${m}</i>`).join('')}</span><span class="mk-clip mk-${cls}">片段</span></div>`).join('')}</div>
      <div class="mk-rule">独奏 Solo（S）只听这一轨；静音 Mute（M）让这一轨闭上嘴。</div>`;
  } else if (k === 'export' || k === 'mixdown') {
    inner = `<div class="mk-dialog"><div class="mk-dtitle">${k === 'mixdown' ? 'Export · 导出人声' : 'Audio Mixdown · 音频混音导出'}</div>
      <div class="mk-row"><span>格式</span><span>WAV · 44.100 kHz · 24 bit · Stereo</span></div>
      <div class="mk-row"><span>范围</span><span>Locators L 1.1.1 → R 3.1.1（含混响尾巴）</span></div>
      <div class="mk-row"><span>路径</span><code>作品 / …</code></div>
      <div class="mk-btns"><span class="mk-btn">Cancel</span><span class="mk-btn is-primary">Export</span></div></div>`;
  } else if (k === 'vocalProject') {
    inner = `<div class="mk-tracks"><div class="mk-track"><span class="mk-track-name">Vocal · 人声轨</span><span class="mk-clip mk-vocal">歌手（可用）</span></div>
      <div class="mk-track"><span class="mk-track-name">Audio · 伴奏轨</span><span class="mk-clip mk-audio">伴奏 WAV / 波形</span></div></div>
      <div class="mk-rule">人声轨里是可以编辑的音符与歌词；伴奏轨是一段音频波形。</div>`;
  } else if (k === 'vocalTrack') {
    inner = `<div class="mk-tracks"><div class="mk-track"><span class="mk-track-name">Vocal 1</span><span class="mk-clip mk-vocal">四音片段 · 不重叠</span></div>
      <div class="mk-track"><span class="mk-track-name">Audio 1</span><span class="mk-clip mk-audio">伴奏波形</span></div></div>
      <div class="mk-rule">人声片段里是四个可编辑的音符；播放时伴奏与歌声同时进行。</div>`;
  } else if (k === 'vocalEditor') {
    inner = `<div class="mk-voc-editor"><div class="mk-voc-notes"><span><b>E4</b><i>そ</i></span><span><b>G4</b><i>ら</i></span><span><b>A4</b><i>い</i></span><span><b>G4</b><i>ろ</i></span></div>
      <div class="mk-voc-phon">发音 / 音素：s o · r a · i · r o（以声库实际显示为准）</div>
      <div class="mk-wave"></div></div>`;
  } else if (k === 'lyrics') {
    inner = `<div class="mk-voc-notes mk-long"><span><b>E4</b><i>そ</i></span><span><b>G4</b><i>ら</i></span><span class="is-wide"><b>A4</b><i>い — —</i></span><span><b>G4</b><i>ろ</i></span></div>
      <div class="mk-rule">先给每个音填一个发音单位；再把某个音拉长，检查发音是否跟着延长。</div>`;
  } else if (k === 'breath') {
    inner = `<div class="mk-compare"><div><small>1 连唱</small><div class="mk-wave is-full"></div></div><div><small>2 缩短句尾</small><div class="mk-wave is-short"></div></div><div><small>3 留半拍空白</small><div class="mk-wave is-gap"></div></div></div>
      <div class="mk-rule">三条波形长度不同：留意最后的音怎样收、哪里出现了空白。</div>`;
  } else if (k === 'import') {
    inner = `<div class="mk-dialog"><div class="mk-dtitle">File → Import · 文件 → 导入</div>
      <div class="mk-row"><span>文件</span><code>窗边-主旋律.mid</code></div>
      <div class="mk-row"><span>轨道类型</span><span class="mk-select">Vocal · 所选歌手</span></div>
      <div class="mk-btns"><span class="mk-btn">取消</span><span class="mk-btn is-primary">打开 / 导入</span></div></div>
      <div class="mk-rule">导入后核对：起点是否为第 1 小节、速度与拍号是否一致、音区是否在歌手舒适范围。</div>`;
  } else if (k === 'handoff') {
    inner = `<div class="mk-align"><div class="mk-align-row"><span>主唱人声</span><div><i class="mk-audio" style="width:72%"></i></div></div>
      <div class="mk-align-row"><span>伴奏音频</span><div><i class="mk-audio" style="width:92%"></i></div></div>
      <div class="mk-start-line"></div></div>
      <div class="mk-rule">两条轨道都从同一条起点线（第 1 拍）开始；导出时也选同一个起点。</div>`;
  } else {
    inner = `<div class="mk-transport"><span class="mk-play">▶</span><span class="mk-loc">1.1.1.0</span><span class="mk-tempo">4/4</span></div><div class="mk-rule">按步骤查看左侧菜单与预期画面。</div>`;
  }
  return `<div class="sw-mock app-${appKey || 'cubase'}">
    <div class="mock-titlebar"><span class="mock-dots"><i></i><i></i><i></i></span><b>${esc(appName)}${label ? ` · ${esc(label)}` : ''}</b><em>预期画面示意</em></div>
    <div class="mock-body">${inner}</div>
  </div>`;
}

function boundaryHTML(appKey) {
  const name = appKey === 'vocaloid' ? 'VOCALOID 7' : (appKey === 'cubase' ? 'Cubase Pro 13' : '真软件');
  return `<div class="self-report-banner">${icon('info')}<div><b>自评边界</b><span>声芽不能读取或检测你电脑上的 ${name} 工程。下面的勾选和“我看到”只记录你的自评，不代表应用验证了软件里的操作；只有在本应用内导入 / 导出的 MIDI 会被真实读取。</span></div></div>`;
}

function menuHTML(s) {
  const parts = [];
  if (s.menuOriginal) parts.push(`<span class="menu-orig"><em>原文菜单</em><code>${esc(s.menuOriginal)}</code></span>`);
  if (s.menuEn && s.menuEn !== s.menuOriginal) parts.push(`<span class="menu-en"><em>英文</em><code>${esc(s.menuEn)}</code></span>`);
  if (s.menuZh) parts.push(`<span class="menu-zh"><em>中文解释</em><span>${esc(s.menuZh)}</span></span>`);
  return parts.length ? `<div class="sw-menu">${parts.join('')}</div>` : '';
}

/* ============================================================
 * 真软件跟练步骤
 * ============================================================ */
export function mountSoftware(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('software');
  const state = slot.data;
  const mode = cfg.mode || 'guided';
  const steps = cfg.steps || [];
  const app = cfg.appKey || 'cubase';
  const question = cfg.question || null;
  if (!state.checks || typeof state.checks !== 'object') state.checks = {};
  if (!Array.isArray(state.viewedSteps)) state.viewedSteps = [];
  if (state.viewedStep == null) state.viewedStep = 0;
  if (state.showGuide == null) state.showGuide = mode !== 'independent';
  if (state.attempts == null) state.attempts = 0;
  if (ctx.isSolved()) {
    state.solved = true;
    steps.forEach((s) => { state.checks[s.id] = true; });
    state.viewedSteps = steps.map((s, i) => i);
  }
  let feedback = state.feedback || null;
  let selfReported = cfg.selfReported !== false;

  function viewedAll() {
    return steps.every((_, i) => state.viewedSteps.includes(i));
  }
  function allChecked() {
    return steps.every((s) => !!state.checks[s.id]);
  }
  function checksDone() {
    if (mode === 'demo') return viewedAll();
    return allChecked();
  }
  function answerUnlocked() {
    return checksDone() || !!state.solved;
  }
  function qOptions() { return (question && question.options) || []; }

  function checkRowHTML(s, locked = false) {
    const on = !!state.checks[s.id];
    if (locked) return '';
    return `<button type="button" class="sw-check ${on ? 'is-on' : ''}" data-check="${esc(s.id)}" aria-pressed="${on}" ${state.solved ? 'disabled' : ''}>
      <span class="sw-check-box">${on ? icon('check') : ''}</span>
      <span><b>${esc(s.check || s.title)}</b><small>${on ? '已自评确认' : '完成了就点一下'}</small></span>
    </button>`;
  }

  function stepCardHTML(s, i) {
    const full = state.showGuide;
    return `<div class="sw-card ${full ? 'is-full' : 'is-mini'} ${state.checks[s.id] ? 'is-done' : ''}" data-sw-step="${i}">
      <div class="sw-card-head">
        <span class="sw-num">${i + 1}</span>
        <div class="sw-title"><b>${esc(s.title)}</b>${s.subtitle ? `<small>${esc(s.subtitle)}</small>` : ''}</div>
        <button type="button" class="sw-eye" data-check="${esc(s.id)}" aria-label="自评完成：${esc(s.check || s.title)}" ${state.solved ? 'disabled' : ''}>${state.checks[s.id] ? `${icon('check')} 已确认` : '标记完成'}</button>
      </div>
      ${full ? `
        ${menuHTML(s)}
        <div class="sw-detail-grid">
          <div class="sw-detail"><span class="sw-dlabel">${icon('target')} 手上动作</span><p>${s.action || ''}</p></div>
          <div class="sw-detail"><span class="sw-dlabel">${icon('monitor')} 预期画面</span><p>${s.expected || ''}</p></div>
          <div class="sw-detail sw-fail"><span class="sw-dlabel">${icon('refresh')} 失败时的退路</span><p>${s.fail || '先停下来检查上一步是否完成，再重复当前动作；不要同时改多个设置。'}</p></div>
        </div>
        ${s.mock ? mockScreenHTML(s.mock, app, s.title) : ''}
      ` : `<div class="sw-mini-line"><span>${esc(s.check || s.title)}</span><small>${state.checks[s.id] ? '自评已确认' : '按目标在软件里完成，再点右侧确认'}</small></div>`}
    </div>`;
  }

  function questionHTML() {
    if (!question) return '';
    const unlocked = answerUnlocked();
    return `<div class="question-block sw-question">
      <h3 class="q-title">${esc(question.prompt)}</h3>
      ${!unlocked ? `<p class="q-lock">${icon('lock')} ${mode === 'demo' ? '先把所有演示动作看完，再作答。' : '先完成并勾选上面的自评清单，再作答。'}</p>` : ''}
      <div class="option-list ${(question.options || []).length === 2 ? 'is-two' : ''}">
        ${(question.options || []).map((opt, i) => {
          let cls = '';
          if (state.solved && i === question.answer) cls = 'is-correct';
          else if (!state.solved && state.qWrong === i) cls = 'is-wrong';
          return `<button type="button" class="option-btn ${cls}" data-opt="${i}" ${state.solved || !unlocked ? 'disabled' : ''}><span class="opt-mark">${String.fromCharCode(65 + i)}</span><span>${esc(opt)}</span>${state.solved && i === question.answer ? `<span class="opt-check">${icon('check')}</span>` : ''}</button>`;
        }).join('')}
      </div>
      ${feedback && feedback.kind === 'wrong' ? `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>再核对一下操作</b></div><p>${esc(feedback.text)}</p></div>` : ''}
      ${state.solved ? `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>这一步完成</b></div><p>${question.explain || ''}</p></div>` : ''}
    </div>`;
  }

  function demoHTML() {
    const i = Math.min(state.viewedStep, steps.length - 1);
    const s = steps[i] || {};
    return `<div class="sw-demo">
      <div class="sw-demo-nav">
        <button type="button" class="btn btn-ghost btn-sm" data-demo-prev ${i <= 0 ? 'disabled' : ''}>${icon('arrowLeft')} 上一步</button>
        <div class="sw-demo-dots">${steps.map((_, k) => `<button type="button" class="sw-dot ${k === i ? 'is-current' : ''} ${state.viewedSteps.includes(k) ? 'is-seen' : ''}" data-demo-jump="${k}" aria-label="第 ${k + 1} 个动作">${k + 1}</button>`).join('')}</div>
        <button type="button" class="btn btn-soft btn-sm" data-demo-next ${i >= steps.length - 1 ? 'disabled' : ''}>下一步 ${icon('arrowRight')}</button>
      </div>
      <div class="sw-demo-stage">
        <div class="sw-demo-info">
          <span class="task-tag">动作 ${i + 1} / ${steps.length} · ${esc(s.title || '')}</span>
          ${menuHTML(s)}
          <div class="sw-detail"><span class="sw-dlabel">${icon('target')} 手上动作</span><p>${s.action || ''}</p></div>
          <div class="sw-detail"><span class="sw-dlabel">${icon('monitor')} 预期画面</span><p>${s.expected || ''}</p></div>
          <div class="sw-detail sw-fail"><span class="sw-dlabel">${icon('refresh')} 失败时的退路</span><p>${s.fail || ''}</p></div>
        </div>
        <div class="sw-demo-mock">${mockScreenHTML(s.mock || 'generic', app, s.title)}</div>
      </div>
      ${viewedAll() ? '' : `<p class="micro-note sw-demo-tip">${icon('headphones')} 用“下一步”把 ${steps.length} 个动作都看一遍，下面的问题才会解锁。</p>`}
    </div>`;
  }

  function fullHTML() {
    const isDemo = mode === 'demo';
    const taskText = cfg.task || (isDemo ? '先看一遍软件里的动作怎么完成。' : '在自己的电脑上跟着完成，并如实记录自评。');
    return `<div class="engine software-engine ${state.solved ? 'is-solved' : ''}">
      ${boundaryHTML(app)}
      <div class="task-card">
        <span class="task-tag">${esc(step.title || (isDemo ? '看动作演示' : '软件跟练'))} · ${esc(cfg.app || (app === 'vocaloid' ? 'VOCALOID 7' : 'Cubase Pro 13'))} · ${isDemo ? '演示' : mode === 'independent' ? '自己试' : '带着做'}</span>
        <div class="task-text">${taskText}</div>
        ${cfg.subtask ? `<p class="task-sub">${esc(cfg.subtask)}</p>` : ''}
      </div>
      ${isDemo ? demoHTML() : `
        <div class="sw-toolbar">
          <span class="tag tag-soft">${allChecked() ? '自评清单已完成' : `自评进度 ${steps.filter((s) => state.checks[s.id]).length} / ${steps.length}`}</span>
          ${mode === 'independent' ? `<button type="button" class="btn btn-ghost btn-sm" data-act="toggle-guide">${state.showGuide ? '收起详细提示' : '卡住了？看操作路径与失败退路'}</button>` : ''}
        </div>
        <div class="sw-cards">${steps.map(stepCardHTML).join('')}</div>
      `}
      ${questionHTML()}
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function markViewed(i) {
    if (!state.viewedSteps.includes(i)) state.viewedSteps.push(i);
  }

  function solveNow() {
    if (state.solved) return;
    if (!checksDone()) return;
    if (question && !state.qCorrect) return;
    state.solved = true;
    state.solvedAt = Date.now();
    state.feedback = null;
    feedback = null;
    ctx.touch();
    renderAll();
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer, selfReported }, {
      title: cfg.successTitle || (mode === 'demo' ? '动作看明白了' : '这一步记录好了'),
      message: selfReported ? '软件里的实际操作是自评记录，声芽没有检测你的工程。' : '完成。',
    });
    ctx.refreshTeacher();
  }

  function chooseOption(i) {
    if (state.solved || !answerUnlocked() || !question) return;
    if (i === question.answer) {
      state.qCorrect = true;
      state.qWrong = null;
      state.feedback = null;
      feedback = null;
      ctx.touch();
      solveNow();
    } else {
      state.attempts = (state.attempts || 0) + 1;
      state.qWrong = i;
      ctx.logError(cfg.errorType || '轨道', `软件跟练题「${question.prompt}」选择了「${question.options[i]}」`);
      feedback = { kind: 'wrong', text: cfg.retryTip || '回到上面的步骤卡片，找一找题目问的那一个动作或画面，再选一次。' };
      state.feedback = feedback;
      ctx.touch();
      renderAll();
      ctx.refreshTeacher();
    }
  }

  function bindAll() {
    // 演示导航
    root.querySelectorAll('[data-demo-prev]').forEach((b) => b.addEventListener('click', () => {
      if (state.viewedStep > 0) { state.viewedStep -= 1; markViewed(state.viewedStep); ctx.touch(); renderAll(); }
    }));
    root.querySelectorAll('[data-demo-next]').forEach((b) => b.addEventListener('click', () => {
      if (state.viewedStep < steps.length - 1) { state.viewedStep += 1; markViewed(state.viewedStep); ctx.touch(); renderAll(); }
    }));
    root.querySelectorAll('[data-demo-jump]').forEach((b) => b.addEventListener('click', () => {
      const i = Number(b.dataset.demoJump);
      state.viewedStep = i; markViewed(i); ctx.touch(); renderAll();
    }));
    // 自评勾选
    root.querySelectorAll('[data-check]').forEach((b) => {
      b.addEventListener('click', () => {
        if (state.solved) return;
        const id = b.dataset.check;
        state.checks[id] = !state.checks[id];
        if (state.feedback) { state.feedback = null; feedback = null; }
        ctx.touch();
        renderAll();
      });
    });
    const tg = root.querySelector('[data-act="toggle-guide"]');
    if (tg) {
      tg.addEventListener('click', () => {
        state.showGuide = !state.showGuide;
        if (state.showGuide) ctx.markHintUsed();
        ctx.touch();
        renderAll();
      });
    }
    root.querySelectorAll('.option-btn').forEach((b) => b.addEventListener('click', () => chooseOption(Number(b.dataset.opt))));
  }

  function renderAll() {
    root.innerHTML = fullHTML();
    bindAll();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer, selfReported }, {
        title: cfg.successTitle || (mode === 'demo' ? '动作看明白了' : '这一步记录好了'),
        message: selfReported ? '软件里的实际操作是自评记录，声芽没有检测你的工程。' : '完成。',
      });
    }
  }

  if (mode === 'demo') markViewed(state.viewedStep);
  if (state.qCorrect == null) state.qCorrect = false;
  renderAll();

  return {
    destroy() {},
    replay() {
      if (mode === 'demo') {
        state.viewedStep = 0;
        markViewed(0);
        ctx.touch();
        renderAll();
      } else {
        ctx.teacher.flashTip('这是要在你自己的软件里完成的动作。先读“手上动作”，再对照“预期画面”检查结果。');
      }
    },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      if (mode === 'demo') state.viewedSteps = steps.map((_, i) => i);
      steps.forEach((s) => { state.checks[s.id] = true; });
      state.qCorrect = true;
      state.qWrong = null;
      state.feedback = null;
      feedback = null;
      ctx.touch();
      solveNow();
    },
    getTip() {
      if (state.solved) return { title: '这一步完成', text: (question && question.explain) || '软件操作是自评记录；记住“原文菜单 → 中文解释 → 预期画面 → 失败退路”这个顺序。' };
      if (feedback && feedback.kind === 'wrong') return { title: '再看一眼操作卡', text: feedback.text };
      if (mode === 'demo') return { title: '先看别人做一遍', text: cfg.tip || '跟着演示一步一步看：先看菜单原文，再看中文解释和预期画面；注意失败时的退路。' };
      return { title: '在你的软件里动手', text: cfg.tip || '切到自己的软件，按卡片一步一步做。看不到预期画面时先看“失败时的退路”，不要急着改多个地方。完成后如实勾选自评。' };
    },
    getDiagnostics() {
      return `真软件跟练：${cfg.app || ''}，模式：${mode}\n任务：${String(cfg.task || '').replace(/<[^>]+>/g, '')}\n自评进度：${steps.filter((s) => state.checks[s.id]).length}/${steps.length}\n问题尝试：${state.attempts || 0}\n说明：软件操作仅为自评，未读取真实工程。`;
    },
    getAIContext() {
      return { app: cfg.app, version: cfg.version || '', mode, task: String(cfg.task || '').replace(/<[^>]+>/g, ''), stepTitles: steps.map((s) => s.title), selfChecks: steps.map((s) => ({ title: s.title, done: !!state.checks[s.id], check: s.check })), question: question ? question.prompt : '', attempts: state.attempts || 0, selfReportBoundary: true };
    },
    getVariants() { return null; },
  };
}

/* ============================================================
 * 交接台（handoff）：导入 / 导出 MIDI，保存可重听成果
 * ============================================================ */
export function mountHandoff(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('handoff');
  const state = slot.data;
  const app = cfg.appKey || 'cubase';
  const workCfg = step.saveWork || cfg.work || {};
  const checklist = (cfg.checklist || []).map((c, i) => (typeof c === 'string' ? { id: `c${i}`, label: c } : c));
  if (!Array.isArray(state.events)) {
    state.events = sortEvents((cfg.events || []).map((e) => ({ ...e })));
    state.imported = null;
    state.bpm = Number(cfg.bpm) || ctx.plan.bpm || 90;
    state.timeSig = cfg.timeSig || ctx.plan.timeSig || [4, 4];
  }
  if (!state.checks || typeof state.checks !== 'object') state.checks = {};
  if (state.bpm == null) state.bpm = Number(cfg.bpm) || ctx.plan.bpm || 90;
  if (state.bpm == null) state.bpm = 90;
  if (state.variation) { /* 来自“陪我写”的试听不保存 */ }
  if (ctx.isSolved()) {
    state.solved = true;
    checklist.forEach((c) => { state.checks[c.id] = true; });
  }
  let transport = null;
  let feedback = state.feedback || null;
  let runId = 0;
  let showAllTracks = true;

  function eventsNow() { return sortEvents(state.events || []); }
  function allChecked() { return checklist.every((c) => !!state.checks[c.id]); }
  function trackList(events) {
    const map = new Map();
    for (const e of events) {
      const t = e.track || 'melody';
      map.set(t, (map.get(t) || 0) + 1);
    }
    return Array.from(map.entries());
  }
  const TRACK_NAMES = { melody: '主旋律', vocal: '人声', chord: '和弦', bass: '贝斯', drum: '鼓', keys: '键盘', guitar: '吉他', pad: '铺底', arp: '分解' };

  function feedbackHTML() {
    if (state.solved) return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '交接完成')}</b></div><p>${esc(cfg.explain || `已保存到作品夹《${workCfg.title || '交接作品'}》。清单里的真实软件操作是自评记录，声芽只真实读取、写入了这里的 MIDI。`)}</p></div>`;
    if (!feedback) return '';
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('info')}<b>文件没有读进来</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  function checklistHTML() {
    return `<div class="handoff-checks">
      ${checklist.map((c) => {
        const on = !!state.checks[c.id];
        return `<button type="button" class="sw-check ${on ? 'is-on' : ''}" data-hcheck="${esc(c.id)}" aria-pressed="${on}" ${state.solved ? 'disabled' : ''}>
          <span class="sw-check-box">${on ? icon('check') : ''}</span>
          <span><b>${esc(c.label)}</b><small>${on ? '已确认（自评）' : '在真实软件里完成后勾选'}</small></span>
        </button>`;
      }).join('')}
    </div>`;
  }

  function fullHTML() {
    const evs = eventsNow();
    const tracks = trackList(evs);
    const imported = state.imported;
    const hasEvents = evs.length > 0;
    return `<div class="engine handoff-engine ${state.solved ? 'is-solved' : ''}">
      ${boundaryHTML(app)}
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '交接台')} · ${esc(cfg.app || (app === 'vocaloid' ? 'VOCALOID 7' : 'Cubase Pro 13'))}</span>
        <div class="task-text">${cfg.task || '把这份 MIDI 交给你的软件，或导入你自己的 MIDI 继续创作。'}</div>
      </div>
      <div class="handoff-meta">
        ${imported ? `<span class="tag tag-green">${icon('upload')} 已导入：${esc(imported.name || 'MIDI 文件')}</span><span class="tag tag-soft">${esc(midiSummary({ noteCount: evs.length, bpm: state.bpm, timeSig: state.timeSig, duration: eventsEnd(evs) }))}</span>` : `<span class="tag tag-soft">${icon('music')} 参考素材 · ${evs.length} 个音符 · ${state.bpm} BPM · ${state.timeSig[0]}/${state.timeSig[1]}</span>`}
        ${tracks.map(([t, n]) => `<span class="tag tag-soft">${esc(TRACK_NAMES[t] || t)} ${n}</span>`).join('')}
      </div>
      <div class="handoff-actions">
        <button type="button" class="btn btn-soft btn-sm" data-act="ho-play">${icon('play')} 试听当前 MIDI</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="ho-stop">${icon('stop')} 停止</button>
        <button type="button" class="btn btn-ghost btn-sm" data-act="ho-export">${icon('download')} 导出这版 MIDI</button>
        ${cfg.allowImportMidi ? `<button type="button" class="btn btn-ghost btn-sm" data-act="ho-import">${icon('upload')} 导入我的 MIDI</button><input type="file" accept=".mid,.midi,audio/midi" data-midi-file hidden>` : ''}
        ${cfg.extraAction ? `<button type="button" class="btn btn-ghost btn-sm" data-act="ho-extra">${cfg.extraAction.label || '额外操作'}</button>` : ''}
      </div>
      <div class="demo-view" data-ho-view>${hasEvents ? buildRollHTML(evs, { beatWidth: cfg.beatWidth || 40, rowH: 17, timeSig: state.timeSig, beats: Math.max(4, Math.ceil(eventsEnd(evs))), showNumbers: true, emptyText: '还没有音符' }) : `<div class="notation-empty">${icon('music')}<span>还没有可播放的 MIDI。使用“导入我的 MIDI”读入文件。</span></div>`}</div>
      ${hasEvents ? transportBlockHTML({ playText: '试听当前 MIDI', compact: true }) : ''}
      <div class="handoff-grid">
        <div>
          <h3 class="mini-title">${icon('info')} 导入后发生了什么</h3>
          <div class="handoff-import-info">${imported ? `<p><b>${esc(imported.name || 'MIDI 文件')}</b>：原始速度 ${esc(Number(imported.bpm).toFixed(1))} BPM，拍号 ${imported.timeSig[0]}/${imported.timeSig[1]}，起点约第 ${((imported.startBeat || 0) + 1).toFixed(1)} 拍，音区 ${esc(imported.range || '—')}，共 ${imported.noteCount} 个音符。</p>${imported.warnings && imported.warnings.length ? `<p class="micro-note">${esc(imported.warnings.join(' '))}</p>` : ''}<p class="micro-note">${esc(cfg.importNote || '这些数据来自真实解析你的 MIDI 文件。')}</p>` : `<p class="micro-note">${esc(cfg.importHint || '只有你主动导入的文件会被读取；不导入也可以直接用上面的参考素材继续。')}</p>`}</div>
        </div>
        <div>
          <h3 class="mini-title">${icon('check')} 带着成果回到软件（自评）</h3>
          ${checklist.length ? checklistHTML() : ''}
        </div>
      </div>
      ${!state.solved ? `<div class="apply-save-row"><button type="button" class="btn btn-primary" data-act="ho-save" ${allChecked() && hasEvents ? '' : 'disabled'}>${icon('save')} 保存到作品夹${workCfg.title ? `《${esc(workCfg.title)}》` : ''}</button><span class="micro-note">${!hasEvents ? '先导入含音符的 MIDI。' : !allChecked() ? '先在右边确认全部自评清单。' : '保存的是本应用里可重听的成果。'}</span></div>` : ''}
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function clearHighlight() {
    const host = root.querySelector('[data-ho-view]');
    if (!host) return;
    host.querySelectorAll('.roll-note.is-active').forEach((el) => el.classList.remove('is-active'));
    setRollPlayhead(root, null);
  }

  function mountTransport() {
    if (transport) { try { transport.destroy(); } catch (_) { /* 忽略 */ } transport = null; }
    const evs = eventsNow();
    if (!evs.length) return;
    transport = makeTransport(ctx, root, {
      events: evs,
      bpm: state.bpm,
      timeSig: state.timeSig,
      countIn: cfg.countIn === true,
      loop: false,
      tailSeconds: 0.45,
      playText: '试听当前 MIDI',
      onProgress: (beat, info) => {
        const host = root.querySelector('[data-ho-view]');
        if (!host) return;
        if (info && info.counting) { clearHighlight(); return; }
        if (beat < 0 || beat > eventsEnd(evs) + 0.1) { clearHighlight(); return; }
        highlightByBeat(host, '.roll-note', evs, beat);
        setRollPlayhead(host, beat);
      },
      onEnd: clearHighlight,
      onStop: clearHighlight,
      onStep: (ev0, idx) => {
        const host = root.querySelector('[data-ho-view]');
        if (!host) return;
        highlightByBeat(host, '.roll-note', [], null);
        const el = host.querySelector(`.roll-note[data-idx="${idx}"]`);
        if (el) el.classList.add('is-active');
        setRollPlayhead(host, ev0.start);
      },
      onError: (err) => ctx.handleAudioError(err),
    });
  }

  function saveWorkNow() {
    if (state.solved) return;
    if (!eventsNow().length) {
      feedback = { kind: 'info', text: '还没有音符，无法保存。' };
      state.feedback = feedback;
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      return;
    }
    if (!allChecked()) {
      feedback = { kind: 'info', text: '请先逐项确认自评清单，再保存。' };
      state.feedback = feedback;
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      return;
    }
    const extra = { ...(cfg.workExtra || {}) };
    if (state.imported) extra.importedFrom = state.imported.name || 'MIDI';
    const events = eventsNow().map((e) => ({ ...e }));
    const work = ctx.saveWork(step, {
      events,
      bpm: state.bpm,
      timeSig: state.timeSig,
      key: cfg.key || 'C',
      note: cfg.note || '',
      ...extra,
    });
    state.solved = true;
    state.solvedAt = Date.now();
    state.workId = work ? work.id : null;
    state.feedback = { kind: 'correct' };
    feedback = state.feedback;
    ctx.touch();
    const wasPlaying = transport && transport.playing;
    const t = transport;
    renderAll(false);
    if (step.saveWork) {
      // 重新渲染后 footer 已经由 finishSolve 填好，下面补充导出按钮
      addFooterExports();
    }
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer, selfReported: true }, {
      title: cfg.successTitle || '交接完成',
      message: `已保存到作品夹《${workCfg.title || '交接作品'}》。清单里的真实软件操作是自评记录。`,
    });
    addFooterExports();
    ctx.refreshTeacher();
  }

  function addFooterExports() {
    const footer = root.querySelector('[data-engine-footer]');
    if (!footer) return;
    const actions = footer.querySelector('.solve-actions');
    if (!actions || actions.querySelector('[data-act="footer-export-midi"]')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-ghost btn-sm';
    btn.dataset.act = 'footer-export-midi';
    btn.innerHTML = `${icon('download')} 导出 MIDI`;
    btn.addEventListener('click', doExport);
    actions.prepend(btn);
  }

  async function doExport() {
    const evs = eventsNow();
    if (!evs.length) { toast('没有可导出的音符。', { type: 'info' }); return; }
    const name = (cfg.exportName || workCfg.title || '声芽交接') + '.mid';
    await exportMidiFromEvents(ctx, name, evs, { bpm: state.bpm, timeSig: state.timeSig, title: name.replace(/\.mid$/, '') });
  }

  async function importFile(file) {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      feedback = { kind: 'wrong', text: '这个 MIDI 文件超过 8 MB。请确认文件没有损坏，或先在软件里导出一段较短的旋律。' };
      state.feedback = feedback;
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      return;
    }
    try {
      const buf = await file.arrayBuffer();
      const parsed = parseSMF(buf);
      let picked = parsed.events;
      if (cfg.importMode === 'melody') {
        const mel = parsed.events.filter((e) => e.track === 'melody' || e.track === 'vocal');
        const nonDrum = parsed.events.filter((e) => e.track !== 'drum');
        if (mel.length) picked = mel;
        else if (nonDrum.length) picked = nonDrum.map((e) => ({ ...e, track: 'melody' }));
        else picked = parsed.events;
      }
      picked = picked.map((e) => ({ ...e }));
      const range = picked.length ? `${midiToName(Math.min(...picked.map((e) => e.pitch)))}–${midiToName(Math.max(...picked.map((e) => e.pitch)))}` : '—';
      state.events = sortEvents(picked);
      state.bpm = parsed.bpm || state.bpm;
      state.timeSig = parsed.timeSig || state.timeSig;
      state.imported = {
        name: file.name,
        bpm: parsed.bpm,
        timeSig: parsed.timeSig,
        startBeat: parsed.startBeat || 0,
        endBeat: parsed.endBeat || eventsEnd(picked),
        range,
        noteCount: picked.length,
        trackNames: parsed.trackNames || [],
        warnings: parsed.warnings || [],
      };
      state.checks = {};
      state.feedback = null;
      feedback = null;
      ctx.touch();
      renderAll();
      toast(`已读取 MIDI：${picked.length} 个音符`, { type: 'success' });
    } catch (err) {
      feedback = { kind: 'wrong', text: `${err.message || 'MIDI 文件读取失败。'} 请确认它是标准 .mid / .midi 文件，或者换一个文件再试。` };
      state.feedback = feedback;
      ctx.touch();
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      toast('MIDI 读取失败，原内容没有被改动。', { type: 'error' });
    }
  }

  function bindAll() {
    root.querySelectorAll('[data-hcheck]').forEach((b) => b.addEventListener('click', () => {
      if (state.solved) return;
      const id = b.dataset.hcheck;
      state.checks[id] = !state.checks[id];
      if (state.feedback) { state.feedback = null; feedback = null; }
      ctx.touch();
      renderAll();
    }));
    const play = root.querySelector('[data-act="ho-play"]');
    if (play) play.addEventListener('click', () => { if (transport) transport.togglePlay(); else if (!eventsNow().length) toast('还没有可播放的 MIDI。', { type: 'info' }); });
    const stop = root.querySelector('[data-act="ho-stop"]');
    if (stop) stop.addEventListener('click', () => { if (transport) transport.stop(); });
    const exp = root.querySelector('[data-act="ho-export"]');
    if (exp) exp.addEventListener('click', doExport);
    const imp = root.querySelector('[data-act="ho-import"]');
    const fileInput = root.querySelector('[data-midi-file]');
    if (imp && fileInput) {
      imp.addEventListener('click', () => { fileInput.value = ''; fileInput.click(); });
      fileInput.addEventListener('change', () => { const f = fileInput.files && fileInput.files[0]; if (f) importFile(f); });
    }
    const extra = root.querySelector('[data-act="ho-extra"]');
    if (extra && cfg.extraAction && typeof cfg.extraAction.onClick === 'function') extra.addEventListener('click', () => cfg.extraAction.onClick(ctx));
    const save = root.querySelector('[data-act="ho-save"]');
    if (save) save.addEventListener('click', saveWorkNow);
  }

  function renderAll(refocus = true) {
    runId++;
    resetTransports(ctx);
    root.innerHTML = fullHTML();
    bindAll();
    mountTransport();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer, selfReported: true }, {
        title: cfg.successTitle || '交接完成',
        message: `已在作品夹保存《${workCfg.title || '交接作品'}》。`,
      });
      addFooterExports();
    }
  }

  renderAll();

  return {
    destroy() { runId++; },
    replay() {
      if (transport) transport.togglePlay();
      else toast('还没有可播放的 MIDI。', { type: 'info' });
    },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      checklist.forEach((c) => { state.checks[c.id] = true; });
      ctx.touch();
      if (eventsNow().length) saveWorkNow(); else renderAll();
    },
    getTip() {
      if (state.solved) return { title: '交接完成', text: cfg.explain || '可重听的成果已经存进作品夹。真实软件里的步骤属于自评，声芽不会声称检测了它们。' };
      return { title: '只导出你需要的', text: cfg.tip || '交接前只保留需要的那一轨：给虚拟歌手的主旋律通常只导出单旋律，避免把伴奏和和弦一起交进去。' };
    },
    getDiagnostics() {
      return `交接台：${cfg.app || ''}\n音符数：${eventsNow().length}，BPM：${state.bpm}，拍号：${state.timeSig[0]}/${state.timeSig[1]}\n导入文件：${state.imported ? state.imported.name : '无（使用参考素材）'}\n自评清单：${checklist.filter((c) => state.checks[c.id]).length}/${checklist.length}`;
    },
    getAIContext() {
      return {
        task: String(cfg.task || '').replace(/<[^>]+>/g, ''),
        app: cfg.app, bpm: state.bpm, timeSig: state.timeSig,
        trackNames: trackList(eventsNow()).map(([t, n]) => ({ track: t, notes: n })),
        noteCount: eventsNow().length,
        imported: state.imported ? { bpm: state.imported.bpm, timeSig: state.imported.timeSig, noteCount: state.imported.noteCount } : null,
        checksDone: checklist.filter((c) => state.checks[c.id]).length,
        checksTotal: checklist.length,
      };
    },
    getVariants() { return null; },
  };
}
