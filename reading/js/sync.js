// Cloud copy of his progress, when the app runs as the Claude artifact (owner 2026-12-24:
// "have the progress save on the Claude hosted version, without pressing save").
// localStorage stays the working copy; every change to a 'reading-therapy:' data key is
// mirrored to the artifact's db, and on start the db copy is merged back in. So his iPad
// and the owner's devices share one record, and Claude can read it (db_list / db_get).
// Elsewhere (localhost, GitHub Pages) window.claude is missing and this does nothing.
//
// Layout (per profile p = patient | tester):
//   profiles/p/stats/<YYYY-MM-DD>  { records: [...] }   answers and events of that day
//   profiles/p/state/<name>        { value, at }        story-progress, story-done, reached, asked:<story>, assessment
// Settings are per device and not synced.

const PREFIX = 'reading-therapy:';
const SKIP = new Set(['reading-therapy:settings:v1']);
let db = null, ready = false;
const pendingKeys = new Set();
const dayCache = new Map();       // doc path -> records last seen in the db
const chains = new Map();         // doc path -> promise (one write at a time per document)
const timers = new Map();
const protoSet = Storage.prototype.setItem, protoRemove = Storage.prototype.removeItem;
const rawSet = (k, v) => protoSet.call(localStorage, k, v);
const rawRemove = k => protoRemove.call(localStorage, k);

// 'reading-therapy:tester:stats:v1' -> { profile: 'tester', name: 'stats:v1' }
function parse(key) {
  if (!key.startsWith(PREFIX) || SKIP.has(key)) return null;
  let rest = key.slice(PREFIX.length), profile = 'patient';
  if (rest.startsWith('tester:')) { profile = 'tester'; rest = rest.slice(7); }
  return rest ? { profile, name: rest } : null;
}
const keyFor = (profile, name) => PREFIX + (profile === 'tester' ? 'tester:' : '') + name;
const seg = s => s.replace(/[^A-Za-z0-9_\-.~:@+]/g, '_');
const recKey = r => `${r.at}|${r.itemId || ''}|${r.event || ''}`;
const readLocal = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };

function write(path, body) {
  const run = () => db.doc(path).set(body).catch(e => {
    if (e?.code === 'unavailable') return new Promise(r => setTimeout(r, 800 + Math.random() * 800))
      .then(() => db.doc(path).set(body)).catch(() => {});
  });
  const next = (chains.get(path) || Promise.resolve()).then(run);
  chains.set(path, next);
  return next;
}
function remove(path) {
  const next = (chains.get(path) || Promise.resolve()).then(() => db.doc(path).delete().catch(() => {}));
  chains.set(path, next);
}

function pushKey(key) {
  const k = parse(key);
  if (!k) return;
  const base = `profiles/${k.profile}`;
  const value = readLocal(key);
  if (k.name === 'stats:v1') {
    if (value === null) {                         // Start fresh: drop every day of this profile
      for (const path of [...dayCache.keys()].filter(p => p.startsWith(`${base}/stats/`))) { remove(path); dayCache.delete(path); }
      return;
    }
    const byDay = new Map();
    for (const r of value) {
      const path = `${base}/stats/${String(r.at || '').slice(0, 10) || 'undated'}`;
      if (!byDay.has(path)) byDay.set(path, []);
      byDay.get(path).push(r);
    }
    for (const [path, recs] of byDay) {
      const known = dayCache.get(path) || [];
      const have = new Set(known.map(recKey));
      if (recs.every(r => have.has(recKey(r))) && recs.length === known.length) continue;   // unchanged
      const merged = [...known];
      for (const r of recs) if (!have.has(recKey(r))) merged.push(r);
      dayCache.set(path, merged);
      write(path, { records: merged });
    }
    return;
  }
  const path = `${base}/state/${seg(k.name)}`;
  if (value === null) remove(path); else write(path, { value, at: new Date().toISOString() });
}

function schedule(key) {
  if (!parse(key)) return;
  if (!ready) { pendingKeys.add(key); return; }
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => pushKey(key), 600));
}
// (Patched on the prototype: assigning to localStorage.setItem would store an item named "setItem".)
function hook() {
  Storage.prototype.setItem = function (k, v) { protoSet.call(this, k, v); if (this === localStorage) schedule(String(k)); };
  Storage.prototype.removeItem = function (k) { protoRemove.call(this, k); if (this === localStorage) schedule(String(k)); };
}

// Merge a db value into the local one: never lose progress made on either device.
function mergeState(name, local, remote) {
  if (local === null || local === undefined) return remote;
  if (Array.isArray(local) && Array.isArray(remote)) return [...new Set([...remote, ...local])];   // reached, asked
  if (name === 'story-done:v1') {
    const out = { ...remote };
    for (const [id, d] of Object.entries(local)) if (!out[id] || (d.count || 0) > (out[id].count || 0)) out[id] = d;
    return out;
  }
  if (name === 'story-progress:v1') {
    const out = { ...remote };
    for (const [id, i] of Object.entries(local)) out[id] = Math.max(i, out[id] || 0);
    return out;
  }
  return local;                                   // anything else: this device's copy wins
}

async function restore(profile) {
  const base = `profiles/${profile}`;
  // Answers: union of the db days and the local log.
  const days = await db.collection(`${base}/stats`).get();
  const statsKey = keyFor(profile, 'stats:v1');
  const local = readLocal(statsKey) || [];
  const seen = new Set(local.map(recKey));
  const merged = [...local];
  for (const d of days.docs) {
    const recs = d.data()?.records || [];
    dayCache.set(`${base}/stats/${d.id}`, recs);
    for (const r of recs) if (!seen.has(recKey(r))) { seen.add(recKey(r)); merged.push(r); }
  }
  if (merged.length) {
    merged.sort((a, b) => String(a.at).localeCompare(String(b.at)));
    if (merged.length !== local.length) rawSet(statsKey, JSON.stringify(merged));
    pendingKeys.add(statsKey);                    // push what only this device had
  }
  // Other state.
  const state = await db.collection(`${base}/state`).get();
  const remoteNames = new Set();
  for (const d of state.docs) {
    const body = d.data();
    if (!body || !('value' in body)) continue;
    const name = d.id;                            // seg() keeps these names as they are
    remoteNames.add(name);
    const key = keyFor(profile, name);
    const value = mergeState(name, readLocal(key), body.value);
    if (JSON.stringify(value) !== JSON.stringify(readLocal(key))) rawSet(key, JSON.stringify(value));
    if (JSON.stringify(value) !== JSON.stringify(body.value)) pendingKeys.add(key);
  }
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i), k = parse(key);
    if (k && k.profile === profile && k.name !== 'stats:v1' && !remoteNames.has(seg(k.name))) pendingKeys.add(key);
  }
}

export async function startSync(onRestored = () => {}) {
  if (!window.claude?.use) return;
  try { db = await window.claude.use('db'); } catch { db = null; }
  if (!db) return;
  hook();                                         // from now on, changes are queued for the db
  try {
    await restore('patient');
    await restore('tester');
  } catch {
    // Store unreachable or refused: stay local for this visit. Pushing without having read
    // the db first could overwrite what another device saved.
    pendingKeys.clear();
    return;
  }
  ready = true;
  for (const key of pendingKeys) pushKey(key);
  pendingKeys.clear();
  onRestored();
}
