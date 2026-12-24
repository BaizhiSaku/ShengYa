// 声芽 · 标准 MIDI 文件（SMF）读写，纯前端实现，无第三方依赖

import { PPQ, eventsEnd, sortEvents, clampPitch } from './music.js';

const TRACK_META = {
  melody: { channel: 0, program: 0, name: 'Melody' },
  chord: { channel: 1, program: 48, name: 'Chords' },
  arp: { channel: 2, program: 80, name: 'Arpeggio' },
  bass: { channel: 3, program: 33, name: 'Bass' },
  vocal: { channel: 4, program: 73, name: 'Vocal' },
  keys: { channel: 5, program: 4, name: 'Keys' },
  guitar: { channel: 6, program: 24, name: 'Guitar' },
  pad: { channel: 7, program: 89, name: 'Pad' },
  drum: { channel: 9, program: null, name: 'Drums' },
  other: { channel: 8, program: 0, name: 'Track' },
};
const TRACK_ORDER = ['melody', 'chord', 'arp', 'bass', 'vocal', 'keys', 'guitar', 'pad', 'drum', 'other'];

function textBytes(str) {
  return Array.from(new TextEncoder().encode(String(str == null ? '' : str)));
}

function encodeVLQ(value) {
  let v = Math.max(0, Math.round(value));
  const bytes = [v & 0x7f];
  v >>= 7;
  while (v > 0) {
    bytes.unshift((v & 0x7f) | 0x80);
    v >>= 7;
  }
  return bytes;
}

function readVLQ(bytes, pos) {
  let value = 0;
  let i = pos;
  for (let count = 0; count < 5; count++) {
    if (i >= bytes.length) throw new Error('MIDI 文件在读取变长数值时意外结束。');
    const b = bytes[i++];
    value = (value << 7) | (b & 0x7f);
    if (!(b & 0x80)) return { value, pos: i };
  }
  throw new Error('MIDI 文件包含无效的变长数值。');
}

function u16be(v) { return [(v >> 8) & 0xff, v & 0xff]; }
function u32be(v) { return [(v >>> 24) & 0xff, (v >>> 16) & 0xff, (v >>> 8) & 0xff, v & 0xff]; }

function metaEvent(type, data) {
  return [0xff, type, ...encodeVLQ(data.length), ...data];
}

function buildTrack(entries, endTick) {
  // entries: [{ tick, priority, bytes, seq }]
  entries.sort((a, b) => a.tick - b.tick || a.priority - b.priority || a.seq - b.seq);
  const out = [];
  let last = 0;
  for (const e of entries) {
    out.push(...encodeVLQ(Math.max(0, e.tick - last)), ...e.bytes);
    last = Math.max(last, e.tick);
  }
  const finalTick = Math.max(last, endTick);
  out.push(...encodeVLQ(finalTick - last), 0xff, 0x2f, 0x00);
  return out;
}

/**
 * 生成标准 MIDI 文件（Format 1）
 * @param {Array} events 统一事件
 * @param {{bpm?:number,timeSig?:number[],title?:string,ppq?:number,neutral?:boolean,trackLabels?:Record<string,string>}} opts
 * @returns {Uint8Array}
 */
