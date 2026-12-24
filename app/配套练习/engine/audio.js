import {prepareTone,strikeRecording} from './samples.js'
import { clamp, uid } from './util.js';
import { ev, eventsEnd, sortEvents } from './music.js';

const A4 = 440;
export function mtof(pitch) {
  return A4 * Math.pow(2, (pitch - 69) / 12);
}

const TRACK_DEFAULTS = {
  melody: 0.92, chord: 0.6, bass: 0.66, drum: 0.82, vocal: 0.88,
  pad: 0.55, keys: 0.62, guitar: 0.6, arp: 0.55,
};
const TRACK_SEND = {
  melody: 0.55, chord: 0.5, bass: 0.06, drum: 0.12, vocal: 0.42,
  pad: 0.65, keys: 0.5, guitar: 0.45, arp: 0.5,
};

function safeDisconnect(node) {
  try { node.disconnect(); } catch (_) { /* 已断开 */ }
}

function keepSource(mix, node) {
  mix.sources.add(node);
  try {
    node.addEventListener('ended', () => mix.sources.delete(node), { once: true });
  } catch (_) { /* 某些环境不支持 */ }
  return node;
}

function impulseResponse(ctx, seconds = 2.2, decay = 2.8) {
  const sr = ctx.sampleRate || 44100;
  const len = Math.max(1, Math.floor(sr * seconds));
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    let seed = ch === 0 ? 1201 : 7919;
    for (let i = 0; i < len; i++) {
      seed = (seed * 16807) % 2147483647;
      const rnd = (seed / 2147483647) * 2 - 1;
      const t = i / len;
      data[i] = rnd * Math.pow(1 - t, decay) * (1 - Math.exp(-i / 220)) * 0.55;
    }
  }
  return buf;
}

function dbToGain(db) {
  return Math.pow(10, db / 20);
}

