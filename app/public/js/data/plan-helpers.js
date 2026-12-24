// 声芽 · 课程计划编写助手（让 48 课数据保持统一事件结构与可维护性）

import {
  ev, sequence, chordBlockEvents, chordArpEvents, backingEvents, drumPatternToEvents, sortEvents,
  shiftEvents, eventsEnd, parseChordSymbol, chordRootMidi, chordPitches, energyDrumPattern, patternForBars,
} from '../music.js';

export const N = (p, s = 0, d = 0.8, v = 0.8, track = 'melody', extra = {}) => ev(p, s, d, v, track, extra);

/** 等长音列：SEQ([60,62,64], {dur:.8}) */
export const SEQ = (pitches, opts = {}) => sequence(pitches, { dur: 0.8, vel: 0.8, start: 0, track: 'melody', ...opts });

export const CB = (chord, start = 0, dur = 1.6, opts = {}) => chordBlockEvents(chord, start, dur, {
  octave: 4, vel: 0.58, instrument: 'keys', track: 'chord', ...opts,
});

export const CA = (chord, start = 0, dur = 2, opts = {}) => chordArpEvents(chord, start, dur, {
  octave: 4, vel: 0.56, step: 0.5, pattern: 'updown', instrument: 'keys', track: 'chord', ...opts,
});

export const BK = (opts = {}) => backingEvents({
  bars: 4, chords: ['C', 'G', 'Am', 'F'], texture: 'arp', bassStyle: 'rootfifth', drumEnergy: -1,
  octave: 4, ...opts,
});

export const BAR = (o = {}) => ({
  kick: o.kick === undefined ? [0, 8] : o.kick,
  snare: o.snare === undefined ? [4, 12] : o.snare,
  hat: o.hat === undefined ? [0, 2, 4, 6, 8, 10, 12, 14] : o.hat,
  ohat: o.ohat === undefined ? [] : o.ohat,
  clap: o.clap === undefined ? [] : o.clap,
});

export function kitBars(specs) {
  const res = { kick: [], snare: [], hat: [], ohat: [], clap: [] };
  specs.forEach((sp, b) => {
    for (const k of Object.keys(res)) {
      (sp[k] || []).forEach((s) => res[k].push(b * 16 + s));
    }
  });
  return res;
}

/** 由每小节鼓点规格生成事件（用于盲听/演示对比） */
export const KIT = (specs) => sortEvents(drumPatternToEvents(kitBars(specs), { bars: specs.length }));

/** 混音材料：旋律 + 伴奏（不用于混音引擎内部素材，仅作对比演示） */
export const MIX = (melody, opts = {}) => sortEvents([
  ...melody,
  ...BK({ bars: opts.bars || 4, chords: opts.chords || ['C', 'G', 'Am', 'F'], texture: opts.texture || 'arp', bassStyle: opts.bassStyle || 'rootfifth', drumEnergy: opts.drumEnergy == null ? 1 : opts.drumEnergy, ...opts }),
]);

export function flow6(parts) {
  const titles = ['盲听对比', '看动作演示', '跟做一遍', '关掉提示换一题', '用在自己的歌里', '一句话总结'];
  const briefs = [
    '先盲听两版（或几版），再选出你听到的差别。',
    '看一遍动作演示，然后回答一个小问题。',
    '带着提示做一次，不考速度，随时可以重试。',
    '换一道题，关掉提示，看看能不能独立完成。',
    '把今天的发现用进一句自己的音乐，留下能重听的作品。',
    '用一句自己的话总结今天的发现。',
  ];
  if (!Array.isArray(parts) || parts.length !== 6) throw new Error('flow6 需要 6 个步骤');
  return parts.map((p, i) => ({ ...p, title: p.title || titles[i], brief: p.brief || briefs[i] }));
}

export const cmp = (config, hints = []) => ({ type: 'compare', config, hints });
export const demo = (config, hints = []) => ({ type: 'demo', config, hints });
export const quiz = (config, hints = []) => ({ type: 'quiz', config, hints });
export const build = (config, hints = []) => ({ type: 'build', config, hints });
export const comp = (config, hints = []) => ({ type: 'compose', config, hints });
export const drums = (config, hints = []) => ({ type: 'drums', config, hints });
export const keyfind = (config, hints = []) => ({ type: 'keyfind', config, hints });
export const transpose = (config, hints = []) => ({ type: 'transpose', config, hints });
export const bpmLab = (config, hints = []) => ({ type: 'bpm', config, hints });
export const accent = (config, hints = []) => ({ type: 'accent', config, hints });
export const scaleLab = (config, hints = []) => ({ type: 'scale', config, hints });
export const chordStyle = (config, hints = []) => ({ type: 'chordStyle', config, hints });
export const chordMove = (config, hints = []) => ({ type: 'chordMove', config, hints });
export const triad = (config, hints = []) => ({ type: 'triad', config, hints });
export const inversion = (config, hints = []) => ({ type: 'inversion', config, hints });
export const progression = (config, hints = []) => ({ type: 'progression', config, hints });
export const harmony = (config, hints = []) => ({ type: 'harmony', config, hints });
export const software = (config, hints = []) => ({ type: 'software', config, hints });
export const handoff = (config, hints = []) => ({ type: 'handoff', config, hints });
export const blocks = (config, hints = []) => ({ type: 'blocks', config, hints });
export const mixer = (config, hints = []) => ({ type: 'mixer', config, hints });
export const output = (config, hints = []) => ({ type: 'output', config, hints });
export const summary = (config, hints = []) => ({ type: 'summary', config, hints });

/** 复习题描述 */
export const R = (prompt, options, answer, explain, extra = {}) => ({ prompt, options, answer, explain, ...extra });

export { shiftEvents, eventsEnd, sortEvents, parseChordSymbol, chordRootMidi, chordPitches, energyDrumPattern, patternForBars, drumPatternToEvents };
