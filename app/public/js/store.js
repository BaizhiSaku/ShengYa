// 声芽 · 学习档案、持久化与导出 API 适配
// 接口约定：
//   GET  /api/state          → 存档对象（首次 {}）
//   POST /api/state          → 完整 JSON 存档
//   POST /api/export         → { name, data: base64 } → { path }
//   POST /api/ask            → { question, context } → { answer } 或 { error }

import {
  deepClone, uid, todayKey, startOfDay, addDays, lsGet, lsSet, lsRemove,
  utf8ToBase64, bytesToBase64, downloadBlob, toast,
} from './util.js';
import { cloneEvents, normalizeEvents, eventsEnd, PPQ } from './music.js';

const LS_KEY = 'shenga_state_v2';
const LS_BACKUP_KEY = 'shenga_state_v2_backup';
const REVIEW_DELAYS = { first: 1 * 86400000, pass: { 0: 2 * 86400000, 1: 4 * 86400000, 2: 7 * 86400000, 3: 30 * 86400000 }, fail: 10 * 60 * 1000 };

function nowTs() { return Date.now(); }

export function defaultState() {
  const now = nowTs();
  return {
    version: 2,
    profile: {
      onboarded: false,
      direction: 'pop',
      volume: 32,
      createdAt: now,
      lastOpenedAt: now,
      visits: 0,
    },
    progress: {
      completed: {},
      sessions: {},
      reviews: [],
      errors: [],
      lastLesson: 1,
      streak: { count: 0, best: 0, lastDay: null },
      daily: { date: todayKey(), didReview: false, didLesson: false, didCreate: false, plan: null },
      cases: {},
    },
    works: [],
    drafts: { create: null },
    settings: {
      aiEnabled: false,
      aiConsent: false,
      freeHints: true,
      showNumbers: true,
    },
    meta: { createdAt: now, updatedAt: now },
  };
}

function isObj(x) { return x && typeof x === 'object' && !Array.isArray(x); }

function sanitizeWork(w) {
  if (!isObj(w) || !w.id) return null;
  const out = { ...w };
  out.events = normalizeEvents(Array.isArray(w.events) ? w.events : []);
  out.history = Array.isArray(w.history) ? w.history.filter(isObj).map((h) => ({ id: h.id || uid('v'), at: h.at || nowTs(), label: h.label || '历史版本', snapshot: isObj(h.snapshot) ? h.snapshot : {} })) : [];
  out.title = typeof w.title === 'string' && w.title.trim() ? w.title : '未命名作品';
  out.kind = w.kind || 'melody';
  out.createdAt = Number(w.createdAt) || nowTs();
  out.updatedAt = Number(w.updatedAt) || out.createdAt;
  out.bpm = Number(w.bpm) || 90;
  out.timeSig = Array.isArray(w.timeSig) && w.timeSig.length === 2 ? w.timeSig : [4, 4];
  out.key = w.key || 'C';
  out.lessonId = w.lessonId == null ? null : w.lessonId;
  return out;
}

function sanitizeReview(r) {
  if (!isObj(r) || !r.id) return null;
  return {
    id: r.id,
    lessonId: Number(r.lessonId) || 1,
    skill: r.skill || '本课技能',
    title: r.title || '课程复习',
    stage: Math.max(0, Math.min(3, Number(r.stage) || 0)),
    dueAt: Number(r.dueAt) || nowTs(),
    createdAt: Number(r.createdAt) || nowTs(),
    lastAt: r.lastAt || null,
    lapses: Number(r.lapses) || 0,
    passes: Number(r.passes) || 0,
  };
}

function sanitizeError(e) {
  if (!isObj(e)) return null;
  return {
    id: e.id || uid('err'),
    type: e.type || '音高',
    detail: e.detail || '',
    lessonId: e.lessonId == null ? null : Number(e.lessonId),
    skill: e.skill || '',
    at: Number(e.at) || nowTs(),
    resolved: !!e.resolved,
    independent: !!e.independent,
  };
}

