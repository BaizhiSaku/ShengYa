// 声芽 · 积木编配引擎：按小节搭乐句（bars）与按段落选择编配（sections，自动生成伴奏）

import { esc, icon, isTypingTarget, announce } from '../util.js';
import {
  ev, sortEvents, eventsEnd, midiToName, midiToSolfege, midiToJianpuParts, backingEvents, rangeOf,
} from '../music.js';
import { finishSolve, makeTransport, transportBlockHTML, resetTransports, bindFooter } from './core.js';

const BAR_BEATS = 4;
const DEFAULT_CYCLE = ['C', 'G', 'Am', 'F'];

function nodeToEvents(list, offsetBeats = 0, track = 'melody') {
  return sortEvents((list || []).map((e) => ev(e.pitch, offsetBeats + (Number(e.start) || 0), Number(e.dur) || 1, e.vel == null ? 0.82 : e.vel, track, e.lyrics ? { lyrics: e.lyrics } : {})));
}

function normalizeEventList(list) {
  return sortEvents((list || []).map((e) => ({
    pitch: e.pitch, start: Number(e.start) || 0, dur: Number(e.dur) || 1, vel: e.vel == null ? 0.82 : e.vel,
    ...(e.lyrics ? { lyrics: e.lyrics } : {}), ...(e.instrument ? { instrument: e.instrument } : {}),
  })));
}

