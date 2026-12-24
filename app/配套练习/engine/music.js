// 声芽 · 乐理与统一音符事件模型
// 统一事件结构：{ pitch, start, dur, vel, track, lyrics, ...可选附加字段 }
// pitch 为 MIDI 音高（60 = C4）；start / dur 以拍为单位；PPQ = 480 ticks / 四分音符。

export const PPQ = 480;
export const TICKS_PER_BEAT = 480;
export const NOTE_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
export const PC_NAMES = NOTE_NAMES;
export const SOLFEGE_PC = ['Do', '升Do', 'Re', '升Re', 'Mi', 'Fa', '升Fa', 'Sol', '升Sol', 'La', '升La', 'Si'];
export const SOLFEGE_PC_FLAT = ['Do', '降Re', 'Re', '降Mi', 'Mi', 'Fa', '降Sol', 'Sol', '降La', 'La', '降Si', 'Si'];
export const WHITE_PCS = [0, 2, 4, 5, 7, 9, 11];
export const BLACK_PCS = [1, 3, 6, 8, 10];
export const MAJOR_OFFSETS = [0, 2, 4, 5, 7, 9, 11];
export const MAJOR_DEGREE_NAMES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
export const C_MAJOR_PCS = MAJOR_OFFSETS;
export const LETTER_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const DIATONIC_STEP = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6, 1: 0, 3: 1, 6: 3, 8: 4, 10: 5 };
export const ACCIDENTAL_PC = { 1: '♯', 3: '♯', 6: '♯', 8: '♯', 10: '♯' };

export const DIRECTIONS = {
  pop: { id: 'pop', name: '清亮电子流行', short: '电子流行', desc: '通透合成器、轻盈律动，像清晨的第一束光。', timbre: 'pop', color: '#3f7c6a' },
  piano: { id: 'piano', name: '安静钢琴', short: '安静钢琴', desc: '温暖琴声与留白呼吸，给旋律一点安静。', timbre: 'piano', color: '#8a6a4f' },
  band: { id: 'band', name: '轻快乐队', short: '轻快乐队', desc: '明亮拨弦加现场鼓组，让脚趾先打拍子。', timbre: 'band', color: '#b56a3c' },
};

export function clampPitch(p) {
  return Math.max(0, Math.min(127, Math.round(p)));
}

export function pcOf(pitch) {
  return ((Math.round(pitch) % 12) + 12) % 12;
}

export function octaveOf(pitch) {
  return Math.floor(Math.round(pitch) / 12) - 1;
}

export function midiToName(pitch, flats = false) {
  const p = Math.round(pitch);
  return `${(flats ? FLAT_NAMES : NOTE_NAMES)[pcOf(p)]}${octaveOf(p)}`;
}

export function midiToNameFlat(pitch) {
  return midiToName(pitch, true);
}

export function midiToSolfege(pitch, flats = false) {
  return (flats ? SOLFEGE_PC_FLAT : SOLFEGE_PC)[pcOf(pitch)];
}

export function pcToName(pc, flats = false) {
  return (flats ? FLAT_NAMES : NOTE_NAMES)[((pc % 12) + 12) % 12];
}

export function pcToSolfege(pc, flats = false) {
  return (flats ? SOLFEGE_PC_FLAT : SOLFEGE_PC)[((pc % 12) + 12) % 12];
}

