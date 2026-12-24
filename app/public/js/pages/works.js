// 声芽 · 作品夹：重听、详情、历史恢复、复制、删除与导出

import { esc, icon, toast, openModal, confirmDialog, formatDate, announce } from '../util.js';
import {
  store, saveCreateDraft, duplicateWork, deleteWork, restoreWorkVersion, getWork, findWorkByLesson,
} from '../store.js';
import { writeSMF } from '../midi.js';
import { renderWav } from '../audio.js';
import { exportFile } from '../store.js';
import { DIRECTIONS, eventsEnd } from '../music.js';
import { getLesson } from '../data/course.js';

const KIND_LABEL = {
  melody: '旋律', chord: '和弦 / 和声', drum: '鼓循环', arrangement: '编配', mix: '混音成品', project: '软件跟练记录', vocal: '人声 / 演唱', bass: '贝斯',
};
const FILTERS = [
  ['all', '全部'],
  ['melody', '旋律'],
  ['chord', '和弦'],
  ['drum', '鼓 / 节奏'],
  ['arrangement', '编配'],
  ['mix', '混音 / 成品'],
  ['vocal', '人声'],
  ['project', '软件记录'],
];
function filterMatch(w, f) {
  if (f === 'all') return true;
  if (f === 'mix') return w.kind === 'mix' || w.kind === 'project';
  if (f === 'chord') return w.kind === 'chord' || w.kind === 'bass';
  return w.kind === f;
}
const pad2 = (n) => String(n).padStart(2, '0');

function workToDraft(work) {
  const melSource = Array.isArray(work.melody) && work.melody.length ? work.melody
    : (work.events || []).filter((e) => (e.track || 'melody') === 'melody' || e.track === 'vocal');
  const melody = melSource.map((e) => ({ pitch: e.pitch, start: e.start, dur: e.dur, vel: e.vel == null ? 0.8 : e.vel, track: 'melody' }));
  const totalEnd = Math.max(4, Math.ceil(eventsEnd(melody) / 4 - 0.001) * 4, Number(work.bars) * 4 || 0);
  const bars = totalEnd <= 8 ? 2 : totalEnd <= 16 ? 4 : 8;
  const chords = Array.isArray(work.chords) && work.chords.length ? work.chords
    : (work.backing && Array.isArray(work.backing.chords) ? work.backing.chords : ['C', 'G', 'Am', 'F']);
  return {
    title: `${work.title}`, bpm: work.bpm || 90, bars,
    chords: Array.from({ length: 4 }, (_, i) => chords[i % chords.length] || 'C'),
    texture: (work.backing && work.backing.texture) || 'arp8',
    bassStyle: (work.backing && work.backing.bassStyle) || 'rootfifth',
    drums: work.drumPattern || { kick: [0, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], ohat: [] },
    melody, lyrics: work.lyrics || '', currentWorkId: work.id,
  };
}

