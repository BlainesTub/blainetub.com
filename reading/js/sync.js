// Cloud save: a copy of his progress in the owner's own Google Sheet (scripts/cloud/Code.gs).
// localStorage stays the working copy, so the app works offline. Every change is sent a few
// seconds later; on start the cloud copy is merged back in, so a wiped or new iPad gets it all back.
//
// Off until his PIN was typed once on this device (or the app was opened with the private link):
// the PIN turns the scrambled link in cloud-pin.js back into …/reading/#save=<script id>.<key>
// The link stays in the address, so a Home Screen icon made from it can always find the cloud copy,
// even after Safari has cleared everything. The key is never readable in the code or in "Save a copy".
//
// Answers are only ever added (the cloud never deletes one). Everything else is a named value;
// `base` remembers what the cloud had last time, so we can tell which side changed.
import { LOCKED } from './cloud-pin.js';

const PREFIX = 'reading-therapy:';
const SETTINGS = 'reading-therapy:settings:v1';
const CONF = 'reading-cloud:v1';                  // other prefix on purpose: not exported, not erased by Start fresh
const CLEARED = '~cleared';                       // when Start fresh was pressed: older answers stay in the cloud only
const PROFILES = ['patient', 'tester'];
const SEND_AFTER = 4000, RETRY_AFTER = 60000, REFRESH_AFTER = 10 * 60000, BATCH = 400;

const protoSet = Storage.prototype.setItem, protoRemove = Storage.prototype.removeItem;
const rawSet = (k, v) => protoSet.call(localStorage, k, v);
const rawRemove = k => protoRemove.call(localStorage, k);
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };

let conf = null;        // { id, key, base: { 'patient/name': hash }, cleared: { patient: iso }, lastSaved }
let remote = null;      // what the cloud holds, as far as we know: { patient: { recs: Set, state: Map(name -> json), at: { name: when } } }
let hadSettings = true, onRestored = () => {};
let timer = null, running = null, loadedAt = 0;
let status = 'off';     // off · saving · saved · waiting (no connection, will retry) · refused (wrong link)

const saveConf = () => { try { rawSet(CONF, JSON.stringify(conf)); } catch { /* storage blocked */ } };
function setStatus(s) { status = s; window.dispatchEvent(new Event('cloudstatus')); }
export const cloudStatus = () => ({ status, lastSaved: conf?.lastSaved || '' });

const keyFor = (p, name) => PREFIX + (p === 'tester' ? 'tester:' : '') + name;
const recKey = r => `${r.at}|${r.itemId || ''}|${r.event || ''}`;
const hash = s => { if (s == null) return ''; let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return `${s.length}.${h}`; };

function localNames(p) {
  const pre = keyFor(p, ''), out = [CLEARED];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k.startsWith(pre) || k === SETTINGS || (p === 'patient' && k.startsWith(keyFor('tester', '')))) continue;
    const name = k.slice(pre.length);
    if (name !== 'stats:v1') out.push(name);
  }
  return out;
}
const getLocal = (p, name) => (name === CLEARED
  ? (conf.cleared[p] ? JSON.stringify(conf.cleared[p]) : null) : localStorage.getItem(keyFor(p, name)));
function setLocal(p, name, json) {
  if (name === CLEARED) { if (json) conf.cleared[p] = JSON.parse(json); else delete conf.cleared[p]; }
  else if (json === null) rawRemove(keyFor(p, name));
  else rawSet(keyFor(p, name), json);
}

// Both sides changed since they last met: never lose progress made on either device.
function mergeState(name, localJson, remoteJson) {
  const local = JSON.parse(localJson), far = JSON.parse(remoteJson);
  if (name === CLEARED) return JSON.stringify(local > far ? local : far);
  if (Array.isArray(local) && Array.isArray(far)) return JSON.stringify([...new Set([...far, ...local])]);
  if (name === 'story-done:v1') {
    const out = { ...far };
    for (const [id, d] of Object.entries(local)) if (!out[id] || (d.count || 0) > (out[id].count || 0)) out[id] = d;
    return JSON.stringify(out);
  }
  if (name === 'story-progress:v1') {
    const out = { ...far };
    for (const [id, i] of Object.entries(local)) out[id] = Math.max(i, out[id] || 0);
    return JSON.stringify(out);
  }
  return localJson;                               // anything else: this device's copy
}

