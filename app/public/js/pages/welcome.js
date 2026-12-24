// 声芽 · 欢迎页：方向三选一、音量、两个主要入口与 10 秒试听

import { esc, icon, toast, announce, formatDate } from '../util.js';
import { store, setDirection, setVolumePercent, markOnboarded, touchStreak, saveNow } from '../store.js';
import { DIRECTIONS, ev, sequence, backingEvents, sortEvents } from '../music.js';
import { getPlan } from '../data/plans.js';

function buildPreview(direction) {
  const chords = ['C', 'G', 'Am', 'F'];
  const mel = [64, 67, 72, 67, 69, 72, 71, 67, 65, 69, 72, 69, 67, 71, 74, 72];
  const melody = sequence(mel, { dur: 0.86, vel: 0.78, track: 'melody' });
  if (direction === 'piano') {
    const softMelody = sequence([64, 67, 69, 67, 64, 62, 64, 60, 60, 64, 67, 65, 64, 62, 64, 60], { dur: 0.92, vel: 0.72, track: 'melody' });
    return sortEvents([...softMelody, ...backingEvents({ bars: 4, chords, texture: 'pad', bassStyle: 'root', drumEnergy: -1, octave: 3, chordVel: 0.4, bassVel: 0.58 })]);
  }
  if (direction === 'band') {
    return sortEvents([...melody, ...backingEvents({ bars: 4, chords, texture: 'block', bassStyle: 'rootfifth', drumEnergy: 1, octave: 3, chordVel: 0.42, bassVel: 0.6 })]);
  }
  return sortEvents([...melody, ...backingEvents({ bars: 4, chords, texture: 'arp', bassStyle: 'rootfifth', drumEnergy: 1, octave: 4, chordVel: 0.42, bassVel: 0.58 })]);
}

