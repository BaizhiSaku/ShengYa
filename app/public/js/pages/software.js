// 声芽 · 软件跟练总览：Cubase Pro 13（25–30）与 VOCALOID 7（31–36）操作卡

import { esc, icon, toast } from '../util.js';
import { store } from '../store.js';
import { getLesson } from '../data/course.js';
import { softwareGuide } from '../data/softwareData.js';

const APPS = [
  {
    key: 'cubase', name: 'Cubase Pro 13', short: 'Cubase', lessons: [25, 26, 27, 28, 29, 30],
    tagline: '在你的电脑里，把音乐做出来。',
    desc: '从新建工程、确认音频输出，到乐器轨、钢琴卷帘、力度对照、四轨编配，最后把《底色》做成带着伴奏 WAV 的工程。',
    color: '#4f6f9e', glyph: 'sliders',
    map: ['工程建在作品目录，声音从 Stereo Out 出来', 'Instrument 轨是 MIDI 指令，由音源变成声音', '钢琴卷帘：纵轴音高、横轴时间、长度时值', '留原版做对照：改音高、时值与力度，比较量化', '旋律、和弦、贝斯、鼓分轨，用 Solo / Mute 检查', '把《底色》主旋律导入 Cubase，配器并导出伴奏 WAV'],
  },
  {
    key: 'vocaloid', name: 'VOCALOID 7', short: 'VOCALOID', lessons: [31, 32, 33, 34, 35, 36],
    tagline: '让旋律开口唱歌。',
    desc: '从选择本机实际可用的歌手与建立轨道，到画音、配歌词、导入主旋律、做换气，最后导出独立人声，在 Cubase 里与伴奏对齐。',
    color: '#b2547a', glyph: 'mic',
    map: ['人声轨逐音编辑；伴奏音频轨显示波形', '四个音不重叠，每个音一个支持的发音单位', '只导出主旋律 MIDI，导入后核对起点/速度/拍号/音区', '逐音对位「そ・ら・い・ろ」，检查音素并拉长一个音', '缩短句尾、留半拍空白，只改当前歌手支持的参数', '只导出独立人声 WAV，回 Cubase 从同一第 1 拍对齐'],
  },
];

