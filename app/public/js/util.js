// 声芽 · 通用工具（无依赖、离线可用）

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function pad2(n) {
  return String(n).padStart(2, '0');
}

export function sum(arr, fn = (x) => x) {
  return arr.reduce((a, b) => a + fn(b), 0);
}

export function average(arr) {
  return arr.length ? sum(arr) / arr.length : 0;
}

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function startOfDay(ts = Date.now()) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function addDays(ts, days) {
  return ts + days * 86400000;
}

export function formatClock(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function formatDate(ts, withTime = true) {
  if (!ts) return '';
  const d = new Date(ts);
  const date = `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
  return withTime ? `${date} ${formatClock(ts)}` : date;
}

export function formatRelative(ts) {
  if (!ts) return '刚刚';
  const diff = Date.now() - ts;
  if (diff < 60000) return '刚刚';
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`;
  if (diff < 7 * 86400000) return `${Math.floor(diff / 86400000)} 天前`;
  return formatDate(ts, false);
}

export function formatWhen(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${formatClock(ts)}`;
}

export function formatDue(ts) {
  const now = Date.now();
  const diff = ts - now;
  if (diff <= 0) return '现在到期';
  if (diff < 3600000) return `${Math.max(1, Math.ceil(diff / 60000))} 分钟后`;
  if (diff < 86400000) return `${Math.ceil(diff / 3600000)} 小时后`;
  return `${Math.ceil(diff / 86400000)} 天后（${formatDate(ts, false)}）`;
}

export function debounce(fn, wait = 200) {
  let t = null;
  const wrapped = (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
  wrapped.cancel = () => clearTimeout(t);
  wrapped.flush = (...args) => { clearTimeout(t); fn(...args); };
  return wrapped;
}

export function isTypingTarget(target) {
  if (!target || !(target instanceof Element)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/* ---------- 本地存储安全封装 ---------- */
export function lsGet(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch (_) {
    return fallback;
  }
}

export function lsSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (_) {
    return false;
  }
}

export function lsRemove(key) {
  try { localStorage.removeItem(key); } catch (_) { /* 忽略 */ }
}

/* ---------- 二进制与 base64 ---------- */
export function bytesToBase64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < arr.length; i += chunk) {
    binary += String.fromCharCode.apply(null, arr.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function utf8ToBase64(text) {
  return bytesToBase64(new TextEncoder().encode(text));
}

export function base64ToUtf8(b64) {
  return new TextDecoder('utf-8').decode(base64ToBytes(b64));
}

export function downloadBlob(name, data, mime = 'application/octet-stream') {
  try {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return true;
  } catch (_) {
    return false;
  }
}

/* ---------- 图标（内联 SVG，不依赖外部字体或图片） ---------- */
const ICON_PATHS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
  book: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17.5H6.5A2.5 2.5 0 0 0 4 22Z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M8 7h8M8 11h5"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  flask: '<path d="M9 3h6"/><path d="M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3"/><path d="M7.5 15h9"/>',
  monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  volume: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5Z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18.5 6.5a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5Z"/><path d="m16 9 5 6M21 9l-5 6"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  play: '<path d="M7 4.5v15l12-7.5Z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10.5" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  arrowRight: '<path d="M4 12h16M14 6l6 6-6 6"/>',
  arrowLeft: '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  chevronRight: '<path d="m9 5 7 7-7 7"/>',
  chevronDown: '<path d="m5 9 7 7 7-7"/>',
  sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"/>',
  bulb: '<path d="M9 18h6M10 22h4"/><path d="M8.5 14.5A6 6 0 1 1 15.5 14.5c-.8.7-1.2 1.4-1.2 2.5h-4.6c0-1.1-.4-1.8-1.2-2.5Z"/>',
  undo: '<path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 6 6v1"/>',
  redo: '<path d="m15 7 5 5-5 5"/><path d="M20 12H10a6 6 0 0 0-6 6v1"/>',
  save: '<path d="M5 3h11l3 3v15H5Z"/><path d="M8 3v6h8V3M8 21v-7h8v7"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 20h16"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  drum: '<ellipse cx="12" cy="8" rx="9" ry="4"/><path d="M3 8v8c0 2.2 4 4 9 4s9-1.8 9-4V8"/><path d="m7 12 5 4 5-4M12 12V4"/>',
  mic: '<rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  wifiOff: '<path d="m3 3 18 18M8.5 13.5a5 5 0 0 1 7 0M5 10a10 10 0 0 1 14 0M2 6.5a14 14 0 0 1 20 0"/><circle cx="12" cy="18.5" r="1" fill="currentColor"/><path d="m2 2 20 20"/>',
  send: '<path d="M21 3 3 10.5l7 3 3 7Z"/><path d="m10 13.5 5.5-5.5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.5 4L20 15"/><path d="M20 20v-5h-5"/>',
  headphones: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="7" rx="1.5"/><rect x="17" y="13" width="4" height="7" rx="1.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9Z"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10v1M10 10v1M14 10v1M18 10v1M7 14h10"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
  flag: '<path d="M5 21V4M5 5h11l-2 3 2 3H5"/>',
  map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2Z"/><path d="M9 4v14M15 6v14"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  wave: '<path d="M2 12h3l2-7 3 14 3-11 3 8 2-4h4"/>',
};

export function icon(name, cls = '') {
  const body = ICON_PATHS[name] || ICON_PATHS.info;
  return `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

/* ---------- 提示条 ---------- */
export function toast(message, options = {}) {
  const root = $('#toast-root');
  if (!root) return;
  const node = document.createElement('div');
  node.className = `toast toast-${options.type || 'info'}`;
  node.setAttribute('role', 'status');
  node.innerHTML = `${icon(options.type === 'error' ? 'info' : options.type === 'success' ? 'check' : 'sparkles')}<span>${esc(message)}</span>`;
  root.appendChild(node);
  setTimeout(() => node.classList.add('is-leaving'), options.duration || 3200);
  setTimeout(() => node.remove(), (options.duration || 3200) + 300);
}

export function announce(text) {
  const live = $('#sr-live');
  if (live) live.textContent = text;
}

/* ---------- 弹窗 ---------- */
const modalStack = [];
let modalKeyHandler = null;

function syncModalKeyHandler() {
  if (modalKeyHandler) {
    document.removeEventListener('keydown', modalKeyHandler);
    modalKeyHandler = null;
  }
  if (!modalStack.length) return;
  modalKeyHandler = (e) => {
    if (e.key === 'Escape') {
      const top = modalStack[modalStack.length - 1];
      if (top && top.dismissible) {
        e.preventDefault();
        top.close();
      }
    }
  };
  document.addEventListener('keydown', modalKeyHandler);
}

export function openModal({ title = '', subtitle = '', body = '', size = 'md', className = '', dismissible = true, onMount = null, footer = '' }) {
  const root = $('#modal-root');
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `
    <section class="modal modal-${size} ${className}" role="dialog" aria-modal="true" aria-label="${esc(title || '对话框')}">
      <header class="modal-head">
        <div>
          ${subtitle ? `<p class="modal-kicker">${esc(subtitle)}</p>` : ''}
          <h2 class="modal-title">${esc(title)}</h2>
        </div>
        ${dismissible ? `<button type="button" class="icon-btn modal-close" data-modal-close aria-label="关闭">${icon('close')}</button>` : ''}
      </header>
      <div class="modal-body">${body}</div>
      ${footer ? `<footer class="modal-foot">${footer}</footer>` : ''}
    </section>`;
  root.appendChild(backdrop);
  const entry = {
    backdrop,
    dismissible,
    close(result) {
      if (!backdrop.isConnected) return;
      const idx = modalStack.indexOf(entry);
      if (idx >= 0) modalStack.splice(idx, 1);
      backdrop.classList.add('is-leaving');
      setTimeout(() => backdrop.remove(), 180);
      syncModalKeyHandler();
      if (typeof entry.onClose === 'function') entry.onClose(result);
    },
    onClose: null,
  };
  modalStack.push(entry);
  syncModalKeyHandler();
  backdrop.addEventListener('mousedown', (e) => {
    if (e.target === backdrop && dismissible) entry.close();
  });
  backdrop.querySelectorAll('[data-modal-close]').forEach((btn) => {
    btn.addEventListener('click', () => entry.close());
  });
  const prevFocus = document.activeElement;
  setTimeout(() => {
    const target = backdrop.querySelector('[autofocus]') || backdrop.querySelector('input, textarea, select, button:not([data-modal-close])');
    if (target) target.focus({ preventScroll: true });
  }, 30);
  backdrop.addEventListener('remove', () => {});
  if (onMount) onMount(backdrop.querySelector('.modal'), entry);
  entry.close = ((origClose) => (result) => {
    if (!backdrop.isConnected) return;
    origClose(result);
    if (prevFocus && prevFocus.isConnected && typeof prevFocus.focus === 'function') {
      setTimeout(() => prevFocus.focus({ preventScroll: true }), 20);
    }
  })(entry.close);
  return entry;
}

export function closeAllModals() {
  while (modalStack.length) modalStack[modalStack.length - 1].close();
}

export function confirmDialog({ title = '请确认', body = '', confirmText = '确定', cancelText = '取消', danger = false }) {
  return new Promise((resolve) => {
    let settled = false;
    const modal = openModal({
      title,
      size: 'sm',
      body: `<div class="confirm-body">${body}</div>`,
      footer: `<button class="btn btn-ghost" data-confirm-cancel>${esc(cancelText)}</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm-ok autofocus>${esc(confirmText)}</button>`,
      onMount(el) {
        el.querySelector('[data-confirm-cancel]').addEventListener('click', () => modal.close());
        el.querySelector('[data-confirm-ok]').addEventListener('click', () => {
          settled = true;
          modal.close();
          resolve(true);
        });
      },
    });
    modal.onClose = () => { if (!settled) resolve(false); };
  });
}

/* 用于 HTML 属性的简易转义 */
export function v(value) {
  return esc(value);
}

export function findIndexById(list, id) {
  return list.findIndex((x) => x.id === id);
}