/* ---------- 混音图：统一服务实时播放、单音试听和离线 WAV 渲染 ---------- */
export function createMixGraph(ctx, destination, rawOpts = {}) {
  const opts = { ...rawOpts };
  const mix = {
    ctx, opts, sources: new Set(), nodes: [], buses: new Map(), stopped: false,
  };
  const sum = ctx.createGain();
  sum.gain.value = 1;
  mix.sum = sum;

  // 声场与处理链
  let tail = sum;
  const fx = opts.fx || {};
  if (fx.mudCut) {
    const biquad = ctx.createBiquadFilter();
    biquad.type = 'peaking';
    biquad.frequency.value = 260;
    biquad.Q.value = 1.1;
    biquad.gain.value = -6.5;
    tail.connect(biquad);
    tail = biquad;
    mix.nodes.push(biquad);
  }
  if (fx.air) {
    const shelf = ctx.createBiquadFilter();
    shelf.type = 'highshelf';
    shelf.frequency.value = 3200;
    shelf.gain.value = 4;
    tail.connect(shelf);
    tail = shelf;
    mix.nodes.push(shelf);
  }
  if (fx.compress) {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -22;
    comp.knee.value = 18;
    comp.ratio.value = 4.5;
    comp.attack.value = 0.008;
    comp.release.value = 0.18;
    tail.connect(comp);
    tail = comp;
    mix.nodes.push(comp);
  }
  const fxGain = ctx.createGain();
  const makeupDb = Number(opts.makeupDb || 0);
  const masterGain = opts.masterGain == null ? 1 : Number(opts.masterGain);
  fxGain.gain.value = dbToGain(makeupDb) * masterGain;
  tail.connect(fxGain);
  fxGain.connect(destination);
  mix.fxGain = fxGain;
  mix.nodes.push(fxGain);
  mix.tailGain = fxGain;

  // 混响发送
  const reverbAmt = clamp(Number(opts.reverb == null ? 0.12 : opts.reverb), 0, 1.2);
  mix.reverbAmt = reverbAmt;
  if (reverbAmt > 0.004) {
    const conv = ctx.createConvolver();
    conv.normalize = true;
    conv.buffer = impulseResponse(ctx, opts.reverbLength || 2.2, opts.reverbDecay || 2.8);
    const wet = ctx.createGain();
    wet.gain.value = reverbAmt * 0.9;
    conv.connect(wet);
    wet.connect(sum);
    mix.convolver = conv;
    mix.wet = wet;
    mix.nodes.push(conv, wet);
  }

  const soloSet = opts.solo ? new Set(Array.isArray(opts.solo) ? opts.solo : [opts.solo]) : null;
  const muteSet = new Set(Array.isArray(opts.mute) ? opts.mute : opts.mute ? [opts.mute] : []);

  mix.busFor = (track) => {
    const key = track || 'melody';
    if (mix.buses.has(key)) return mix.buses.get(key).input;
    const gain = ctx.createGain();
    let base = TRACK_DEFAULTS[key] == null ? 0.8 : TRACK_DEFAULTS[key];
    if (opts.trackGain && opts.trackGain[key] != null) base *= Number(opts.trackGain[key]);
    if (soloSet && soloSet.size && !soloSet.has(key)) base = 0;
    if (muteSet.has(key)) base = 0;
    gain.gain.value = clamp(base, 0, 2.5);
    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panner) {
      const pan = opts.pan && opts.pan[key] != null ? Number(opts.pan[key]) : 0;
      panner.pan.value = clamp(pan, -1, 1);
      gain.connect(panner);
      panner.connect(sum);
    } else {
      gain.connect(sum);
    }
    let send = null;
    if (mix.convolver) {
      send = ctx.createGain();
      const amt = opts.send && opts.send[key] != null ? Number(opts.send[key]) : (TRACK_SEND[key] == null ? 0.35 : TRACK_SEND[key]);
      send.gain.value = clamp(amt, 0, 1.2);
      gain.connect(send);
      send.connect(mix.convolver);
    }
    mix.buses.set(key, { input: gain, panner, send });
    return gain;
  };

  mix.click = (when, accent = false, strong = true) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = strong ? 'triangle' : 'sine';
    osc.frequency.value = accent ? 1560 : 1040;
    g.gain.value=0.0001;
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(accent ? 0.22 : 0.14, when + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, when + (accent ? 0.07 : 0.05));
    osc.connect(g);
    g.connect(sum);
    osc.start(when);
    osc.stop(when + 0.09);
    keepSource(mix, osc);
  };

  mix.scheduleEvent = (event, when, durSec, extraOpts = {}) => {
    if (mix.stopped) return;
    const track = event.track || 'melody';
    const dest = mix.busFor(track);
    const instrument = resolveInstrument(event, track, { ...opts, ...extraOpts });
    const vel = clamp(Number(event.vel == null ? 0.8 : event.vel), 0.03, 1.1);
    const pitch = event.pitch + Number(extraOpts.transpose || opts.transpose || 0);
    const safeWhen = Math.max(when, ctx.currentTime != null ? 0 : 0);
    const d = Math.max(0.03, durSec);
    if(instrument==='sineLesson'){
      // 仅用于解释周期和振幅的纯音，与画出的波形一一对应。
      const osc=ctx.createOscillator(),gain=ctx.createGain()
      osc.frequency.value=mtof(pitch)
      gain.gain.setValueAtTime(0,safeWhen)
      gain.gain.linearRampToValueAtTime(.32*vel,safeWhen+.007)
      gain.gain.setValueAtTime(.32*vel,safeWhen+d)
      gain.gain.linearRampToValueAtTime(0,safeWhen+d+.014)
      osc.connect(gain).connect(dest)
      keepSource(mix,osc);osc.start(safeWhen);osc.stop(safeWhen+d+.015)
    }else{
      keepSource(mix,strikeRecording(ctx,dest,instrument,pitch,safeWhen,d,vel))
    }
  };

  mix.stop = ({ hard = true } = {}) => {
    if (mix.stopped) return;
    mix.stopped = true;
    if (mix.fxGain) {
      try { mix.fxGain.gain.cancelScheduledValues(ctx.currentTime || 0); } catch (_) { /* 忽略 */ }
      try { mix.fxGain.gain.value = 0; } catch (_) { /* 忽略 */ }
    }
    if (hard) {
      for (const src of Array.from(mix.sources)) {
        try { src.stop(0); } catch (_) { /* 已经结束 */ }
        safeDisconnect(src);
      }
      mix.sources.clear();
    }
    safeDisconnect(mix.fxGain);
    safeDisconnect(mix.sum);
    mix.nodes.forEach(safeDisconnect);
    for (const bus of mix.buses.values()) {
      safeDisconnect(bus.input);
      if (bus.panner) safeDisconnect(bus.panner);
      if (bus.send) safeDisconnect(bus.send);
    }
  };

  return mix;
}