export function normalizeState(raw) {
  const base = defaultState();
  if (!isObj(raw) || Object.keys(raw).length === 0) return base;
  const s = base;
  if (isObj(raw.profile)) {
    const p = raw.profile;
    s.profile.onboarded = !!p.onboarded;
    s.profile.direction = ['pop', 'piano', 'band'].includes(p.direction) ? p.direction : 'pop';
    s.profile.volume = Math.max(0, Math.min(100, Number.isFinite(Number(p.volume)) ? Number(p.volume) : 32));
    s.profile.createdAt = Number(p.createdAt) || base.profile.createdAt;
    s.profile.lastOpenedAt = Number(p.lastOpenedAt) || base.profile.lastOpenedAt;
    s.profile.visits = Number(p.visits) || 0;
    if (typeof p.name === 'string') s.profile.name = p.name;
  }
  if (isObj(raw.progress)) {
    const pr = raw.progress;
    if (isObj(pr.completed)) {
      for (const [k, v] of Object.entries(pr.completed)) {
        if (!isObj(v)) continue;
        s.progress.completed[k] = {
          completions: Number(v.completions) || 1,
          independentCount: Number(v.independentCount) || 0,
          guided: v.guided !== false,
          mastery: !!v.mastery || (Number(v.independentCount) || 0) >= 2,
          skipped: !!v.skipped,
          selfReported: !!v.selfReported,
          firstAt: Number(v.firstAt) || nowTs(),
          lastAt: Number(v.lastAt) || nowTs(),
          workId: v.workId || null,
        };
      }
    }
    if (isObj(pr.sessions)) {
      for (const [k, v] of Object.entries(pr.sessions)) {
        if (!isObj(v)) continue;
        s.progress.sessions[k] = {
          step: Math.max(0, Number(v.step) || 0),
          data: isObj(v.data) ? deepClone(v.data) : {},
          solved: isObj(v.solved) ? deepClone(v.solved) : {},
          startedAt: Number(v.startedAt) || nowTs(),
        };
      }
    }
    if (Array.isArray(pr.reviews)) s.progress.reviews = pr.reviews.map(sanitizeReview).filter(Boolean);
    if (Array.isArray(pr.errors)) s.progress.errors = pr.errors.map(sanitizeError).filter(Boolean).slice(0, 120);
    s.progress.lastLesson = Math.min(48, Math.max(1, Number(pr.lastLesson) || 1));
    if (isObj(pr.streak)) {
      s.progress.streak.count = Number(pr.streak.count) || 0;
      s.progress.streak.best = Number(pr.streak.best) || 0;
      s.progress.streak.lastDay = pr.streak.lastDay || null;
    }
    if (isObj(pr.daily)) {
      s.progress.daily = {
        date: pr.daily.date || todayKey(),
        didReview: !!pr.daily.didReview,
        didLesson: !!pr.daily.didLesson,
        didCreate: !!pr.daily.didCreate,
        plan: [3, 15, 30].includes(Number(pr.daily.plan)) ? Number(pr.daily.plan) : null,
      };
    }
    if (isObj(pr.cases)) s.progress.cases = deepClone(pr.cases);
  }
  if (Array.isArray(raw.works)) s.works = raw.works.map(sanitizeWork).filter(Boolean);
  if (isObj(raw.drafts) && isObj(raw.drafts.create)) s.drafts.create = deepClone(raw.drafts.create);
  if (isObj(raw.settings)) {
    s.settings.aiEnabled = !!raw.settings.aiEnabled;
    s.settings.aiConsent = !!raw.settings.aiConsent;
    s.settings.freeHints = raw.settings.freeHints !== false;
    s.settings.showNumbers = raw.settings.showNumbers !== false;
  }
  if (isObj(raw.meta)) {
    s.meta.createdAt = Number(raw.meta.createdAt) || base.meta.createdAt;
    s.meta.updatedAt = Number(raw.meta.updatedAt) || base.meta.updatedAt;
  }
  // 保障每日数据属于今天
  ensureDaily(s);
  return s;
}

export function ensureDaily(state = store.state) {
  if (!state) return;
  const d = state.progress.daily;
  const today = todayKey();
  if (!d || d.date !== today) {
    state.progress.daily = {
      date: today,
      didReview: false,
      didLesson: false,
      didCreate: false,
      plan: d && [3, 15, 30].includes(Number(d.plan)) ? Number(d.plan) : null,
    };
  }
}

export const store = {
  state: null,
  online: false,
  loaded: false,
  hadStoredState: false,
  lastSavedAt: 0,
  lastError: null,
  saving: false,
  isFirstRun: true,
};

