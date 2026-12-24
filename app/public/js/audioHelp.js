// 声芽 · 无声排查与试音小工具

import { openModal, icon, esc } from './util.js';

export async function playTestPair(engine) {
  const events = [
    { pitch: 60, start: 0, dur: 0.7, vel: 0.8, track: 'melody', lyrics: '' },
    { pitch: 67, start: 1, dur: 0.7, vel: 0.8, track: 'melody', lyrics: '' },
  ];
  try {
    await engine.play(events, { bpm: 84, countIn: 0, tailSeconds: 0.35, reverb: 0.1, timbre: engine.timbre }, {});
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err };
  }
}

export function openAudioTroubleshoot(engine, opts = {}) {
  const body = `
    <div class="trouble">
      <p class="trouble-lead">${icon('headphones')} 听不到声音并不影响你的进度。按顺序试三件事：</p>
      <ol class="trouble-steps">
        <li><b>检查输出设备与音量</b><span>耳机或音箱是否已经插好？系统音量、键盘静音键、浏览器标签页静音是否打开？如果换了输出设备，可以在系统声音设置里切回它。</span></li>
        <li><b>重新启用声芽的试听</b><span>浏览器要求先点一下页面才能发声。点下面的“重新启用并试听”，声芽会重新启动音频引擎，播放两个测试音（Do → Sol）。</span></li>
        <li><b>换一个浏览器或检查权限</b><span>推荐使用新版 Edge / Chrome。某些浏览器的“自动播放”或企业策略会阻止 Web Audio；允许本页发出声音后再点试听。</span></li>
      </ol>
      <div class="trouble-note">${icon('info')} 你可以继续看讲解、写音符或关闭这个窗口，已完成的步骤和作品都不会丢失。</div>
      <div class="trouble-status" data-trouble-status role="status">还没有重新启用。</div>
    </div>`;
  const modal = openModal({
    title: '听不到声音？一起排查',
    subtitle: '无声排查',
    size: 'sm',
    body,
    footer: `<button type="button" class="btn btn-ghost" data-trouble-close>先关闭，继续学习</button><button type="button" class="btn btn-primary" data-trouble-retry>${icon('volume')} 重新启用并试听</button>`,
    onMount(el) {
      const status = el.querySelector('[data-trouble-status]');
      el.querySelector('[data-trouble-close]').addEventListener('click', () => modal.close());
      el.querySelector('[data-trouble-retry]').addEventListener('click', async () => {
        const btn = el.querySelector('[data-trouble-retry]');
        btn.disabled = true;
        status.className = 'trouble-status is-pending';
        status.textContent = '正在重新启动音频引擎…';
        try {
          if (typeof engine.reenable !== 'function') throw new Error('当前环境不支持重新启用。');
          await engine.reenable();
          if (typeof engine.setTimbre === 'function') engine.setTimbre(engine.timbre || 'pop');
          const res = await playTestPair(engine);
          if (res.ok) {
            status.className = 'trouble-status is-ok';
            status.textContent = '已重新启用，并播放了 Do → Sol。听到声音了吗？如果还是没有，请检查输出设备和浏览器权限，或继续用无需声音的步骤学习。';
            if (typeof opts.onRecovered === 'function') opts.onRecovered();
          } else {
            throw res.error || new Error('测试音没有发出。');
          }
        } catch (err) {
          status.className = 'trouble-status is-bad';
          status.textContent = `重新启用没有成功：${(err && err.message) || '浏览器拒绝了音频播放'}。请检查浏览器声音权限，或换用新版 Edge / Chrome。你的进度仍然保留。`;
        } finally {
          btn.disabled = false;
        }
      });
    },
  });
  return modal;
}

export function openNoMidiSupport() {
  openModal({
    title: '当前浏览器不支持音频',
    size: 'sm',
    body: `<p>声芽使用 Web Audio 发声，但当前浏览器没有提供 AudioContext。你仍然可以看课程、写音符和保存作品，只是暂时无法试听。</p><p class="micro-note">建议改用新版 Edge 或 Chrome 打开声芽。</p>`,
    footer: `<button type="button" class="btn btn-primary" data-modal-close>知道了</button>`,
  });
}