export function resolveInstrument(event, track, opts = {}) {
  if (event.instrument) return event.instrument;
  if (track === 'drum') return 'drum';
  if (track === 'bass') return 'bass';
  if (track === 'vocal') return 'vocal';
  if (track === 'chord' || track === 'pad') return opts.chordTimbre || 'pad';
  if (track === 'keys' || track === 'guitar' || track === 'arp') return track;
  return opts.timbre || 'pop';
}

async function prepareEvents(events,opts){
  const instruments=new Set()
  for(const note of events||[])instruments.add(resolveInstrument(note,note.track||'melody',opts))
  await Promise.all([...instruments].map(prepareTone))
}
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.timbre = 'pop';
    this.volume = 0.32;
    this.active = null;
    this.oneShots = new Set();
    this.lastError = null;
    this.playToken = 0;
    this.shotEpoch = 0;
    this.supported = typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
  }

  async ensure() {
    if (!this.supported) {
      const err = new Error('声芽无法启动音频引擎，无法播放声音。');
      err.code = 'unsupported';
      this.lastError = err;
      throw err;
    }
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      try {
        this.ctx = new AC({ latencyHint: 'interactive' });
      } catch (_) {
        this.ctx = new AC();
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch (err) {
        this.lastError = err;
      }
    }
    if (this.ctx.state !== 'running' && this.ctx.state !== 'suspended') {
      // 某些浏览器在中断后会是 interrupted 状态
      try { await this.ctx.resume(); } catch (_) { /* 忽略 */ }
    }
    return this.ctx;
  }

  async reenable() {
    this.lastError = null;
    if (!this.supported) {
      const err = new Error('声芽无法启动音频引擎。');
      err.code = 'unsupported';
      throw err;
    }
    if (this.ctx) {
      // 重新启用试听：关闭旧上下文，重新创建
      this.stopAll();
      try { await this.ctx.close(); } catch (_) { /* 忽略 */ }
      this.ctx = null;
      this.master = null;
    }
    return this.ensure();
  }

  setVolume(value) {
    this.volume = clamp(Number(value) || 0, 0, 1);
    if (this.master && this.ctx) {
      try {
        this.master.gain.cancelScheduledValues(this.ctx.currentTime);
        this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.025);
      } catch (_) {
        this.master.gain.value = this.volume;
      }
    }
  }

  setTimbre(timbre) {
    this.timbre = timbre || 'pop';
  }

  /**
   * 播放一串事件。
   * opts: { bpm, speed, countIn, loop, loopBeats, endBeat, startBeat, timeSig, timbre, reverb, reverbLength,
   *         mute, solo, trackGain, pan, send, fx, makeupDb, masterGain, metronome, tailSeconds }
   * hooks: { onProgress(beat, info), onEnd(info), onStart(info), onPause(paused) }
   */
  async play(events, opts = {}, hooks = {}) {
    if (this.active) this.stop();
    const token = ++this.playToken;
    let ctx;
    try {
      ctx = await this.ensure();
    } catch (err) {
      hooks.onError && hooks.onError(err);
      throw err;
    }
    if(token!==this.playToken)return null
    try{await prepareEvents(events,{...opts,timbre:opts.timbre||this.timbre})}
    catch(err){if(token!==this.playToken)return null;hooks.onError?.(err);throw err}
    if (token !== this.playToken) return null;
    const bpm = clamp(Number(opts.bpm) || 90, 20, 300);
    const speed = clamp(Number(opts.speed) || 1, 0.25, 2);
    const spb = 60 / (bpm * speed);
    const countIn = clamp(Number(opts.countIn) || 0, 0, 8);
    const timeSig = Array.isArray(opts.timeSig) ? opts.timeSig : [4, 4];
    const barBeats = Math.max(0.5, Number(timeSig[0]) || 4);
    const source = sortEvents(events || []);
    const maxEnd = eventsEnd(source);
    const startBeat = Number(opts.startBeat) || 0;
    const endBeat = opts.endBeat != null ? Number(opts.endBeat) : Math.max(maxEnd, 1);
    const loop = !!opts.loop;
    const loopBeats = Math.max(0.25, Number(opts.loopBeats) || Math.max(endBeat - startBeat, 1));
    const tailSeconds = opts.tailSeconds != null ? Number(opts.tailSeconds) : (loop ? 0 : 0.35);
    const playable = source.filter((e) => e.start >= startBeat - 0.0001 && e.start < (loop ? startBeat + loopBeats : endBeat) - 0.0001);
    if (!playable.length && !(opts.visualOnly && endBeat>startBeat)) {
      const err = new Error('还没有可以播放的音符。');
      hooks.onError && hooks.onError(err);
      throw err;
    }
    const t0 = ctx.currentTime + 0.07;
    const musicStart = t0 + countIn * spb;
    const graph = createMixGraph(ctx, this.master, {
      ...opts,
      timbre: opts.timbre || this.timbre,
    });
    const session = {
      token, ctx, graph, hooks, opts, bpm, speed, spb, countIn, loop, loopBeats, endBeat, startBeat, tailSeconds,
      t0, musicStart, stopped: false, paused: false, nextIter: 0, interval: null, raf: 0, startedAt: Date.now(),
      timeSig, barBeats,
    };
    this.active = session;
    const display = typeof window !== 'undefined' && window.syPiano;
    const showKeys = (beat) => {
      if (display && window.pianoFrame) window.pianoFrame(session, playable, beat);
    };

    // 窗口被遮挡时绘制帧可能停顿，琴键仍按音频时钟跟随。
    if (display && window.pianoConnected) session.keyClock = setInterval(() => {
      if (session.paused || session.stopped || !window.pianoConnected) return;
      const b = (ctx.currentTime - musicStart) / spb;
      if (b >= 0) showKeys(startBeat + (loop ? b % loopBeats : b));
    }, 24);
    // 预备拍
    for (let i = 0; i < countIn; i++) {
      graph.click(t0 + i * spb, i === 0, true);
    }

    const scheduleIteration = (k) => {
      if (session.stopped) return;
      const base = musicStart + k * loopBeats * spb;
      for (const e of playable) {
        const rel = e.start - startBeat;
        const when = base + rel * spb;
        // 循环时，早于本轮的起点不应出现；只有首轮之前的弱起仍保持在原位
        if (loop && k > 0 && rel < 0) continue;
        graph.scheduleEvent(e, when, Math.max(0.04, e.dur * spb));
      }
      if (opts.metronome) {
        // 每拍一个节拍器点
        const beats = Math.ceil(loopBeats - 0.0001);
        for (let b = 0; b < beats; b++) {
          const beatAbs = b + 1;
          const accent = Math.round((b % barBeats)) === 0;
          graph.click(base + b * spb, accent, false);
        }
      }
    };

    const tick = () => {
      if (session.stopped) return;
      if (session.paused) return;
      const now = ctx.currentTime;
      // 预调度循环的下一轮
      if (loop) {
        while (session.nextIter < 200) {
          const iterStart = musicStart + session.nextIter * loopBeats * spb;
          if (iterStart - now > 0.55) break;
          // 跳过已经过去的轮次（例如标签页被挂起）
          if (iterStart + loopBeats * spb < now - 0.1) { session.nextIter++; continue; }
          scheduleIteration(session.nextIter);
          session.nextIter++;
        }
      }
      const elapsed = now - t0;
      if (!loop && elapsed >= (countIn + loopBeats) * spb + tailSeconds) {
        finish('ended');
      }
    };

    const frame = () => {
      if (session.stopped) return;
      if (!session.paused) {
        const now = ctx.currentTime;
        const elapsed = now - t0;
        const countSpan = countIn * spb;
        if (elapsed < countSpan) {
          const beat = elapsed / spb - countIn;
          hooks.onProgress && hooks.onProgress(beat, { counting: true, count: Math.max(1, Math.floor(elapsed / spb) + 1), countIn, iteration: 0 });
        } else {
          const rel = (elapsed - countSpan) / spb;
          let beat;
          let iteration = 0;
          if (loop) {
            iteration = Math.max(0, Math.floor(rel / loopBeats));
            beat = rel - iteration * loopBeats;
          } else {
            beat = rel;
          }
          if (!session.keyClock) showKeys(beat + startBeat);
          hooks.onProgress && hooks.onProgress(beat, { counting: false, iteration, rel, endBeat, loopBeats });
        }
      }
      session.raf = requestAnimationFrame(frame);
    };

    const finish = (reason) => {
      if (session.stopped) return;
      session.stopped = true;
      clearInterval(session.keyClock);
      showKeys(null);
      clearInterval(session.interval);
      cancelAnimationFrame(session.raf);
      // 让最后一个音的尾巴自然收完，再断开图
      try { graph.stop({ hard: reason === 'stopped' }); } catch (_) { /* 忽略 */ }
      if (this.active === session) this.active = null;
      if (reason !== 'stopped') {
        hooks.onEnd && hooks.onEnd({ reason });
      }
    };

    session.finish = finish;

    // 首轮先排上，随后由 tick 接管循环
    if (loop) {
      scheduleIteration(0);
      session.nextIter = 1;
    } else {
      scheduleIteration(0);
    }
    session.interval = setInterval(tick, 80);
    session.raf = requestAnimationFrame(frame);
    hooks.onStart && hooks.onStart({ bpm, speed, countIn, loop });
    return this._makeController(session);
  }

  _makeController(session) {
    const engine = this;
    const controller = {
      session,
      stop() {
        if (!session.stopped) session.finish('stopped');
      },
      async pause() {
        if (session.stopped || session.paused) return;
        session.paused = true;
        if (typeof window !== 'undefined') window.pianoFrame?.(session, [], null);
        try { await session.ctx.suspend(); } catch (_) { /* 忽略 */ }
        session.hooks.onPause && session.hooks.onPause(true);
      },
      async resume() {
        if (session.stopped || !session.paused) return;
        session.paused = false;
        try { await session.ctx.resume(); } catch (_) { /* 忽略 */ }
        session.hooks.onPause && session.hooks.onPause(false);
      },
      get isPaused() { return session.paused; },
      get isPlaying() { return !session.stopped && !session.paused; },
      get beat() {
        const elapsed = session.ctx.currentTime - session.t0;
        const rel = (elapsed - session.countIn * session.spb) / session.spb;
        return rel;
      },
    };
    controller._engine = engine;
    return controller;
  }

  stop() {
    ++this.playToken;
    const session = this.active;
    if (!session) return;
    const wasPaused = session.paused;
    try { session.finish('stopped'); } catch (_) { /* 忽略 */ }
    this.active = null;
    if (wasPaused && this.ctx) {
      try { this.ctx.resume(); } catch (_) { /* 忽略 */ }
    }
  }

  stopAll() {
    ++this.shotEpoch;
    this.stop();
    for (const item of Array.from(this.oneShots)) {
      clearTimeout(item.timer);
      try { item.graph.stop({ hard: true }); } catch (_) { /* 忽略 */ }
      this.oneShots.delete(item);
    }
  }

  async pause() {
    if(this.active)await (this.active.paused?this.active.resume():this.active.pause());
  }

  async _oneshot(build, { ttl = 2600, opts = {} } = {}) {
    const epoch=this.shotEpoch
    const ctx = await this.ensure();
    if(epoch!==this.shotEpoch)return null
    await prepareTone(opts.instrument||resolveInstrument({},opts.track||'melody',opts))
    if(epoch!==this.shotEpoch)return null
    const graph = createMixGraph(ctx, this.master, { timbre: this.timbre, reverb: 0.08, ...opts });
    const now = ctx.currentTime + 0.025;
    try { build(graph, now); } catch (err) { graph.stop({ hard: true }); throw err; }
    const item = { graph, timer: null };
    item.timer = setTimeout(() => {
      try { graph.stop({ hard: false }); } catch (_) { /* 忽略 */ }
      this.oneShots.delete(item);
    }, ttl);
    this.oneShots.add(item);
    return item;
  }

  /** 试听一个音（秒为单位）。不会打断正在进行的整段播放。 */
  async playOne(pitch, opts = {}) {
    const seconds = Math.max(0.06, Number(opts.dur) || 0.55);
    const track = opts.track || (opts.instrument === 'drum' ? 'drum' : opts.instrument === 'bass' ? 'bass' : opts.instrument === 'vocal' ? 'vocal' : 'melody');
    await this._oneshot((graph, now) => {
      graph.scheduleEvent(ev(pitch, 0, 1, opts.vel == null ? 0.82 : opts.vel, track, {
        ...(opts.instrument ? { instrument: opts.instrument } : {}),
        ...(opts.lyrics ? { lyrics: opts.lyrics } : {}),
      }), now, seconds);
    }, { ttl: Math.max(1200, seconds * 1000 + 1800), opts: { instrument:opts.instrument,track:opts.track,timbre: opts.timbre || this.timbre, reverb: opts.reverb == null ? 0.1 : opts.reverb, solo: opts.solo, trackGain: opts.trackGain } });
  }

  /** 同时试听多个音 */
  async playChord(pitches, opts = {}) {
    const seconds = Math.max(0.1, Number(opts.dur) || 1.1);
    const track = opts.track || (['drum','bass','vocal'].includes(opts.instrument)?opts.instrument:'melody');
    await this._oneshot((graph, now) => {
      pitches.forEach((p, i) => {
        graph.scheduleEvent(ev(p, 0, 1, opts.vel == null ? 0.7 : opts.vel, track, {
          ...(opts.instrument ? { instrument: opts.instrument } : {}),
        }), now + (opts.stagger ? i * opts.stagger : 0), seconds);
      });
    }, { ttl: Math.max(1500, seconds * 1000 + 2400), opts: { instrument:opts.instrument,track:opts.track,timbre: opts.timbre || this.timbre, reverb: opts.reverb == null ? 0.12 : opts.reverb } });
  }

  /** 依次播放一组音（试听音程、乐句） */
  async playPreview(pitches, opts = {}) {
    const step = opts.step || 0.45;
    const track=opts.track||(['drum','bass','vocal'].includes(opts.instrument)?opts.instrument:'melody');
    const dur = opts.dur || 0.42;
    const seconds = step * Math.max(0, pitches.length - 1) + dur;
    await this._oneshot((graph, now) => {
      pitches.forEach((p, i) => {
        graph.scheduleEvent(ev(p, 0, 1, opts.vel == null ? 0.78 : opts.vel, track, {
          ...(opts.instrument ? { instrument: opts.instrument } : {}),
        }), now + i * step, dur);
      });
    }, { ttl: Math.max(1600, seconds * 1000 + 2200), opts: { instrument:opts.instrument,track:opts.track,timbre: opts.timbre || this.timbre, reverb: opts.reverb == null ? 0.1 : opts.reverb } });
  }
}