let saveTimer = null;
let saveChain = Promise.resolve();

function mirrorLocal() {
  try {
    const prev = lsGet(LS_KEY, null);
    if (prev) lsSet(LS_BACKUP_KEY, prev);
    lsSet(LS_KEY, store.state);
  } catch (_) { /* 本地存储不可用时忽略，仍以服务端存档为准 */ }
}

function queueStatePost(retries = 1) {
  const body = JSON.stringify(store.state);
  store.saving = true;
  saveChain = saveChain.then(async () => {
    let ok = false;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        const res = await fetch('/api/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok) { ok = true; store.online = true; store.lastSavedAt = Date.now(); store.lastError = null; break; }
        store.lastError = `HTTP ${res.status}`;
      } catch (err) {
        store.lastError = err && err.name === 'AbortError' ? '保存超时' : (err && err.message) || '网络不可用';
      }
    }
    if (!ok) store.online = false;
    return ok;
  }).catch(() => false);
  saveChain.finally(() => { store.saving = false; });
  return saveChain;
}

/** 保存当前完整存档；默认稍作合并，减少频繁写盘 */
export function save({ immediate = false } = {}) {
  if (!store.state) return Promise.resolve(false);
  store.state.meta.updatedAt = nowTs();
  mirrorLocal();
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  if (immediate) return queueStatePost(1);
  return new Promise((resolve) => {
    saveTimer = setTimeout(() => {
      saveTimer = null;
      queueStatePost(1).then(resolve).catch(() => resolve(false));
    }, 260);
  });
}

export function saveNow() {
  return save({ immediate: true });
}

/** 页面关闭前尽量把待写入的存档送出 */
export function flushOnUnload() {
  if (!store.state) return;
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  mirrorLocal();
  try {
    const body = JSON.stringify(store.state);
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      const ok = navigator.sendBeacon('/api/state', blob);
      if (ok) return;
    }
    fetch('/api/state', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
  } catch (_) { /* 忽略 */ }
}

export async function initStore() {
  let raw = null;
  let online = false;
  let loadedFromServer = false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch('/api/state', { headers: { Accept: 'application/json' }, cache: 'no-store', signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      raw = await res.json();
      online = true;
      loadedFromServer = true;
    }
  } catch (_) {
    online = false;
  }
  if (!loadedFromServer) {
    raw = lsGet(LS_KEY, null);
  }
  store.online = online;
  store.hadStoredState = isObj(raw) && Object.keys(raw).length > 0;
  store.state = normalizeState(raw);
  store.loaded = true;
  store.isFirstRun = !store.state.profile.onboarded;
  const s = store.state;
  ensureDaily(s);
  if (store.isFirstRun && !store.hadStoredState) {
    s.profile.visits = 1;
  } else if (s.profile.visits === 0) {
    s.profile.visits = 1;
  } else {
    s.profile.visits += 1;
  }
  s.profile.lastOpenedAt = nowTs();
  if (!loadedFromServer) mirrorLocal();
  return store;
}

/* ---------- 个人设置与档案 ---------- */
export function setDirection(direction) {
  if (!['pop', 'piano', 'band'].includes(direction)) return;
  store.state.profile.direction = direction;
  save();
}

export function setVolumePercent(percent) {
  store.state.profile.volume = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  save();
}

export function setSetting(key, value) {
  if (!(key in store.state.settings)) return;
  store.state.settings[key] = value;
  save();
}

export function markOnboarded() {
  store.state.profile.onboarded = true;
  store.isFirstRun = false;
  save({ immediate: true });
}

export function chooseDailyPlan(minutes) {
  ensureDaily();
  store.state.progress.daily.plan = [3, 15, 30].includes(Number(minutes)) ? Number(minutes) : null;
  save();
}

export function touchStreak() {
  const s = store.state;
  ensureDaily(s);
  const today = todayKey();
  const st = s.progress.streak;
  if (st.lastDay === today) return;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yesterday = todayKey(y);
  if (st.lastDay === yesterday) st.count = (st.count || 0) + 1;
  else st.count = 1;
  st.lastDay = today;
  st.best = Math.max(st.best || 0, st.count);
}