export function renderWelcomePage(app) {
  const view = document.getElementById('view');
  const state = store.state;
  let direction = state.profile.direction || 'pop';
  let volume = Math.round(state.profile.volume);
  let playing = false;
  let runId = 0;
  let disposed = false;

  function dirCardsHTML() {
    return Object.values(DIRECTIONS).map((d) => `<button type="button" class="welcome-dir ${d.id === direction ? 'is-on' : ''}" data-dir="${d.id}" aria-pressed="${d.id === direction}">
      <span class="welcome-dir-glyph" style="--d:${d.color}">${d.id === 'piano' ? icon('music') : d.id === 'band' ? icon('drum') : icon('sparkles')}</span>
      <span class="welcome-dir-copy"><b>${esc(d.name)}</b><small>${esc(d.desc)}</small></span>
      <span class="welcome-dir-radio">${d.id === direction ? icon('check') : ''}</span>
    </button>`).join('');
  }

  function pageHTML() {
    return `<div class="welcome-page">
      <div class="welcome-hero">
        <div class="welcome-glow" aria-hidden="true"></div>
        <div class="welcome-brand">
          <span class="welcome-mark" aria-hidden="true"><i></i><i></i><i></i></span>
          <div><span class="eyebrow">${icon('sparkles')} 声芽</span>
            <h1>从第一颗音，<br>到你的<em>第一首歌</em>。</h1>
          </div>
        </div>
        <p class="welcome-lead">不用先会看谱，也不用先买乐器。用耳朵、琴键和一条会呼吸的时间尺，写下一句属于你的旋律，再一步步把它变成能重听的歌。</p>
        <div class="welcome-chips">
          <span class="welcome-chip">${icon('book')} 8 单元 · 48 节短课</span>
          <span class="welcome-chip">${icon('headphones')} 先听 · 再懂 · 再动手</span>
          <span class="welcome-chip">${icon('wifiOff')} 离线可用 · 进度存本机</span>
          <span class="welcome-chip">${icon('music')} 每课留下一首能重听的作品</span>
        </div>
      </div>

      <div class="welcome-setup">
        <h2 class="welcome-h2"><span>1</span> 先用喜欢的声音开始</h2>
        <div class="welcome-dir-grid" role="group" aria-label="选择练习音色方向">${dirCardsHTML()}</div>

        <div class="welcome-volume">
          <div class="welcome-vol-head"><label for="welcome-vol">${icon('volume')} 把音量调到舒服的位置</label><b id="welcome-vol-read">${volume}%</b></div>
          <input type="range" id="welcome-vol" class="range" min="0" max="100" step="1" value="${volume}" aria-label="音量">
          <p class="micro-note">戴好耳机或打开音箱，先把音量调小，再慢慢加。没有声音？应用里随时有“没有声音？”的排查入口。</p>
        </div>
      </div>

      <div class="welcome-today">
        <h2 class="welcome-h2"><span>2</span> 听听今天要做的 10 秒音乐</h2>
        <div class="welcome-preview-card ${playing ? 'is-playing' : ''}" id="welcome-preview-card">
          <div class="preview-art" aria-hidden="true">
            <div class="preview-bars">${Array.from({ length: 22 }, (_, i) => `<i style="--h:${[28, 52, 40, 72, 58, 86, 64, 44, 78, 92, 70, 50, 82, 60, 38, 74, 88, 56, 68, 46, 80, 54][i]}%;--d:${(i * 0.07).toFixed(2)}s"></i>`).join('')}</div>
            <span class="preview-pill">${icon('music')} 4 小节 · 16 拍 · 约 10 秒 · ${DIRECTIONS[direction].short}</span>
          </div>
          <div class="welcome-preview-copy">
            <b>一句旋律、一层和弦、一点脚步。</b>
            <p>听一听旋律先往上走、再回家，和弦在下面托着它——这就是你第一课要亲手做出来的小作品。点一下播放，不需要创建任何东西。</p>
            <button type="button" class="btn btn-soft" id="welcome-preview-btn">${icon(playing ? 'stop' : 'play')} ${playing ? '停止试听' : '听听今天要做的 10 秒音乐'}</button>
          </div>
        </div>
      </div>

      <div class="welcome-start">
        <div class="welcome-start-note">
          <span class="welcome-start-icon">${icon('bulb')}</span>
          <p><b>第一次来？</b>从“找到中央 Do”和“听出第二声更高”开始。每课只要 10–20 分钟，随时可以停；你的进度和作品会自动保存。</p>
        </div>
        <div class="welcome-actions">
          <button type="button" class="btn btn-primary btn-xl" id="welcome-start-btn">${icon('keyboard')} 从第一个音开始 ${icon('arrowRight')}</button>
          ${state.profile.onboarded ? `<button type="button" class="btn btn-ghost" id="welcome-home-btn">回到今天</button>` : ''}
        </div>
        <p class="micro-note welcome-finish">第一课结束后，你会得到一首能重听的《第一次四拍》。不需要联网，也没有需要安装的插件。</p>
      </div>

      <footer class="welcome-foot">
        <span>声芽</span>
        <span>${icon('info')} 软件跟练（Cubase Pro 13 / VOCALOID 7）属于真实操作自评，声芽不会声称检测你的软件工程。</span>
      </footer>
    </div>`;
  }

  function stopPreview() {
    runId++;
    playing = false;
    try { app.engine.stop(); } catch (_) { /* 忽略 */ }
    const card = view.querySelector('#welcome-preview-card');
    if (card) card.classList.remove('is-playing');
    const btn = view.querySelector('#welcome-preview-btn');
    if (btn) btn.innerHTML = `${icon('play')} 听听今天要做的 10 秒音乐`;
    const bars = view.querySelectorAll('.preview-bars i');
    bars.forEach((b) => b.classList.remove('is-live'));
  }

  async function togglePreview() {
    if (playing) { stopPreview(); return; }
    const btn = view.querySelector('#welcome-preview-btn');
    const card = view.querySelector('#welcome-preview-card');
    const bars = view.querySelectorAll('.preview-bars i');
    const id = ++runId;
    playing = true;
    if (btn) btn.innerHTML = `${icon('stop')} 停止试听`;
    if (card) card.classList.add('is-playing');
    bars.forEach((b) => b.classList.add('is-live'));
    try {
      await app.engine.play(buildPreview(direction), {
        bpm: 96, timeSig: [4, 4], countIn: 0, tailSeconds: 0.9, reverb: 0.16,
        timbre: DIRECTIONS[direction].timbre,
      }, {
        onEnd: () => { if (id === runId && !disposed) stopPreview(); },
      });
      if (id !== runId) { /* 已被新的播放或停止取代 */ }
    } catch (err) {
      if (id !== runId) return;
      playing = false;
      if (card) card.classList.remove('is-playing');
      if (btn) btn.innerHTML = `${icon('play')} 听听今天要做的 10 秒音乐`;
      bars.forEach((b) => b.classList.remove('is-live'));
      app.handleAudioError(err);
    }
  }

  function refreshDirs() {
    const grid = view.querySelector('.welcome-dir-grid');
    if (grid) grid.innerHTML = dirCardsHTML();
    const pill = view.querySelector('.preview-pill');
    if (pill) pill.innerHTML = `${icon('music')} 4 小节 · 16 拍 · 约 10 秒 · ${DIRECTIONS[direction].short}`;
  }

  async function startLesson() {
    stopPreview();
    const already = store.state.profile.onboarded;
    setDirection(direction);
    setVolumePercent(volume);
    app.engine.setVolume(volume / 100);
    app.engine.setTimbre(DIRECTIONS[direction].timbre);
    if (!already) {
      markOnboarded();
      touchStreak();
      store.state.progress.lastLesson = 1;
      await saveNow();
      toast('欢迎开始。第一课：听见不同。', { type: 'success', duration: 2600 });
      announce('欢迎！现在进入第一课。');
    } else {
      await saveNow();
    }
    app.applyAudioSettings();
    app.navigate('#/learn/1');
  }

  view.innerHTML = pageHTML();
  app.refreshTopbar();

  view.addEventListener('click', onClick);
  const vol = view.querySelector('#welcome-vol');
  if (vol) vol.addEventListener('input', onVolume);

  function onClick(e) {
    const dirBtn = e.target.closest ? e.target.closest('[data-dir]') : null;
    if (dirBtn) {
      const id = dirBtn.dataset.dir;
      if (!DIRECTIONS[id]) return;
      direction = id;
      setDirection(id);
      app.engine.setTimbre(DIRECTIONS[id].timbre);
      const wasPlaying = playing;
      if (wasPlaying) stopPreview();
      refreshDirs();
      const read = view.querySelector('.welcome-volume .micro-note');
      if (read) read.textContent = `已选择「${DIRECTIONS[id].name}」音色。戴好耳机或打开音箱，先把音量调小，再慢慢加。`;
      app.refreshTopbar();
      if (wasPlaying) setTimeout(() => { if (!disposed) togglePreview(); }, 120);
      return;
    }
    if (e.target.closest && e.target.closest('#welcome-preview-btn')) { togglePreview(); return; }
    if (e.target.closest && e.target.closest('#welcome-start-btn')) { startLesson(); return; }
    if (e.target.closest && e.target.closest('#welcome-home-btn')) { stopPreview(); app.navigate('#/home'); return; }
  }

  function onVolume(e) {
    volume = Number(e.target.value) || 0;
    const read = view.querySelector('#welcome-vol-read');
    if (read) read.textContent = `${volume}%`;
    setVolumePercent(volume);
    app.engine.setVolume(volume / 100);
    app.refreshTopbar();
  }

  function cleanup() {
    disposed = true;
    runId++;
    playing = false;
    view.removeEventListener('click', onClick);
    if (vol) vol.removeEventListener('input', onVolume);
    try { app.engine.stopAll(); } catch (_) { /* 忽略 */ }
  }
  app.setPageCleanup(cleanup);
  return cleanup;
}