// ---------- settings: kept in the cloud for a wiped device, but each device keeps its own ----------
function localSettings() {
  const s = read(SETTINGS);
  if (!s || s.reader === 'tester') return null;   // a tester's settings are not his
  delete s.reader;
  return JSON.stringify(s);
}
function takeSettings(json) {
  if (!json) return false;
  const far = JSON.parse(json), here = read(SETTINGS) || {};
  const reader = here.reader ? { reader: here.reader } : {};
  const next = hadSettings ? { ...here, about: { ...far.about, ...here.about } } : { ...here, ...far, ...reader };
  if (hadSettings && !far.about) return false;
  if (!hadSettings) { hadSettings = true; rawSet(SETTINGS, JSON.stringify(next)); conf.base.settings = hash(localSettings()); return true; }
  if (JSON.stringify(next.about) === JSON.stringify(here.about)) return false;
  rawSet(SETTINGS, JSON.stringify(next));
  return true;
}

// ---------- talking to the sheet ----------
async function call(body, keepalive = false) {
  const text = JSON.stringify({ key: conf.key, ...body });
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 45000);
  try {
    // A plain-text POST: Apps Script can't answer the permission check browsers send before a JSON one.
    const res = await fetch(`https://script.google.com/macros/s/${conf.id}/exec`,
      { method: 'POST', body: text, credentials: 'omit', signal: stop.signal, keepalive: keepalive && text.length < 60000 });
    const out = await res.json();
    if (!out.ok) throw Object.assign(new Error(out.error), { refused: out.error === 'key' });
    return out;
  } finally { clearTimeout(t); }
}

// Merge what the cloud has into this device. True if anything here changed.
function takeIn(profiles) {
  let changed = false;
  remote = {};
  for (const p of PROFILES) {
    const far = profiles[p] || { records: [], state: {} };
    const state = new Map(Object.entries(far.state).map(([n, s]) => [n, s.json]));
    const at = Object.fromEntries(Object.entries(far.state).map(([n, s]) => [n, s.at]));
    remote[p] = { recs: new Set(far.records.map(recKey)), state, at };
    const names = new Set([CLEARED, ...localNames(p), ...state.keys()]);   // CLEARED first: the rest depends on it
    names.delete('settings');
    for (const name of names) {
      const id = `${p}/${name}`, L = getLocal(p, name), R = state.get(name) ?? null, B = conf.base[id];
      let next = L;
      if (L === R || (B !== undefined && hash(R) === B)) next = L;          // same, or only this device changed
      else if (B !== undefined && hash(L) === B) next = R;                  // only the cloud changed
      else if (L === null) next = conf.cleared[p] && far.state[name].at <= conf.cleared[p] ? null : R;
      else if (R !== null) next = mergeState(name, L, R);
      if (next !== L) { setLocal(p, name, next); changed = true; }
      conf.base[id] = hash(R);
    }
    const key = keyFor(p, 'stats:v1'), cut = conf.cleared[p] || '';
    const local = read(key) || [], seen = new Set(), all = [];
    for (const r of [...local, ...far.records]) {
      const k = recKey(r);
      if (!seen.has(k) && String(r.at) > cut) { seen.add(k); all.push(r); }
    }
    if (all.length !== local.length || local.some(r => !seen.has(recKey(r)))) {
      all.sort((a, b) => String(a.at).localeCompare(String(b.at)));
      if (all.length) rawSet(key, JSON.stringify(all)); else rawRemove(key);
      changed = true;
    }
  }
  if (takeSettings(remote.patient.state.get('settings'))) changed = true;
  saveConf();
  return changed;
}

// What this device has that the cloud doesn't. Null when they match.
function unsaved() {
  const profiles = {};
  let any = false;
  for (const p of PROFILES) {
    const records = (read(keyFor(p, 'stats:v1')) || []).filter(r => !remote[p].recs.has(recKey(r))).slice(0, BATCH);
    const state = {};
    for (const name of new Set([...localNames(p), ...remote[p].state.keys()])) {
      if (name === 'settings') continue;
      const L = getLocal(p, name);
      if (L !== (remote[p].state.get(name) ?? null)) state[name] = L;
    }
    if (p === 'patient') {
      const s = localSettings(), far = remote[p].state.get('settings');
      if (s && s !== far && (!far || conf.base.settings !== hash(s))) state.settings = s;
    }
    if (records.length || Object.keys(state).length) { profiles[p] = { records, state, was: remote[p].at }; any = true; }
  }
  return any ? profiles : null;
}