export function displayStreak() {
  const st = store.state.progress.streak;
  if (!st.lastDay) return 0;
  const today = todayKey();
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (st.lastDay === today || st.lastDay === todayKey(y)) return st.count || 0;
  return 0;
}

/* ---------- 课程会话与进度 ---------- */
export function getSession(lessonId) {
  const key = String(lessonId);
  const sessions = store.state.progress.sessions;
  if (!sessions[key]) {
    sessions[key] = { step: 0, data: {}, solved: {}, startedAt: nowTs() };
  }
  const sess = sessions[key];
  if (!isObj(sess.data)) sess.data = {};
  if (!isObj(sess.solved)) sess.solved = {};
  return sess;
}

export function setSessionStep(lessonId, step) {
  const sess = getSession(lessonId);
  sess.step = Math.max(0, Number(step) || 0);
  store.state.progress.lastLesson = lessonId;
  save();
}

export function getCompleted(lessonId) {
  return store.state.progress.completed[String(lessonId)] || null;
}

export function isLessonDone(lessonId) {
  return !!getCompleted(lessonId);
}

export function markStepSolved(lessonId, stepIndex, record = {}) {
  const sess = getSession(lessonId);
  sess.solved[String(stepIndex)] = {
    at: nowTs(),
    independent: record.independent !== false,
    usedHint: !!record.usedHint,
    usedAnswer: !!record.usedAnswer,
    guided: !!record.guided,
    ...record,
  };
  save();
  return sess.solved[String(stepIndex)];
}

export function addReviewItem(lessonId, title, skill) {
  const reviews = store.state.progress.reviews;
  const id = `review-${lessonId}`;
  let item = reviews.find((r) => r.id === id);
  if (!item) {
    item = {
      id, lessonId, skill: skill || '本课核心技能', title: title || `第 ${lessonId} 课`,
      stage: 0, dueAt: nowTs() + REVIEW_DELAYS.first, createdAt: nowTs(), lastAt: null, lapses: 0, passes: 0,
    };
    reviews.push(item);
  }
  return item;
}

export function completeLesson(lessonId, record = {}) {
  const s = store.state;
  ensureDaily(s);
  const key = String(lessonId);
  const old = s.progress.completed[key];
  const first = !old;
  const independent = !!record.independent && !record.usedAnswer && !record.usedHint && !record.skipped;
  const guided = !!record.guided || !independent || !!record.skipped;
  const completion = {
    completions: (old && old.completions ? old.completions : 0) + 1,
    independentCount: old ? old.independentCount || 0 : 0,
    guided: old ? (old.guided && guided) : guided,
    mastery: old ? !!old.mastery : false,
    skipped: !!(record.skipped || (old && old.skipped)),
    selfReported: !!(record.selfReported || (old && old.selfReported)),
    firstAt: old && old.firstAt ? old.firstAt : nowTs(),
    lastAt: nowTs(),
    workId: record.workId || (old && old.workId) || null,
  };
  // 同一课第一次以独立方式完成，计一次独立完成；后续复习再计下一次。
  if (independent && (!old || (old.independentCount || 0) === 0)) {
    completion.independentCount += 1;
  }
  completion.mastery = completion.independentCount >= 2;
  s.progress.completed[key] = completion;
  s.progress.daily.didLesson = true;
  touchStreak();
  const review = addReviewItem(lessonId, `第 ${lessonId} 课`, record.skill || '本课核心技能');
  if (independent && first) {
    // 保留既有复习计划
  }
  save();
  return { completion, review };
}

export function passReview(reviewId) {
  const s = store.state;
  const item = s.progress.reviews.find((r) => r.id === reviewId);
  if (!item) return null;
  const stage = Math.max(0, Math.min(3, item.stage || 0));
  item.lastAt = nowTs();
  item.passes = (item.passes || 0) + 1;
  if (stage >= 3) {
    item.dueAt = nowTs() + REVIEW_DELAYS.pass[3];
  } else {
    item.dueAt = nowTs() + REVIEW_DELAYS.pass[stage];
    item.stage = stage + 1;
  }
  const comp = s.progress.completed[String(item.lessonId)];
  if (comp) {
    comp.independentCount = Math.min(2, (comp.independentCount || 0) + 1);
    if (comp.independentCount >= 2) comp.mastery = true;
  }
  s.progress.daily.didReview = true;
  touchStreak();
  save();
  return item;
}

