// 声芽 · 播放控制条：播放 / 停止 / 暂停 / 慢速 / 两拍预备 / 循环 / 逐音 / 节拍器

import { icon } from './util.js';
import { resolveInstrument } from './audio.js';

const SPEEDS = [1, 0.75, 0.5];

function speedLabel(s) {
  return s === 1 ? '原速' : `${s}×`;
}

export function renderTransportHTML(opts = {}) {
  const compact = !!opts.compact;
  return `<div class="transport ${compact ? 'transport-compact' : ''}" data-transport>
    <div class="tp-row tp-main">
      <button type="button" class="tp-play" data-tp="play" aria-label="播放">
        <span class="tp-ico" data-tp-ico>${icon('play')}</span>
        <span class="tp-txt" data-tp-txt>${opts.playText || '播放'}</span>
      </button>
      <button type="button" class="tp-pause icon-btn" data-tp="pause" aria-label="暂停" hidden>${icon('pause')}</button>
      <span class="tp-status" data-tp-status aria-live="off"></span>
    </div>
    <div class="tp-row tp-chips" role="group" aria-label="播放设置">
      <button type="button" class="tp-chip" data-tp="speed" aria-label="切换速度">原速</button>
      <button type="button" class="tp-chip is-on" data-tp="countin" aria-pressed="true">预备 2 拍</button>
      <button type="button" class="tp-chip" data-tp="loop" aria-pressed="false">循环</button>
      <button type="button" class="tp-chip" data-tp="step" aria-pressed="false">逐音</button>
      ${opts.metronome ? `<button type="button" class="tp-chip" data-tp="meta" aria-pressed="false">节拍器</button>` : ''}
    </div>
  </div>`;
}

export class Transport {
  /**
   * @param {HTMLElement} mount 带有 data-transport 的容器（建议用 renderTransportHTML 生成）
   * @param {object} options
   *  engine, events, bpm, timeSig, timbre, countIn, loop, speed, loopBeats, endBeat, tailSeconds,
   *  metronome, showMetronome, compact, playOptions, onProgress, onEnd, onStart, onStop, onStep, onError, onStateChange, playText
   */
  constructor(mount, options = {}) {
    this.mount = mount;
    this.engine = options.engine;
    this.opts = { countIn: true, loop: false, metronome: false, ...options };
    this.events = Array.isArray(options.events) ? options.events.slice() : [];
    this.bpm = Number(options.bpm) || 90;
    this.timeSig = Array.isArray(options.timeSig) ? options.timeSig : [4, 4];
    this.timbre = options.timbre || null;
    this.speedIdx = Math.max(0, SPEEDS.indexOf(Number(options.speed) || 1));
    if (this.speedIdx < 0) this.speedIdx = 0;
    this.countIn = options.countIn !== false;
    this.loop = !!options.loop;
    this.metronome = !!options.metronome;
    this.stepMode = false;
    this.stepIndex = 0;
    this.playing = false;
    this.paused = false;
    this.controller = null;
    this.stopped = false;
    this._token = 0;
    this._onClick = (e) => {
      const btn = e.target.closest ? e.target.closest('[data-tp]') : null;
      if (!btn || !this.mount.contains(btn)) return;
      const action = btn.dataset.tp;
      if (action === 'play') this.togglePlay();
      else if (action === 'pause') this.togglePause();
      else if (action === 'speed') this.cycleSpeed();
      else if (action === 'countin') this.toggleCountIn();
      else if (action === 'loop') this.toggleLoop();
      else if (action === 'step') this.toggleStep();
      else if (action === 'meta') this.toggleMetronome();
    };
    this.mount.addEventListener('click', this._onClick);
    this._sync();
  }

  get speed() { return SPEEDS[this.speedIdx] || 1; }
  get el() { return this.mount; }

  _refreshRefs() {
    this.playBtn = this.mount.querySelector('[data-tp="play"]');
    this.playIco = this.mount.querySelector('[data-tp-ico]');
    this.playTxt = this.mount.querySelector('[data-tp-txt]');
    this.pauseBtn = this.mount.querySelector('[data-tp="pause"]');
    this.statusEl = this.mount.querySelector('[data-tp-status]');
    this.speedBtn = this.mount.querySelector('[data-tp="speed"]');
    this.countBtn = this.mount.querySelector('[data-tp="countin"]');
    this.loopBtn = this.mount.querySelector('[data-tp="loop"]');
    this.stepBtn = this.mount.querySelector('[data-tp="step"]');
    this.metaBtn = this.mount.querySelector('[data-tp="meta"]');
  }

  _statusBase() {
    return `${this.bpm} BPM · ${this.timeSig[0]}/${this.timeSig[1]}`;
  }