export function nameToMidi(name) {
  const m = String(name).trim().match(/^([A-Ga-g])([#♯b♭]?)(-?\d+)$/);
  if (!m) return null;
  const base = LETTER_PC[m[1].toUpperCase()];
  const acc = m[2] === '#' || m[2] === '♯' ? 1 : m[2] === 'b' || m[2] === '♭' ? -1 : 0;
  return (parseInt(m[3], 10) + 1) * 12 + base + acc;
}

export function midiToJianpuParts(pitch, keyPc = 0) {
  const diff = Math.round(pitch) - (60 + keyPc);
  const oct = Math.floor(diff / 12);
  const rem = diff - oct * 12;
  const idx = MAJOR_OFFSETS.indexOf(rem);
  if (idx >= 0) return { degree: idx + 1, accidental: '', octave: oct };
  for (let i = 0; i < MAJOR_OFFSETS.length - 1; i++) {
    if (rem === MAJOR_OFFSETS[i] + 1) return { degree: i + 1, accidental: '♯', octave: oct };
  }
  // 理论外的变化音：归到最接近的下方级数并标升号
  for (let i = 0; i < MAJOR_OFFSETS.length; i++) {
    if (rem > MAJOR_OFFSETS[i] && (i === MAJOR_OFFSETS.length - 1 || rem < MAJOR_OFFSETS[i + 1])) {
      return { degree: i + 1, accidental: '♯', octave: oct };
    }
  }
  return { degree: 1, accidental: '', octave: oct };
}

export function midiToJianpuText(pitch, keyPc = 0) {
  const p = midiToJianpuParts(pitch, keyPc);
  return `${p.accidental}${p.degree}`;
}

export function scaleDegreeOf(pitch, keyPc = 0) {
  const p = midiToJianpuParts(pitch, keyPc);
  return p.accidental ? null : p.degree;
}

export function degreeToMidi(degree, octave = 4, keyPc = 0) {
  const idx = ((degree - 1) % 7 + 7) % 7;
  return (octave + 1) * 12 + keyPc + MAJOR_OFFSETS[idx];
}

export function isWhiteKey(pitch) {
  return WHITE_PCS.includes(pcOf(pitch));
}

export function transposePitch(pitch, semitones) {
  return clampPitch(pitch + semitones);
}

/* ---------- 事件构造与操作 ---------- */
export function ev(pitch, start = 0, dur = 1, vel = 0.8, track = 'melody', extra = {}) {
  const out = {
    pitch: clampPitch(pitch),
    start: Math.max(0, Number(start) || 0),
    dur: Math.max(0.05, Number(dur) || 1),
    vel: Math.max(0.05, Math.min(1, Number(vel) || 0.8)),
    track: track || 'melody',
    lyrics: '',
  };
  if (extra && typeof extra === 'object') {
    for (const key of Object.keys(extra)) {
      if (extra[key] !== undefined && extra[key] !== null) out[key] = extra[key];
    }
  }
  return out;
}

export function sequence(pitches, opts = {}) {
  const { start = 0, dur = 1, vel = 0.8, track = 'melody', extra = {} } = opts;
  return pitches.map((p, i) => ev(p, start + i * dur, dur, vel, track, extra));
}

export function sortEvents(events) {
  return (events || []).slice().sort((a, b) => (a.start - b.start) || (a.pitch - b.pitch) || (a.dur - b.dur));
}

export function eventsEnd(events) {
  return (events || []).reduce((m, e) => Math.max(m, (Number(e.start) || 0) + (Number(e.dur) || 0)), 0);
}

export function eventsStart(events) {
  if (!events || !events.length) return 0;
  return Math.min(...events.map((e) => Number(e.start) || 0));
}

export function cloneEvents(events) {
  return (events || []).map((e) => ({ ...e }));
}

export function normalizeEvents(events) {
  return (events || [])
    .filter((e) => e && Number.isFinite(Number(e.pitch)))
    .map((e) => ({
      pitch: clampPitch(Number(e.pitch)),
      start: Math.max(0, Math.round((Number(e.start) || 0) * 1000) / 1000),
      dur: Math.max(0.0625, Math.round((Number(e.dur) || 0.25) * 1000) / 1000),
      vel: Math.max(0.05, Math.min(1, Number(e.vel) || 0.8)),
      track: e.track || 'melody',
      lyrics: e.lyrics || '',
      ...(e.instrument ? { instrument: e.instrument } : {}),
    }));
}

export function shiftEvents(events, { beats = 0, semitones = 0, track = null } = {}) {
  return (events || []).map((e) => ({
    ...e,
    pitch: clampPitch(e.pitch + semitones),
    start: Math.max(0, Math.round((e.start + beats) * 1000) / 1000),
    ...(track ? { track } : {}),
  }));
}

export function sameEvents(a, b, { checkDur = true, tol = 0.011 } = {}) {
  const A = sortEvents(a || []);
  const B = sortEvents(b || []);
  if (A.length !== B.length) return false;
  for (let i = 0; i < A.length; i++) {
    if (A[i].pitch !== B[i].pitch) return false;
    if (Math.abs(A[i].start - B[i].start) > tol) return false;
    if (checkDur && Math.abs(A[i].dur - B[i].dur) > tol) return false;
  }
  return true;
}

export function samePitches(a, b) {
  const A = sortEvents(a || []);
  const B = sortEvents(b || []);
  return sameEvents(A, B, { checkDur: false });
}

export function overlapExists(events, start, dur, ignore = null, tol = 0.011) {
  const end = start + dur;
  return (events || []).some((e) => {
    if (ignore && e === ignore) return false;
    const eEnd = e.start + e.dur;
    return start < eEnd - tol && end > e.start + tol;
  });
}

export function ticksOfBeat(beat) {
  return Math.round(beat * TICKS_PER_BEAT);
}

export function beatOfTicks(ticks) {
  return ticks / TICKS_PER_BEAT;
}

export function toTickEvents(events) {
  return sortEvents(events).map((e) => ({
    ...e,
    startTick: ticksOfBeat(e.start),
    durTick: Math.max(1, ticksOfBeat(e.dur)),
  }));
}

export function durationSeconds(beats, bpm) {
  return (beats * 60) / bpm;
}

export function beatLabel(start, dur = 1) {
  const s = Number(start);
  const text = Number.isInteger(s) ? String(s) : s.toFixed(s * 2 % 1 === 0 ? 1 : 2);
  return `第 ${text} 拍`;
}

/* ---------- 和弦库 ---------- */
export const QUALITY_INTERVALS = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
  dom7: [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  sus4: [0, 5, 7],
  sus2: [0, 2, 7],
  six: [0, 4, 7, 9],
  add9: [0, 4, 7, 14],
  m7b5: [0, 3, 6, 10],
};

export const QUALITY_SUFFIX = {
  major: '',
  minor: 'm',
  dim: 'dim',
  aug: 'aug',
  dom7: '7',
  maj7: 'maj7',
  min7: 'm7',
  sus4: 'sus4',
  sus2: 'sus2',
  six: '6',
  add9: 'add9',
  m7b5: 'm7b5',
};

const SUFFIX_TO_QUALITY = {
  '': 'major',
  m: 'minor',
  dim: 'dim',
  aug: 'aug',
  '7': 'dom7',
  maj7: 'maj7',
  m7: 'min7',
  sus4: 'sus4',
  sus2: 'sus2',
  '6': 'six',
  add9: 'add9',
  m7b5: 'm7b5',
};

export function parseChordSymbol(symbol) {
  const s = String(symbol || 'C').trim();
  const m = s.match(/^([A-Ga-g])([#♯b♭]?)(.*)$/);
  if (!m) return { symbol: 'C', rootPc: 0, quality: 'major', suffix: '', intervals: QUALITY_INTERVALS.major };
  let rootPc = LETTER_PC[m[1].toUpperCase()];
  if (m[2] === '#' || m[2] === '♯') rootPc += 1;
  if (m[2] === 'b' || m[2] === '♭') rootPc -= 1;
  rootPc = ((rootPc % 12) + 12) % 12;
  const suffix = m[3] || '';
  const quality = SUFFIX_TO_QUALITY[suffix] || 'major';
  return { symbol: s, rootPc, quality, suffix, intervals: QUALITY_INTERVALS[quality] || QUALITY_INTERVALS.major, accidental: m[2] || '' };
}

export function chordRootPc(symbol) {
  return parseChordSymbol(symbol).rootPc;
}

export function chordRootMidi(symbol, octave = 4) {
  const spec = parseChordSymbol(symbol);
  return (octave + 1) * 12 + spec.rootPc;
}

export function chordIntervals(symbol) {
  return parseChordSymbol(symbol).intervals.slice();
}

export function chordPitches(symbol, { octave = 4, inversion = 0, includeRoot = true, maxNotes = 4 } = {}) {
  const spec = parseChordSymbol(symbol);
  const root = (octave + 1) * 12 + spec.rootPc;
  let pitches = spec.intervals.slice(0, maxNotes).map((iv) => root + iv);
  if (!includeRoot) pitches = pitches.slice(1);
  const inv = ((inversion % pitches.length) + pitches.length) % pitches.length;
  for (let i = 0; i < inv; i++) pitches.push(pitches.shift() + 12);
  return pitches.sort((a, b) => a - b);
}

export function chordToneNameList(symbol) {
  const spec = parseChordSymbol(symbol);
  return spec.intervals.map((iv) => {
    const pc = (spec.rootPc + iv) % 12;
    return `${NOTE_NAMES[pc]}（${SOLFEGE_PC[pc]}）`;
  });
}

export function chordIsMinor(symbol) {
  return parseChordSymbol(symbol).quality === 'minor' || parseChordSymbol(symbol).quality === 'min7' || parseChordSymbol(symbol).quality === 'dim' || parseChordSymbol(symbol).quality === 'm7b5';
}

export function chordBlockEvents(symbol, start, dur, opts = {}) {
  const { octave = 4, inversion = 0, vel = 0.55, track = 'chord', instrument } = opts;
  const pitches = chordPitches(symbol, { octave, inversion });
  return pitches.map((p) => ev(p, start, dur, vel, track, instrument ? { instrument } : {}));
}

export function chordArpEvents(symbol, start, dur, opts = {}) {
  const { octave = 4, inversion = 0, vel = 0.55, track = 'chord', step = 0.5, pattern = 'updown', instrument = 'keys' } = opts;
  const base = chordPitches(symbol, { octave, inversion });
  const seq = pattern === 'alberti' ? [0, 2, 1, 2] : pattern === 'down' ? [2, 1, 0, 1] : [0, 1, 2, 1];
  const out = [];
  const count = Math.max(1, Math.round(dur / step));
  for (let i = 0; i < count; i++) {
    const idx = seq[i % seq.length] % base.length;
    out.push(ev(base[idx], start + i * step, Math.max(0.1, step * 0.92), vel, track, { instrument }));
  }
  return out;
}

/**
 * 按小节生成和弦 + 低音 + 鼓的伴奏事件
 * opts: { bars, chords, texture: 'pad'|'block'|'arp'|'arp8', bassStyle: 'none'|'root'|'fifth'|'pulse'|'eighth', drumEnergy: -1|0|1|2, octave, barBeats, addDrums }
 */
export function backingEvents({
  bars = 4,
  chords = ['C', 'G', 'Am', 'F'],
  texture = 'pad',
  bassStyle = 'root',
  drumEnergy = -1,
  octave = 4,
  barBeats = 4,
  startBeat = 0,
  chordVel = 0.5,
  bassVel = 0.65,
  chordInstrument = null,
  bassOctave = 2,
  drumPattern = null,
} = {}) {
  const out = [];
  for (let bar = 0; bar < bars; bar++) {
    const chord = Array.isArray(chords) ? chords[bar % chords.length] : chords;
    const barStart = startBeat + bar * barBeats;
    if (chord && texture !== 'none') {
      if (texture === 'pad') {
        out.push(...chordBlockEvents(chord, barStart, barBeats, { octave, vel: chordVel, instrument: chordInstrument || 'pad' }));
      } else if (texture === 'block') {
        out.push(...chordBlockEvents(chord, barStart, barBeats, { octave, vel: chordVel, instrument: chordInstrument || 'keys' }));
      } else if (texture === 'arp') {
        out.push(...chordArpEvents(chord, barStart, barBeats, { octave, vel: chordVel, step: 1, pattern: 'updown', instrument: chordInstrument || 'keys' }));
      } else if (texture === 'arp8') {
        out.push(...chordArpEvents(chord, barStart, barBeats, { octave, vel: chordVel * 0.92, step: 0.5, pattern: 'updown', instrument: chordInstrument || 'keys' }));
      } else if (texture === 'alberti') {
        out.push(...chordArpEvents(chord, barStart, barBeats, { octave, vel: chordVel, step: 0.5, pattern: 'alberti', instrument: chordInstrument || 'keys' }));
      }
    }
    if (chord && bassStyle && bassStyle !== 'none') {
      const spec = parseChordSymbol(chord);
      const root = (bassOctave + 1) * 12 + spec.rootPc;
      const fifth = root + 7;
      if (bassStyle === 'root') {
        out.push(ev(root, barStart, barBeats, bassVel, 'bass', { instrument: 'bass' }));
      } else if (bassStyle === 'fifth') {
        out.push(ev(root, barStart, barBeats / 2, bassVel, 'bass', { instrument: 'bass' }));
        out.push(ev(fifth, barStart + barBeats / 2, barBeats / 2, bassVel * 0.9, 'bass', { instrument: 'bass' }));
      } else if (bassStyle === 'pulse') {
        for (let b = 0; b < barBeats; b++) out.push(ev(root, barStart + b, 0.82, bassVel, 'bass', { instrument: 'bass' }));
      } else if (bassStyle === 'eighth') {
        for (let b = 0; b < barBeats; b += 0.5) out.push(ev(root, barStart + b, 0.4, bassVel * (b % 1 === 0 ? 1 : 0.82), 'bass', { instrument: 'bass' }));
      } else if (bassStyle === 'sync') {
        // 跟随底鼓的切分：第 1 拍、第 2 拍后半、第 3 拍、第 4 拍后半
        [0, 1.5, 2, 3.5].forEach((off, i) => out.push(ev(i === 1 ? fifth : root, barStart + off, i === 1 ? 0.5 : 0.9, bassVel * 0.95, 'bass', { instrument: 'bass' })));
      }
    }
  }
  if (drumEnergy >= 0 || drumPattern) {
    const pattern = drumPattern || energyDrumPattern(drumEnergy);
    out.push(...drumPatternToEvents(patternForBars(pattern, bars), { startBeat, track: 'drum' }));
  }
  return out;
}

export const DRUM_PITCH = { kick: 36, snare: 38, rim: 37, clap: 39, hat: 42, ohat: 46, tom: 45, crash: 49 };
export const DRUM_ROWS = {
  kick: { pitch: 36, label: '底鼓', en: 'Kick', glyph: '●' },
  snare: { pitch: 38, label: '军鼓', en: 'Snare', glyph: '◆' },
  hat: { pitch: 42, label: '闭镲', en: 'Closed Hat', glyph: '×' },
  ohat: { pitch: 46, label: '开镲', en: 'Open Hat', glyph: '○' },
  clap: { pitch: 39, label: '拍手', en: 'Clap', glyph: '✳' },
};
export const DRUM_ROW_ORDER = ['kick', 'snare', 'hat', 'ohat', 'clap'];

export function energyDrumPattern(energy = 1) {
  const baseHat = energy >= 2 ? [0, 2, 4, 6, 8, 10, 12, 14] : energy === 1 ? [0, 2, 4, 6, 8, 10, 12, 14] : [0, 4, 8, 12];
  const p = {
    kick: [0, 8],
    snare: [4, 12],
    hat: baseHat,
    ohat: [],
  };
  if (energy >= 2) {
    p.kick = [0, 8, 10];
    p.ohat = [14];
    p.clap = [4, 12];
  } else if (energy === 1) {
    p.kick = [0, 8];
    p.ohat = [14];
  } else if (energy === 0) {
    p.kick = [0];
    p.snare = [];
    p.hat = [0, 4, 8, 12];
  } else {
    return { kick: [], snare: [], hat: [], ohat: [], clap: [] };
  }
  return p;
}

export function patternForBars(pattern, bars) {
  const out = {};
  for (const row of DRUM_ROW_ORDER) {
    const steps = pattern[row] || [];
    const arr = [];
    for (let bar = 0; bar < bars; bar++) {
      const offset = bar * 16;
      steps.forEach((s) => arr.push(offset + (s % 16)));
    }
    out[row] = arr;
  }
  return out;
}

export function emptyDrumPattern(bars = 1) {
  const steps = bars * 16;
  return { kick: Array(steps).fill(null).map(() => 0), snare: Array(steps).fill(0), hat: Array(steps).fill(0), ohat: Array(steps).fill(0), clap: Array(steps).fill(0) };
}

export function normalizeDrumPattern(pattern, bars = 1) {
  const out = {};
  const total = bars * 16;
  for (const row of DRUM_ROW_ORDER) {
    const arr = new Array(total).fill(0);
    const src = pattern && pattern[row] ? pattern[row] : [];
    if (Array.isArray(src) && src.length === total && src.every((x) => x === 0 || x === 1 || typeof x === 'boolean')) {
      for (let i = 0; i < total; i++) arr[i] = src[i] ? 1 : 0;
    } else if (Array.isArray(src)) {
      src.forEach((s) => { if (Number.isInteger(s) && s >= 0 && s < total) arr[s] = 1; });
    }
    out[row] = arr;
  }
  out.kick = out.kick;
  return out;
}

export function patternToStepIndex(pattern, bars = 1) {
  const normalized = normalizeDrumPattern(pattern, bars);
  const steps = bars * 16;
  const out = {};
  for (const row of DRUM_ROW_ORDER) {
    const arr = [];
    for (let i = 0; i < steps; i++) if (normalized[row][i]) arr.push(i);
    out[row] = arr;
  }
  return out;
}

export function normalizePatternArrays(obj, bars = 1) {
  // 接受 {kick:[0,8],...} 或 0/1 数组，统一成 0/1 数组
  return normalizeDrumPattern(obj, bars);
}

export function drumPatternToEvents(pattern, opts = {}) {
  const { startBeat = 0, bars = 1, track = 'drum', vel = 0.86 } = opts;
  const steps = pattern && pattern.kick && pattern.kick.length === bars * 16 && pattern.kick.some((x) => typeof x === 'number' && x > 1)
    ? normalizeDrumPattern(pattern, bars)
    : Array.isArray(pattern && pattern.kick) && pattern.kick.length === bars * 16
      ? normalizeDrumPattern(pattern, bars)
      : normalizeDrumPattern(pattern, bars);
  const out = [];
  for (const row of DRUM_ROW_ORDER) {
    const meta = DRUM_ROWS[row];
    if (!meta) continue;
    for (let i = 0; i < steps[row].length; i++) {
      if (!steps[row][i]) continue;
      let v = vel;
      if (row === 'hat') v = 0.56;
      if (row === 'ohat') v = 0.62;
      if (row === 'kick') v = 0.92;
      if (row === 'snare') v = 0.82;
      if (row === 'clap') v = 0.62;
      out.push({
        pitch: meta.pitch,
        start: startBeat + i / 4,
        dur: 0.25,
        vel: v,
        track,
        lyrics: '',
        drum: row,
      });
    }
  }
  return out.sort((a, b) => a.start - b.start || a.pitch - b.pitch);
}

export function patternFromDrumEvents(events, bars = 1) {
  const total = bars * 16;
  const out = { kick: new Array(total).fill(0), snare: new Array(total).fill(0), hat: new Array(total).fill(0), ohat: new Array(total).fill(0), clap: new Array(total).fill(0) };
  const map = { 36: 'kick', 35: 'kick', 38: 'snare', 40: 'snare', 42: 'hat', 44: 'hat', 46: 'ohat', 39: 'clap', 37: 'clap' };
  for (const e of events || []) {
    if (e.track !== 'drum') continue;
    const row = e.drum || map[e.pitch];
    if (!row || !out[row]) continue;
    const idx = Math.round(e.start * 4);
    if (idx >= 0 && idx < total) out[row][idx] = 1;
  }
  return out;
}

export function eventsToTracks(events) {
  const groups = new Map();
  for (const e of events || []) {
    const t = e.track || 'melody';
    if (!groups.has(t)) groups.set(t, []);
    groups.get(t).push(e);
  }
  return groups;
}

export function keySignatureName(keyPc = 0) {
  const names = ['C 大调', 'D♭ 大调', 'D 大调', 'E♭ 大调', 'E 大调', 'F 大调', 'F♯ 大调', 'G 大调', 'A♭ 大调', 'A 大调', 'B♭ 大调', 'B 大调'];
  return names[((keyPc % 12) + 12) % 12];
}

export function rangeOf(events) {
  if (!events || !events.length) return { lo: 60, hi: 72 };
  let lo = 127;
  let hi = 0;
  events.forEach((e) => { lo = Math.min(lo, e.pitch); hi = Math.max(hi, e.pitch); });
  return { lo, hi };
}

export function formatBeats(beats) {
  if (Number.isInteger(beats)) return `${beats} 拍`;
  if (Math.abs(beats * 2 - Math.round(beats * 2)) < 0.001) return `${beats} 拍`;
  return `${Number(beats.toFixed(2))} 拍`;
}

export function durationName(dur) {
  if (dur >= 4) return '全音符';
  if (dur >= 2) return '二分音符';
  if (dur >= 1) return '四分音符';
  if (dur >= 0.5) return '八分音符';
  return '十六分音符';
}