export function failReview(reviewId, error = {}) {
  const item = store.state.progress.reviews.find((r) => r.id === reviewId);
  if (!item) return null;
  item.lastAt = nowTs();
  item.lapses = (item.lapses || 0) + 1;
  item.stage = Math.max(0, (item.stage || 0) - 1);
  item.dueAt = nowTs() + REVIEW_DELAYS.fail;
  recordError({ ...error, lessonId: item.lessonId, skill: item.skill, detail: error.detail || `${item.title} 复习答错` });
  save();
  return item;
}

export function getDueReviews(at = nowTs()) {
  return store.state.progress.reviews.filter((r) => r.dueAt <= at).sort((a, b) => a.dueAt - b.dueAt);
}

export function getUpcomingReviews(at = nowTs()) {
  return store.state.progress.reviews.filter((r) => r.dueAt > at).sort((a, b) => a.dueAt - b.dueAt);
}

export function markReviewDoneWithoutItems() {
  ensureDaily();
  store.state.progress.daily.didReview = true;
  touchStreak();
  save();
}

export function recordError({ type = '音高', detail = '', lessonId = null, skill = '', independent = false }) {
  const s = store.state;
  const err = { id: uid('err'), type, detail, lessonId, skill, at: nowTs(), resolved: false, independent: !!independent };
  s.progress.errors.unshift(err);
  if (s.progress.errors.length > 100) s.progress.errors.length = 100;
  save();
  return err;
}

export function toggleErrorResolved(id, force) {
  const err = store.state.progress.errors.find((e) => e.id === id);
  if (!err) return null;
  err.resolved = force == null ? !err.resolved : !!force;
  save();
  return err;
}

/* ---------- 作品夹 ---------- */
export function workSnapshot(work) {
  const snap = {
    title: work.title,
    bpm: work.bpm,
    timeSig: work.timeSig,
    key: work.key,
    events: cloneEvents(work.events || []),
  };
  for (const k of ['chords', 'drumPattern', 'lyrics', 'arrangement', 'structure', 'mix', 'note', 'sourceType', 'melody', 'backing', 'vocal', 'caseId']) {
    if (work[k] !== undefined) snap[k] = deepClone(work[k]);
  }
  return snap;
}

export function createWork(data = {}) {
  const s = store.state;
  const now = nowTs();
  const work = {
    id: data.id || uid('work'),
    title: (data.title || '未命名作品').trim() || '未命名作品',
    kind: data.kind || 'melody',
    lessonId: data.lessonId == null ? null : Number(data.lessonId),
    createdAt: now,
    updatedAt: now,
    bpm: Number(data.bpm) || 90,
    timeSig: Array.isArray(data.timeSig) ? data.timeSig : [4, 4],
    key: data.key || 'C',
    events: normalizeEvents(data.events || []),
    history: Array.isArray(data.history) ? data.history : [],
    sourceType: data.sourceType || (data.lessonId ? 'lesson' : 'user'),
    originalId: data.originalId || null,
  };
  for (const k of ['chords', 'drumPattern', 'lyrics', 'arrangement', 'structure', 'mix', 'note', 'melody', 'backing', 'vocal', 'caseId', 'exportPath', 'excerpt', 'ruleSet', 'bars']) {
    if (data[k] !== undefined) work[k] = deepClone(data[k]);
  }
  if (!Array.isArray(data.history)) {
    work.history = [{ id: uid('ver'), at: now, label: '原稿', snapshot: workSnapshot(work) }];
  }
  s.works.unshift(work);
  ensureDaily(s);
  s.progress.daily.didCreate = true;
  touchStreak();
  save();
  return work;
}