  _sync() {
    this._refreshRefs();
    if (!this.playBtn) return;
    if (this.stepMode) {
      this.playIco.innerHTML = icon('play');
      this.playTxt.textContent = '下一音';
      this.playBtn.setAttribute('aria-label', '逐音播放：下一音');
      this.playBtn.classList.remove('is-playing');
      if (this.pauseBtn) this.pauseBtn.hidden = true;
      if (this.statusEl) {
        const total = this.events.length;
        this.statusEl.textContent = total ? `逐音 ${Math.min(this.stepIndex, total)} / ${total}` : '还没有音符';
      }
    } else if (this.playing) {
      this.playIco.innerHTML = icon('stop');
      this.playTxt.textContent = '停止';
      this.playBtn.setAttribute('aria-label', '停止播放');
      this.playBtn.classList.add('is-playing');
      if (this.pauseBtn) {
        this.pauseBtn.hidden = false;
        this.pauseBtn.innerHTML = icon(this.paused ? 'play' : 'pause');
        this.pauseBtn.setAttribute('aria-label', this.paused ? '继续播放' : '暂停');
      }
      if (this.statusEl) this.statusEl.textContent = this.paused ? '已暂停' : this._statusBase();
    } else {
      this.playIco.innerHTML = icon('play');
      this.playTxt.textContent = this.opts.playText || '播放';
      this.playBtn.setAttribute('aria-label', '播放');
      this.playBtn.classList.remove('is-playing');
      if (this.pauseBtn) this.pauseBtn.hidden = true;
      if (this.statusEl) this.statusEl.textContent = this._statusBase();
    }
    if (this.speedBtn) this.speedBtn.textContent = speedLabel(this.speed);
    if (this.countBtn) {
      this.countBtn.textContent = this.countIn ? '预备 2 拍' : '直接开始';
      this.countBtn.classList.toggle('is-on', this.countIn);
      this.countBtn.setAttribute('aria-pressed', String(this.countIn));
      this.countBtn.classList.toggle('is-muted', this.stepMode);
    }
    if (this.loopBtn) {
      this.loopBtn.classList.toggle('is-on', this.loop);
      this.loopBtn.setAttribute('aria-pressed', String(this.loop));
      this.loopBtn.classList.toggle('is-muted', this.stepMode);
    }
    if (this.stepBtn) {
      this.stepBtn.classList.toggle('is-on', this.stepMode);
      this.stepBtn.setAttribute('aria-pressed', String(this.stepMode));
    }
    if (this.metaBtn) {
      this.metaBtn.classList.toggle('is-on', this.metronome);
      this.metaBtn.setAttribute('aria-pressed', String(this.metronome));
    }
    if (typeof this.opts.onStateChange === 'function') {
      this.opts.onStateChange({ playing: this.playing, paused: this.paused, stepMode: this.stepMode, speed: this.speed });
    }
  }

  _emitProgress(beat, info) {
    if (!this.stepMode && typeof this.opts.onProgress === 'function') this.opts.onProgress(beat, info);
  }

  setEvents(events, { bpm, keepStepIndex = false } = {}) {
    this.events = Array.isArray(events) ? events.slice() : [];
    if (bpm) this.bpm = Number(bpm) || this.bpm;
    if (!keepStepIndex) this.stepIndex = 0;
    if (this.events.length && this.stepIndex > this.events.length) this.stepIndex = 0;
    this._sync();
  }

  setBpm(bpm) {
    this.bpm = Number(bpm) || this.bpm;
    this._sync();
  }

  setTimeSig(ts) {
    if (Array.isArray(ts) && ts.length === 2) this.timeSig = ts;
    this._sync();
  }

  setMetronome(on) {
    this.metronome = !!on;
    this._sync();
  }

  cycleSpeed() {
    this.speedIdx = (this.speedIdx + 1) % SPEEDS.length;
    if (this.playing && !this.paused) {
      // 变速：从当前位置重新开始，行为对学习者最可预期
      this.stop({ silent: true });
      this._playFromStart();
    } else {
      this._sync();
      if (this.opts.onStateChange) this.opts.onStateChange({ playing: this.playing, paused: this.paused, stepMode: this.stepMode, speed: this.speed });
    }
  }

  toggleCountIn() {
    this.countIn = !this.countIn;
    this._sync();
  }

  toggleLoop() {
    this.loop = !this.loop;
    this._sync();
  }

  toggleMetronome() {
    this.metronome = !this.metronome;
    this._sync();
  }

  toggleStep() {
    this.stop({ silent: true });
    this.stepMode = !this.stepMode;
    this.stepIndex = 0;
    this.playing = false;
    this.paused = false;
    this._sync();
  }

  async togglePause() {
    if (!this.playing || !this.controller) return;
    try {
      if (this.paused) await this.controller.resume();
      else await this.controller.pause();
      this.paused = this.controller.isPaused;
      this._sync();
    } catch (_) { /* 忽略 */ }
  }

  async togglePlay() {
    if (this.stepMode) {
      await this.playStep();
      return;
    }
    if (this.playing) this.stop();
    else await this._playFromStart();
  }