async function cycle({ load, leaving }) {
  setStatus('saving');
  const catchUp = async () => {
    const changed = takeIn((await call({ op: 'load' })).profiles);
    loadedAt = Date.now();
    if (changed) onRestored();
  };
  if (load || !remote) await catchUp();
  for (let batch; (batch = unsaved());) {          // again until nothing is left (he may answer meanwhile)
    const { at, conflicts } = await call({ op: 'save', profiles: batch }, leaving);
    for (const [p, { records, state }] of Object.entries(batch)) {
      records.forEach(r => remote[p].recs.add(recKey(r)));
      for (const [name, json] of Object.entries(state)) {
        if (conflicts.includes(`${p}/${name}`)) continue;
        remote[p].state.set(name, json);
        remote[p].at[name] = at;
        conf.base[name === 'settings' ? 'settings' : `${p}/${name}`] = hash(json);
      }
    }
    saveConf();
    if (conflicts.length) await catchUp();         // another device got there first: merge, then send again
  }
  conf.lastSaved = new Date().toISOString();
  saveConf();
  setStatus('saved');
}

// One at a time. Never throws: a failed save is tried again, nothing is lost from the device.
function sync(opts = {}) {
  if (!conf) return Promise.resolve(false);
  clearTimeout(timer); timer = null;
  const go = () => cycle(opts).then(() => true, e => {
    setStatus(e.refused ? 'refused' : 'waiting');
    if (!e.refused) later(RETRY_AFTER);
    return false;
  });
  const mine = running = (running || Promise.resolve()).then(go);
  return mine;
}
function later(ms) { if (conf && !timer) timer = setTimeout(() => sync(), ms); }

// The Save now button: true when everything on this device is in the cloud.
export const saveNow = () => sync({ load: true });

// Start fresh: his old answers leave every device. The Sheet keeps them, as a safety net.
export function markCleared(p) {
  if (!conf) return;
  conf.cleared[p] = new Date().toISOString(); saveConf(); later(SEND_AFTER);
}
// A saved copy was put back: it may hold answers from before a Start fresh.
export function markRestored() {
  if (!conf) return;
  conf.cleared = {}; saveConf(); later(SEND_AFTER);
}

// ---------- his PIN (D-345) ----------
const PIN_SKIP = 'reading-cloud:no-pin';
// Ask when his card is tapped only on a device with nothing of his (new or wiped), and once: never a surprise for him.
export const shouldAskPin = () => !conf && localStorage.getItem(PIN_SKIP) === null
  && !localNames('patient').some(n => n !== CLEARED) && localStorage.getItem(keyFor('patient', 'stats:v1')) === null;
export const skipPin = () => { try { rawSet(PIN_SKIP, '1'); } catch { /* storage blocked */ } };
// True when the PIN is right: the page then opens again with his link, and everything comes in as on a first open.
export async function connectWithPin(pin) {
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), data = bytes(LOCKED.data);
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const pad = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(LOCKED.salt), iterations: 300000 }, k, data.length * 8));
  const link = String.fromCharCode(...data.map((b, i) => b ^ pad[i]));
  if (!link.startsWith('ok:')) return false;
  history.replaceState(null, '', location.pathname + '#save=' + link.slice(3));
  location.reload();
  return true;
}

export function startSync(restored = () => {}) {
  onRestored = restored;
  navigator.storage?.persist?.().catch(() => {});  // ask the browser not to clear our data (it may say no)
  conf = read(CONF);
  const link = location.hash.match(/^#save=([\w-]{20,})\.([\w-]{20,})$/);
  if (link && (conf?.id !== link[1] || conf?.key !== link[2])) conf = { id: link[1], key: link[2] };
  if (!conf?.id) { conf = null; return; }
  conf = { base: {}, cleared: {}, lastSaved: '', ...conf };
  hadSettings = localStorage.getItem(SETTINGS) !== null;
  saveConf();
  // (Patched on the prototype: assigning to localStorage.setItem would store an item named "setItem".)
  const changed = (store, k) => { if (store === localStorage && String(k).startsWith(PREFIX)) later(SEND_AFTER); };
  Storage.prototype.setItem = function (k, v) { protoSet.call(this, k, v); changed(this, k); };
  Storage.prototype.removeItem = function (k) { protoRemove.call(this, k); changed(this, k); };
  window.addEventListener('online', () => sync());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (timer && remote) sync({ leaving: true }); }   // leaving the app: send now
    else if (Date.now() - loadedAt > REFRESH_AFTER) sync({ load: true });     // back after a while: catch up
  });
  sync({ load: true });
}
