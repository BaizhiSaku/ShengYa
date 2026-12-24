// 声芽 · 练习引擎注册表

import { mountCompare } from './compare.js';
import { mountDemo } from './demo.js';
import { mountQuiz } from './quiz.js';
import { mountBuild } from './build.js';
import { mountCompose } from './compose.js';
import { mountDrums } from './drums.js';
import { mountKeyfind, mountTranspose, mountBpm, mountAccent, mountScale } from './tools.js';
import { mountChordStyle, mountChordMove, mountTriadBuild, mountInversion, mountProgression } from './chords.js';
import { mountHarmony } from './harmony.js';
import { mountSoftware, mountHandoff } from './software.js';
import { mountBlocks } from './blocks.js';
import { mountMixer, mountOutputLab } from './mixer.js';
import { mountSummary } from './summary.js';

export const ENGINES = {
  compare: mountCompare,
  demo: mountDemo,
  quiz: mountQuiz,
  build: mountBuild,
  compose: mountCompose,
  drums: mountDrums,
  keyfind: mountKeyfind,
  transpose: mountTranspose,
  bpm: mountBpm,
  accent: mountAccent,
  scale: mountScale,
  chordStyle: mountChordStyle,
  chordMove: mountChordMove,
  triad: mountTriadBuild,
  inversion: mountInversion,
  progression: mountProgression,
  harmony: mountHarmony,
  software: mountSoftware,
  handoff: mountHandoff,
  blocks: mountBlocks,
  mixer: mountMixer,
  output: mountOutputLab,
  summary: mountSummary,
};

export function mountEngine(ctx, step) {
  const fn = ENGINES[step.type];
  if (!fn) {
    const body = ctx.stageEl.querySelector('[data-engine-body]');
    if (body) body.innerHTML = `<div class="engine"><div class="feedback-card is-info"><p>这一步的练习组件是「${String(step.type || '未知')}」，当前版本还没有注册它。请跳过或联系维护者。</p></div></div>`;
    return { destroy() {}, replay() {}, getTip() { return { title: '暂未开放', text: '这一步的组件尚未准备好。' }; }, getDiagnostics() { return '未注册的引擎类型'; }, getAIContext() { return {}; }, getVariants() { return null; } };
  }
  return fn(ctx, step);
}

export function engineTypeLabel(type) {
  const map = {
    compare: '盲听对比', demo: '动作演示', quiz: '问答', build: '填音', compose: '时间尺写作', drums: '鼓机',
    keyfind: '找键', transpose: '移调', bpm: '速度实验', accent: '拍点标记', scale: '全音半音',
    chordStyle: '柱式与分解', chordMove: '大小三和弦', triad: '搭三和弦', inversion: '转位', progression: '和弦进行',
    harmony: '为旋律配和弦', software: '软件跟练', handoff: '交接台', blocks: '积木编配', mixer: '混音台',
    output: '输出与复核', summary: '总结', lesson1: '第一课',
  };
  return map[type] || '练习';
}