export function updateWork(workId, patch = {}, label = '修改保存', { pushHistory = true } = {}) {
  const work = store.state.works.find((w) => w.id === workId);
  if (!work) return null;
  if (pushHistory) {
    work.history = work.history || [];
    work.history.unshift({ id: uid('ver'), at: nowTs(), label: label || '修改保存', snapshot: workSnapshot(work) });
    if (work.history.length > 30) work.history.length = 30;
  }
  const allowed = ['title', 'kind', 'lessonId', 'bpm', 'timeSig', 'key', 'events', 'chords', 'drumPattern', 'lyrics', 'arrangement', 'structure', 'mix', 'note', 'melody', 'backing', 'vocal', 'exportPath', 'excerpt', 'ruleSet', 'bars', 'originalId'];
  for (const k of allowed) {
    if (patch[k] !== undefined) work[k] = k === 'events' ? normalizeEvents(patch[k]) : deepClone(patch[k]);
  }
  if (patch.title !== undefined) work.title = (String(patch.title).trim() || work.title);
  work.updatedAt = nowTs();
  ensureDaily();
  store.state.progress.daily.didCreate = true;
  touchStreak();
  save();
  return work;
}

export function restoreWorkVersion(workId, versionId) {
  const work = store.state.works.find((w) => w.id === workId);
  if (!work) return null;
  const ver = (work.history || []).find((h) => h.id === versionId);
  if (!ver) return null;
  const currentSnap = workSnapshot(work);
  work.history.unshift({ id: uid('ver'), at: nowTs(), label: '恢复前自动留存', snapshot: currentSnap });
  applySnapshotToWork(work, ver.snapshot);
  work.updatedAt = nowTs();
  if (work.history.length > 30) work.history.length = 30;
  save();
  return work;
}

export function applySnapshotToWork(work, snap) {
  if (!snap) return;
  for (const k of ['title', 'bpm', 'timeSig', 'key', 'chords', 'drumPattern', 'lyrics', 'arrangement', 'structure', 'mix', 'note', 'melody', 'backing', 'vocal', 'caseId', 'bars', 'ruleSet']) {
    if (snap[k] !== undefined) work[k] = deepClone(snap[k]);
  }
  work.events = normalizeEvents(snap.events || []);
}

export function duplicateWork(workId, titleOverride = null) {
  const src = store.state.works.find((w) => w.id === workId);
  if (!src) return null;
  const now = nowTs();
  const copy = deepClone(src);
  copy.id = uid('work');
  copy.title = titleOverride || `${src.title} 副本`;
  copy.originalId = src.originalId || src.id;
  copy.createdAt = now;
  copy.updatedAt = now;
  copy.history = [];
  copy.exportPath = undefined;
  copy.history = [{ id: uid('ver'), at: now, label: '副本原稿', snapshot: workSnapshot(copy) }];
  store.state.works.unshift(copy);
  ensureDaily();
  store.state.progress.daily.didCreate = true;
  touchStreak();
  save();
  return copy;
}

export function deleteWork(workId) {
  const idx = store.state.works.findIndex((w) => w.id === workId);
  if (idx < 0) return false;
  store.state.works.splice(idx, 1);
  save();
  return true;
}

export function getWork(workId) {
  return store.state.works.find((w) => w.id === workId) || null;
}

export function findWorkByLesson(lessonId) {
  return store.state.works.find((w) => Number(w.lessonId) === Number(lessonId)) || null;
}

export function findLatestWork(predicate = () => true) {
  return store.state.works.find(predicate) || null;
}

/* ---------- 草稿 ---------- */
export function saveCreateDraft(draft) {
  store.state.drafts.create = deepClone(draft);
  save();
}

export function clearCreateDraft() {
  store.state.drafts.create = null;
  save();
}

/* ---------- 档案备份导入 ---------- */
export async function replaceState(rawState, { markOnboarded = false } = {}) {
  const normalized = normalizeState(rawState);
  if (markOnboarded) normalized.profile.onboarded = true;
  normalized.meta.updatedAt = nowTs();
  store.state = normalized;
  store.isFirstRun = !normalized.profile.onboarded;
  mirrorLocal();
  const ok = await queueStatePost(2);
  return { ok, state: normalized };
}

export async function importBackupObject(obj) {
  if (!isObj(obj)) throw new Error('备份文件内容不是有效的 JSON 对象。');
  if (obj.profile) {
    return replaceState(obj);
  }
  if (isObj(obj.state)) return replaceState(obj.state);
  throw new Error('备份文件里没有可识别的声芽存档。');
}