export function renderSoftwarePage(app) {
  const view = document.getElementById('view');
  let appKey = 'cubase';
  const expanded = new Set();
  let disposed = false;

  function appOf(key) { return APPS.find((a) => a.key === key) || APPS[0]; }

  function stepHTML(s, i) {
    return `<div class="sw2-step">
      <div class="sw2-step-head"><span class="sw2-num">${i + 1}</span><div><b>${esc(s.title)}</b><small>${esc(s.check || '')}</small></div></div>
      <div class="sw2-menu"><span class="sw2-menu-tag">原文菜单</span><code>${esc(s.menuOriginal || '—')}</code><span class="sw2-menu-zh">${esc(s.menuZh || '')}</span></div>
      <div class="sw2-detail-grid">
        <div><span class="sw2-label">${icon('target')} 手上动作</span><p>${s.action || ''}</p></div>
        <div><span class="sw2-label">${icon('monitor')} 预期画面</span><p>${s.expected || ''}</p></div>
        <div class="sw2-fail"><span class="sw2-label">${icon('refresh')} 失败时的退路</span><p>${s.fail || ''}</p></div>
      </div>
    </div>`;
  }

  function lessonCardHTML(id) {
    const l = getLesson(id);
    const g = softwareGuide(id);
    const open = expanded.has(id);
    const p = store.state.progress.completed[String(id)] || null;
    if (!l || !g) return '';
    return `<article class="sw2-lesson ${open ? 'is-open' : ''} ${p ? 'is-done' : ''}">
      <div class="sw2-lesson-head">
        <div class="sw2-lesson-title"><span class="sw2-lesson-num">${String(id).padStart(2, '0')}</span><div><b>${esc(l.title)}</b><p>${esc(l.goal)}</p></div></div>
        <div class="sw2-lesson-tags">
          ${p ? `<span class="tag ${p.mastery ? 'tag-green' : 'tag-soft'}">${p.mastery ? `${icon('star')} 初步掌握` : '已完成 / 跟练'}</span>` : ''}
          <span class="tag tag-soft">${icon('music')} 《${esc(l.workTitle || g.workTitle || '作品')}》</span>
          <span class="tag tag-soft">${g.steps.length} 张操作卡</span>
        </div>
      </div>
      <div class="sw2-lesson-task">${icon('target')} <span>${esc(g.task || '')}</span></div>
      <div class="sw2-lesson-actions">
        <button type="button" class="btn btn-soft btn-sm" data-sw2-toggle="${id}" aria-expanded="${open}">${icon(open ? 'chevronDown' : 'book')} ${open ? '收起操作卡' : '展开操作卡'}</button>
        <a class="btn btn-primary btn-sm" href="#/learn/${id}">${icon('play')} 去第 ${id} 课完整跟练 ${icon('arrowRight')}</a>
        <span class="micro-note">真实软件里的操作由你完成并勾选自评；声芽不做检测。</span>
      </div>
      ${open ? `<div class="sw2-steps">${g.steps.map(stepHTML).join('')}
        <div class="sw2-guide-foot">${icon('info')} 菜单名称会因软件语言包、版本或你安装的音源略有不同；请以你电脑里实际显示的菜单为准。找不到时优先读“中文解释”和“失败时的退路”。</div>
      </div>` : ''}
    </article>`;
  }

  function draw() {
    const current = appOf(appKey);
    view.innerHTML = `<div class="software-page">
      <header class="software-hero">
        <div class="software-hero-copy">
          <span class="eyebrow">${icon('monitor')} 软件跟练 · 真实操作，自评记录</span>
          <h1>真正打开软件，<br>把音乐<em>做出来。</em></h1>
          <p>第 25–36 课陪你走进 Cubase Pro 13 与 VOCALOID 7：每张操作卡都写着菜单原文、中文解释、手上动作、预期画面和失败时的退路。你可以在这里先看懂，再回到对应课程一步步跟练。</p>
          <div class="software-hero-actions">
            <a class="btn btn-primary" href="#/learn/25">${icon('sliders')} 从第 25 课开始 Cubase</a>
            <a class="btn btn-ghost" href="#/learn/31">${icon('mic')} 跳到 VOCALOID 第 31 课</a>
          </div>
        </div>
        <div class="software-hero-art" aria-hidden="true">
          <div class="swmon">
            <div class="swmon-bar"><i></i><i></i><i></i><span>Cubase / VOCALOID</span></div>
            <div class="swmon-tracks"><span class="t1">旋律</span><span class="t2">和弦</span><span class="t3">贝斯</span><span class="t4">鼓</span><span class="t5">Vocal</span></div>
            <div class="swmon-rule">原文菜单 → 中文解释 → 预期画面 → 失败退路</div>
          </div>
        </div>
      </header>

      <section class="sw2-boundary">
        <div class="sw2-boundary-icon">${icon('info')}</div>
        <div>
          <b>先说明边界：声芽不会检测、也不会声称检测了你的 Cubase 工程或 VOCALOID 工程。</b>
          <p>软件里的真实操作（新建工程、添加乐器轨、选择可用歌手、输入歌词、导出 WAV 等）由你自己完成并勾选自评；勾选只表示“我确认做过”，不是程序检测。声芽真正读取/写入的文件只有：<b>你主动导入的 MIDI</b>、<b>你主动导出并通过本机服务保存或下载的 MIDI / WAV / JSON</b>。软件课最后的作品是可重听的参考版本与自评记录。</p>
        </div>
      </section>

      <div class="sw2-apps" role="tablist" aria-label="软件跟练路径">
        ${APPS.map((a) => `<button type="button" role="tab" class="sw2-app ${a.key === appKey ? 'is-on' : ''}" data-sw2-app="${a.key}" aria-selected="${a.key === appKey}" style="--sa:${a.color}">
          <span class="sw2-app-glyph">${icon(a.glyph)}</span>
          <span class="sw2-app-copy"><b>${esc(a.name)}</b><small>第 ${a.lessons[0]}–${a.lessons[a.lessons.length - 1]} 课 · ${a.lessons.length} 节</small></span>
          <span class="sw2-app-go">${icon('chevronRight')}</span>
        </button>`).join('')}
      </div>

      <section class="sw2-app-detail" style="--sa:${current.color}">
        <div class="sw2-app-detail-head">
          <div class="sw2-app-title"><span class="sw2-app-glyph big">${icon(current.glyph)}</span><div><span class="eyebrow">${esc(current.name)} · 软件跟练路径</span><h2>${esc(current.tagline)}</h2><p>${esc(current.desc)}</p></div></div>
          <div class="sw2-app-badge"><b>真实操作自评</b><span>不是自动检测</span></div>
        </div>
        <div class="sw2-route">
          ${current.lessons.map((id) => {
            const l = getLesson(id);
            const p = store.state.progress.completed[String(id)];
            return `<a class="sw2-route-step ${p ? 'is-done' : ''}" href="#/learn/${id}" title="第 ${id} 课 · ${esc(l ? l.title : '')}">
              <span class="sw2-route-num">${p ? icon('check') : String(id).padStart(2, '0')}</span><span>${esc(l ? l.title : '')}</span>
            </a>`;
          }).join('')}
        </div>
        <ul class="sw2-map-list">${current.map.map((m) => `<li>${icon('check')} <span>${esc(m)}</span></li>`).join('')}</ul>
      </section>

      <div class="sw2-lesson-list">
        <div class="sw2-list-title"><h2>操作卡总览</h2><span class="micro-note">${current.lessons.length} 节课 · 点击“展开操作卡”看菜单原文与退路</span></div>
        ${current.lessons.map(lessonCardHTML).join('')}
      </div>

      <section class="sw2-tips">
        <h2>在真实软件里，卡住时先做这三件事</h2>
        <div class="sw2-tip-grid">
          <div><span>${icon('lock')}</span><b>只改一个地方</b><p>先确认上一步是否真的完成了，再只改一个设置或菜单选项，然后重新看预期画面。不要同时换音源、驱动和输出。</p></div>
          <div><span>${icon('refresh')}</span><b>先看失败退路</b><p>每张卡都写了常见失败与退路。比如无声先检查静音、输出与音量，而不是重装软件；找不到菜单先用快捷键/搜索，不要猜。</p></div>
          <div><span>${icon('headphones')}</span><b>用耳朵验收</b><p>节拍器、钢琴路、副歌是否更亮、歌声是否盖过伴奏——最终都要靠自己听一遍确认，软件截图看起来对不代表好听。</p></div>
        </div>
      </section>
    </div>`;
    app.refreshTopbar();
  }

  function onClick(e) {
    if (disposed) return;
    const tab = e.target.closest ? e.target.closest('[data-sw2-app]') : null;
    if (tab) {
      const key = tab.dataset.sw2App;
      if (key && key !== appKey) { appKey = key; draw(); }
      return;
    }
    const tg = e.target.closest ? e.target.closest('[data-sw2-toggle]') : null;
    if (tg) {
      const id = Number(tg.dataset.sw2Toggle);
      if (expanded.has(id)) expanded.delete(id); else expanded.add(id);
      draw();
    }
  }

  view.addEventListener('click', onClick);
  draw();

  function cleanup() {
    disposed = true;
    view.removeEventListener('click', onClick);
  }
  app.setPageCleanup(cleanup);
  return cleanup;
}