export function writeSMF(events = [], opts = {}) {
  if (!events || !events.length) throw new Error('没有可导出的音符。');
  const ppq = opts.ppq || PPQ;
  const bpm = Math.max(20, Math.min(300, Number(opts.bpm) || 90));
  const timeSig = Array.isArray(opts.timeSig) ? opts.timeSig : [4, 4];
  const groups = new Map();
  for (const e of sortEvents(events)) {
    if (e.track === 'count') continue;
    const track = e.track || 'melody';
    if (!groups.has(track)) groups.set(track, []);
    groups.get(track).push(e);
  }
  if (!groups.size) throw new Error('没有可导出的音符。');
  const titles = {};
  const drums = groups.get('drum');
  const allTracks = [];
  // 指挥轨
  {
    const entries = [];
    let seq = 0;
    const push = (tick, priority, bytes) => entries.push({ tick, priority, bytes, seq: seq++ });
    push(0, 0, metaEvent(0x03, textBytes(opts.title || '声芽导出')));
    const micros = Math.round(60000000 / bpm);
    push(0, 0, metaEvent(0x51, [(micros >> 16) & 0xff, (micros >> 8) & 0xff, micros & 0xff]));
    const den = Math.max(1, Number(timeSig[1]) || 4);
    const dd = Math.max(0, Math.min(7, Math.round(Math.log2(den))));
    push(0, 0, metaEvent(0x58, [Math.max(1, Number(timeSig[0]) || 4), dd, 24, 8]));
    if (!opts.neutral) push(0, 0, metaEvent(0x59, [0, 0]));
    allTracks.push(buildTrack(entries, 0));
  }

  let unknownChannel = 10;
  const usedChannels = new Set(Object.values(TRACK_META).map((m) => m.channel));
  const ordered = Array.from(groups.keys()).sort((a, b) => {
    const ia = TRACK_ORDER.indexOf(a);
    const ib = TRACK_ORDER.indexOf(b);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  for (const trackName of ordered) {
    const list = groups.get(trackName);
    const meta = TRACK_META[trackName] || (() => {
      while (usedChannels.has(unknownChannel) && unknownChannel < 16) unknownChannel++;
      const ch = unknownChannel <= 15 ? unknownChannel++ : 8;
      usedChannels.add(ch);
      return { channel: ch, program: 0, name: trackName.slice(0, 18) };
    })();
    const entries = [];
    let seq = 0;
    const push = (tick, priority, bytes) => entries.push({ tick, priority, bytes, seq: seq++ });
    push(0, 0, metaEvent(0x03, textBytes(opts.trackLabels?.[trackName] || meta.name)));
    if (!opts.neutral && meta.program != null) push(0, 1, [0xc0 | meta.channel, meta.program]);
    // 保留用户选定范围末尾的休止，循环回放才不会少拍。
    let endTick = Number.isFinite(opts.endBeat)?Math.max(0,Math.round(opts.endBeat*ppq)):0;
    for (const e of list) {
      const tick = Math.max(0, Math.round((Number(e.start) || 0) * ppq));
      const durTick = Math.max(1, Math.round((Number(e.dur) || 0.25) * ppq));
      const offTick = tick + durTick;
      const pitch = Math.max(0, Math.min(127, Math.round(e.pitch)));
      const vel = Math.max(1, Math.min(127, Math.round((Number(e.vel) || 0.8) * 127)));
      if (e.lyrics) push(tick, 2, metaEvent(0x05, textBytes(e.lyrics)));
      push(offTick, 3, [0x80 | meta.channel, pitch, 0]);
      push(tick, 4, [0x90 | meta.channel, pitch, vel]);
      endTick = Math.max(endTick, offTick);
    }
    allTracks.push(buildTrack(entries, endTick));
  }

  const header = [
    ...textBytes('MThd'), 0, 0, 0, 6,
    ...u16be(1), ...u16be(allTracks.length), ...u16be(ppq),
  ];
  const bytes = [...header];
  for (const tr of allTracks) {
    bytes.push(...textBytes('MTrk'), ...u32be(tr.length), ...tr);
  }
  return new Uint8Array(bytes);
}

function decodeText(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes));
  } catch (_) {
    return bytes.map((b) => String.fromCharCode(b)).join('');
  }
}

const TRACK_KEYWORDS = [
  ['drum', /drum|perc|beat|rhythm|鼓/i],
  ['bass', /bass|贝斯|低音/i],
  ['vocal', /vocal|voice|singer|歌手|人声/i],
  ['keys', /piano|keys|键盘|钢琴/i],
  ['chord', /chord|harmony|pad|和弦|伴奏/i],
  ['guitar', /guitar|吉他/i],
  ['arp', /arp|琶音/i],
];