/* ---------- 离线渲染 WAV ---------- */
export function encodeWav(audioBuffer) {
  const numChannels = Math.min(2, audioBuffer.numberOfChannels);
  const sr = audioBuffer.sampleRate;
  const frames = audioBuffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = frames * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  const channels = [];
  for (let c = 0; c < numChannels; c++) channels.push(audioBuffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < numChannels; c++) {
      let s = channels[c][i];
      s = Math.max(-1, Math.min(1, s));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }
  return new Uint8Array(buffer);
}

export async function renderWav(events, opts = {}) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC) throw new Error('声芽无法启动离线音频渲染。');
  const bpm = clamp(Number(opts.bpm) || 90, 20, 300);
  const spb = 60 / bpm;
  const startBeat = Number(opts.startBeat) || 0;
  const sorted = sortEvents(events || []);
  if (!sorted.length) throw new Error('没有可导出的音符。');
  const endBeat = opts.endBeat != null ? Number(opts.endBeat) : eventsEnd(sorted);
  const tailSeconds = opts.tailSeconds != null ? Number(opts.tailSeconds) : 1.2;
  const totalBeatSec = Math.max(0.1, (endBeat - startBeat) * spb);
  const lead = opts.countIn ? opts.countIn * spb : 0;
  const duration = Math.min(420, lead + totalBeatSec + tailSeconds + 0.15);
  const sampleRate = opts.sampleRate || 44100;
  const ctx = new OAC(2, Math.ceil(duration * sampleRate), sampleRate);
  await prepareEvents(sorted,opts)
  const graph = createMixGraph(ctx, ctx.destination, {
    ...opts,
    timbre: opts.timbre || 'pop',
    reverb: opts.reverb == null ? 0.16 : opts.reverb,
    masterGain: opts.masterGain == null ? 1 : opts.masterGain,
  });
  const playable = sorted.filter((e) => e.start >= startBeat - 0.0001 && e.start < endBeat - 0.0001);
  for (const e of playable) {
    const when = lead + Math.max(0, e.start - startBeat) * spb;
    graph.scheduleEvent(e, when, Math.max(0.04, e.dur * spb));
  }
  if (opts.countIn) {
    for (let i = 0; i < Math.min(8, opts.countIn); i++) graph.click(Math.max(0.01, lead - (opts.countIn - i) * spb), i === 0, true);
  }
  if (opts.metronome) {
    const beats = Math.ceil((endBeat - startBeat) / 1);
    const bar = (Array.isArray(opts.timeSig) ? opts.timeSig[0] : 4) || 4;
    for (let b = 0; b < beats; b++) graph.click(lead + b * spb, b % bar === 0, false);
  }
  const rendered = await ctx.startRendering();
  const bytes = encodeWav(rendered);
  return { bytes, duration, sampleRate, endBeat, tailSeconds };
}

export function createAudioEngine() {
  return new AudioEngine();
}
