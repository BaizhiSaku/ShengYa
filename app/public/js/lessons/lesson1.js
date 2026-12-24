// 声芽 · 第一课逐屏互动：听见不同 → 找到家 → 从左到右 → 四个脚印 → 自己变一次 → 离开引导

import { esc, icon, toast, isTypingTarget, announce } from '../util.js';
import {
  ev, sortEvents, midiToName, midiToSolfege, midiToJianpuParts, pcOf, isWhiteKey, sameEvents, eventsEnd,
} from '../music.js';
import {
  buildKeyboardHTML, bindKeyboard, clearKeyMarkers, markKey, markKeys, setKeyActiveByEvents, highlightByBeat, setRollPlayhead, unbindKeyboards,
} from '../notation.js';
import {
  finishSolve, mountKeyboard, makeTransport, transportBlockHTML, resetTransports, bindFooter,
} from '../engines/core.js';
import { openAudioTroubleshoot } from '../audioHelp.js';
import { getSession, markReviewDoneWithoutItems } from '../store.js';

const TARGET_WORD = [60, 62, 64, 60];
const SOUND_TEST_OPTS = { timbre: null };

function appTimbre(ctx) { return ctx.timbre; }
function kbConfig(ctx, extra = {}) {
  return { lo: 48, hi: 72, whiteW: 40, soundDur: 0.6, timbre: ctx.timbre, ...extra };
}
function playErr(ctx, err) { ctx.handleAudioError(err); }

function footerFor(ctx, record, opts) {
  try { finishSolve(ctx, record || {}, opts || {}); } catch (err) { console.error(err); }
}

/* ============================================================
 * 屏幕 1 · 听见不同
 * ============================================================ */
function mountHear(ctx) {
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('lesson1-hear');
  const state = slot.data;
  if (!Array.isArray(state.wrong)) state.wrong = [];
  if (state.attempts == null) state.attempts = 0;
  if (ctx.isSolved()) state.solved = true;
  let playId = 0;
  let feedback = state.feedback || null;
  const opts = [
    { key: 'higher', label: '第二声明显更高', sub: '更尖、更亮', glyph: '↑' },
    { key: 'lower', label: '第二声明显更低', sub: '更厚、更沉', glyph: '↓' },
    { key: 'same', label: '两声一样', sub: '音高没有变化', glyph: '=' },
  ];

  function feedbackHTML() {
    if (state.solved) {
      return `<div class="feedback-card is-correct l1-fb">
        <div class="fb-head">${icon('sparkles')}<b>听出来了：第二声明显更高</b></div>
        <p>第一声是 <b>Do（C4，MIDI 60）</b>，第二声是 <b>Sol（G4，MIDI 67）</b>。同一个音色、同样响、一样长，只是音高更高，所以听起来更尖、更亮。</p>
        <p class="micro-note">音高就是声音的高低；它和响度（大小声）、长短、音色都不一样。</p>
      </div>`;
    }
    if (!feedback) return '';
    if (feedback.kind === 'info') return `<div class="feedback-card is-info l1-fb"><div class="fb-head">${icon('headphones')}<b>先听，再判断</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong l1-fb"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '再听一次')}</b></div><p>${feedback.text}</p></div>`;
  }

  function optionsHTML() {
    return opts.map((o) => {
      let cls = '';
      if (state.solved && o.key === 'higher') cls = 'is-correct';
      else if (state.wrong.includes(o.key) || (feedback && feedback.key === o.key && feedback.kind === 'wrong')) cls = 'is-wrong';
      return `<button type="button" class="hear-option ${cls}" data-hear="${o.key}" ${state.solved ? 'disabled' : ''} ${!state.heard && !state.solved ? 'data-locked="1"' : ''}>
        <span class="hear-glyph">${o.glyph}</span>
        <span class="hear-label"><b>${o.label}</b><small>${o.sub}</small></span>
        ${state.solved && o.key === 'higher' ? `<span class="opt-check">${icon('check')}</span>` : ''}
      </button>`;
    }).join('');
  }

  function fullHTML() {
    return `<div class="engine l1-engine l1-hear ${state.solved ? 'is-solved' : ''}">
      <div class="l1-opening">
        <span class="task-tag">第 1 步 · 听见不同</span>
        <p class="l1-script">戴好耳机或打开音箱，先把音量调小。按 ▶，你会听到两声。</p>
      </div>
      <div class="hear-stage">
        <div class="hear-deck">
          <button type="button" class="ear-play-btn ${state.playing ? 'is-playing' : ''}" data-act="play-pair" aria-label="播放两个音">
            <span class="ear-orbit"><span class="ear-ring"></span><b>${icon('play')}</b></span>
            <span class="ear-copy"><b>按 ▶ 听两声</b><small>同一个音色 · 同样响 · 一样长 · MIDI 60 → 67</small></span>
          </button>
          <div class="hear-meta">
            <span class="tag tag-soft">${icon('headphones')} 只用耳朵，不看谱</span>
            <button type="button" class="link-btn" data-act="trouble">没有声音？</button>
          </div>
        </div>
        <div class="hear-question">
          <h3 class="q-title">第二声明显更高、更低，还是一样？</h3>
          <div class="hear-options" data-hear-options>${optionsHTML()}</div>
        </div>
      </div>
      <div data-l1-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function refreshOptions() {
    const host = root.querySelector('[data-hear-options]');
    if (host) host.innerHTML = optionsHTML();
    bindOptions();
    const fb = root.querySelector('[data-l1-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
  }

  function bindOptions() {
    root.querySelectorAll('[data-hear]').forEach((btn) => {
      if (btn._l1Bound) return;
      btn._l1Bound = true;
      btn.addEventListener('click', () => choose(btn.dataset.hear));
    });
  }

  function updateMeta() {
    const meta = root.querySelector('.hear-meta');
    if (!meta) return;
    const heardTag = state.heard ? '已听过 · 可以再听' : '只用耳朵，不看谱';
    const tag = meta.querySelector('.tag');
    if (tag) tag.innerHTML = `${icon('headphones')} ${heardTag}`;
  }

  async function playPair(events, id) {
    state.heard = true;
    state.playing = true;
    ctx.touch();
    updateMeta();
    const btn = root.querySelector('[data-act="play-pair"]');
    if (btn) btn.classList.add('is-playing');
    try {
      await ctx.engine.play(events, { bpm: 78, timeSig: [4, 4], timbre: appTimbre(ctx), countIn: 0, tailSeconds: 0.45, reverb: 0.1 }, {
        onEnd: () => { if (id === playId) { state.playing = false; const b = root.querySelector('[data-act="play-pair"]'); if (b) b.classList.remove('is-playing'); } },
      });
    } catch (err) {
      if (id === playId) { state.playing = false; ctx.handleAudioError(err); }
    }
  }

  function playOriginal() {
    const id = ++playId;
    playPair([ev(60, 0, 1.1, 0.82, 'melody'), ev(67, 1.7, 1.1, 0.82, 'melody')], id);
  }
  function playReversedThenForward() {
    const id = ++playId;
    state.reverseDemo = true;
    playPair([
      ev(67, 0, 1.05, 0.82, 'melody'), ev(60, 1.5, 1.05, 0.82, 'melody'),
      ev(60, 3.6, 1.05, 0.82, 'melody'), ev(67, 5.1, 1.05, 0.82, 'melody'),
    ], id);
  }
  function playTwoLowThenOriginal() {
    const id = ++playId;
    state.repeatDemo = true;
    playPair([
      ev(60, 0, 1.0, 0.82, 'melody'), ev(60, 1.35, 1.0, 0.82, 'melody'),
      ev(60, 3.0, 1.0, 0.82, 'melody'), ev(67, 4.35, 1.0, 0.82, 'melody'),
    ], id);
  }

  function choose(key) {
    if (state.solved) return;
    if (!state.heard) {
      ctx.teacher.flashTip('先按 ▶ 听两声，再判断。');
      return;
    }
    state.lastKey = key;
    if (key === 'higher') {
      state.solved = true;
      state.feedback = null;
      state.wrong = state.wrong.filter((x) => x !== 'higher');
      ctx.touch();
      refreshOptions();
      announce('答对了：第二声明显更高');
      footerFor(ctx, { usedAnswer: false }, { title: '听见不同', message: '第二声是 Sol（G4），比第一声 Do（C4）高。', extraHTML: '' });
      ctx.refreshTeacher();
    } else if (key === 'lower') {
      state.attempts += 1;
      if (!state.wrong.includes('lower')) state.wrong.push('lower');
      ctx.logError('音高', '第一课听辨：把更高的第二声判断成“更低”');
      feedback = {
        kind: 'wrong', key: 'lower', title: '先听反向，再听正向',
        text: '先播放了反向的 <b>Sol → Do</b>，再播放正向的 <b>Do → Sol</b>。试着用嘴跟着哼：第二声让你想仰起头（变尖）还是沉下去（变厚）？现在再选一次。',
      };
      state.feedback = { kind: 'wrong', key: 'lower', title: '先听反向，再听正向', text: '先播放反向的 Sol → Do，再播放正向的 Do → Sol。试着用嘴跟着哼：声音变尖还是变厚？现在再选一次。' };
      ctx.touch();
      refreshOptions();
      playReversedThenForward();
      ctx.refreshTeacher();
    } else {
      state.attempts += 1;
      if (!state.wrong.includes('same')) state.wrong.push('same');
      ctx.logError('音高', '第一课听辨：把两个不同高度的声音判断成“一样”');
      feedback = {
        kind: 'wrong', key: 'same', title: '先听两次 Do，再听原题',
        text: '前两声完全一样，用来重置你的耳朵；接着才播放原题的两声。再听：第二声明显更高、更低，还是一样？',
      };
      state.feedback = { kind: 'wrong', key: 'same', title: '先听两次 Do，再听原题', text: '前两声完全一样，接着才播放原题的两声。再听：第二声明显更高、更低，还是一样？' };
      ctx.touch();
      refreshOptions();
      playTwoLowThenOriginal();
      ctx.refreshTeacher();
    }
  }

  function bindStatic() {
    const play = root.querySelector('[data-act="play-pair"]');
    if (play) play.addEventListener('click', playOriginal);
    const trouble = root.querySelector('[data-act="trouble"]');
    if (trouble) trouble.addEventListener('click', () => openAudioTroubleshoot(ctx.engine));
  }

  function render() {
    root.innerHTML = fullHTML();
    bindStatic();
    bindOptions();
    if (state.solved) {
      footerFor(ctx, { usedAnswer: false }, { title: '听见不同', message: '第二声是 Sol（G4），比第一声 Do（C4）高。' });
    }
  }

  render();

  return {
    destroy() { playId++; },
    replay() { playOriginal(); },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      state.heard = true;
      state.solved = true;
      state.feedback = null;
      ctx.touch();
      refreshOptions();
      footerFor(ctx, { usedAnswer: true, guided: true }, { title: '听见不同', message: '第二声是 Sol（G4），比第一声 Do（C4）高。看答案后，这一步记为跟练。' });
      ctx.refreshTeacher();
    },
    getTip() {
      if (state.solved) return { title: '听出来了', text: '音高就是声音的高低。第二声更尖、更亮，是因为它更高。' };
      if (feedback && feedback.kind === 'wrong') return { title: feedback.title, text: '别急着选。用嘴跟着哼一次，感受喉咙和眉心有没有往上提。' };
      return { title: '把注意力放到一个线索上', text: '音量、时长都一样，只比较“高度”：第二声更尖、更亮，还是更厚、更沉？' };
    },
    getDiagnostics() {
      return `听见不同：\n已播放：${state.heard ? '是' : '否'}\n尝试次数：${state.attempts || 0}\n${state.wrong.length ? `错误选择：${state.wrong.join('、')}` : ''}`;
    },
    getAIContext() {
      return { step: '听见不同', task: '判断先后播放的 MIDI 60 和 67 中第二声更高、更低还是一样', instruments: [60, 67], attempts: state.attempts || 0, heard: !!state.heard, wrongChoices: state.wrong.slice() };
    },
    getVariants() { return null; },
  };
}

/* ============================================================
 * 屏幕 2 · 找到家
 * ============================================================ */
function mountFindHome(ctx) {
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('lesson1-home');
  const state = slot.data;
  if (ctx.isSolved()) {
    state.found = true; state.everFound = true; state.retry = false; state.selected = 60;
    state.feedback = { kind: 'correct', retry: false };
  } else if (state.found == null) {
    state.found = false; state.everFound = false; state.retry = false;
  }
  if (state.attempts == null) state.attempts = 0;
  let feedback = state.feedback || null;

  function feedbackHTML() {
    if (state.found) {
      const first = !state.footerShown;
      return `<div class="feedback-card is-correct l1-found">
        <div class="l1-found-code"><span>C</span><i>/</i><span>Do</span><i>/</i><span>1</span></div>
        <div class="fb-head">${icon('sparkles')}<b>${esc(state.retry ? '又找到了，这次没有靠标签' : '找到家了：C · Do · 1')}</b></div>
        <p>${esc(state.retry ? '它就在画框那组两颗黑键的左边。你已经可以靠黑键分组认出 Do 了。' : '这就是中央 C。这节课在 C 大调里，把这个音唱作 Do。上面短短的黑键，两颗一组、三颗一组；找到两颗一组的那组，紧挨着它左边的白键就是 C。')}</p>
        <div class="fb-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-act="retry-hide">${icon('refresh')} 隐藏标签再找一次</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="listen-c">${icon('volume')} 再听一次 C4</button>
        </div>
      </div>`;
    }
    if (!feedback) return '';
    if (feedback.kind === 'correct2') {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('check')}<b>又找到了</b></div><p>${esc(feedback.text || '')}</p></div>`;
    }
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '再看一眼黑键分组')}</b></div><p>${feedback.text}</p></div>`;
  }

  function fullHTML() {
    return `<div class="engine l1-engine l1-home ${state.found ? 'is-found' : ''}">
      <div class="l1-opening">
        <span class="task-tag">第 2 步 · 找到家</span>
        <p class="l1-script">上面短短的黑键，有两颗一组，也有三颗一组。找到画框里的两颗，点紧靠这组左边的白键。</p>
        <p class="l1-sub">今天不考谱号，也不要求记住字母。先靠黑键分组找到它。</p>
      </div>
      <div class="l1-home-stage">
        <div class="l1-keyboard-label-row">
          <span class="tag tag-soft">${icon('keyboard')} 两个八度的琴键 · 标签已隐藏</span>
          <button type="button" class="link-btn" data-act="listen-c">听一下画框旁的 C</button>
        </div>
        <div class="keyboard-host l1-home-kb" data-keyboard-host></div>
      </div>
      <div data-l1-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function addAnnotation() {
    const kb = root.querySelector('[data-keyboard]');
    if (!kb) return;
    kb.querySelectorAll('.l1-key-annotation-text').forEach((n) => n.remove());
    const key = kb.querySelector('.kb-key[data-pitch="60"]');
    if (!key) return;
    const rect = key.querySelector('.key-face');
    const x = Number(rect.getAttribute('x')) + Number(rect.getAttribute('width')) / 2;
    const y = 44;
    const ns = 'http://www.w3.org/2000/svg';
    const text = document.createElementNS(ns, 'text');
    text.setAttribute('class', 'l1-key-annotation-text');
    text.setAttribute('x', x);
    text.setAttribute('y', y);
    text.setAttribute('text-anchor', 'middle');
    text.textContent = 'C · Do · 1';
    key.appendChild(text);
  }

  function markFoundVisual() {
    clearKeyMarkers(root, 'is-active');
    clearKeyMarkers(root, 'is-bad');
    markKey(root, 60, 'is-good', true);
    addAnnotation();
  }

  function clearMarkers() {
    root.querySelectorAll('.kb-key').forEach((k) => k.classList.remove('is-good', 'is-bad', 'is-try'));
    root.querySelectorAll('.l1-key-annotation-text').forEach((n) => n.remove());
  }

  function refreshFeedback() {
    const fb = root.querySelector('[data-l1-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    bindFeedback();
  }

  function bindFeedback() {
    const retry = root.querySelector('[data-act="retry-hide"]');
    if (retry) retry.addEventListener('click', startRetry);
    const listen = root.querySelectorAll('[data-act="listen-c"]');
    listen.forEach((b) => {
      if (b._l1Bound) return;
      b._l1Bound = true;
      b.addEventListener('click', () => {
        ctx.engine.playPreview([60], { timbre: appTimbre(ctx), step: 0.5, dur: 0.8 }).catch((err) => playErr(ctx, err));
      });
    });
  }

  function markFooter(text) {
    footerFor(ctx, {}, { title: '找到家了', message: text || '这就是中央 C（Do）。记住：两颗一组黑键的左边是 C。' });
  }

  function startRetry() {
    state.retry = true;
    state.found = false;
    state.lastWrong = null;
    feedback = null;
    state.feedback = null;
    ctx.touch();
    clearMarkers();
    refreshFeedback();
    ctx.teacher.flashTip('标签和提示都收起来了。先找两颗一组的黑键，再点它们左边的白键。');
  }

  async function playTwoCs(pitch) {
    try {
      await ctx.engine.play([ev(pitch, 0, 0.8, 0.8, 'melody'), ev(60, 1.1, 0.9, 0.8, 'melody')], {
        bpm: 80, timbre: appTimbre(ctx), countIn: 0, tailSeconds: 0.3, reverb: 0.1,
      }, {});
    } catch (err) { playErr(ctx, err); }
  }

  function onKey(pitch) {
    if (state.found) return;
    const retry = state.retry;
    if (pitch === 60) {
      state.found = true;
      state.everFound = true;
      state.selected = 60;
      state.lastWrong = null;
      if (retry) {
        feedback = { kind: 'correct', retry: true };
        state.feedback = null;
        ctx.touch();
        markFoundVisual();
        refreshFeedback();
        ctx.refreshTeacher();
        return;
      }
      feedback = { kind: 'correct', retry: false };
      state.feedback = null;
      ctx.touch();
      markFoundVisual();
      refreshFeedback();
      markFooter();
      announce('找到 C 了');
      ctx.refreshTeacher();
      return;
    }
    // 错误分析
    state.attempts = (state.attempts || 0) + 1;
    const name = midiToName(pitch);
    const sol = midiToSolfege(pitch);
    let title = '还不是它';
    let text = '';
    let kind = 'other';
    if (pcOf(pitch) === 2) {
      kind = 're';
      title = '这是 Re，你找对这组了';
      text = '这是 Re，你找对这组了，往左退一个白键。';
      if (pitch === 62) ctx.logError('音高', '第一课找 C：点到了同一组两颗黑键之间的 Re（D4）');
      else ctx.logError('音高', `第一课找 C：点到了 Re（${name}）`);
    } else if (pcOf(pitch) === 0) {
      kind = 'other-c';
      const dir = pitch < 60 ? '低' : '高';
      title = `这是 C，不过是在${dir}一个八度的 C`;
      text = `这是 C（Do），它在中央 C 的${dir}一个八度：声音更${pitch < 60 ? '低、更厚' : '高、更亮'}。同一个音名，相隔十二个半音，这叫“八度”。再听两个 C 的高低，然后找画框那组两颗黑键左边的白键。`;
      ctx.logError('音高', `第一课找 C：点了另一个八度的 C（${name}）`);
      playTwoCs(pitch);
    } else if (pcOf(pitch) === 5) {
      kind = 'fa';
      title = '这是 Fa，在三颗黑键那组的左边';
      text = '这是 Fa。你找到的是三颗一组黑键左边的白键。先看画框里圈出的两颗黑键，再点它们左边的白键。';
      ctx.logError('音高', `第一课找 C：点到了三颗黑键左侧的 Fa（${name}）`);
      focusFrame();
    } else {
      text = `你点到的是 ${name}（${sol}）。先找到画框里的两颗黑键（它们是一组），再点紧靠这组左边的白键。`;
      ctx.logError('音高', `第一课找 C：点到了 ${name}`);
    }
    feedback = { kind: 'wrong', title, text, key: kind, pitch };
    state.feedback = { kind: 'wrong', title, text: text.replace(/<[^>]+>/g, ''), key: kind };
    ctx.touch();
    clearKeyMarkers(root, 'is-good');
    root.querySelectorAll('.l1-key-annotation-text').forEach((n) => n.remove());
    markKey(root, pitch, 'is-bad', true);
    refreshFeedback();
    ctx.refreshTeacher();
  }

  function focusFrame() {
    const frame = root.querySelector('.kb-frame');
    if (!frame) return;
    frame.classList.remove('is-pulsing');
    void frame.getBoundingClientRect();
    frame.classList.add('is-pulsing');
  }

  function bindStatic() {
    root.querySelectorAll('.keyboard-host').forEach((host) => {
      mountKeyboard(ctx, host, kbConfig(ctx, {
        labels: false,
        showKeymap: true,
        frames: [{ pitches: [61, 63], tone: 'gold', label: '画框里的两颗' }],
        onPress: onKey,
      }));
    });
    bindFeedback();
  }

  function render() {
    root.innerHTML = fullHTML();
    bindStatic();
    if (state.found) markFoundVisual();
    if (ctx.isSolved() && !state.retry) {
      markFooter();
    } else if (ctx.isSolved() && state.retry) {
      markFooter();
    }
  }

  render();

  return {
    destroy() {},
    replay() {
      if (state.found) ctx.engine.playPreview([60, 61, 63, 60], { timbre: appTimbre(ctx), step: 0.45, dur: 0.45 }).catch((err) => playErr(ctx, err));
      else focusFrame();
      ctx.teacher.flashTip('看黑键的分组：两颗一组、三颗一组。画框圈住的是两颗一组，它们左边的白键就是 C。');
    },
    revealAnswer() {
      if (state.found) return;
      ctx.markAnswerRevealed();
      state.retry = false;
      state.found = true;
      state.everFound = true;
      state.selected = 60;
      state.feedback = null;
      ctx.touch();
      markFoundVisual();
      refreshFeedback();
      markFooter('答案是 C4（中央 C）。已经用 C · Do · 1 标出来了，看答案后记为跟练。');
      ctx.refreshTeacher();
    },
    getTip() {
      if (state.found) return { title: '这里是 C（Do）', text: '两颗一组黑键的左边是 C。到高音谱表上它住在下加一线上，但现在不用记，先记住琴键的位置。' };
      if (feedback && feedback.kind === 'wrong') return { title: feedback.title || '再看一眼', text: String(feedback.text || '').replace(/<[^>]+>/g, '') };
      return { title: '先找两颗一组的黑键', text: '别急着数白键。先看黑键：两颗一组的左边白键是 C，画框已经帮你圈出了中间那组两颗黑键。' };
    },
    getDiagnostics() {
      return `找 C：\n目标：两颗一组黑键左边的白键（中央 C，MIDI 60）\n尝试次数：${state.attempts || 0}\n当前是否找到：${state.found ? '是' : '否'}`;
    },
    getAIContext() {
      return { step: '在两个八度的琴键上找到中央 C', currentSelection: state.lastWrong || null, attempts: state.attempts || 0, found: !!state.found, hint: '画框圈出中间的两颗黑键，左边白键为 C4' };
    },
    getVariants() { return null; },
  };
}

