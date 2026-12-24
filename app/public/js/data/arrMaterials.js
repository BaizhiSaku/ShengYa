// 声芽 · 第 7–8 单元编曲素材：小节旋律模式与等响度对比用混音

import { N, BK, sortEvents } from './plan-helpers.js';

export function bars4(patterns, start = 0, dur = 0.9, vel = 0.78) {
  return sortEvents(patterns.flatMap((ps, b) => ps.map((p, i) => N(p, start + b * 4 + i, dur, vel))));
}
export function melody8(patterns4, altLast = null) {
  const second = altLast ? [...patterns4.slice(0, 3), altLast] : patterns4;
  return sortEvents([...bars4(patterns4, 0), ...bars4(second, 16)]);
}

export const P = {
  introA: [[64, 67, 72, 67], [69, 72, 67, 64], [65, 69, 67, 64], [62, 67, 71, 67]],
  verseA: [[64, 67, 72, 67], [69, 72, 67, 64], [65, 69, 67, 64], [62, 67, 71, 67]],
  verseB: [[64, 67, 69, 72], [69, 67, 64, 67], [65, 69, 72, 69], [62, 67, 71, 74]],
  chorusA: [[72, 74, 76, 74], [72, 76, 79, 76], [77, 76, 74, 72], [74, 76, 72, 72]],
  chorusB: [[67, 69, 71, 74], [74, 71, 69, 67], [65, 69, 72, 69], [67, 71, 74, 72]],
  transStop: [[67, 72, 0, 0]].map((ps) => ps).map(() => [67, 72]),
};

// 4 小节旋律（每音一拍，最后两拍可用长音；空器乐位置用长音代替）
export function introA4() { return bars4([[64, 67, 72, 67], [69, 72, 67, 64], [65, 69, 67, 64], [62, 67, 71, 67]]); }
export function introB4() { return bars4([[60, 64, 67, 64], [57, 60, 64, 60], [65, 69, 65, 64], [67, 71, 74, 71]]); }
export function verseA4() { return bars4(P.verseA); }
export function verseB4() { return bars4(P.verseB); }
export function chorusA4() { return bars4(P.chorusA); }
export function chorusB4() { return bars4(P.chorusB); }
export function verseA8() { return melody8(P.verseA, [62, 67, 71, 67]); }
export function verseB8() { return melody8(P.verseB, [64, 67, 71, 72]); }
export function chorusA8() { return melody8(P.chorusA, [74, 76, 72, 72]); }
export function chorusB8() { return melody8(P.chorusB, [67, 71, 74, 72]); }
export function introA8() { return melody8(P.introA); }
export function introB8() { return melody8([[60, 64, 67, 64], [57, 60, 64, 60], [65, 69, 65, 64], [67, 71, 74, 71]], [67, 71, 72, 72]); }

export function chorusTrans4() {
  // 4 小节过渡：长音 + 上行小跑 + 停顿/推进混合
  return sortEvents([
    N(67, 0, 1.8, 0.8), N(72, 2, 2, 0.8),
    N(69, 4, 0.8, 0.78), N(72, 5, 0.8, 0.8), N(74, 6, 0.8, 0.8), N(76, 7, 0.8, 0.82),
    N(72, 8, 1.8, 0.8), N(69, 10, 2, 0.78),
    N(67, 12, 0.6, 0.78), N(69, 12.5, 0.6, 0.78), N(71, 13, 0.6, 0.8), N(72, 13.5, 0.6, 0.82), N(74, 14, 2, 0.84),
  ]);
}

/** 由能量生成编配混音：0 轻（pad）/ 1 流（arp+轻鼓）/ 2 满（arp8+pulse+满鼓） */
export function mixOf(melody, bars, energy = 1, start = 0, chords = ['C', 'Am', 'F', 'G']) {
  const texture = energy >= 2 ? 'arp8' : energy === 1 ? 'arp' : 'pad';
  const bassStyle = energy >= 2 ? 'pulse' : energy === 1 ? 'rootfifth' : 'root';
  const drumEnergy = energy >= 2 ? 2 : energy === 1 ? 1 : -1;
  const octave = energy >= 2 ? 4 : 3;
  const bk = BK({ bars, chords, texture, bassStyle, drumEnergy, octave, startBeat: start, chordVel: energy >= 2 ? 0.46 : 0.42, bassVel: 0.58 });
  return sortEvents([...melody, ...bk]);
}

export const sectionBacking = { chords: ['C', 'Am', 'F', 'G'], chorusTexture: 'arp8' };