export function resetLearningProgress() {
  const s = store.state;
  const keepProfile = { ...s.profile, onboarded: true };
  const works = s.works;
  const settings = s.settings;
  const fresh = defaultState();
  fresh.profile = { ...fresh.profile, ...keepProfile, visits: s.profile.visits, lastOpenedAt: nowTs() };
  fresh.settings = { ...fresh.settings, ...settings, aiEnabled: false, aiConsent: false };
  fresh.works = works;
  fresh.meta.createdAt = s.meta.createdAt;
  store.state = fresh;
  store.isFirstRun = false;
  mirrorLocal();
  return queueStatePost(1);
}

export function clearAllData() {
  lsRemove(LS_KEY);
  lsRemove(LS_BACKUP_KEY);
  store.state = defaultState();
  store.isFirstRun = true;
  store.online = false;
  mirrorLocal();
  return queueStatePost(1);
}

/* ---------- 导出与 AI 请求 ---------- */
function normalizeDataBytes(data) {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (typeof data === 'string') return new TextEncoder().encode(data);
  if (data && data.bytes instanceof Uint8Array) return data.bytes;
  return new TextEncoder().encode(String(data));
}

/**
 * 通过本机服务把文件写入作品目录；失败时退化为浏览器下载，不丢作品。
 * @returns {Promise<{ok:boolean,path?:string,fallback?:boolean,error?:string}>}
 */
export async function exportFile(name, data, { mime = 'application/octet-stream', silent = false } = {}) {
  const safeName = String(name || '声芽导出').replace(/[\\/:*?"<>|]/g, '-');
  const bytes = normalizeDataBytes(data);
  const b64 = bytesToBase64(bytes);
  try {
    const res = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: safeName, data: b64 }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json && json.path) {
      if (!silent) toast(`已保存到 ${json.path}`, { type: 'success' });
      return { ok: true, path: json.path };
    }
    const msg = (json && (json.error || json.message)) || `导出服务返回 HTTP ${res.status}`;
    downloadBlob(safeName, bytes, mime);
    if (!silent) toast(`本机导出服务不可用，已改为浏览器下载（${msg}）`, { type: 'info', duration: 4200 });
    return { ok: false, fallback: true, error: msg, path: safeName };
  } catch (err) {
    downloadBlob(safeName, bytes, mime);
    if (!silent) toast('未连接到本机服务，已改为浏览器下载。', { type: 'info', duration: 4200 });
    return { ok: false, fallback: true, error: (err && err.message) || '网络不可用', path: safeName };
  }
}

export async function exportTextBackup() {
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}-${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  const name = `声芽备份-${stamp}.json`;
  const text = JSON.stringify(store.state, null, 2);
  return exportFile(name, text, { mime: 'application/json' });
}

/**
 * 向本机 AI 适配服务提问。只在用户主动开启并确认后调用；失败时抛出带中文说明的错误，由调用方降级为本地反馈。
 */
export async function askAI(question, context, { signal } = {}) {
  let res;
  try {
    res = await fetch('/api/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, context }),
      signal,
    });
  } catch (err) {
    if (err && err.name === 'AbortError') {
      const e = new Error('已取消请求。');
      e.code = 'aborted';
      throw e;
    }
    const e = new Error('暂时联系不上 AI 服务，先用本地老师继续。');
    e.code = 'network';
    throw e;
  }
  let json = null;
  try { json = await res.json(); } catch (_) { json = null; }
  if (!res.ok) {
    const msg = (json && (json.error || json.message)) || `AI 服务返回 HTTP ${res.status}`;
    const e = new Error(String(msg));
    e.code = 'server';
    throw e;
  }
  if (!json) {
    const e = new Error('AI 服务返回了无法识别的内容。');
    e.code = 'invalid';
    throw e;
  }
  if (json.error) {
    const e = new Error(String(json.error));
    e.code = 'server';
    throw e;
  }
  if (typeof json.answer !== 'string' || !json.answer.trim()) {
    const e = new Error('AI 服务没有返回回答（可能尚未配置模型）。');
    e.code = 'unconfigured';
    throw e;
  }
  return json.answer.trim();
}

export function aiConfiguredHint() {
  return store.state && store.state.settings.aiEnabled && store.state.settings.aiConsent;
}

/* 兼容调用方通过 store 实例访问常用操作（早期页面/引擎按此接口编写） */
store.save = save;
store.saveNow = saveNow;
store.createWork = createWork;
store.completeLesson = completeLesson;
store.exportFile = exportFile;

export { REVIEW_DELAYS, startOfDay, addDays, todayKey };