export function mountBlocks(ctx, step) {
  const cfg = step.config || {};
  const root = ctx.stageEl.querySelector('[data-engine-body]');
  const slot = ctx.getEngineState('blocks');
  const state = slot.data;
  const isSections = Array.isArray(cfg.sections) && cfg.sections.length > 0;
  const mode = isSections ? 'sections' : 'bars';
  const bpm = cfg.bpm || ctx.plan.bpm || 84;
  const timeSig = [4, 4];
  const palette = (cfg.palette || []).map((b, i) => ({ ...b, id: b.id || `p${i}`, events: normalizeEventList(b.events) }));
  const paletteMap = new Map(palette.map((b) => [b.id, b]));
  const sectionsCfg = isSections ? cfg.sections.map((s) => ({
    ...s,
    id: s.id || s.name,
    options: (s.options || []).map((o, i) => ({ ...o, id: o.id || `o${i}`, events: normalizeEventList(o.events) })),
  })) : [];
  const bars = isSections ? sectionsCfg.reduce((n, s) => n + Number(s.bars || 4), 0) : Number(cfg.bars) || 8;
  const totalBeats = bars * BAR_BEATS;
  const reasonCfg = cfg.reason || null;
  const requireReason = !!reasonCfg;
  const needExplicitConfirm = isSections && requireReason;
  let transport = null;
  let feedback = state.feedback || null;

  if (isSections) {
    if (!state.sections || typeof state.sections !== 'object') state.sections = {};
    if (!state.initialized) {
      state.initialized = true;
      state.initialChoices = {};
      sectionsCfg.forEach((s) => {
        if (cfg.initialChoices && cfg.initialChoices[s.id] && s.options.some((o) => o.id === cfg.initialChoices[s.id])) {
          state.sections[s.id] = cfg.initialChoices[s.id];
        }
      });
      if (state.sections[Object.keys(state.sections)[0]] === undefined && cfg.initialChoices) {
        // 仅应用初始选择
        for (const [k, v] of Object.entries(cfg.initialChoices)) {
          if (sectionsCfg.some((s) => s.id === k)) state.sections[k] = v;
        }
      }
    }
    if (ctx.isSolved()) state.solved = true;
  } else {
    if (!Array.isArray(state.slots) || state.slots.length !== bars) {
      state.slots = Array.from({ length: bars }, (_, i) => (cfg.initial && cfg.initial[i]) || null);
    }
    if (state.selected == null) state.selected = 0;
    if (ctx.isSolved()) state.solved = true;
  }
  if (state.reason == null) state.reason = ctx.isSolved() ? (cfg.solvedReason || '') : '';
  if (state.attempts == null) state.attempts = 0;

  function validOption(sec, optId) { return sec.options.find((o) => o.id === optId) || null; }
  function chosenOption(sec) { return validOption(sec, state.sections[sec.id]); }

  function buildBacking(startBar, barCount, energy) {
    const bk = cfg.backing || {};
    const cycle = bk.chords || DEFAULT_CYCLE;
    const chords = Array.from({ length: barCount }, (_, i) => cycle[(startBar + i) % cycle.length]);
    let texture = 'pad'; let bassStyle = 'root'; let drumEnergy = -1;
    if (energy >= 2) { texture = bk.chorusTexture || 'arp8'; bassStyle = 'pulse'; drumEnergy = 2; }
    else if (energy === 1) { texture = 'arp'; bassStyle = 'rootfifth'; drumEnergy = 1; }
    if (bk.drums === false) drumEnergy = -1;
    return backingEvents({
      bars: barCount, chords, texture, bassStyle, drumEnergy,
      barBeats: BAR_BEATS, startBeat: startBar * BAR_BEATS,
      octave: energy >= 2 ? 4 : 3, chordVel: energy >= 2 ? 0.5 : 0.46, bassVel: 0.64, bassOctave: 2,
    });
  }

  function buildEvents() {
    const out = [];
    if (isSections) {
      let startBar = 0;
      for (const sec of sectionsCfg) {
        const opt = chosenOption(sec);
        if (opt) {
          out.push(...nodeToEvents(opt.events, startBar * BAR_BEATS, 'melody'));
          if (cfg.backing) out.push(...buildBacking(startBar, Number(sec.bars) || 4, opt.energy == null ? 1 : Number(opt.energy)));
        }
        startBar += Number(sec.bars) || 4;
      }
    } else {
      state.slots.forEach((id, i) => {
        const blk = paletteMap.get(id);
        if (!blk) return;
        out.push(...nodeToEvents(blk.events, i * BAR_BEATS, 'melody'));
      });
    }
    return sortEvents(out);
  }

  function sectionStartBeat(secId) {
    let bar = 0;
    for (const s of sectionsCfg) {
      if (s.id === secId) return bar * BAR_BEATS;
      bar += Number(s.bars) || 4;
    }
    return 0;
  }
  function sectionAtBeat(beat) {
    let bar = 0;
    for (const s of sectionsCfg) {
      const b = Number(s.bars) || 4;
      if (beat >= bar * BAR_BEATS - 0.001 && beat < (bar + b) * BAR_BEATS - 0.001) return s;
      bar += b;
    }
    return null;
  }

  function barsComplete() { return state.slots.every(Boolean); }
  function sectionsComplete() { return sectionsCfg.every((s) => !!chosenOption(s)); }

  function failedConstraints() {
    const fails = [];
    if (isSections) {
      if (!sectionsComplete()) fails.push({ text: '每个段落都还没有选定编配。' });
      if (requireReason) {
        const min = Number(reasonCfg.minLength) || 4;
        if (String(state.reason || '').trim().length < min) fails.push({ text: `请先写下你的修改理由（至少 ${min} 个字）。` });
      }
      return fails;
    }
    const c = cfg.constraints || {};
    if (cfg.target && Array.isArray(cfg.target)) {
      if (!state.slots.every((id, i) => id === cfg.target[i])) {
        const firstDiff = state.slots.findIndex((id, i) => id !== cfg.target[i]);
        fails.push({ text: `第 ${firstDiff + 1} 小节的积木还不对，再听一听这一句想怎样展开。` });
      }
      return fails;
    }
    if (!barsComplete()) fails.push({ text: '还有小节没有放积木。' });
    const labelOf = (id) => (paletteMap.get(id)?.label || id);
    if (c.requireStartWith && state.slots[0] !== c.requireStartWith) fails.push({ text: `开头应当用「${labelOf(c.requireStartWith)}」开始。` });
    if (c.requireEndWith && state.slots[bars - 1] !== c.requireEndWith) fails.push({ text: `结尾应当用「${labelOf(c.requireEndWith)}」收束。` });
    if (c.endNotRest) {
      const last = paletteMap.get(state.slots[bars - 1]);
      if (last && last.kind === 'rest') fails.push({ text: '最后一小节不要用停顿句，让音乐有一个落点。' });
    }
    if (c.requireRepeat) {
      const allowed = c.repeatIds ? new Set(c.repeatIds) : null;
      let found = false;
      for (let i = 0; i + 1 < state.slots.length; i++) {
        if (state.slots[i] && state.slots[i] === state.slots[i + 1]) {
          const blk = paletteMap.get(state.slots[i]);
          if (!blk || blk.kind === 'rest' || blk.canRepeat === false) continue;
          if (allowed && !allowed.has(state.slots[i])) continue;
          found = true; break;
        }
      }
      if (!found) fails.push({ text: '至少保留一次相邻的重复：让同一块积木连续出现两次。' });
    }
    if (c.requireRest) {
      const restIds = c.restIds ? new Set(c.restIds) : null;
      const found = state.slots.some((id) => {
        const b = paletteMap.get(id);
        return b && (b.kind === 'rest' || (restIds && restIds.has(id)));
      });
      if (!found) fails.push({ text: '至少保留一次停顿：放一小节停顿句，让音乐有呼吸。' });
    }
    if (Array.isArray(c.requireBlocks)) {
      c.requireBlocks.forEach((id) => { if (!state.slots.includes(id)) fails.push({ text: `还需要用一次「${labelOf(id)}」。` }); });
    }
    if (c.requireLength && bars !== c.requireLength) fails.push({ text: `需要 ${c.requireLength} 小节。` });
    return fails;
  }

  function feedbackHTML() {
    if (state.solved) {
      return `<div class="feedback-card is-correct"><div class="fb-head">${icon('sparkles')}<b>${esc(cfg.successTitle || '编配完成')}</b></div><p>${cfg.explain || '把几个短乐句重复、变化、留白地摆在一起，一首小曲子的骨架就出来了。'}</p></div>`;
    }
    if (!feedback) return '';
    if (feedback.kind === 'info') return `<div class="feedback-card is-info"><div class="fb-head">${icon('info')}<b>小提示</b></div><p>${esc(feedback.text)}</p></div>`;
    return `<div class="feedback-card is-wrong"><div class="fb-head">${icon('headphones')}<b>${esc(feedback.title || '还差一点点')}</b></div><p>${esc(feedback.text)}</p></div>`;
  }

  function slotBlockHTML(id, barIndex) {
    const blk = id ? paletteMap.get(id) : null;
    const selected = state.selected === barIndex;
    return `<button type="button" class="arr-slot ${blk ? 'is-filled' : ''} ${selected ? 'is-selected' : ''} ${blk && blk.kind === 'rest' ? 'is-rest' : ''}" data-slot="${barIndex}" aria-label="第 ${barIndex + 1} 小节${blk ? `，${blk.label}` : '，空'}" ${state.solved ? 'disabled' : ''}>
      <span class="slot-num">第 ${barIndex + 1} 小节</span>
      ${blk ? `<span class="slot-block"><b>${esc(blk.label)}</b><small>${esc(blk.short || blk.desc || '')}</small></span>` : `<span class="slot-empty">点这里，再选一块积木</span>`}
    </button>`;
  }

  function groupsHTML() {
    const groups = Array.isArray(cfg.groups) && cfg.groups.length
      ? cfg.groups
      : [{ name: '', from: 0, to: bars }];
    return groups.map((g) => `<div class="arr-group">
      ${g.name ? `<div class="arr-group-name">${esc(g.name)}<small>${g.to - g.from} 小节</small></div>` : ''}
      <div class="arr-slots" style="--cols:${Math.min(4, Math.max(1, g.to - g.from))}">${Array.from({ length: g.to - g.from }, (_, k) => slotBlockHTML(state.slots[g.from + k], g.from + k)).join('')}</div>
    </div>`).join('');
  }

  function paletteHTML() {
    return `<div class="arr-palette">
      <div class="arr-palette-head"><b>音乐积木</b><span class="micro-note">${state.selected != null ? `将放进第 ${state.selected + 1} 小节` : '先点一个空格，或直接点积木自动放入空格'}</span></div>
      <div class="arr-blocks">
        ${palette.map((b) => `<button type="button" class="arr-block ${b.kind === 'rest' ? 'is-rest' : ''}" data-block="${esc(b.id)}" ${state.solved ? 'disabled' : ''}>
          <span class="ab-icon">${b.kind === 'rest' ? icon('pause') : icon('music')}</span>
          <span class="ab-meta"><b>${esc(b.label)}</b><small>${esc(b.desc || '')}</small></span>
          <span class="ab-preview">${b.events.slice(0, 8).map((e) => `<i style="flex:${Math.max(0.5, e.dur)}"></i>`).join('')}</span>
        </button>`).join('')}
      </div>
    </div>`;
  }

  function sectionsHTML() {
    return `<div class="sec-cards">
      ${sectionsCfg.map((sec, si) => {
        const chosen = chosenOption(sec);
        const startBar = sectionsCfg.slice(0, si).reduce((n, s) => n + (Number(s.bars) || 4), 0);
        return `<section class="sec-card ${chosen ? 'is-filled' : ''}" data-sec="${esc(sec.id)}" style="--sec-color:${['#3f7c6a', '#b56a3c', '#7a5ea8', '#c08a2e', '#4f7f9e'][si % 5]}">
          <div class="sec-head">
            <div class="sec-title"><span class="sec-index">${si + 1}</span><div><b>${esc(sec.name)}</b><small>第 ${startBar + 1}–${startBar + (Number(sec.bars) || 4)} 小节 · ${Number(sec.bars) || 4} 小节 · ${esc(sec.role || '')}</small></div></div>
            <span class="sec-status">${chosen ? `已选：${esc(chosen.label)}` : '还没选'}</span>
          </div>
          ${sec.prompt ? `<p class="sec-prompt">${esc(sec.prompt)}</p>` : ''}
          <div class="sec-options">
            ${sec.options.map((o) => {
              const on = state.sections[sec.id] === o.id;
              return `<button type="button" class="sec-option ${on ? 'is-on' : ''}" data-sec-opt="${esc(sec.id)}" data-opt-id="${esc(o.id)}" aria-pressed="${on}" ${state.solved ? 'disabled' : ''}>
                <span class="so-radio"></span>
                <span class="so-meta"><b>${esc(o.label)}</b><small>${esc(o.desc || '')}</small></span>
                ${o.tag ? `<span class="so-tag">${esc(o.tag)}</span>` : ''}
              </button>`;
            }).join('')}
          </div>
        </section>`;
      }).join('')}
    </div>`;
  }

  function reasonHTML() {
    if (!reasonCfg) return '';
    const min = Number(reasonCfg.minLength) || 4;
    const len = String(state.reason || '').trim().length;
    return `<div class="reason-box ${state.solved ? 'is-locked' : ''}">
      <label for="arr-reason"><b>${esc(reasonCfg.label || '写一句修改理由')}</b><span class="micro-note">${state.solved ? '已随作品保存' : `至少 ${min} 个字，当前 ${len} 个字`}</span></label>
      <textarea id="arr-reason" class="text-area" rows="2" data-reason placeholder="${esc(reasonCfg.placeholder || '例如：副歌升高八度、加入更密的鼓点，让情绪更亮、更有推动力。')}" ${state.solved ? 'disabled' : ''}>${esc(state.reason || '')}</textarea>
    </div>`;
  }

  function fullHTML() {
    return `<div class="engine blocks-engine ${isSections ? 'is-sections' : 'is-bars'} ${state.solved ? 'is-solved' : ''}">
      <div class="task-card">
        <span class="task-tag">${esc(step.title || '编配')} · ${isSections ? '段落编配' : '小节积木'} · ${bars} 小节 · ${bpm} BPM</span>
        <div class="task-text">${cfg.task || '用积木搭出你的乐句。'}</div>
        ${cfg.subtask ? `<p class="task-sub">${esc(cfg.subtask)}</p>` : ''}
      </div>
      ${isSections ? sectionsHTML() : `<div class="arr-bars">${groupsHTML()}</div>${paletteHTML()}`}
      ${reasonHTML()}
      <div class="blocks-summary">
        <span class="tag ${state.solved ? 'tag-green' : 'tag-soft'}">${isSections ? (sectionsComplete() ? '段落已全部选定' : `已选 ${sectionsCfg.filter((s) => chosenOption(s)).length} / ${sectionsCfg.length} 段`) : (barsComplete() ? '所有小节已放置' : `已放置 ${state.slots.filter(Boolean).length} / ${bars} 小节`)}</span>
        <span class="micro-note">${isSections ? '换一段落的选择，会同时改变旋律、和弦、低音与鼓的密度。' : '点小节选中，再从音乐积木里挑一块放进去；重复点积木会放到下一个空格。'}</span>
      </div>
      ${transportBlockHTML({ playText: '播放我的编配', compact: false })}
      <div class="blocks-actions">
        <button type="button" class="btn btn-soft" data-act="arr-check" ${state.solved ? 'disabled' : ''}>${icon('check')} ${needExplicitConfirm ? '确认并保存编配' : '听完了？确认这份编配'}</button>
        ${!state.solved ? `<button type="button" class="btn btn-ghost btn-sm" data-act="arr-clear">${icon('refresh')} 清空重来</button>` : ''}
        <span class="micro-note">${state.solved ? '' : (needExplicitConfirm ? '选好所有段落并写下修改理由，再点这里。' : '条件满足会自动完成；也可以点这里核对。')}</span>
      </div>
      <div data-feedback>${feedbackHTML()}</div>
      <div class="engine-footer" data-engine-footer></div>
    </div>`;
  }

  function clearHighlights() {
    clearHighlightEls();
  }
  function clearHighlightEls() {
    root.querySelectorAll('.arr-slot.is-playing, .arr-block.is-playing, .sec-card.is-playing').forEach((el) => el.classList.remove('is-playing'));
    if (isSections) clearPlaybackFocus();
  }
  let activeSecId = null;
  function clearPlaybackFocus() { activeSecId = null; root.querySelectorAll('.sec-card.is-playing').forEach((el) => el.classList.remove('is-playing')); }

  function applyProgress(beat) {
    if (beat == null || beat < 0 || beat >= totalBeats + 0.02) { clearHighlights(); return; }
    if (isSections) {
      const sec = sectionAtBeat(beat);
      root.querySelectorAll('.sec-card').forEach((el) => el.classList.toggle('is-playing', !!sec && el.dataset.sec === sec.id));
    } else {
      const bar = Math.floor(beat / BAR_BEATS + 1e-6);
      root.querySelectorAll('.arr-slot').forEach((el) => el.classList.toggle('is-playing', Number(el.dataset.slot) === bar));
    }
  }

  function clearActiveFromStep() {
    root.querySelectorAll('.arr-slot.is-playing, .sec-card.is-playing').forEach((el) => el.classList.remove('is-playing'));
  }

  function applyStepHighlight(ev0) {
    clearHighlights();
    if (!ev0) return;
    if (isSections) {
      const sec = sectionAtBeat(ev0.start);
      if (sec) { const el = root.querySelector(`.sec-card[data-sec="${CSS.escape(sec.id)}"]`); if (el) el.classList.add('is-playing'); }
    } else {
      const bar = Math.floor(ev0.start / BAR_BEATS + 1e-6);
      const el = root.querySelector(`.arr-slot[data-slot="${bar}"]`);
      if (el) el.classList.add('is-playing');
    }
  }

  function workFields() {
    const events = buildEvents();
    const fields = {
      events, bpm, timeSig, key: cfg.key || 'C', bars,
      arrangement: isSections ? { mode, sections: state.sections, reason: state.reason || '' } : { mode, slots: state.slots.slice() },
      note: state.reason || cfg.note || '',
      ...(step.saveWork?.extra || {}),
    };
    if (isSections) {
      fields.melody = events.filter((e) => (e.track || 'melody') === 'melody');
      fields.backing = events.filter((e) => (e.track || 'melody') !== 'melody');
      fields.structure = sectionsCfg.map((s, i) => ({ name: s.name, bars: Number(s.bars) || 4, option: state.sections[s.id] || null, startBar: sectionsCfg.slice(0, i).reduce((n, x) => n + (Number(x.bars) || 4), 0) }));
    }
    return fields;
  }

  function solveNow() {
    if (state.solved) return;
    const fails = failedConstraints();
    if (fails.length) {
      state.attempts = (state.attempts || 0) + 1;
      ctx.logError('顺序', `编配核对未通过：${fails.map((f) => f.text).join('；')}`);
      feedback = { kind: 'wrong', title: '还差一点点', text: fails.map((f) => f.text).join(' ') };
      state.feedback = feedback;
      ctx.touch();
      const fb = root.querySelector('[data-feedback]');
      if (fb) fb.innerHTML = feedbackHTML();
      ctx.refreshTeacher();
      return;
    }
    state.solved = true;
    state.solvedAt = Date.now();
    state.feedback = null;
    feedback = null;
    ctx.touch();
    if (step.saveWork) ctx.saveWork(step, workFields());
    if (transport) transport.stop({ silent: true });
    hardRender();
    announce('编配完成');
    finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
      title: cfg.successTitle || '编配完成',
      message: step.saveWork ? `已保存到作品夹《${step.saveWork.title}》。` : (cfg.solvedMessage || '你的乐句已经搭好了，完整听一遍吧。'),
    });
    ctx.refreshTeacher();
  }

  function autoCheck() {
    if (state.solved) return;
    if (needExplicitConfirm) return;
    if (!isSections && !barsComplete()) return;
    if (isSections && !sectionsComplete()) return;
    if (failedConstraints().length) {
      const sig = JSON.stringify(isSections ? state.sections : state.slots) + (state.reason || '');
      if (state.lastFailSig !== sig) {
        state.lastFailSig = sig;
        solveNow();
      }
      return;
    }
    state.lastFailSig = null;
    solveNow();
  }

  function selectSlot(i) {
    if (state.solved) return;
    state.selected = i;
    state.feedback = null; feedback = null;
    ctx.touch();
    // 只更新槽位的选中态，不重建播放器
    root.querySelectorAll('.arr-slot').forEach((el) => el.classList.toggle('is-selected', Number(el.dataset.slot) === i));
    const tip = root.querySelector('.arr-palette-head .micro-note');
    if (tip) tip.textContent = `将放进第 ${i + 1} 小节`;
  }

  function placeBlock(blockId) {
    if (state.solved) return;
    let idx = state.selected;
    if (idx == null || state.slots[idx] == null) {
      idx = state.slots.findIndex((v) => v == null);
      if (idx < 0 && state.selected == null) idx = state.slots.length - 1;
      if (idx < 0) idx = state.selected != null ? state.selected : state.slots.length - 1;
    }
    state.slots[idx] = blockId;
    state.feedback = null; feedback = null;
    let next = state.slots.findIndex((v, i) => v == null && i > idx);
    if (next < 0) next = state.slots.findIndex((v) => v == null);
    if (next >= 0) state.selected = next; else state.selected = idx;
    ctx.touch();
    hardRender();
    if (!isSections) autoCheck();
  }

  function chooseSectionOption(secId, optId) {
    if (state.solved) return;
    state.sections[secId] = optId;
    state.feedback = null; feedback = null;
    ctx.touch();
    hardRender();
    if (!needExplicitConfirm) autoCheck();
    ctx.refreshTeacher();
  }

  function clearAll() {
    if (state.solved) return;
    if (isSections) {
      state.sections = {};
      state.reason = '';
    } else {
      state.slots = state.slots.map(() => null);
      state.selected = 0;
    }
    state.lastFailSig = null;
    state.feedback = null; feedback = null;
    ctx.touch();
    hardRender();
  }

  function bindAll() {
    root.querySelectorAll('.arr-slot').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.slot);
        selectSlot(i);
        if (state.slots[i] == null && palette.length) {
          // 点空小节本身不放置积木，只选中；再点下方积木完成放置
        }
      });
    });
    root.querySelectorAll('[data-block]').forEach((btn) => btn.addEventListener('click', () => placeBlock(btn.dataset.block)));
    root.querySelectorAll('[data-sec-opt]').forEach((btn) => btn.addEventListener('click', () => chooseSectionOption(btn.dataset.secOpt, btn.dataset.optId)));
    const reason = root.querySelector('[data-reason]');
    if (reason) {
      reason.addEventListener('input', () => {
        state.reason = reason.value;
        const label = root.querySelector('.reason-box label .micro-note');
        if (label && !state.solved) {
          const min = Number(reasonCfg.minLength) || 4;
          label.textContent = `至少 ${min} 个字，当前 ${String(state.reason).trim().length} 个字`;
        }
        ctx.touchDebounced ? ctx.touchDebounced() : ctx.touch();
      });
      reason.addEventListener('blur', () => ctx.touch());
    }
    const check = root.querySelector('[data-act="arr-check"]');
    if (check) check.addEventListener('click', () => { solveNow(); });
    const clear = root.querySelector('[data-act="arr-clear"]');
    if (clear) clear.addEventListener('click', clearAll);
  }

  function mountTransport() {
    transport = makeTransport(ctx, root, {
      events: buildEvents(),
      bpm, timeSig,
      countIn: true,
      loop: false,
      loopBeats: totalBeats,
      endBeat: totalBeats,
      tailSeconds: 0.6,
      playText: '播放我的编配',
      onProgress: (beat, info) => {
        if (info && info.counting) { clearHighlights(); return; }
        if (beat >= totalBeats + 0.02) { clearHighlights(); return; }
        applyProgress(beat);
      },
      onEnd: () => clearHighlights(),
      onStop: () => clearHighlights(),
      onStep: (ev0) => applyStepHighlight(ev0),
      onError: (err) => {
        if (err && /还没有可以播放/.test(String(err.message || ''))) {
          feedback = { kind: 'info', text: '现在还听不到声音：先把段落或小节选上。' };
          state.feedback = feedback;
          const fb = root.querySelector('[data-feedback]');
          if (fb) fb.innerHTML = feedbackHTML();
        } else ctx.handleAudioError(err);
      },
    });
  }

  function hardRender() {
    resetTransports(ctx);
    root.innerHTML = fullHTML();
    bindAll();
    mountTransport();
    if (state.solved) {
      finishSolve(ctx, { usedAnswer: !!state.usedAnswer }, {
        title: cfg.successTitle || '编配完成',
        message: step.saveWork ? `已在作品夹保存《${step.saveWork.title}》。` : (cfg.solvedMessage || '你的乐句已经搭好了，完整听一遍吧。'),
      });
    }
  }

  hardRender();

  function describeSelections() {
    if (isSections) {
      return sectionsCfg.map((s) => {
        const o = chosenOption(s);
        return `${s.name}(${s.bars}小节): ${o ? o.label : '未选'}`;
      }).join('；');
    }
    return state.slots.map((id, i) => `第${i + 1}小节: ${id ? (paletteMap.get(id)?.label || id) : '空'}`).join('；');
  }

  return {
    destroy() {},
    replay() { if (transport) transport.togglePlay(); },
    revealAnswer() {
      if (state.solved) return;
      ctx.markAnswerRevealed();
      state.usedAnswer = true;
      if (isSections) {
        const sug = cfg.suggested || {};
        sectionsCfg.forEach((s, i) => {
          if (!sectionsCfg.every((x) => !!chosenOption(x))) state.sections[s.id] = sug[s.id] || (chosenOption(s) ? state.sections[s.id] : s.options[0].id);
        });
        if (requireReason && String(state.reason || '').trim().length < (Number(reasonCfg.minLength) || 4)) {
          state.reason = cfg.suggestedReason || '副歌提高了音区并加密鼓点，让情绪从主歌自然推上去。';
        }
      } else if (cfg.target) {
        state.slots = cfg.target.slice();
      } else {
        const c = cfg.constraints || {};
        const slots = new Array(bars).fill(null);
        const first = palette[0]?.id;
        const second = palette[1]?.id || first;
        const rest = palette.find((b) => b.kind === 'rest')?.id || palette[palette.length - 1]?.id;
        const startId = c.requireStartWith || first;
        slots[0] = startId;
        // 生成一个尽量满足约束的示例
        for (let i = 1; i < bars - 1; i++) slots[i] = c.requireRepeat && slots[i - 1] === startId && i === 1 ? startId : (c.requireRest && i === 2 && rest ? rest : (second || startId));
        if (c.requireRest && !slots.some((id) => paletteMap.get(id)?.kind === 'rest')) slots[Math.max(1, bars - 2)] = rest;
        slots[bars - 1] = c.requireEndWith || (c.endNotRest ? (second || first) : (second || first));
        if (c.requireRepeat) {
          let found = false;
          for (let i = 0; i + 1 < bars - 1; i++) if (slots[i] && slots[i] === slots[i + 1] && paletteMap.get(slots[i])?.kind !== 'rest') found = true;
          if (!found) { slots[1] = startId; }
        }
        state.slots = slots;
      }
      state.feedback = null; feedback = null;
      state.lastFailSig = null;
      ctx.touch();
      solveNow();
    },
    getTip() {
      if (state.solved) return { title: '编配完成', text: cfg.explain || '重复让听者记住，变化让听者保持兴趣，停顿给音乐留出呼吸。' };
      if (feedback && (feedback.kind === 'wrong' || feedback.kind === 'info')) return { title: feedback.title || '还差一点点', text: feedback.text };
      return { title: isSections ? '主歌铺路，副歌点亮' : '先摆骨架，再听呼吸', text: cfg.tip || (isSections ? '先听各段的选项描述，再为每一段挑选最合适的旋律与能量。副歌如果太高或太满，可以换一个更克制的选项。' : '先决定开头和结尾，再在中间放一次重复、一次变化，并留一小节停顿。') };
    },
    getDiagnostics() {
      return `编配题：${String(cfg.task || '').replace(/<[^>]+>/g, '')}\n总小节：${bars}\n当前：${describeSelections()}\n修改理由：${state.reason || '无'}\n核对次数：${state.attempts || 0}`;
    },
    getAIContext() {
      return { task: String(cfg.task || '').replace(/<[^>]+>/g, ''), totalBars: bars, mode, selections: describeSelections(), reason: state.reason || '', attempts: state.attempts || 0, usedAnswer: !!state.usedAnswer };
    },
    getVariants() { return null; },
  };
}