/* ============================================================
 * 屏幕 3 · 从左到右
 * ============================================================ */
function mountLeftRight(ctx) {
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('lesson1-order');
  const state = slot.data;
  if (!Array.isArray(state.userSeq)) state.userSeq = [];
  if (state.attempts == null) state.attempts = 0;
  if (ctx.isSolved()) { state.mode = 'success'; state.userSeq = [60, 62, 64]; }
  if (!state.mode) state.mode = 'free';
  let feedback = state.feedback || null;
  let demoId = 0;
  const target = [60, 62, 64];

  function feedbackHTML() {
    if (state.mode === 'success') {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>跟我弹：完成</b></div><p>Do → Re → Mi，顺序完全正确！向右走，音一格比一格高。白键之间的距离有时还藏着一颗黑键（比如 Do 到 Re 中间有 C♯），后面我们会再听。</p></div>`;
    }
    if (!feedback) return '';
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '准备')}</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>不急，再来一次</b></div><p>${feedback.text}</p></div>`;
  }

  function stepsHTML() {
    const labels = ['Do', 'Re', 'Mi'];
    return `<div class="l1-seq-progress" data-seq-progress>${labels.map((l, i) => {
      const done = state.userSeq.length > i || state.mode === 'success';
      const current = state.mode === 'follow' && state.userSeq.length === i;
      return `<span class="seq-step ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}"><i>${done ? icon('check') : i + 1}</i><b>${l}</b><small>${midiToName(target[i])} · ${target[i]}</small></span>`;
    }).join('')}</div>`;
  }

  function fullHTML() {
    const solved = state.mode === 'success';
    return `<div class="engine l1-engine l1-order ${solved ? 'is-solved' : ''}">
      <div class="l1-opening">
        <span class="task-tag">第 3 步 · 从左到右</span>
        <p class="l1-script">老师慢弹 Do、Re、Mi，再按相反次序弹。每个键响时亮起；你可以先自由点一点，然后按「跟我弹」。</p>
      </div>
      <div class="l1-order-top">
        <div class="l1-demo-btns">
          <button type="button" class="btn btn-ghost btn-sm" data-act="demo-up">${icon('play')} 听老师：Do → Re → Mi</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="demo-down">${icon('play')} 听老师：Mi → Re → Do</button>
        </div>
        <span class="mode-pill ${state.mode === 'follow' ? 'is-follow' : solved ? 'is-success' : ''}">${solved ? '已完成' : state.mode === 'follow' ? '跟我弹：进行中' : '自由探索'}</span>
      </div>
      ${stepsHTML()}
      <div class="keyboard-host" data-keyboard-host></div>
      <div class="l1-order-actions">
        <button type="button" class="btn btn-primary btn-lg" data-act="follow" ${solved ? 'disabled' : ''}>${icon('music')} ${state.mode === 'follow' ? '重新跟我弹' : '跟我弹'}</button>
        <span class="micro-note">${state.mode === 'follow' ? '从最左边的 Do 开始，按 Do → Re → Mi 依次点击琴键。停顿和误触都可以重来，不考速度。' : '先随便点点琴键听一听；准备好了就按「跟我弹」，老师弹什么，你就按什么顺序弹。'}</span>
      </div>
      <div data-l1-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function refreshSeq() {
    const host = root.querySelector('[data-seq-progress]');
    if (host) host.outerHTML = stepsHTML();
    const fb = root.querySelector('[data-l1-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    const pill = root.querySelector('.mode-pill');
    if (pill) {
      pill.className = `mode-pill ${state.mode === 'follow' ? 'is-follow' : state.mode === 'success' ? 'is-success' : ''}`;
      pill.textContent = state.mode === 'success' ? '已完成' : state.mode === 'follow' ? '跟我弹：进行中' : '自由探索';
    }
    const followBtn = root.querySelector('[data-act="follow"]');
    if (followBtn) { followBtn.disabled = state.mode === 'success'; followBtn.innerHTML = `${icon('music')} ${state.mode === 'follow' ? '重新跟我弹' : '跟我弹'}`; }
    const note = root.querySelector('.l1-order-actions .micro-note');
    if (note) note.textContent = state.mode === 'follow' ? '从最左边的 Do 开始，按 Do → Re → Mi 依次点击琴键。停顿和误触都可以重来，不考速度。' : (state.mode === 'success' ? 'Do → Re → Mi，顺序完全正确。向右，音就更高。' : '先随便点点琴键听一听；准备好了就按「跟我弹」，老师弹什么，你就按什么顺序弹。');
  }

  function playDemo(seq) {
    const id = ++demoId;
    const events = seq.map((p, i) => ev(p, i * 1.05, 1.0, 0.8, 'melody'));
    const eventsWithGap = seq.length === 3 && seq[0] === 60 && seq[1] === 62
      ? [ev(60, 0, 1.0, 0.8), ev(62, 1.2, 1.0, 0.8), ev(64, 2.4, 1.0, 0.8)]
      : [ev(64, 0, 1.0, 0.8), ev(62, 1.2, 1.0, 0.8), ev(60, 2.4, 1.0, 0.8)];
    clearKeyMarkers(root, 'is-active');
    ctx.engine.play(eventsWithGap, { bpm: 60, timbre: appTimbre(ctx), countIn: 0, tailSeconds: 0.35, reverb: 0.12 }, {
      onProgress: (beat) => {
        if (id !== demoId) return;
        if (beat < 0) { clearKeyMarkers(root, 'is-active'); return; }
        const idx = Math.min(2, Math.floor(beat / 1.2));
        setKeyActiveByEvents(root, [{ pitch: eventsWithGap[idx].pitch, start: 0, dur: 100 }], 0);
      },
      onEnd: () => { if (id === demoId) clearKeyMarkers(root, 'is-active'); },
    }).catch((err) => { if (id === demoId) playErr(ctx, err); });
  }

  function startFollow() {
    if (state.mode === 'success') return;
    demoId++;
    ctx.engine.stop();
    clearKeyMarkers(root, 'is-active');
    state.mode = 'follow';
    state.userSeq = [];
    state.attempts = 0;
    feedback = { kind: 'info', title: '轮到你了', text: '从最左边的 Do 开始，按 Do → Re → Mi 点三个键。点错会自动回到开头，再试一次。' };
    state.feedback = null;
    ctx.touch();
    refreshSeq();
    ctx.refreshTeacher();
  }

  function onKey(pitch) {
    if (state.mode === 'success') return;
    if (state.mode !== 'follow') {
      // 自由探索：不判定，只轻提示
      return;
    }
    const expected = target[state.userSeq.length];
    if (pitch === expected) {
      state.userSeq.push(pitch);
      feedback = { kind: 'info', title: '对了一个', text: `第 ${state.userSeq.length} 个音对了，继续往右找下一个。` };
      state.feedback = null;
      ctx.touch();
      if (state.userSeq.length === 3) {
        state.mode = 'success';
        feedback = { kind: 'correct' };
        ctx.touch();
        refreshSeq();
        footerFor(ctx, {}, { title: '跟我弹：完成', message: 'Do → Re → Mi，顺序完全正确！向右，音一格比一格高。' });
        announce('Do Re Mi 顺序正确');
        ctx.refreshTeacher();
        return;
      }
      refreshSeq();
      ctx.refreshTeacher();
      return;
    }
    // 误触
    state.attempts = (state.attempts || 0) + 1;
    const expectedName = midiToName(expected);
    const expectedSol = midiToSolfege(expected);
    const gotName = midiToName(pitch);
    const gotSol = midiToSolfege(pitch);
    const pos = state.userSeq.length + 1;
    ctx.logError('顺序', `跟我弹第 ${pos} 个音：点了 ${gotName}（${gotSol}），应为 ${expectedName}（${expectedSol}）`);
    let hint = '';
    if (state.userSeq.length === 0) hint = '老师弹的第一个音是 Do。先找到画框那组两颗黑键左边的白键。';
    else if (state.userSeq.length === 1) hint = 'Do 已经对了，第二个音往右找 Re（D4，紧挨 Do 右边的白键）。';
    else hint = 'Do、Re 都对了，第三个音再往右一个是 Mi（E4）。';
    state.userSeq = [];
    feedback = { kind: 'wrong', text: `你点的是 ${gotName}（${gotSol}），这一声需要 ${expectedName}（${expectedSol}）。${hint} 误触不要紧，从 Do 重新开始。` };
    state.feedback = null;
    ctx.touch();
    refreshSeq();
    ctx.refreshTeacher();
  }

  function bindStatic() {
    const host = root.querySelector('[data-keyboard-host]');
    mountKeyboard(ctx, host, kbConfig(ctx, { labels: true, showKeymap: true, onPress: onKey }));
    root.querySelector('[data-act="demo-up"]').addEventListener('click', () => playDemo([60, 62, 64]));
    root.querySelector('[data-act="demo-down"]').addEventListener('click', () => playDemo([64, 62, 60]));
    root.querySelector('[data-act="follow"]').addEventListener('click', startFollow);
  }

  function render() {
    root.innerHTML = fullHTML();
    bindStatic();
    if (ctx.isSolved()) {
      footerFor(ctx, {}, { title: '跟我弹：完成', message: 'Do → Re → Mi，顺序完全正确！向右，音一格比一格高。' });
    }
  }

  render();

  return {
    destroy() { demoId++; },
    replay() {
      playDemo([60, 62, 64]);
      const t = setTimeout(() => { if (root.isConnected) playDemo([64, 62, 60]); }, 3900);
      ctx.cleanups.push(() => clearTimeout(t));
    },
    revealAnswer() {
      if (state.mode === 'success') return;
      ctx.markAnswerRevealed();
      state.mode = 'success';
      state.userSeq = [60, 62, 64];
      feedback = { kind: 'correct' };
      state.feedback = null;
      ctx.touch();
      refreshSeq();
      footerFor(ctx, { usedAnswer: true, guided: true }, { title: '跟我弹：完成', message: '顺序是 Do → Re → Mi。看答案后，这一步记为跟练。' });
      ctx.refreshTeacher();
    },
    getTip() {
      if (state.mode === 'success') return { title: '跟我弹完成', text: '向右，音就更高。白键之间的距离有时藏着一颗黑键，后面再慢慢听。' };
      if (feedback && feedback.kind === 'wrong') return { title: '从 Do 重新开始', text: '先别急着点。听一遍老师正向的顺序，再按「重新跟我弹」，从最左边的 Do 开始。' };
      if (state.mode === 'follow') return { title: '看顺序，不看速度', text: `该第 ${state.userSeq.length + 1} 个音了，它应该是 ${midiToSolfege(target[state.userSeq.length])}。停顿没关系，想清楚再点。` };
      return { title: '先听，再自由试试', text: '可以先点一两个琴键听听它们的位置，再按“跟我弹”。记住：Do、Re、Mi 是紧挨着从左到右的三个白键。' };
    },
    getDiagnostics() {
      return `从左到右：\n模式：${state.mode}\n已正确弹出的音：${state.userSeq.map((p) => midiToName(p)).join(' → ') || '无'}\n误触次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { step: '听老师慢弹 Do Re Mi 与反向，再按跟我弹依次点击 Do Re Mi', mode: state.mode, currentSequence: state.userSeq.map(midiToSolfege), expectedNext: state.mode === 'follow' && state.userSeq.length < 3 ? midiToName(target[state.userSeq.length]) : null, wrongTaps: state.attempts || 0 };
    },
    getVariants() { return null; },
  };
}