  async _playFromStart() {
    if (!this.engine) return;
    if (!this.events.length) {
      if (this.opts.onError) this.opts.onError(new Error('还没有可播放的音符。'));
      return;
    }
    const token = ++this._token;
    this.playing = true;
    this.paused = false;
    this._sync();
    if (typeof this.opts.onPlay === 'function') this.opts.onPlay();
    try {
      const ctrl = await this.engine.play(this.events, {
        bpm: this.bpm,
        timeSig: this.timeSig,
        timbre: this.timbre || undefined,
        speed: this.speed,
        countIn: this.countIn ? 2 : 0,
        loop: this.loop,
        loopBeats: this.opts.loopBeats,
        endBeat: this.opts.endBeat,
        startBeat: this.opts.startBeat,
        tailSeconds: this.opts.tailSeconds,
        metronome: this.metronome || (!this.countIn && false),
        ...(this.opts.playOptions || {}),
      }, {
        onProgress: (beat, info) => {
          if (token !== this._token) return;
          if (info && info.counting && this.statusEl && !this.paused) {
            const label = info.count === 1 ? '预备 · 1' : '预备 · 2';
            this.statusEl.textContent = label;
          } else if (this.statusEl && !this.paused) {
            this.statusEl.textContent = this._statusBase();
          }
          this._emitProgress(beat, info);
        },
        onEnd: (info) => {
          if (token !== this._token) return;
          this.playing = false;
          this.paused = false;
          this.controller = null;
          this._sync();
          if (typeof this.opts.onEnd === 'function') this.opts.onEnd(info);
        },
        onPause: (p) => {
          if (token !== this._token) return;
          this.paused = !!p;
          this._sync();
        },
        onError: (err) => {
          if (token !== this._token) return;
          this.playing = false;
          this._sync();
          if (typeof this.opts.onError === 'function') this.opts.onError(err);
        },
      });
      if (!ctrl) {
        if (token === this._token) { this.playing = false; this._sync(); }
        return;
      }
      if (token !== this._token) { try { ctrl.stop(); } catch (_) { /* 忽略 */ } return; }
      this.controller = ctrl;
    } catch (err) {
      if (token !== this._token) return;
      this.playing = false;
      this.paused = false;
      this.controller = null;
      this._sync();
      if (typeof this.opts.onError === 'function') this.opts.onError(err);
    }
  }

  async playStep() {
    if (!this.engine) return;
    if (!this.events.length) {
      if (this.opts.onError) this.opts.onError(new Error('还没有可播放的音符。'));
      return;
    }
    if (this.stepIndex >= this.events.length) this.stepIndex = 0;
    const idx = this.stepIndex;
    const event = this.events[idx];
    const spb = 60 / Math.max(20, this.bpm * this.speed);
    const seconds = Math.max(0.16, event.dur * spb);
    const track = event.track || 'melody';
    const instrument = resolveInstrument(event, track, { timbre: this.timbre || this.engine.timbre });
    this.stepIndex += 1;
    if (this.statusEl) this.statusEl.textContent = `逐音 ${idx + 1} / ${this.events.length}`;
    if (typeof this.opts.onStep === 'function') {
      try { this.opts.onStep(event, idx, seconds); } catch (_) { /* 忽略界面错误 */ }
    }
    try {
      await this.engine.playOne(event.pitch, {
        dur: seconds,
        vel: event.vel == null ? 0.8 : event.vel,
        instrument,
        track: instrument === 'drum' ? 'drum' : event.bass ? 'bass' : instrument === 'bass' ? 'bass' : track === 'vocal' ? 'vocal' : 'melody',
        timbre: this.timbre || this.engine.timbre,
        reverb: this.opts.stepReverb == null ? 0.12 : this.opts.stepReverb,
      });
    } catch (err) {
      if (typeof this.opts.onError === 'function') this.opts.onError(err);
    }
    this._sync();
    if (this.statusEl) this.statusEl.textContent = `逐音 ${this.stepIndex} / ${this.events.length}`;
  }

  stop({ silent = false } = {}) {
    this._token++;
    const wasPlaying = this.playing;
    this.playing = false;
    this.paused = false;
    if (this.controller) {
      try { this.controller.stop(); } catch (_) { /* 忽略 */ }
      this.controller = null;
    }
    if (this.engine && typeof this.opts.onStop === 'function' && !silent) {
      try { this.opts.onStop(); } catch (_) { /* 忽略 */ }
    }
    this._sync();
    if (wasPlaying && this.statusEl && !this.stepMode) this.statusEl.textContent = this._statusBase();
  }

  destroy() {
    this.stopped = true;
    this._token++;
    this.playing = false;
    this.paused = false;
    if (this.controller) {
      try { this.controller.stop(); } catch (_) { /* 忽略 */ }
      this.controller = null;
    }
    if (this.opts.onStop) {
      // destroy 不再触发外部停止回调，由页面统一清理
    }
    if (this._onClick) this.mount.removeEventListener('click', this._onClick);
  }
}
