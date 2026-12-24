// 声芽 · 前端导出助手（统一走 store.exportFile → POST /api/export，失败自动浏览器下载）

import { writeSMF } from '../midi.js';
import { renderWav } from '../audio.js';
import { exportFile } from '../store.js';
import { toast } from '../util.js';

function jsonName(name, ext) {
  return /\.([a-z0-9]+)$/i.test(name) ? name : `${name}.${ext}`;
}

export async function exportMidi(ctx, name, events, opts = {}) {
  try {
    let list = events;
    if (opts.melodyOnly) {
      list = events.filter((e) => (e.track || 'melody') === 'melody' || (e.track || 'melody') === 'vocal');
    }
    const bytes = writeSMF(list, {
      bpm: opts.bpm || 90,
      timeSig: opts.timeSig || [4, 4],
      title: opts.title || String(name).replace(/\.[^.]+$/, ''),
    });
    return await ctx.exportFile(jsonName(name, 'mid'), bytes, { mime: 'audio/midi' });
  } catch (err) {
    toast(err.message || '导出 MIDI 失败。', { type: 'error' });
    return { ok: false, error: err.message || '导出失败' };
  }
}

export async function exportWav(ctx, name, events, opts = {}) {
  try {
    toast('正在离线渲染音频，请稍等…', { type: 'info', duration: 1800 });
    const rendered = await renderWav(events, {
      bpm: opts.bpm || 90,
      timeSig: opts.timeSig || [4, 4],
      endBeat: opts.endBeat,
      tailSeconds: opts.tailSeconds == null ? 1.6 : opts.tailSeconds,
      reverb: opts.reverb == null ? 0.16 : opts.reverb,
      timbre: opts.timbre || ctx.timbre,
      trackGain: opts.trackGain,
      mute: opts.mute,
      fx: opts.fx,
      makeupDb: opts.makeupDb,
      // 不把用户监听的音量烘进成品
      masterGain: opts.masterGain == null ? 0.9 : opts.masterGain,
    });
    return await ctx.exportFile(jsonName(name, 'wav'), rendered.bytes, { mime: 'audio/wav' });
  } catch (err) {
    toast(err.message || '导出 WAV 失败。', { type: 'error', duration: 4000 });
    return { ok: false, error: err.message || '导出失败' };
  }
}

export async function exportJson(ctx, name, data) {
  try {
    const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
    return await ctx.exportFile(jsonName(name, 'json'), text, { mime: 'application/json' });
  } catch (err) {
    toast(err.message || '导出 JSON 失败。', { type: 'error' });
    return { ok: false, error: err.message || '导出失败' };
  }
}

// 兼容旧命名
export const exportMidiFromEvents = (ctx, name, events, opts = {}) => exportMidi(ctx, name, events, opts);
export const exportWavFromEvents = (ctx, name, events, opts = {}) => exportWav(ctx, name, events, opts);

/** 给导出按钮绑定事件，避免重复绑定 */
export function bindExport(btn, handler) {
  if (!btn || btn._sgaExportBound) return;
  btn._sgaExportBound = true;
  btn.addEventListener('click', async () => {
    if (btn.disabled) return;
    btn.disabled = true;
    const old = btn.innerHTML;
    try { await handler(); } finally {
      btn.disabled = false;
      if (btn.isConnected) btn.innerHTML = old;
    }
  });
}