/* ============================================================
 * 屏幕 4 · 四个脚印
 * ============================================================ */
function mountFootprints(ctx) {
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('lesson1-four');
  const state = slot.data;
  if (!Array.isArray(state.cells) || state.cells.length !== 4) state.cells = [null, null, null, null];
  if (ctx.isSolved()) state.cells = TARGET_WORD.slice();
  if (state.selected == null) state.selected = Math.max(0, state.cells.findIndex((p) => p == null));
  if (state.selected > 3 || state.selected < 0) state.selected = 0;
  if (state.selected > 3) state.selected = 3;
  if (state.attempts == null) state.attempts = 0;
  if (state.success == null) state.success = !!ctx.isSolved();
  if (ctx.isSolved()) state.success = true;
  let feedback = state.feedback || null;
  let transport = null;
  let prefixCtrl = null;
  let prefixId = 0;
  let loopOn = false;
  let lastWrongSig = state.lastWrongSig || null;

  function filled() { return state.cells.every((p) => p != null); }
  function isCorrect() { return state.cells.every((p, i) => p === TARGET_WORD[i]); }
  function fillEvents() {
    return state.cells.map((p, i) => (p == null ? null : ev(p, i, 1, 0.82, 'melody'))).filter(Boolean);
  }

  function cellHTML(p, i) {
    const sel = state.selected === i && !state.success;
    return `<button type="button" class="foot-cell ${p == null ? 'is-empty' : 'is-filled'} ${sel ? 'is-selected' : ''}" data-foot="${i}" aria-label="第 ${i + 1} 拍${p == null ? '，空' : `，${midiToName(p)} ${midiToSolfege(p)}`}">
      <span class="foot-index">第 ${i + 1} 拍</span>
      ${p == null ? `<span class="foot-empty">空</span><small>点我，再按琴键</small>` : `<span class="foot-sol">${esc(midiToSolfege(p))}</span><span class="foot-name">${esc(midiToName(p))} · ${midiToJianpuParts(p).degree}</span><span class="foot-midi">${p}</span>`}
    </button>`;
  }

  function cellsHTML() {
    return state.cells.map((p, i) => {
      let html = cellHTML(p, i);
      if (state.success) html = html.replace('class="foot-cell', 'class="foot-cell is-good');
      return html;
    }).join('');
  }

  function feedbackHTML() {
    if (state.success) {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>四个脚印都对上了</b></div><p>你决定音高，时间已经排得整整齐齐：Do · Re · Mi · Do，每格一拍，一共四拍。第一格和第四格都是 Do，听起来像从家出发，又走回了家。</p></div>`;
    }
    const prefixProblem = state.cells[0] === TARGET_WORD[0] && state.cells[1] != null && state.cells[1] !== TARGET_WORD[1];
    if (prefixProblem && !filled()) {
      return `<div class="feedback-card is-wrong prefix-fb">
        <div class="fb-head">${icon('headphones')}<b>先只比较前两格</b></div>
        <p>原句前两格是 <b>Do–Re</b>，你的前两格是 <b>${esc(midiToSolfege(state.cells[0]))}–${esc(midiToSolfege(state.cells[1]))}</b>（${esc(midiToName(state.cells[1]))}）。Re 和 Mi 是相邻的两颗白键，往左挪一格就回到 Re。</p>
        <div class="fb-actions"><button type="button" class="btn btn-ghost btn-sm" data-act="loop-prefix">${loopOn ? `${icon('stop')} 停止循环对比` : `${icon('play')} 只循环对比前两格`}</button><span class="micro-note">第一遍是原句，第二遍是你的作答。</span></div>
      </div>`;
    }
    if (feedback && feedback.kind === 'wrong') {
      return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '还差一格')}</b></div><p>${esc(feedback.text)}</p></div>`;
    }
    if (loopOn) {
      return `<div class="feedback-card is-info"><div class="fb-head">${icon('play')}<b>循环对比前两格</b></div><p>第一遍是原句 Do–Re，第二遍是你的前两格。听听第二格，它们是不是挨着的两颗白键？</p></div>`;
    }
    if (feedback && feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text)}</p></div>`;
    return '';
  }

  function fullHTML() {
    return `<div class="engine l1-engine l1-four ${state.success ? 'is-solved' : ''}">
      <div class="l1-opening">
        <span class="task-tag">第 4 步 · 四个脚印</span>
        <p class="l1-script">每格一拍，一共四拍。点琴键依次填 <b>Do · Re · Mi · Do</b>；点格子可以选中替换，按 <kbd>Backspace</kbd> 撤回。</p>
        <p class="l1-sub">${icon('bulb')} 你决定音高，我先替你把时间排整齐。自动播放每分钟 72 拍。</p>
      </div>
      <div class="foot-board">
        <div class="foot-cells" data-foot-cells>${cellsHTML()}</div>
        <div class="foot-tip">${icon('info')} 点一个格子，再按下面的琴键；填错就选中它重新按，或按退格撤回。</div>
      </div>
      <div class="keyboard-host" data-keyboard-host></div>
      ${transportBlockHTML({ metronome: false, playText: '播放我的四拍' })}
      <div data-l1-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function refreshCells() {
    const host = root.querySelector('[data-foot-cells]');
    if (host) { host.innerHTML = cellsHTML(); bindCells(); }
    const fb = root.querySelector('[data-l1-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    bindFeedback();
    if (transport) {
      transport.setEvents(fillEvents());
    }
    const solvedLock = root.querySelector('[data-foot-cells]');
    if (solvedLock) solvedLock.classList.toggle('is-locked', !!state.success);
  }

  function bindCells() {
    root.querySelectorAll('.foot-cell').forEach((btn) => btn.addEventListener('click', () => {
      if (state.success) return;
      const i = Number(btn.dataset.foot);
      state.selected = i;
      ctx.touch();
      refreshCells();
    }));
  }

  function clearPlaybackMarks() {
    root.querySelectorAll('.foot-cell.is-playing, .foot-cell.is-demo, .foot-cell.is-user').forEach((el) => el.classList.remove('is-playing', 'is-demo', 'is-user'));
    clearKeyMarkers(root, 'is-active');
  }

  function stopPrefixLoop() {
    prefixId++;
    if (prefixCtrl) { try { prefixCtrl.stop(); } catch (_) { /* 忽略 */ } prefixCtrl = null; }
    loopOn = false;
    clearPlaybackMarks();
  }

  function startPrefixLoop() {
    if (state.cells[1] == null) return;
    if (transport) transport.stop({ silent: true });
    stopPrefixLoop();
    const id = ++prefixId;
    loopOn = true;
    const tgt = [60, 62];
    const usr = [state.cells[0], state.cells[1]];
    const events = [
      ev(tgt[0], 0, 1, 0.82, 'melody'), ev(tgt[1], 1, 1, 0.82, 'melody'),
      ev(usr[0] == null ? 60 : usr[0], 2, 1, 0.8, 'melody'), ev(usr[1] == null ? 62 : usr[1], 3, 1, 0.8, 'melody'),
    ];
    if (feedback && feedback.kind === 'wrong') feedback = null;
    const fb = root.querySelector('[data-l1-feedback]');
    if (fb) fb.innerHTML = feedbackHTML();
    bindFeedback();
    ctx.engine.play(events, { bpm: 72, timeSig: [4, 4], timbre: appTimbre(ctx), countIn: 0, loop: true, loopBeats: 4, tailSeconds: 0, reverb: 0.08 }, {
      onProgress: (beat) => {
        if (id !== prefixId) return;
        root.querySelectorAll('.foot-cell').forEach((el) => {
          const i = Number(el.dataset.foot);
          let on = false; let cls = '';
          if (beat >= 0 && beat < 2) { on = i === Math.floor(beat); cls = 'is-demo'; }
          else if (beat >= 2 && beat < 4) { on = i === Math.floor(beat - 2); cls = 'is-user'; }
          el.classList.toggle(cls, on);
          el.classList.remove(cls === 'is-demo' ? 'is-user' : 'is-demo');
        });
        const cur = beat >= 0 && beat < 2 ? tgt[Math.floor(beat)] : beat >= 2 && beat < 4 ? (usr[Math.floor(beat - 2)] == null ? null : usr[Math.floor(beat - 2)]) : null;
        if (cur != null) setKeyActiveByEvents(root, [{ pitch: cur, start: 0, dur: 100 }], 0);
        else clearKeyMarkers(root, 'is-active');
      },
    }).then((ctrl) => {
      if (id !== prefixId) { if (ctrl) ctrl.stop(); return; }
      prefixCtrl = ctrl;
    }).catch((err) => {
      if (id !== prefixId) return;
      loopOn = false;
      playErr(ctx, err);
    });
  }

  function bindFeedback() {
    const loop = root.querySelector('[data-act="loop-prefix"]');
    if (loop) loop.addEventListener('click', () => {
      if (loopOn) { stopPrefixLoop(); refreshCells(); }
      else startPrefixLoop();
    });
  }

  function firstWrongHint() {
    const bad = state.cells.findIndex((p, i) => p !== TARGET_WORD[i]);
    if (bad < 0) return '';
    const cur = state.cells[bad];
    const want = TARGET_WORD[bad];
    if (cur == null) return `第 ${bad + 1} 格还是空的。`;
    if (bad === 1) return `第 2 格现在是 ${midiToName(cur)}（${midiToSolfege(cur)}），目标是 Re（D4，62）。Re 和 Mi 是相邻的白键，往左一格。`;
    return `第 ${bad + 1} 格现在是 ${midiToName(cur)}（${midiToSolfege(cur)}），目标是 ${midiToName(want)}（${midiToSolfege(want)}）。点这一格，再按正确的音。`;
  }

  function solveNow() {
    if (state.success) return false;
    state.success = true;
    state.solved = true;
    state.selected = 0;
    feedback = { kind: 'correct' };
    state.feedback = null;
    ctx.touch();
    stopPrefixLoop();
    if (transport) transport.stop({ silent: true });
    refreshCells();
    announce('四个脚印正确');
    footerFor(ctx, {}, { title: '四个脚印都对上了', message: 'Do · Re · Mi · Do，每格一拍，一共四拍。点“下一步”继续。' });
    ctx.refreshTeacher();
    return true;
  }

  function autoCheck() {
    if (state.success) return false;
    if (!filled()) {
      lastWrongSig = null;
      return false;
    }
    if (isCorrect()) { solveNow(); return true; }
    const sig = state.cells.join(',');
    if (lastWrongSig !== sig) {
      lastWrongSig = sig;
      state.lastWrongSig = sig;
      state.attempts = (state.attempts || 0) + 1;
      const sameSet = state.cells.slice().sort((a, b) => a - b).join(',') === TARGET_WORD.slice().sort((a, b) => a - b).join(',');
      const bad = state.cells.findIndex((p, i) => p !== TARGET_WORD[i]);
      ctx.logError(sameSet ? '顺序' : '音高', `四个脚印第 ${bad + 1} 格为 ${midiToName(state.cells[bad])}，目标 ${midiToName(TARGET_WORD[bad])}`);
      feedback = { kind: 'wrong', title: '四格都填满了，但还没对上', text: firstWrongHint() + ' 先改这一格，再听听看。' };
      state.feedback = feedback;
      ctx.touch();
      refreshCells();
      ctx.refreshTeacher();
    }
    return false;
  }

  function onKey(pitch) {
    if (state.success) return;
    if (loopOn || prefixCtrl) { stopPrefixLoop(); loopOn = false; }
    if (transport && transport.playing) transport.stop({ silent: true });
    let idx = state.selected;
    if (idx == null || idx < 0 || idx > 3) idx = 0;
    state.cells[idx] = pitch;
    // 自动跳到下一格（优先空格，否则下一格）
    let next = -1;
    for (let k = 1; k < 4; k++) { const j = (idx + k) % 4; if (state.cells[j] == null) { next = j; break; } }
    state.selected = next >= 0 ? next : Math.min(3, idx + 1);
    if (next < 0) state.selected = 3;
    state.feedback = null;
    feedback = null;
    ctx.touch();
    refreshCells();
    autoCheck();
  }

  function onBackspace() {
    if (state.success) return;
    let idx = state.selected;
    if (state.cells[idx] == null) {
      let found = -1;
      for (let i = idx - 1; i >= 0; i--) if (state.cells[i] != null) { found = i; break; }
      if (found < 0) for (let i = 3; i >= 0; i--) if (state.cells[i] != null) { found = i; break; }
      if (found < 0) return;
      idx = found;
    }
    state.cells[idx] = null;
    state.selected = idx;
    state.feedback = null;
    feedback = null;
    state.lastWrongSig = null;
    lastWrongSig = null;
    ctx.touch();
    refreshCells();
    ctx.refreshTeacher();
  }

  function onDocKey(e) {
    if (state.success) return;
    if (isTypingTarget(e.target)) return;
    if (e.key === 'Backspace') { e.preventDefault(); onBackspace(); }
  }

  function bindTransport() {
    transport = makeTransport(ctx, root, {
      events: fillEvents(),
      bpm: 72,
      timeSig: [4, 4],
      countIn: true,
      loop: false,
      loopBeats: 4,
      endBeat: 4,
      tailSeconds: 0.35,
      playText: '播放我的四拍',
      metronome: false,
      onPlay: () => { stopPrefixLoop(); loopOn = false; },
      onProgress: (beat, info) => {
        if (info && info.counting) {
          root.querySelectorAll('.foot-cell.is-playing').forEach((el) => el.classList.remove('is-playing'));
          clearKeyMarkers(root, 'is-active');
          return;
        }
        clearKeyMarkers(root, 'is-active');
        root.querySelectorAll('.foot-cell').forEach((el) => {
          const i = Number(el.dataset.foot);
          el.classList.toggle('is-playing', i === Math.floor(beat + 1e-6));
        });
        const idx = Math.floor(beat + 1e-6);
        const p = idx >= 0 && idx < 4 ? state.cells[idx] : null;
        if (p != null) setKeyActiveByEvents(root, [{ pitch: p, start: 0, dur: 100 }], 0);
      },
      onEnd: () => {
        root.querySelectorAll('.foot-cell.is-playing').forEach((el) => el.classList.remove('is-playing'));
        clearKeyMarkers(root, 'is-active');
      },
      onStop: () => {
        root.querySelectorAll('.foot-cell.is-playing').forEach((el) => el.classList.remove('is-playing'));
        clearKeyMarkers(root, 'is-active');
      },
      onStep: (ev0) => {
        root.querySelectorAll('.foot-cell').forEach((el) => el.classList.remove('is-playing'));
        const i = Math.round(ev0.start);
        const el = root.querySelector(`.foot-cell[data-foot="${i}"]`);
        if (el) el.classList.add('is-playing');
        setKeyActiveByEvents(root, [{ pitch: ev0.pitch, start: 0, dur: 100 }], 0);
      },
      onError: (err) => {
        if (err && /还没有可以播放/.test(String(err.message || ''))) {
          feedback = { kind: 'info', text: '四格还是空的。先在琴键上按 Do，把第一格填上。' };
          const fb = root.querySelector('[data-l1-feedback]');
          if (fb) fb.innerHTML = feedbackHTML();
        } else playErr(ctx, err);
      },
    });
  }

  function bindStatic() {
    const host = root.querySelector('[data-keyboard-host]');
    mountKeyboard(ctx, host, kbConfig(ctx, { labels: true, showKeymap: true, onPress: onKey }));
    bindCells();
    bindTransport();
    document.addEventListener('keydown', onDocKey);
    ctx.cleanups.push(() => document.removeEventListener('keydown', onDocKey));
  }

  function render() {
    root.innerHTML = fullHTML();
    bindStatic();
    bindFeedback();
    if (!state.success) autoCheck();
    if (ctx.isSolved() && !state.success) { state.success = true; refreshCells(); }
    if (state.success) {
      footerFor(ctx, {}, { title: '四个脚印都对上了', message: 'Do · Re · Mi · Do，每格一拍，一共四拍。' });
    }
  }

  render();

  return {
    destroy() { prefixId++; if (prefixCtrl) { try { prefixCtrl.stop(); } catch (_) { /* 忽略 */ } } },
    replay() {
      if (!fillEvents().length) return;
      if (transport) transport.togglePlay();
    },
    revealAnswer() {
      if (state.success) return;
      ctx.markAnswerRevealed();
      state.cells = TARGET_WORD.slice();
      state.success = true;
      state.solved = true;
      feedback = { kind: 'correct' };
      state.feedback = null;
      ctx.touch();
      stopPrefixLoop();
      if (transport) transport.stop({ silent: true });
      refreshCells();
      footerFor(ctx, { usedAnswer: true, guided: true }, { title: '四个脚印', message: '答案是 Do · Re · Mi · Do。看答案后，这一步记为跟练。' });
      ctx.refreshTeacher();
    },
    getTip() {
      if (state.success) return { title: '四个脚印都对上了', text: '每格一拍，四格就是四拍。第一格和第四格都是 Do，旋律从家出发又回到了家。' };
      const prefixProblem = state.cells[0] === 60 && state.cells[1] != null && state.cells[1] !== 62;
      if (prefixProblem) return { title: '第二格差一格', text: '第二格现在是 Mi（E4），目标是 Re（D4，62）。Re 和 Mi 是相邻的白键，往左退一格；也可以点“只循环对比前两格”。' };
      if (feedback && feedback.kind === 'wrong') return { title: '先改一格', text: feedback.text };
      if (state.cells[0] == null) return { title: '从 Do 开始', text: '第一格点 Do（C4，60），第二格 Re，第三格 Mi，第四格再回到 Do。每填一个音，点一下下一个格子或者会自动跳到下一格。' };
      return { title: '一步一步填', text: '你决定音高，节拍器替你数 1、2、3、4。填完点“播放我的四拍”，听听四格是不是每格一拍。' };
    },
    getDiagnostics() {
      return `四个脚印：\n当前四格：${state.cells.map((p, i) => `第${i + 1}格 ${p == null ? '空' : midiToName(p)}`).join('，')}\n目标：Do Re Mi Do（每格一拍）\n错误检查次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { step: '在四个等长格子里填入 Do Re Mi Do，每格一拍，可替换与退格', currentCells: state.cells.map((p, i) => ({ beat: i + 1, midi: p, name: p == null ? null : midiToName(p) })), attempts: state.attempts || 0, targetBeats: 4 };
    },
    getVariants() { return null; },
  };
}

/* ============================================================
 * 屏幕 5 · 自己变一次
 * ============================================================ */
function mountVariant(ctx) {
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('lesson1-variant');
  const state = slot.data;
  if (!Array.isArray(state.variant) || state.variant.length !== 4) state.variant = TARGET_WORD.slice();
  if (ctx.isSolved()) {
    state.changed = true;
    state.variant = [60, 62, 64, state.savedLast || state.variant[3] || 62];
    state.preference = state.preference || 'original';
    state.chosenVersion = state.chosenVersion || 'original';
    state.saved = true;
  }
  if (state.preference === undefined) state.preference = null;
  if (!state.chosenVersion) state.chosenVersion = 'original';
  if (state.feedback == null) state.feedback = null;
  let feedback = state.feedback || null;
  let playId = 0;
  let playedOriginal = false;
  let playedVariant = false;

  function changedOK() { return state.variant[3] === 62; }
  function preferredEvents() {
    return (state.chosenVersion === 'variant' ? state.variant : TARGET_WORD).map((p, i) => ev(p, i, 1, 0.82, 'melody'));
  }

  function cellsHTML() {
    return state.variant.map((p, i) => {
      const fixed = i < 3;
      const sel = state.selected === i && !state.saved;
      return `<button type="button" class="foot-cell v-cell ${sel ? 'is-selected' : ''} ${fixed ? 'is-fixed' : 'is-editable'} ${i === 3 && p === 62 && state.changed ? 'is-changed' : ''}" data-vcell="${i}" aria-label="第 ${i + 1} 拍 ${midiToName(p)} ${midiToSolfege(p)}${fixed ? '，已复制' : '，可替换'}">
        <span class="foot-index">第 ${i + 1} 拍${fixed ? ' · 复制' : ' · 可替换'}</span>
        <span class="foot-sol">${esc(midiToSolfege(p))}</span>
        <span class="foot-name">${esc(midiToName(p))} · ${midiToJianpuParts(p).degree}</span>
        <span class="foot-midi">${p}</span>
      </button>`;
    }).join('');
  }

  function preferenceHTML() {
    if (state.saved) {
      return `<div class="l1-saved-note">${icon('check')} 已保存到作品夹：《${esc(ctx.step?.saveWork?.title || '第一次四拍')}》</div>`;
    }
    if (!changedOK()) {
      return `<div class="pref-locked">${icon('lock')} 先把最后一格换成 Re（D4，62），再连听两版作比较。</div>`;
    }
    const prefs = [
      ['original', '原句更像说完了', '回到 Do 更稳，像一句话落了地。'],
      ['variant', '我的版本更像说完了', '停在 Re 有开放的余味，也可以接下一句。'],
      ['unsure', '我听不出来', '这也完全没问题，两版的感觉很接近。'],
    ];
    return `<div class="pref-block">
      <h3 class="q-title">哪一个更像说完了？</h3>
      <div class="pref-options">
        ${prefs.map(([key, label, sub]) => `<button type="button" class="pref-option ${state.preference === key ? 'is-on' : ''}" data-pref="${key}" aria-pressed="${state.preference === key}">
          <span class="pref-radio"></span><span><b>${esc(label)}</b><small>${esc(sub)}</small></span>
        </button>`).join('')}
      </div>
      ${state.preference ? `<div class="pref-note">${icon('bulb')} 在这里，回到 Do 往往比较稳；把 Re 留在末尾，也可以用来接下一句。没有标准输赢，选你更喜欢的就好。</div>
        <div class="pref-choose">
          <span class="tool-label">保存时切回最喜欢的版本</span>
          <button type="button" class="toggle-pill ${state.chosenVersion === 'original' ? 'is-on' : ''}" data-version="original">${icon('music')} 原句（停在 Do）</button>
          <button type="button" class="toggle-pill ${state.chosenVersion === 'variant' ? 'is-on' : ''}" data-version="variant">${icon('music')} 我的版本（停在 Re）</button>
          <button type="button" class="btn btn-primary btn-sm" data-act="save-l1work">${icon('save')} 保存《${esc(ctx.step?.saveWork?.title || '第一次四拍')}》</button>
        </div>` : ''}
    </div>`;
  }

  function variantFeedbackHTML() {
    if (state.saved) {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>《第一次四拍》已保存</b></div><p>你保留了${state.chosenVersion === 'variant' ? '停在 Re 的开放版本' : '回到 Do 的稳定版本'}。它已经进入作品夹，之后随时可以打开重听、改一改或导出 MIDI。下一课，我们会从你的存档继续，把其中一个音延长。</p></div>`;
    }
    if (state.variant[3] !== 62 && state.changed) {
      return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>再听听这一版</b></div><p>最后一格现在是 ${esc(midiToName(state.variant[3]))}（${esc(midiToSolfege(state.variant[3]))}）。题目请把它换成 <b>Re（D4，62）</b>，再比较“回到 Do”和“停在 Re”两种结尾。</p></div>`;
    }
    if (feedback && feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text)}</p></div>`;
    return '';
  }

  function fullHTML() {
    return `<div class="engine l1-engine l1-variant ${state.saved ? 'is-solved' : ''}">
      <div class="l1-opening">
        <span class="task-tag">第 5 步 · 自己变一次</span>
        <p class="l1-script">复制原句 <b>Do · Re · Mi · Do</b>，只把最后一格换成 <b>Re（D4）</b>。连听两版，说说哪一个更像说完了。</p>
        <p class="l1-sub">这是感受题，没有输赢；你可以选“听不出来”。</p>
      </div>
      <div class="variant-compare">
        <div class="version-card is-original">
          <div class="vc-head"><span class="task-tag">原句</span><small>Do · Re · Mi · Do</small></div>
          <div class="vc-cells">${TARGET_WORD.map((p, i) => `<span class="vc-cell"><b>${esc(midiToSolfege(p))}</b><small>${esc(midiToName(p))}</small></span>`).join('')}</div>
          <button type="button" class="btn btn-ghost btn-sm" data-act="play-original">${icon('play')} 听原句</button>
        </div>
        <div class="variant-arrow" aria-hidden="true">${icon('arrowRight')}</div>
        <div class="version-card is-variant">
          <div class="vc-head"><span class="task-tag is-accent">我的版本（复制后修改）</span><small>${changedOK() ? '停在 Re' : '点最后一格，再按琴键'}</small></div>
          <div class="vc-cells l1-vcells" data-vcells>${cellsHTML()}</div>
          <button type="button" class="btn btn-ghost btn-sm" data-act="play-variant">${icon('play')} 听我的版本</button>
        </div>
      </div>
      <div class="variant-listen-row">
        <button type="button" class="btn btn-soft btn-sm" data-act="play-both">${icon('headphones')} 连听两版</button>
        <span class="micro-note">先听原句，再听你的版本。两版只差最后一个音。</span>
      </div>
      <div class="keyboard-host" data-keyboard-host></div>
      <div class="vc-help">${icon('info')} 前三格是复制的原句，不用改。只点第四格选中，再在琴键上按 Re（D4，62）。</div>
      <div data-variant-feedback>${variantFeedbackHTML()}</div>
      <div data-pref-area>${preferenceHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function refreshAll() {
    const cells = root.querySelector('[data-vcells]');
    if (cells) { cells.innerHTML = cellsHTML(); bindCells(); }
    const fb = root.querySelector('[data-variant-feedback]');
    if (fb) fb.innerHTML = variantFeedbackHTML();
    const pref = root.querySelector('[data-pref-area]');
    if (pref) { pref.innerHTML = preferenceHTML(); bindPref(); }
    if (feedback && feedback.kind === 'info') {
      const vfb = root.querySelector('[data-variant-feedback]');
      if (vfb) vfb.innerHTML = variantFeedbackHTML();
    }
    root.classList.toggle('is-solved', !!state.saved);
    const sub = root.querySelector('.l1-sub');
    if (sub && state.saved) sub.textContent = '已保存，随时可以在作品夹重听。';
  }

  function bindCells() {
    root.querySelectorAll('[data-vcell]').forEach((btn) => btn.addEventListener('click', () => {
      if (state.saved) return;
      const i = Number(btn.dataset.vcell);
      state.selected = i;
      ctx.touch();
      refreshAll();
      if (i < 3) ctx.teacher.flashTip('前三格是复制的原句。只点第四格，换成 Re（D4）。');
    }));
  }

  function onKey(pitch) {
    if (state.saved) return;
    state.selected = 3;
    state.variant[3] = pitch;
    state.changed = true;
    if (pitch !== 62) {
      state.preference = null;
    } else {
      state.preference = null;
    }
    state.chosenVersion = 'original';
    state.feedback = null;
    feedback = null;
    ctx.touch();
    refreshAll();
    ctx.refreshTeacher();
  }

  function playEvents(events, kindLabel) {
    const id = ++playId;
    ctx.engine.play(events, { bpm: 76, timbre: appTimbre(ctx), countIn: 0, tailSeconds: 0.35, reverb: 0.1 }, {
      onEnd: () => { if (id === playId) root.classList.remove('is-playing-audio'); },
    }).catch((err) => { if (id === playId) playErr(ctx, err); });
    root.classList.add('is-playing-audio');
  }

  function playOriginal() {
    if (state.saved && state.chosenVersion === 'variant') {
      // 仍可听原句
    }
    playEvents(TARGET_WORD.map((p, i) => ev(p, i, 1, 0.82, 'melody')), 'original');
    playedOriginal = true;
  }
  function playVariant() {
    playEvents(state.variant.map((p, i) => ev(p, i, 1, 0.82, 'melody')), 'variant');
    playedVariant = true;
  }
  function playBoth() {
    if (!changedOK()) { ctx.teacher.flashTip('先把最后一格换成 Re，再连听两版。'); return; }
    const evs = [];
    TARGET_WORD.forEach((p, i) => evs.push(ev(p, i, 1, 0.82, 'melody')));
    state.variant.forEach((p, i) => evs.push(ev(p, 5.2 + i, 1, 0.82, 'melody')));
    playEvents(evs, 'both');
    playedOriginal = true; playedVariant = true;
  }

  function choosePref(key) {
    if (state.saved) return;
    if (!changedOK()) return;
    state.preference = key;
    state.chosenVersion = key === 'variant' ? 'variant' : 'original';
    state.feedback = null;
    feedback = null;
    ctx.touch();
    refreshAll();
    ctx.refreshTeacher();
  }

  function chooseVersion(v) {
    if (state.saved || !state.preference) return;
    state.chosenVersion = v;
    ctx.touch();
    refreshAll();
  }

  function saveWorkNow() {
    if (state.saved) return;
    if (!changedOK()) { ctx.teacher.flashTip('先把最后一格换成 Re（D4，62）再保存。'); return; }
    if (!state.preference) { ctx.teacher.flashTip('先选一选哪一个更像说完了，再保存你更喜欢的那一版。'); return; }
    state.saved = true;
    state.savedLast = state.variant[3];
    state.feedback = null;
    feedback = null;
    ctx.touch();
    ctx.saveWork(ctx.step, {
      events: preferredEvents(),
      bpm: 76,
      timeSig: [4, 4],
      key: 'C',
      preference: state.preference,
      chosenVersion: state.chosenVersion,
      variantEvents: state.variant.map((p, i) => ev(p, i, 1, 0.82, 'melody')),
      originalEvents: TARGET_WORD.map((p, i) => ev(p, i, 1, 0.82, 'melody')),
      note: state.chosenVersion === 'variant' ? '停在 Re 的开放版本' : '回到 Do 的稳定版本',
    });
    refreshAll();
    footerFor(ctx, { usedAnswer: false }, { title: '《第一次四拍》已保存', message: '作品已经进入作品夹，随时可以重听、修改或导出 MIDI。' });
    announce('作品第一次四拍已保存');
    ctx.refreshTeacher();
  }

  function bindPref() {
    root.querySelectorAll('[data-pref]').forEach((btn) => btn.addEventListener('click', () => choosePref(btn.dataset.pref)));
    root.querySelectorAll('[data-version]').forEach((btn) => btn.addEventListener('click', () => chooseVersion(btn.dataset.version)));
    const save = root.querySelector('[data-act="save-l1work"]');
    if (save) save.addEventListener('click', saveWorkNow);
  }

  function bindStatic() {
    const host = root.querySelector('[data-keyboard-host]');
    mountKeyboard(ctx, host, kbConfig(ctx, { labels: true, showKeymap: true, onPress: onKey }));
    root.querySelector('[data-act="play-original"]').addEventListener('click', playOriginal);
    root.querySelector('[data-act="play-variant"]').addEventListener('click', playVariant);
    root.querySelector('[data-act="play-both"]').addEventListener('click', playBoth);
    bindCells();
    bindPref();
  }

  function render() {
    root.innerHTML = fullHTML();
    bindStatic();
    if (state.saved) {
      footerFor(ctx, {}, { title: '《第一次四拍》已保存', message: '作品已经进入作品夹，随时可以重听、修改或导出 MIDI。' });
    } else if (ctx.isSolved()) {
      state.saved = true;
      refreshAll();
      footerFor(ctx, {}, { title: '《第一次四拍》已保存', message: '作品已经进入作品夹。' });
    }
  }

  render();

  return {
    destroy() { playId++; },
    replay() { playBoth(); },
    revealAnswer() {
      if (state.saved) return;
      ctx.markAnswerRevealed();
      state.variant = [60, 62, 64, 62];
      state.changed = true;
      state.preference = state.preference || 'original';
      state.chosenVersion = state.chosenVersion || 'original';
      state.feedback = null;
      feedback = null;
      ctx.touch();
      refreshAll();
      saveWorkNow();
    },
    getTip() {
      if (state.saved) return { title: '《第一次四拍》已保存', text: '回到 Do 往往更稳；停在 Re 也可以用来接下一句。两种结尾都可以是好的选择。' };
      if (!changedOK()) return { title: '只改最后一格', text: '前三格不动。点第四格选中，再在琴键上按 Re（D4，62）；然后连听两版。' };
      if (!state.preference) return { title: '这是感受题，不是判断题', text: '连听两版，把注意力放在最后一个音：停在 Do 像回到家，停在 Re 像话还没说完。选你真实的感觉，包括“听不出来”。' };
      return { title: '切回你最喜欢的那版再保存', text: '“原句（停在 Do）”和“我的版本（停在 Re）”都可以保存。选好了就点“保存《第一次四拍》”。' };
    },
    getDiagnostics() {
      return `自己变一次：\n我的版本：${state.variant.map((p) => midiToName(p)).join(' ')}\n是否已把末音改为 Re：${changedOK() ? '是' : '否'}\n感受选择：${state.preference || '未选'}\n将保存版本：${state.chosenVersion === 'variant' ? '停在 Re 的版本' : '原句（停在 Do）'}`;
    },
    getAIContext() {
      return { step: '复制 Do Re Mi Do，把最后一格换成 Re，两版连听并选择更喜欢的一版保存', currentVariant: state.variant.map((p) => midiToName(p)), preference: state.preference, chosenVersion: state.chosenVersion, saved: !!state.saved, playsOriginal: playedOriginal, playsVariant: playedVariant };
    },
    getVariants() {
      return [
        { label: '停在 Do · 稳定的收束', desc: '回到主音，像一句话说完了。', events: TARGET_WORD.map((p, i) => ev(p, i, 1, 0.82, 'melody')), bpm: 76 },
        { label: '停在 Re · 开放的余味', desc: '把最后一步留给下一句旋律。', events: [60, 62, 64, 62].map((p, i) => ev(p, i, 1, 0.82, 'melody')), bpm: 76 },
      ];
    },
  };
}

/* ============================================================
 * 屏幕 6 · 离开引导
 * ============================================================ */
function mountExitGuide(ctx) {
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('lesson1-exit');
  const state = slot.data;
  const CH = ['listen', 'locate', 'build'];
  if (!state.challenges) {
    state.challenges = {
      listen: { done: false, tries: 0, usedAnswer: false, wrongOpts: [], heard: false, feedback: null },
      locate: { done: false, tries: 0, usedAnswer: false, feedback: null },
      build: { cells: [null, null, null, null], selected: 0, tries: 0, usedAnswer: false, feedback: null, lastWrongSig: null },
    };
  }
  if (state.challenges.listen.cells) delete state.challenges.listen.cells;
  if (state.active == null) state.active = 0;
  if (ctx.isSolved() && !state.completed) {
    // 已完成步骤回看
    CH.forEach((k) => { state.challenges[k].done = true; });
    state.active = 3;
    state.completed = true;
  }
  let playId = 0;
  let prefixCtrl = null;
  let interactionLock = false;

  function currentKey() { return CH[Math.min(state.active, 2)] || 'build'; }
  function cur() { return state.challenges[currentKey()]; }
  function allDone() { return CH.every((k) => state.challenges[k].done); }
  function anyUsedAnswer() { return CH.some((k) => state.challenges[k].usedAnswer); }
  function allIndependent() { return CH.every((k) => state.challenges[k].done && !state.challenges[k].usedAnswer); }

  function progressChipsHTML() {
    const names = ['听辨方向', '找另一个 C', '隐藏标签重建四音'];
    return `<div class="exit-progress">${CH.map((k, i) => {
      const c = state.challenges[k];
      const cls = c.done ? (c.usedAnswer ? 'is-done-guided' : 'is-done') : (i === state.active ? 'is-current' : '');
      return `<button type="button" class="exit-chip ${cls}" data-exit-jump="${i}" ${state.completed || (!c.done && i !== state.active) ? 'disabled' : ''}>
        <span class="exit-chip-num">${c.done ? icon(c.usedAnswer ? 'check' : 'star') : i + 1}</span>
        <span><b>${names[i]}</b><small>${c.done ? (c.usedAnswer ? '看答案 · 跟练' : '独立完成') : i === state.active ? '进行中' : '稍后'}</small></span>
      </button>`;
    }).join('')}</div>`;
  }

  function exitStageHTML() {
    if (state.active === 3 || (ctx.isSolved() && state.completed)) return completionViewHTML();
    if (currentKey() === 'listen') return listenHTML();
    if (currentKey() === 'locate') return locateHTML();
    return buildHTML();
  }

  function freeExplainHTML() {
    return `<div class="exit-intro">${icon('info')} <span>现在离开引导：三个小挑战分别记录 <b>听辨</b>、<b>定位</b>、<b>顺序</b>。卡住可以看答案；看过答案的挑战记为跟练，之后会安排同技能变式复习。</span></div>`;
  }

  function listenHTML() {
    const c = state.challenges.listen;
    return `<div class="exit-stage">
      <div class="exit-head"><span class="task-tag">挑战 1 · 换一个起点听辨方向</span><h3>这次不是从 Do 开始。听两个音，第二声更高还是更低？</h3></div>
      <div class="listen-pair-stage">
        <button type="button" class="ear-play-btn" data-act="listen-play"><span class="ear-orbit"><span class="ear-ring"></span><b>${icon('play')}</b></span><span class="ear-copy"><b>听两声音</b><small>新起点：Mi → Si（不告诉你音名顺序）</small></span></button>
        <div class="listen-choices">
          <button type="button" class="hear-option" data-exit-listen="higher" ${c.done ? 'disabled' : ''}><span class="hear-glyph">↑</span><span class="hear-label"><b>第二声更高</b><small>更尖、更亮</small></span></button>
          <button type="button" class="hear-option" data-exit-listen="lower" ${c.done ? 'disabled' : ''}><span class="hear-glyph">↓</span><span class="hear-label"><b>第二声更低</b><small>更厚、更沉</small></span></button>
        </div>
      </div>
      <div data-exit-feedback>${exitFeedbackHTML(c, 'listen')}</div>
      ${!c.done ? `<button type="button" class="link-btn exit-reveal" data-exit-reveal="listen">卡住了？直接看答案（记为跟练）</button>` : (state.active < 2 && c.done ? `<button type="button" class="btn btn-primary" data-exit-next>继续：找另一组 C ${icon('arrowRight')}</button>` : '')}
    </div>`;
  }

  function locateHTML() {
    const c = state.challenges.locate;
    return `<div class="exit-stage">
      <div class="exit-head"><span class="task-tag">挑战 2 · 从另一组两黑键找到 C</span><h3>标签全部隐藏。找到画框里那组两颗黑键，点紧靠它们左边的白键。</h3></div>
      <div class="keyboard-host l1-exit-kb" data-keyboard-host data-exit-kb="locate"></div>
      <div data-exit-feedback>${exitFeedbackHTML(c, 'locate')}</div>
      <div class="exit-actions">
        ${!c.done ? `<button type="button" class="link-btn exit-reveal" data-exit-reveal="locate">卡住了？直接看答案（记为跟练）</button>` : `<button type="button" class="btn btn-primary" data-exit-next>继续：隐藏标签重建四音 ${icon('arrowRight')}</button>`}
      </div>
    </div>`;
  }

  function buildHTML() {
    const c = state.challenges.build;
    const done = c.done;
    return `<div class="exit-stage">
      <div class="exit-head"><span class="task-tag">挑战 3 · 隐藏标签重建四音</span><h3>标签全部收起。凭记忆在四格里重建开头那句：<b>Do · Re · Mi · Do</b>。</h3></div>
      <div class="foot-cells exit-cells">${c.cells.map((p, i) => `<button type="button" class="foot-cell ${p == null ? 'is-empty' : 'is-filled'} ${c.selected === i && !done ? 'is-selected' : ''} ${done && p === TARGET_WORD[i] ? 'is-good' : ''}" data-ecell="${i}">
        <span class="foot-index">第 ${i + 1} 拍</span>
        ${p == null ? `<span class="foot-empty">空</span><small>点我再按琴键</small>` : `<span class="foot-sol">${esc(midiToSolfege(p))}</span><span class="foot-name">${esc(midiToName(p))} · ${midiToJianpuParts(p).degree}</span><span class="foot-midi">${p}</span>`}
      </button>`).join('')}</div>
      <div class="keyboard-host l1-exit-kb" data-keyboard-host data-exit-kb="build"></div>
      <div data-exit-feedback>${exitFeedbackHTML(c, 'build')}</div>
      <div class="exit-actions">
        ${!done ? `<span class="micro-note">${icon('info')} 点格子选中，再按琴键；按 <kbd>Backspace</kbd> 撤回。</span><button type="button" class="link-btn exit-reveal" data-exit-reveal="build">卡住了？直接看答案（记为跟练）</button>` : `<span class="micro-note">四音顺序：Do → Re → Mi → Do。三格挑战都结束了。</span>`}
      </div>
    </div>`;
  }

  function exitFeedbackHTML(c, kind) {
    if (c.done) {
      if (kind === 'listen') {
        return `<div class="feedback-card is-correct"><div class="fb-head">${icon(c.usedAnswer ? 'check' : 'sparkles')}<b>${c.usedAnswer ? '看答案：第二声更高' : '听出来了：第二声更高'}</b></div><p>两个音是 <b>Mi（E4，64）→ Si（B4，71）</b>。换了起点，第二声依然更高：这说明你听的是“高低方向”，不是背住了上次的两个音。${c.usedAnswer ? ' 这次看了答案，记为跟练；之后会再遇到同技能的新题。' : ''}</p></div>`;
      }
      if (kind === 'locate') {
        return `<div class="feedback-card is-correct"><div class="fb-head">${icon(c.usedAnswer ? 'check' : 'sparkles')}<b>${c.usedAnswer ? '看答案：C3（Do）' : '找到了：C3（Do）'}</b></div><p>画框里是低音区的两颗黑键（C♯3、D♯3），左边紧挨着的白键是 <b>C3（Do，MIDI 48）</b>。它比刚才的中央 C 低一个八度，但找法完全一样：两颗一组的黑键，左边是 C。${c.usedAnswer ? ' 这次看了答案，会安排同技能变式复习。' : ''}</p></div>`;
      }
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon(c.usedAnswer ? 'check' : 'sparkles')}<b>${c.usedAnswer ? '看答案：Do Re Mi Do' : '重建成功：Do Re Mi Do'}</b></div><p>${c.usedAnswer ? '答案已填入：Do（C4，60）· Re（62）· Mi（64）· Do（60）。这次看了答案，记为跟练，之后会换一道顺序题再练。' : '不看标签也能找到它们：两颗一组黑键的左边是 Do，再往右依次是 Re、Mi，最后一格回到 Do。'}</p></div>`;
    }
    if (c.feedback && c.feedback.kind === 'wrong') {
      return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>${esc(c.feedback.title || '再试一次')}</b></div><p>${esc(c.feedback.text)}</p></div>`;
    }
    return '';
  }

  function completionViewHTML() {
    const used = anyUsedAnswer();
    const c = state.challenges;
    return `<div class="completion-card l1-completion" data-l1-completion>
      <div class="comp-burst" aria-hidden="true">${icon('sparkles')}</div>
      <p class="comp-kicker">第 1 课 · 耳朵和琴键</p>
      <h2 class="comp-title">第一次四拍，完成了！</h2>
      <p class="comp-sub">你已经能独立找到 Do，并在四次均匀的提示声里，让旋律先升高再回到开头。</p>
      <div class="l1-results">
        <div class="l1-result ${c.listen.usedAnswer ? 'is-guided' : 'is-independent'}"><span>${icon(c.listen.usedAnswer ? 'check' : 'star')}</span><div><b>听辨方向</b><small>${c.listen.usedAnswer ? '看答案 · 跟练' : `独立完成${c.listen.tries ? `（试了 ${c.listen.tries} 次后自己答对）` : ''}`}</small></div></div>
        <div class="l1-result ${c.locate.usedAnswer ? 'is-guided' : 'is-independent'}"><span>${icon(c.locate.usedAnswer ? 'check' : 'star')}</span><div><b>找另一个 C</b><small>${c.locate.usedAnswer ? '看答案 · 跟练' : '独立完成'}</small></div></div>
        <div class="l1-result ${c.build.usedAnswer ? 'is-guided' : 'is-independent'}"><span>${icon(c.build.usedAnswer ? 'check' : 'star')}</span><div><b>四音顺序</b><small>${c.build.usedAnswer ? '看答案 · 跟练' : '独立完成'}</small></div></div>
      </div>
      <div class="comp-badges">
        <span class="comp-badge ${used ? 'is-guided' : 'is-half'}">${icon(used ? 'check' : 'star')} ${used ? '本课完成 · 含跟练记录' : '独立完成 1 / 2'}</span>
        <span class="comp-badge is-soft">${used ? '看过答案的技能已记入复习' : '明天复习通过后升为“初步掌握”'}</span>
      </div>
      <p class="comp-status">${used ? '看过答案的挑战算跟练，已经记入错题与复习；下次会换同技能的新题。' : '三个挑战全部独立完成。下一次复习会换一道题，连续两次独立完成就标为“初步掌握”。'}</p>
      <div class="comp-review"><span class="comp-review-icon">${icon('clock')}</span><div><b>下次复习：明天（短复习 3 分钟）</b><span>之后第 3 天、第 7 天再各巩固一次。答错会回到最近一个难点。</span></div></div>
      <div class="l1-next-note">${icon('arrowRight')} 下一课从你的存档继续：<b>把其中一个音延长</b>。你的《第一次四拍》已经保存在作品夹。</div>
      <div class="comp-actions">
        <button type="button" class="btn btn-primary" data-exit-finish>下一课：拍子和长短 ${icon('arrowRight')}</button>
        <button type="button" class="btn btn-ghost" data-exit-home>回到今天</button>
        <button type="button" class="btn btn-ghost" data-exit-play>${icon('play')} 试听《第一次四拍》</button>
      </div>
    </div>`;
  }

  function bindExitRoot() {
    // 事件委托：在根容器上处理所有动态生成的按钮
    if (root._l1ExitBound) return;
    root._l1ExitBound = true;
    root.addEventListener('click', onExitClick);
  }

  function onExitClick(e) {
    const t = e.target.closest ? e.target.closest('button') : null;
    if (!t || !root.contains(t)) return;
    if (t.dataset.exitJump != null) {
      if (state.completed) return;
      const i = Number(t.dataset.exitJump);
      if (state.challenges[CH[i]].done || i === state.active) { stopAllLocal(); state.active = i; ctx.touch(); renderExit(); }
      return;
    }
    if (t.dataset.exitListen != null) { answerListen(t.dataset.exitListen); return; }
    if (t.dataset.exitReveal != null) { revealChallenge(t.dataset.exitReveal); return; }
    if (t.dataset.ecell != null) {
      const c = state.challenges.build;
      if (c.done) return;
      c.selected = Number(t.dataset.ecell);
      ctx.touch();
      renderExit(false);
      return;
    }
    if (t.hasAttribute('data-exit-next')) {
      stopAllLocal();
      state.active = Math.min(2, state.active + 1);
      ctx.touch();
      renderExit();
      return;
    }
    if (t.hasAttribute('data-exit-finish')) {
      ctx.goLesson(2);
      return;
    }
    if (t.hasAttribute('data-exit-home')) { ctx.navigate('#/home'); return; }
    if (t.hasAttribute('data-exit-play')) {
      const w = ctx.findLatestWork((x) => x.lessonId === 1) || null;
      if (w) ctx.playWorkPreview(w);
      else ctx.teacher.flashTip('作品夹里还没有找到《第一次四拍》，可以在第 5 步重新保存。');
      return;
    }
  }

  function stopAllLocal() {
    playId++;
    if (prefixCtrl) { try { prefixCtrl.stop(); } catch (_) { /* 忽略 */ } prefixCtrl = null; }
    try { ctx.engine.stop(); } catch (_) { /* 忽略 */ }
  }

  function lockBriefly(ms = 350) {
    interactionLock = true;
    setTimeout(() => { interactionLock = false; }, ms);
  }

  function playListenPair() {
    const id = ++playId;
    const c = state.challenges.listen;
    c.heard = true;
    ctx.touch();
    ctx.engine.stop();
    ctx.engine.play([ev(64, 0, 1.0, 0.82, 'melody'), ev(71, 1.5, 1.05, 0.82, 'melody')], { bpm: 80, timbre: appTimbre(ctx), countIn: 0, tailSeconds: 0.35, reverb: 0.1 }, {
      onProgress: (beat) => {
        if (id !== playId) return;
        clearKeyMarkers(root, 'is-active');
        if (beat >= 0 && beat < 1.05) markKey(root, 64, 'is-active', true);
        else if (beat >= 1.5 && beat < 2.6) markKey(root, 71, 'is-active', true);
      },
      onEnd: () => { if (id === playId) clearKeyMarkers(root, 'is-active'); },
    }).catch((err) => { if (id === playId) playErr(ctx, err); });
  }

  async function answerListen(val) {
    if (interactionLock) return;
    const c = state.challenges.listen;
    if (c.done) return;
    if (!c.heard) { ctx.teacher.flashTip('先点“听两声音”，再判断。'); return; }
    if (val === 'higher') {
      c.done = true;
      c.tries = 0;
      const wasUsed = c.usedAnswer;
      c.usedAnswer = false;
      c.feedback = null;
      ctx.touch();
      lockBriefly(400);
      if (state.active === 0) {
        // 保持当前展示，播放正确提示
      } else {
        // 不改动当前 active
      }
      finishListenStepIfNeeded(c);
      stopAllLocal();
      playCorrectTone();
      renderExit(false);
      ctx.refreshTeacher();
    } else {
      c.tries = (c.tries || 0) + 1;
      ctx.logError('音高', '第一课离开引导·听辨方向：判断第二声更低（正确为更高）');
      c.feedback = { kind: 'wrong', title: '再听一次方向', text: '第二声是 Si（B4，71），比第一声 Mi（E4，64）高。试着跟着哼：声音是往上走的，更尖、更亮。再点“听两声音”听一遍，然后选“第二声更高”。' };
      ctx.touch();
      renderExit(false);
      ctx.refreshTeacher();
    }
  }

  async function playCorrectTone() {
    try { await ctx.engine.play([ev(64, 0, 0.7, 0.8, 'melody'), ev(71, 1.0, 0.8, 0.8, 'melody')], { bpm: 82, timbre: appTimbre(ctx), countIn: 0, tailSeconds: 0.3, reverb: 0.1 }, {}); } catch (_) { /* 忽略 */ }
  }

  function finishListenStepIfNeeded(c) {
    // 处理看答案路径：标记 done 后已完成
  }

  function locateOnKey(pitch) {
    const c = state.challenges.locate;
    if (c.done || interactionLock) return;
    if (state.active !== 1) return;
    if (pitch === 48) {
      c.done = true;
      c.tries = 0;
      c.usedAnswer = false;
      c.feedback = null;
      ctx.touch();
      mlocateVisual();
      renderExit(false);
      ctx.refreshTeacher();
      return;
    }
    c.tries = (c.tries || 0) + 1;
    let title = '再找找看';
    let text = '';
    const name = midiToName(pitch);
    const sol = midiToSolfege(pitch);
    if (pitch === 60) text = '这是刚才的中央 C（Do，60）。题目要找的是“另一组两颗黑键”左边的 C，它比中央 C 低一个八度，在更低的位置。';
    else if (pcOf(pitch) === 0) {
      text = `这是 ${name}（Do），但画框在${pitch > 48 ? '更低的' : '中间偏低的'}那组两颗黑键上。先找到画框，再点它左边紧挨着的白键。`;
    } else if (pcOf(pitch) === 2) text = `这是 ${name}（Re）。你找对这组了，往左退一个白键。`;
    else if (pcOf(pitch) === 5) text = `这是 ${name}（Fa），在三颗一组黑键的左边。先找画框圈出的两颗一组，再点它们左边的白键。`;
    else text = `你点到的是 ${name}（${sol}）。先看画框里的两颗黑键，再点紧靠它们左边的白键。`;
    ctx.logError('音高', `第一课离开引导·找键定位：点了 ${name}（${pitch}），目标 C3（48）`);
    c.feedback = { kind: 'wrong', title, text };
    ctx.touch();
    const kb = root.querySelector('[data-exit-kb="locate"]');
    if (kb) {
      clearKeyMarkers(kb, 'is-good');
      markKey(kb, pitch, 'is-bad', true);
      setTimeout(() => markKey(kb, pitch, 'is-bad', false), 500);
    }
    renderExit(false);
    ctx.refreshTeacher();
  }

  function mlocateVisual() {
    const kb = root.querySelector('[data-exit-kb="locate"]');
    if (!kb) return;
    clearKeyMarkers(kb, 'is-bad'); clearKeyMarkers(kb, 'is-active');
    markKey(kb, 48, 'is-good', true);
    addKeyLabel(kb, 48, 'C · Do · 1');
  }

  function addKeyLabel(host, pitch, label) {
    const kb = host.querySelector('[data-keyboard]') || host;
    const key = kb.querySelector(`.kb-key[data-pitch="${pitch}"]`);
    if (!key) return;
    const rect = key.querySelector('.key-face');
    const x = Number(rect.getAttribute('x')) + Number(rect.getAttribute('width')) / 2;
    const ns = 'http://www.w3.org/2000/svg';
    const text = document.createElementNS(ns, 'text');
    text.setAttribute('class', 'l1-key-annotation-text');
    text.setAttribute('x', x);
    text.setAttribute('y', 44);
    text.setAttribute('text-anchor', 'middle');
    text.textContent = label;
    key.appendChild(text);
  }

  function buildOnKey(pitch) {
    const c = state.challenges.build;
    if (c.done || interactionLock) return;
    if (state.active !== 2) return;
    const idx = Math.max(0, Math.min(3, c.selected == null ? 0 : c.selected));
    c.cells[idx] = pitch;
    let next = -1;
    for (let k = 1; k < 4; k++) { const j = (idx + k) % 4; if (c.cells[j] == null) { next = j; break; } }
    c.selected = next >= 0 ? next : Math.min(3, idx + 1);
    c.feedback = null;
    ctx.touch();
    const kb = root.querySelector('[data-exit-kb="build"]');
    if (kb) markKey(kb, pitch, 'is-active', true);
    setTimeout(() => { if (kb && kb.isConnected) markKey(kb, pitch, 'is-active', false); }, 180);
    checkBuild();
    renderExit(false);
    ctx.refreshTeacher();
  }

  function checkBuild() {
    const c = state.challenges.build;
    if (c.done) return false;
    if (c.cells.some((p) => p == null)) return false;
    const correct = c.cells.every((p, i) => p === TARGET_WORD[i]);
    if (correct) {
      c.done = true;
      c.usedAnswer = false;
      c.feedback = null;
      ctx.touch();
      finishAllChallenges();
      return true;
    }
    const sig = c.cells.join(',');
    if (c.lastWrongSig !== sig) {
      c.lastWrongSig = sig;
      c.tries = (c.tries || 0) + 1;
      const bad = c.cells.findIndex((p, i) => p !== TARGET_WORD[i]);
      const curP = c.cells[bad];
      const want = TARGET_WORD[bad];
      const sameSet = c.cells.slice().sort((a, b) => a - b).join(',') === TARGET_WORD.slice().sort((a, b) => a - b).join(',');
      ctx.logError(sameSet ? '顺序' : '音高', `第一课离开引导·重建四音：第 ${bad + 1} 格 ${midiToName(curP)}，目标 ${midiToName(want)}`);
      let text;
      if (bad === 1) text = `第 2 格现在是 ${midiToName(curP)}（${midiToSolfege(curP)}），目标是 Re（D4，62）。Re 和 Mi 是相邻的白键，往左退一格。`;
      else text = `第 ${bad + 1} 格现在是 ${midiToName(curP)}（${midiToSolfege(curP)}），目标是 ${midiToName(want)}（${midiToSolfege(want)}）。点这一格，再按正确的音；不记得位置可以听一听琴键。`;
      c.feedback = { kind: 'wrong', title: '还差一格', text };
      ctx.touch();
    }
    return false;
  }

  function onExitBackspace() {
    const c = state.challenges.build;
    if (state.active !== 2 || c.done) return;
    let idx = c.selected == null ? 0 : c.selected;
    if (c.cells[idx] == null) {
      let found = -1;
      for (let i = idx - 1; i >= 0; i--) if (c.cells[i] != null) { found = i; break; }
      if (found < 0) for (let i = 3; i >= 0; i--) if (c.cells[i] != null) { found = i; break; }
      if (found < 0) return;
      idx = found;
    }
    c.cells[idx] = null;
    c.selected = idx;
    c.feedback = null;
    c.lastWrongSig = null;
    ctx.touch();
    renderExit(false);
    ctx.refreshTeacher();
  }

  function revealChallenge(key) {
    if (interactionLock) return;
    const c = state.challenges[key];
    if (c.done) return;
    ctx.markAnswerRevealed();
    c.usedAnswer = true;
    c.done = true;
    c.feedback = null;
    if (key === 'listen') {
      c.heard = true;
      ctx.logError('音高', '第一课离开引导·听辨方向：看了答案（记为跟练）', { independent: true });
    } else if (key === 'locate') {
      ctx.logError('音高', '第一课离开引导·找键定位：看了答案（记为跟练）', { independent: true });
    } else {
      c.cells = TARGET_WORD.slice();
      c.selected = 3;
      ctx.logError('顺序', '第一课离开引导·四音顺序：看了答案（记为跟练）', { independent: true });
    }
    ctx.touch();
    if (key === 'build') finishAllChallenges();
    else {
      if (state.active === 1) { /* 重绘后补标注 */ }
      renderExit(false);
      ctx.refreshTeacher();
    }
  }

  function finishAllChallenges() {
    if (state.completed) return;
    state.completed = true;
    state.active = 3;
    const independent = allIndependent();
    const usedAnswer = anyUsedAnswer();
    ctx.touch();
    // 先记录第 6 步，再结课
    try {
      if (!ctx.isSolved()) ctx.solveStep({ usedAnswer, guided: usedAnswer, independent });
      const res = ctx.finishLesson({ independent, guided: usedAnswer, summaryText: independent ? '我不看标签也能找到 Do，并听出更高的方向。' : '我看过答案后完成了三个挑战。' });
      if (res && res.ok) {
        state.lessonResult = { independent, usedAnswer };
        toast('第一课完成！《第一次四拍》已保存在作品夹。', { type: 'success' });
      }
    } catch (err) {
      console.error(err);
    }
    renderExit();
    ctx.refreshTeacher();
  }

  function exitResultHTML() {
    return completionViewHTML();
  }

  function renderExit(withKeyboard = true) {
    // 保留根节点；重新生成动态部分
    unbindKeyboards(root);
    const solvedScreen = state.active === 3 || (ctx.isSolved() && state.completed);
    if (solvedScreen) {
      const res = ctx.finishLesson({ revisit: true });
      // 使用内部挑战记录渲染完整完成页
      root.innerHTML = `<div class="engine l1-engine l1-exit is-solved">
        <div class="l1-opening"><span class="task-tag">第 6 步 · 离开引导</span></div>
        ${freeExplainHTML()}
        ${progressChipsHTML()}
        ${completionViewHTML()}
        <div class="engine-footer" data-engine-footer></div>
      </div>`;
      bindExitRoot();
      return;
    }
    root.innerHTML = `<div class="engine l1-engine l1-exit ${ctx.isSolved() ? 'is-solved' : ''}">
      <div class="l1-opening">
        <span class="task-tag">第 6 步 · 离开引导</span>
        <p class="l1-script">最后一关：没有标签、没有提示，三个小挑战检验今天的收获。</p>
      </div>
      ${freeExplainHTML()}
      ${progressChipsHTML()}
      <div data-exit-stage>${exitStageHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
    bindExitRoot();
    if (currentKey() === 'locate' && state.active === 1) {
      const host = root.querySelector('[data-exit-kb="locate"]');
      if (host) {
        mountKeyboard(ctx, host, kbConfig(ctx, {
          labels: false, showKeymap: false, labels: false,
          frames: [{ pitches: [49, 51], tone: 'gold', label: '另一组两颗黑键' }],
          onPress: locateOnKey,
        }));
        if (state.challenges.locate.done) mlocateVisual();
      }
      const c1 = state.challenges.locate;
      if (c1.done && state.challenges.locate.usedAnswer) mlocateVisual();
    }
    if (currentKey() === 'build' && state.active === 2) {
      const host = root.querySelector('[data-exit-kb="build"]');
      if (host) mountKeyboard(ctx, host, kbConfig(ctx, { labels: false, showKeymap: false, frames: [], onPress: buildOnKey }));
      if (state.challenges.build.done) markKeys(root, TARGET_WORD, 'is-good');
    }
    // 已完成挑战的继续按钮：若当前挑战已完成且是前两个，则显示继续按钮
  }

  function render() {
    // 整屏重绘一次（初始）
    root.innerHTML = '';
    renderExit();
    // 绑定额外的全局/委托事件
    if (!root._l1ExitDocBound) {
      root._l1ExitDocBound = true;
      const onKeydown = (e) => {
        if (isTypingTarget(e.target)) return;
        if (e.key === 'Backspace') {
          if (state.active === 2 && !state.challenges.build.done) { e.preventDefault(); onExitBackspace(); }
        }
      };
      document.addEventListener('keydown', onKeydown);
      ctx.cleanups.push(() => document.removeEventListener('keydown', onKeydown));
      const onClick = (e) => {
        const t = e.target.closest ? e.target.closest('button') : null;
        if (!t) return;
        if (t.hasAttribute('data-act="listen-play')) { if (!interactionLock) playListenPair(); }
      };
      root.addEventListener('click', onClick);
    }
    // 初始定位尝试
    if (state.active === 1 && !state.challenges.locate.done) {
      const host = root.querySelector('[data-exit-kb="locate"]');
      if (host && !host.querySelector('[data-keyboard]')) {
        mountKeyboard(ctx, host, kbConfig(ctx, { labels: false, showKeymap: false, frames: [{ pitches: [49, 51], tone: 'gold', label: '另一组两颗黑键' }], onPress: locateOnKey }));
      }
    }
    if (state.active === 2 && !state.challenges.build.done) {
      const host = root.querySelector('[data-exit-kb="build"]');
      if (host && !host.querySelector('[data-keyboard]')) {
        mountKeyboard(ctx, host, kbConfig(ctx, { labels: false, showKeymap: false, frames: [], onPress: buildOnKey }));
      }
    }
    if (state.active === 3) ctx.refreshTeacher();
  }

  render();

  return {
    destroy() { stopAllLocal(); },
    replay() {
      if (state.active === 0) playListenPair();
      else if (state.active === 1) {
        const host = root.querySelector('[data-exit-kb="locate"]');
        const frame = host && host.querySelector('.kb-frame');
        if (frame) { frame.classList.remove('is-pulsing'); void frame.getBoundingClientRect(); frame.classList.add('is-pulsing'); }
        ctx.teacher.flashTip('先找黑键分组：画框圈出的是低音区的两颗黑键，再点紧靠它们左边的白键。');
      } else if (state.active === 2) {
        ctx.engine.playPreview([60, 62, 64, 60], { timbre: appTimbre(ctx), step: 0.6, dur: 0.55 }).catch((err) => playErr(ctx, err));
      } else {
        const w = ctx.findLatestWork((x) => x.lessonId === 1);
        if (w) ctx.playWorkPreview(w);
      }
    },
    revealAnswer() {
      if (state.active === 3 || state.completed) return;
      revealChallenge(currentKey());
    },
    getTip() {
      if (state.active === 3 || state.completed) return { title: '第一课完成了', text: '你已经离开引导完成了三个挑战。明天做一次 3 分钟短复习，把“听辨方向、找 C、Do Re Mi Do 的顺序”再叫醒一次。' };
      const c = cur();
      if (c.feedback && c.feedback.kind === 'wrong') return { title: c.feedback.title || '再试一次', text: c.feedback.text };
      if (currentKey() === 'listen') return { title: '用方向，不用背答案', text: '这次起点换成了 Mi，但方法一样：跟着哼，第二声更尖就是更高。听完两次再选。' };
      if (currentKey() === 'locate') return { title: '换了一组黑键，方法没变', text: '画框这次在低音区。仍先找两颗一组的黑键，再点它们左边的白键。' };
      if (currentKey() === 'build') return { title: '不看标签，凭记忆来', text: '先找中间那组两颗黑键的左边当 Do，再向右找 Re、Mi，最后回到 Do。卡住时可以看答案，记作跟练。' };
      return { title: '离开引导', text: '三个挑战独立完成，就会记为一次独立完成；看过答案的记为跟练。' };
    },
    getDiagnostics() {
      const c = state.challenges;
      return `离开引导：\n听辨方向：${c.listen.done ? (c.listen.usedAnswer ? '看答案' : '独立完成') : '未完成'}（尝试 ${c.listen.tries || 0}）\n找另一个 C：${c.locate.done ? (c.locate.usedAnswer ? '看答案' : '独立完成') : '未完成'}（尝试 ${c.locate.tries || 0}）\n重建四音：${c.build.done ? (c.build.usedAnswer ? '看答案' : '独立完成') : '未完成'}（尝试 ${c.build.tries || 0}）`;
    },
    getAIContext() {
      const c = state.challenges;
      return {
        step: '离开引导：听辨方向（E4→B4）、找另一组两颗黑键左边的 C3、隐藏标签重建 Do Re Mi Do',
        activeChallenge: currentKey(), challenges: {
          listen: { done: c.listen.done, usedAnswer: c.listen.usedAnswer, tries: c.listen.tries || 0 },
          locate: { done: c.locate.done, usedAnswer: c.locate.usedAnswer, tries: c.locate.tries || 0 },
          build: { done: c.build.done, usedAnswer: c.build.usedAnswer, tries: c.build.tries || 0, currentCells: c.build.cells.map((p) => (p == null ? null : midiToName(p))) },
        },
      };
    },
    getVariants() {
      return [
        { label: '方案 A · 停在 Do', desc: '像回到家，收束稳定。', events: TARGET_WORD.map((p, i) => ev(p, i, 1, 0.82, 'melody')), bpm: 76 },
        { label: '方案 B · 停在 Re', desc: '留一个开放的口子，方便接下一句。', events: [60, 62, 64, 62].map((p, i) => ev(p, i, 1, 0.82, 'melody')), bpm: 76 },
      ];
    },
  };
}

export function mountLesson1(ctx, step) {
  if (ctx.stepIndex === 0) return mountHear(ctx);
  if (ctx.stepIndex === 1) return mountFindHome(ctx);
  if (ctx.stepIndex === 2) return mountLeftRight(ctx);
  if (ctx.stepIndex === 3) return mountFootprints(ctx);
  if (ctx.stepIndex === 4) return mountVariant(ctx);
  return mountExitGuide(ctx);
}