export function renderWorksPage(app) {
  const view = document.getElementById('view');
  let filter = 'all';
  let playingId = null;
  let runId = 0;
  let disposed = false;

  function cardsHTML() {
    const works = store.state.works.slice().sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const shown = works.filter((w) => filterMatch(w, filter));
    if (!works.length) {
      return `<div class="works-empty">
        <div class="works-empty-art">${icon('folder')}</div>
        <h2>作品夹还在等第一首作品</h2>
        <p>完成第 1 课的最后一步，你就会得到第一首能重听的《第一次四拍》；之后的每一课、每一次自由写歌，都会把作品留在这里。</p>
        <div class="works-empty-actions"><a class="btn btn-primary" href="#/learn/1">${icon('play')} 去第 1 课</a><a class="btn btn-ghost" href="#/create">${icon('edit')} 直接自由写歌</a></div>
      </div>`;
    }
    if (!shown.length) return `<div class="works-empty compact"><p>这个分类下还没有作品。换一个筛选看看。</p><button type="button" class="btn btn-soft btn-sm" data-set-filter="all">看全部作品</button></div>`;
    return shown.map((w) => {
      const lesson = w.lessonId ? getLesson(w.lessonId) : null;
      const playing = playingId === w.id;
      const notes = (w.events || []).filter((e) => e.track !== 'drum').length;
      const evEnd = eventsEnd(w.events || []);
      const sourceLabel = lesson ? `第 ${lesson.id} 课 · ${lesson.title}` : (w.sourceType === 'create' ? '自由写歌' : w.lessonId ? `第 ${w.lessonId} 课` : '自由作品');
      const hasHistory = w.history && w.history.length;
      return `<article class="work-card ${playing ? 'is-playing' : ''}" data-work-card="${esc(w.id)}">
        <div class="wc-art kind-${esc(w.kind || 'melody')}" aria-hidden="true">
          <span class="wc-kind-icon">${icon(w.kind === 'drum' ? 'drum' : w.kind === 'mix' || w.kind === 'project' ? 'sliders' : w.kind === 'vocal' ? 'mic' : 'music')}</span>
          <div class="wc-bars">${Array.from({ length: 14 }, (_, i) => `<i style="--h:${[34, 62, 46, 82, 54, 92, 66, 40, 76, 58, 88, 48, 70, 38][i]}%"></i>`).join('')}</div>
          <span class="wc-kind-tag">${esc(KIND_LABEL[w.kind] || w.kind || '作品')}</span>
        </div>
        <div class="wc-body">
          <div class="wc-title-row"><h2 title="《${esc(w.title)}》">《${esc(w.title)}》</h2>${w.lessonId ? `<span class="tag tag-soft">第 ${w.lessonId} 课</span>` : `<span class="tag tag-soft">自由</span>`}</div>
          <p class="wc-sub">${esc(sourceLabel)}</p>
          <div class="wc-meta">
            <span>${icon('clock')} ${formatDate(w.updatedAt || w.createdAt, false)}</span>
            <span>${icon('music')} ${w.bpm || 90} BPM</span>
            <span>${icon('keyboard')} ${notes} 个音${evEnd ? ` · ${evEnd.toFixed(1)} 拍` : ''}</span>
            <span>${icon('save')} ${hasHistory ? `${w.history.length} 个版本` : '1 个版本'}</span>
          </div>
          <div class="wc-actions">
            <button type="button" class="btn btn-primary btn-sm" data-work-play="${esc(w.id)}">${icon(playing ? 'stop' : 'play')} ${playing ? '停止' : '试听'}</button>
            <button type="button" class="btn btn-soft btn-sm" data-work-detail="${esc(w.id)}">${icon('info')} 详情与历史</button>
            <button type="button" class="btn btn-ghost btn-sm" data-work-edit="${esc(w.id)}">${icon('edit')} 去自由写歌改</button>
          </div>
        </div>
      </article>`;
    }).join('');
  }

  function draw() {
    const works = store.state.works;
    const counts = {};
    FILTERS.forEach(([f]) => { counts[f] = works.filter((w) => filterMatch(w, f)).length; });
    view.innerHTML = `<div class="works-page">
      <header class="works-head">
        <div>
          <span class="eyebrow">${icon('folder')} 作品夹 · ${works.length} 首</span>
          <h1>写过的每一句，<em>都在这里。</em></h1>
          <p>课上的练习作品和自由写歌都放在一起。随时可以重听、改一改、恢复旧版本，或者把它们导出成 MIDI / WAV 带走。</p>
        </div>
        <a class="btn btn-primary" href="#/create">${icon('edit')} 再写一首 ${icon('arrowRight')}</a>
      </header>
      ${works.length ? `<div class="works-tools">
        <div class="filter-chips" role="group" aria-label="按类型筛选作品">
          ${FILTERS.map(([f, label]) => `<button type="button" class="filter-chip ${filter === f ? 'is-on' : ''}" data-set-filter="${f}" aria-pressed="${filter === f}">${label}<small>${counts[f] || 0}</small></button>`).join('')}
        </div>
        <span class="micro-note">${icon('info')} 每首作品都保存了历史版本；第一次保存会自动留下“原稿”。</span>
      </div>` : ''}
      <div class="works-grid" id="works-grid">${cardsHTML()}</div>
      <p class="works-foot-note">${icon('bulb')} 导出的 MIDI 记录音高、起点、时值与力度；WAV 是真实可播放的音频。导出服务不可用时，会自动改用浏览器下载。你的文件只在主动导出时离开本机。</p>
    </div>`;
    app.refreshTopbar();
  }

  function stopPlayback() {
    runId++;
    playingId = null;
    try { app.engine.stop(); } catch (_) { /* 忽略 */ }
    const grid = view.querySelector('#works-grid');
    if (grid) grid.innerHTML = cardsHTML();
  }

  async function playWork(id) {
    if (playingId === id) { stopPlayback(); return; }
    const w = store.state.works.find((x) => x.id === id);
    if (!w || !w.events || !w.events.length) { toast('这首作品里还没有可播放的音符。', { type: 'info' }); return; }
    stopPlayback();
    const my = ++runId;
    playingId = id;
    const grid = view.querySelector('#works-grid');
    if (grid) grid.innerHTML = cardsHTML();
    try {
      await app.engine.play(w.events, {
        bpm: w.bpm || 90, timeSig: w.timeSig || [4, 4], countIn: 0, tailSeconds: 1.6, reverb: 0.16,
        timbre: (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre,
      }, { onEnd: () => { if (my === runId && !disposed) stopPlayback(); } });
    } catch (err) {
      if (my !== runId) return;
      playingId = null;
      if (grid) grid.innerHTML = cardsHTML();
      app.handleAudioError(err);
    }
  }

  async function workDetail(id) {
    const w = getWork(id);
    if (!w) return;
    let modal = null;
    const hist = () => (w.history || []).slice().reverse();
    const histHTML = () => hist().length ? hist().map((h) => {
      const snap = h.snapshot || {};
      return `<div class="history-row">
        <div class="history-meta"><b>${esc(h.label || '版本')}</b><small>${formatDate(h.at, true)} · ${esc(String(snap.title || ''))} · ${Array.isArray(snap.events) ? snap.events.length : 0} 个事件</small></div>
        <button type="button" class="btn btn-soft btn-sm" data-detail-restore="${esc(h.id)}">${icon('refresh')} 恢复这个版本</button>
      </div>`;
    }).join('') : `<p class="micro-note">还没有历史版本。</p>`;
    const notes = (w.events || []).filter((e) => e.track !== 'drum');
    const lesson = w.lessonId ? getLesson(w.lessonId) : null;
    modal = openModal({
      title: `《${w.title}》`,
      subtitle: '作品详情与历史版本',
      size: 'lg',
      className: 'work-detail-modal',
      body: `<div class="work-detail">
        <div class="wd-summary">
          <div class="wd-stat"><span>类型</span><b>${esc(KIND_LABEL[w.kind] || w.kind || '作品')}</b></div>
          <div class="wd-stat"><span>来源</span><b>${lesson ? `第 ${lesson.id} 课 · ${esc(lesson.title)}` : (w.sourceType === 'create' ? '自由写歌' : '作品夹')}</b></div>
          <div class="wd-stat"><span>速度 / 拍号</span><b>${w.bpm || 90} BPM · ${(w.timeSig || [4, 4]).join('/')}</b></div>
          <div class="wd-stat"><span>音符</span><b>${notes.length} 个旋律音 · ${(w.events || []).filter((e) => e.track === 'drum').length} 个鼓事件</b></div>
          <div class="wd-stat"><span>时长</span><b>${eventsEnd(w.events || []).toFixed(1)} 拍 · 约 ${(eventsEnd(w.events || []) * 60 / (w.bpm || 90)).toFixed(1)} 秒</b></div>
          <div class="wd-stat"><span>时间</span><b>创建 ${formatDate(w.createdAt, true)}<br>更新 ${formatDate(w.updatedAt, true)}</b></div>
        </div>
        ${w.note ? `<p class="wd-note">${icon('info')} ${esc(w.note)}</p>` : ''}
        ${w.mix ? `<div class="wd-mix"><b>${icon('sliders')} 混音记录</b><pre>${esc(JSON.stringify(w.mix, null, 2)).slice(0, 1200)}</pre></div>` : ''}
        <div class="wd-export">
          <b>${icon('download')} 导出这首作品</b>
          <div class="wd-export-btns">
            <button type="button" class="btn btn-soft btn-sm" data-detail-export="midi">${icon('download')} MIDI</button>
            <button type="button" class="btn btn-soft btn-sm" data-detail-export="wav">${icon('download')} WAV</button>
            <button type="button" class="btn btn-ghost btn-sm" data-detail-export="json">${icon('save')} 工程 JSON</button>
            <button type="button" class="btn btn-ghost btn-sm" data-detail-play>${icon('play')} 试听</button>
          </div>
          <span class="micro-note" data-export-note></span>
        </div>
        <div class="wd-history">
          <b>${icon('clock')} 版本历史（${(w.history || []).length}）</b>
          <p class="micro-note">恢复旧版本前，当前状态会自动留一份“恢复前版本”，所以不用担心丢掉现在的内容。</p>
          <div class="history-list" data-detail-history>${histHTML()}</div>
        </div>
        <div class="wd-manage">
          <button type="button" class="btn btn-ghost btn-sm" data-detail-dup>${icon('copy')} 另存副本</button>
          <button type="button" class="btn btn-ghost btn-sm" data-detail-edit>${icon('edit')} 在自由写歌里编辑</button>
          <button type="button" class="btn btn-danger btn-sm" data-detail-del>${icon('trash')} 删除这首作品</button>
        </div>
      </div>`,
      footer: `<button type="button" class="btn btn-primary" data-modal-close>关闭</button>`,
      onMount(el) {
        const noteEl = el.querySelector('[data-export-note]');
        el.querySelectorAll('[data-detail-export]').forEach((btn) => btn.addEventListener('click', async () => {
          const kind = btn.dataset.detailExport;
          const name = String(w.title || '作品').replace(/[\\/:*?"<>|]/g, '-');
          try {
            if (kind === 'midi') {
              if (!(w.events || []).length) throw new Error('没有可导出的音符');
              const bytes = writeSMF(w.events, { bpm: w.bpm || 90, timeSig: w.timeSig || [4, 4], title: name });
              const res = await exportFile(`${name}.mid`, bytes, { mime: 'audio/midi', silent: true });
              noteEl.textContent = res && res.ok ? `MIDI 已保存：${res.path}` : res && res.fallback ? `已改为浏览器下载：${name}.mid` : 'MIDI 导出失败，请再试一次。';
              toast(noteEl.textContent, { type: res && res.ok ? 'success' : (res && res.fallback ? 'info' : 'error') });
            } else if (kind === 'wav') {
              if (!(w.events || []).length) throw new Error('没有可渲染的音符');
              btn.disabled = true; noteEl.textContent = '正在离线渲染 WAV，请稍等…';
              const rendered = await renderWav(w.events, {
                bpm: w.bpm || 90, timeSig: w.timeSig || [4, 4], tailSeconds: 1.8, reverb: 0.18,
                timbre: (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre, masterGain: 0.9,
              });
              const res = await exportFile(`${name}.wav`, rendered.bytes, { mime: 'audio/wav', silent: true });
              noteEl.textContent = res && res.ok ? `WAV 已保存：${res.path}` : res && res.fallback ? `已改为浏览器下载：${name}.wav` : 'WAV 导出失败，请再试一次。';
              toast(noteEl.textContent, { type: res && res.ok ? 'success' : (res && res.fallback ? 'info' : 'error') });
            } else {
              const data = { format: 'shengyan-work', version: 1, exportedAt: new Date().toISOString(), work: w };
              const res = await exportFile(`${name}-作品.json`, JSON.stringify(data, null, 2), { mime: 'application/json', silent: true });
              noteEl.textContent = res && res.ok ? `工程 JSON 已保存：${res.path}` : res && res.fallback ? `已改为浏览器下载：${name}-作品.json` : 'JSON 导出失败，请再试一次。';
              toast(noteEl.textContent, { type: res && res.ok ? 'success' : (res && res.fallback ? 'info' : 'error') });
            }
          } catch (err) {
            noteEl.textContent = err.message || '导出失败';
            toast(err.message || '导出失败，请再试一次。', { type: 'error' });
          } finally { btn.disabled = false; }
        }));
        el.querySelector('[data-detail-play]').addEventListener('click', () => {
          if (!(w.events || []).length) { toast('这首作品里还没有音符。', { type: 'info' }); return; }
          app.engine.play(w.events, {
            bpm: w.bpm || 90, timeSig: w.timeSig || [4, 4], countIn: 0, tailSeconds: 1.6, reverb: 0.16,
            timbre: (DIRECTIONS[store.state.profile.direction] || DIRECTIONS.pop).timbre,
          }, {}).catch((err) => app.handleAudioError(err));
          toast('正在试听这首作品…', { type: 'info', duration: 1800 });
        });
        el.querySelector('[data-detail-history]').addEventListener('click', (e) => {
          const btn = e.target.closest ? e.target.closest('[data-detail-restore]') : null;
          if (!btn) return;
          const res = restoreWorkVersion(w.id, btn.dataset.detailRestore);
          if (!res) { toast('这个版本找不到了。', { type: 'error' }); return; }
          stopPlayback();
          modal.close();
          draw();
          toast(`已恢复《${res.title}》这个版本；恢复前的内容已自动留存。`, { type: 'success', duration: 3200 });
        });
        el.querySelector('[data-detail-dup]').addEventListener('click', () => {
          const copy = duplicateWork(w.id, `${w.title} 副本`);
          modal.close();
          draw();
          if (copy) toast(`已另存副本《${copy.title}》。`, { type: 'success' });
        });
        el.querySelector('[data-detail-edit]').addEventListener('click', () => {
          modal.close();
          editWorkInCreate(w);
        });
        el.querySelector('[data-detail-del]').addEventListener('click', async () => {
          const ok = await confirmDialog({
            title: '删除这首作品？',
            body: `<p>将删除《${esc(w.title)}》以及它的全部历史版本、导出记录关联。<b>此操作不可恢复。</b></p><p class="micro-note">如果只是不想要最近一次修改，可以在“版本历史”里恢复旧版本，不必删除整首作品。</p>`,
            confirmText: '确认删除', cancelText: '保留', danger: true,
          });
          if (!ok) return;
          modal.close();
          if (playingId === w.id) stopPlayback();
          deleteWork(w.id);
          draw();
          toast(`已删除《${w.title}》。`, { type: 'info' });
        });
      },
    });
    void modal;
  }

  function editWorkInCreate(w) {
    if (!w) return;
    stopPlayback();
    const draft = workToDraft(w);
    saveCreateDraft(draft);
    app.navigate('#/create');
  }

  function onClick(e) {
    if (disposed) return;
    const play = e.target.closest ? e.target.closest('[data-work-play]') : null;
    if (play) { playWork(play.dataset.workPlay); return; }
    const detail = e.target.closest ? e.target.closest('[data-work-detail]') : null;
    if (detail) { workDetail(detail.dataset.workDetail); return; }
    const edit = e.target.closest ? e.target.closest('[data-work-edit]') : null;
    if (edit) { editWorkInCreate(store.state.works.find((w) => w.id === edit.dataset.workEdit)); return; }
    const flt = e.target.closest ? e.target.closest('[data-set-filter]') : null;
    if (flt) {
      filter = flt.dataset.setFilter || 'all';
      if (playingId) stopPlayback();
      draw();
      return;
    }
  }

  draw();
  view.addEventListener('click', onClick);
  function cleanup() {
    disposed = true;
    runId++;
    playingId = null;
    view.removeEventListener('click', onClick);
    try { app.engine.stopAll(); } catch (_) { /* 忽略 */ }
  }
  app.setPageCleanup(cleanup);
  return cleanup;
}
