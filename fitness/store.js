/* What is saved, and where. This phone (localStorage) is the working copy, so the app works offline.
   Once the PIN was typed, every workout is also sent to a Google Sheet. Rows are only ever added. How it fits together: the project's SYSTEM.md. */
const K = { log: "fitness:log", set: "fitness:settings", start: "fitness:start", draft: "fitness:draft", cloud: "fitness:cloud", look: "fitness:look" };
const WHO = "check", STATE = "fitness:settings", START = "fitness:start";
const read = (k, or) => { try { return JSON.parse(localStorage.getItem(k)) ?? or; } catch { return or; } };
const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const keyOf = r => `${r.at}|${r.itemId}|${r.event}`;

let log = read(K.log, []), conf = read(K.cloud, null), settings = read(K.set, null) || { plans: null, planAt: "", gone: {} };
let onChange = () => {}, status = conf ? "saving" : "off", busy = null, timer = null, loadedAt = 0;
const say = s => { status = s; onChange(false); };

export const store = {
  log: () => log.filter(r => !settings.gone[keyOf(r)]?.gone), keyOf,
  add(r) { log.push(r); const ok = write(K.log, log); sync(); return ok; },
  remove(key, gone) { settings.gone[key] = { gone, at: new Date().toISOString() }; write(K.set, settings); later(); },
  plans: () => settings.plans, setPlans(p) { settings.plans = p; settings.planAt = new Date().toISOString(); write(K.set, settings); later(); },
  startWeights: () => read(K.start, {}),
  draft: () => read(K.draft, null), setDraft: d => write(K.draft, d),
  look: () => read(K.look, "mix"), setLook: v => write(K.look, v),
  status: () => ({ status, waiting: conf ? log.filter(r => !conf.sent[keyOf(r)]).length : log.length, last: conf?.last || "" }),
  copy: () => JSON.stringify({ app: "fitness", saved: new Date().toISOString(), log, settings }, null, 1),
  onChange: f => { onChange = f; }, sync: () => sync(true), connect,
};

async function call(body) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 45000);
  try { // plain text: Apps Script can't answer the permission check that browsers send before JSON
    const res = await fetch(`https://script.google.com/macros/s/${conf.id}/exec`, { method: "POST", body: JSON.stringify({ key: conf.key, ...body }), credentials: "omit", signal: stop.signal });
    const out = await res.json();
    if (!out.ok) throw Object.assign(new Error(out.error), { refused: out.error === "key" });
    return out;
  } finally { clearTimeout(t); }
}
// Bring in what the Sheet has.
async function load() {
  const far = (await call({ op: "load" })).profiles[WHO];
  if (!far) throw new Error("the Sheet has no place for this app");
  const mine = far.records.filter(r => r.event === "fitness"), have = new Set(log.map(keyOf));
  conf.sent = Object.fromEntries(mine.map(r => [keyOf(r), 1]));
  log = [...log, ...mine.filter(r => !have.has(keyOf(r)))].sort((a, b) => a.at.localeCompare(b.at));
  const s = far.state[STATE]; conf.was = s?.at || ""; conf.far = s?.json || "";
  if (s?.json) { // the newest choice wins, per workout and for the plan
    const f = JSON.parse(s.json);
    for (const [k, v] of Object.entries(f.gone || {})) if (!settings.gone[k] || v.at > settings.gone[k].at) settings.gone[k] = v;
    if ((f.planAt || "") > (settings.planAt || "")) { settings.plans = f.plans; settings.planAt = f.planAt; }
  }
  if (far.state[START]?.json) write(K.start, JSON.parse(far.state[START].json));
  if (!write(K.log, log) || !write(K.set, settings)) throw new Error("this phone's storage is full");
  loadedAt = Date.now();
}
async function cycle(fresh) {
  say("saving");
  if (fresh || !loadedAt) await load();
  for (let i = 0; i < 20; i++) {
    const records = log.filter(r => !conf.sent[keyOf(r)]).slice(0, 100), json = JSON.stringify(settings), state = json === conf.far ? {} : { [STATE]: json };
    if (!records.length && !Object.keys(state).length) break;
    const out = await call({ op: "save", profiles: { [WHO]: { records, state, was: { [STATE]: conf.was } } } });
    records.forEach(r => { conf.sent[keyOf(r)] = 1; });
    if (out.conflicts.length) await load(); // another device was first: take its changes in, then send again
    else if (state[STATE]) { conf.far = json; conf.was = out.at; }
    write(K.cloud, conf);
  }
  conf.last = new Date().toISOString(); write(K.cloud, conf); say("saved"); onChange(true);
}
// One at a time. Nothing leaves this phone's own copy when sending fails; it is tried again.
function sync(fresh = false) {
  if (!conf) return Promise.resolve(false);
  clearTimeout(timer); timer = null;
  return busy = (busy || Promise.resolve()).then(() => cycle(fresh)).then(() => true, e => { say(e.refused ? "refused" : "waiting"); if (!e.refused) later(60000); return false; });
}
function later(ms = 3000) { if (conf && !timer) timer = setTimeout(() => sync(), ms); }

async function connect(pin) {
  const { LOCKED } = await import("/reading/js/cloud-pin.js");
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), data = bytes(LOCKED.data);
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveBits"]);
  const pad = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: bytes(LOCKED.salt), iterations: 300000 }, k, data.length * 8));
  const link = String.fromCharCode(...data.map((b, i) => b ^ pad[i]));
  if (!link.startsWith("ok:")) return false;
  const [id, key] = link.slice(3).split(".");
  conf = { id, key, sent: {}, was: "", far: "", last: "" }; write(K.cloud, conf); loadedAt = 0; sync(true);
  return true;
}
addEventListener("online", () => sync());
document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - loadedAt > 6e5) sync(true); });
navigator.storage?.persist?.().catch(() => {});