function guessTrack(name, index, channel) {
  if (channel === 9) return 'drum';
  const n = String(name || '');
  for (const [key, re] of TRACK_KEYWORDS) {
    if (re.test(n)) return key;
  }
  if (index === 1 || index === 0) return 'melody';
  return 'melody';
}

/**
 * 解析标准 MIDI 文件
 * @param {ArrayBuffer|Uint8Array} input
 */
export function parseSMF(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (!bytes || bytes.length < 14) throw new Error('文件太小，不是有效的 MIDI 文件。');
  const magic = String.fromCharCode(...bytes.slice(0, 4));
  if (magic !== 'MThd') throw new Error('找不到 MThd 文件头，这可能不是 MIDI 文件。');
  const headerLen = (bytes[4] << 24) | (bytes[5] << 16) | (bytes[6] << 8) | bytes[7];
  const format = (bytes[8] << 8) | bytes[9];
  const ntrks = (bytes[10] << 8) | bytes[11];
  const division = (bytes[12] << 8) | bytes[13];
  if (division & 0x8000) throw new Error('暂不支持 SMPTE 时间格式的 MIDI，请以 PPQ 时基重新导出。');
  const ppq = division || PPQ;
  let pos = 8 + headerLen;
  const tracks = [];
  let bpm = 90;
  let tempoFound = false, lastEndTick=0;
  let timeSig = [4, 4];
  let title = '';
  let keySig = null;
  const allEvents = [];
  const warnings = [];

  for (let tr = 0; tr < ntrks && pos + 8 <= bytes.length; tr++) {
    while (pos + 8 <= bytes.length && String.fromCharCode(...bytes.slice(pos, pos + 4)) !== 'MTrk') {
      const len = (bytes[pos + 4] << 24) | (bytes[pos + 5] << 16) | (bytes[pos + 6] << 8) | bytes[pos + 7];
      warnings.push('跳过一个无法识别的块。');
      pos += 8 + len;
    }
    if (pos + 8 > bytes.length) break;
    const len = (bytes[pos + 4] << 24) | (bytes[pos + 5] << 16) | (bytes[pos + 6] << 8) | bytes[pos + 7];
    const end = Math.min(bytes.length, pos + 8 + len);
    let p = pos + 8;
    let tick = 0;
    let running = 0;
    let trackName = '';
    let lastTick = 0;
    let lyric = '';
    const open = new Map();
    const parsedNotes = [];
    const trackNotes = [];
    while (p < end) {
      const d = readVLQ(bytes, p);
      p = d.pos;
      tick += d.value;
      lastTick = Math.max(lastTick, tick);
      if (p >= end) break;
      let status = bytes[p];
      if (status < 0x80) {
        if (!running) { warnings.push('发现无效的 MIDI 事件，已跳过。'); break; }
        status = running;
      } else {
        p++;
        if (status < 0xf0) running = status;
      }
      if (status === 0xff) {
        if (p >= end) break;
        const type = bytes[p++];
        const ld = readVLQ(bytes, p);
        p = ld.pos;
        const data = bytes.slice(p, p + ld.value);
        p += ld.value;
        if (type === 0x2f) {lastEndTick=Math.max(lastEndTick,tick);break;}
        if (type === 0x03 && !trackName) trackName = decodeText(data);
        if (type === 0x03 && tr === 0 && !title) title = decodeText(data);
        if (type === 0x05) lyric = decodeText(data);
        if (type === 0x51 && data.length >= 3) {
          const micros = (data[0] << 16) | (data[1] << 8) | data[2];
          if (micros > 0 && !tempoFound) {
            bpm = Math.round((60000000 / micros) * 100) / 100;
            tempoFound = true;
          }
        }
        if (type === 0x58 && data.length >= 2) {
          timeSig = [data[0] || 4, Math.pow(2, data[1] || 2)];
        }
        if (type === 0x59 && data.length >= 2) keySig = [data[0], data[1]];
        continue;
      }
      if (status === 0xf0 || status === 0xf7) {
        const ld = readVLQ(bytes, p);
        p = ld.pos + ld.value;
        continue;
      }
      const type = status & 0xf0;
      const channel = status & 0x0f;
      if (type === 0xc0 || type === 0xd0) {
        if (p < end) p += 1;
        continue;
      }
      if (type === 0x80 || type === 0x90 || type === 0xa0 || type === 0xb0 || type === 0xe0) {
        if (p + 1 >= end) break;
        const d1 = bytes[p++];
        const d2 = bytes[p++];
        if (type === 0x90 && d2 > 0) {
          const key = `${channel}:${d1}`;
          if (!open.has(key)) open.set(key, []);
          open.get(key).push({ tick, vel: d2 / 127, lyric });
          lyric = '';
        } else if (type === 0x80 || (type === 0x90 && d2 === 0)) {
          const key = `${channel}:${d1}`;
          const stack = open.get(key);
          if (stack && stack.length) {
            const start = stack.shift();
            parsedNotes.push({ pitch: d1, startTick: start.tick, durTick: Math.max(1, tick - start.tick), vel: start.vel, lyric: start.lyric, channel });
          }
        }
        continue;
      }
      // 未知状态：尝试停止解析该轨，避免死循环
      break;
    }
    for (const [key, stack] of open.entries()) {
      if (stack.length) {
        const pitch = Number(key.split(':')[1]);
        for (const start of stack) {
          parsedNotes.push({ pitch, startTick: start.tick, durTick: Math.max(1, lastTick - start.tick), vel: start.vel, lyric: start.lyric, channel: channelFromKey(key) });
          warnings.push('有音符缺少关闭事件，已按轨道末尾补齐。');
        }
      }
    }
    const isConductor = parsedNotes.length === 0 && tr === 0 && ntrks > 1 && !/melody|piano|vocal|bass|drum/i.test(trackName);
    const mapped = guessTrack(trackName || (tr === 0 ? '' : `Track ${tr + 1}`), tr, parsedNotes[0] ? parsedNotes[0].channel : 0);
    for (const n of parsedNotes) {
      const eTrack = n.channel === 9 ? 'drum' : mapped;
      const event = {
        pitch: clampPitch(n.pitch),
        start: Math.round((n.startTick / ppq) * 10000) / 10000,
        dur: Math.max(0.0625, Math.round((n.durTick / ppq) * 10000) / 10000),
        vel: Math.round(n.vel * 100) / 100,
        track: eTrack,
        lyrics: n.lyric || '',
      };
      trackNotes.push(event);
      if (!isConductor) allEvents.push(event);
    }
    tracks.push({ index: tr, name: trackName || (tr === 0 ? 'Conductor' : `Track ${tr + 1}`), notes: trackNotes });
    pos = end;
  }

  const events = sortEvents(allEvents);
  if (!events.length) throw new Error('这个 MIDI 文件里没有可读取的音符。');
  const lyrics = events.map((e) => e.lyrics).filter(Boolean);
  return {
    format, ppq, bpm, timeSig, keySig, title: title || '导入的 MIDI',
    events, tracks, lyrics, duration: Math.max(eventsEnd(events),lastEndTick/ppq), warnings: Array.from(new Set(warnings)),
    startBeat: events.length ? Math.min(...events.map((e) => e.start)) : 0,
    endBeat: Math.max(eventsEnd(events),lastEndTick/ppq),
    noteCount: events.length,
    trackNames: tracks.filter((t) => t.notes.length).map((t) => t.name),
  };
}

function channelFromKey(key) {
  return Number(String(key).split(':')[0]) || 0;
}

export function midiSummary(parsed) {
  const ts = parsed.timeSig ? `${parsed.timeSig[0]}/${parsed.timeSig[1]}` : '4/4';
  const dur = Math.round(parsed.duration * 60 / (parsed.bpm || 90) * 10) / 10;
  return `${parsed.noteCount} 个音符 · ${Math.round(parsed.bpm)} BPM · ${ts} · 约 ${dur} 秒`;
}

export function midiToBase64(events, opts) {
  const bytes = writeSMF(events, opts);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}
