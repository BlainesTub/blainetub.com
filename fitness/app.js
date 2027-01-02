/* Fitness: the draft screens (design/app.js) made real. Dates are today's, every workout is saved (store.js), and nothing is invented:
   a fresh start is empty. No AI: the suggestions are the small rules below. */
import { NAME, CARDIO, X, ALT, FREE, BODY, PARTS, AREAS, TARGET, PLAN, WORKOUT } from "./data.js";
import { store } from "./store.js";

const root = document.getElementById("app"), DAY = 864e5;
const noon = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12), ago = n => { const d = noon(); d.setDate(d.getDate() - n); return d; };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, since = d => Math.round((noon() - noon(d)) / DAY);
const D = d => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), W = d => d.toLocaleDateString("en-GB", { weekday: "short" });
const mmss = s => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), num = v => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) && n >= 0 ? n : null; };
const KIND = k => CARDIO.includes(k) ? "cardio" : ["push", "pull", "legs"].includes(k) ? k : "none", DAYS = ["Mon", "Tues", "Wednes", "Thurs", "Fri", "Satur", "Sun"];
const lb = w => w == null ? "no weight noted" : `${w} lb`, plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

/* ---------- the log: newest first, n = days ago ---------- */
let LOG = [];
function refresh() {
  LOG = store.log().map(r => ({ r, key: store.keyOf(r), d: new Date(r.day + "T12:00"), k: r.itemId, sets: r.sets || [], cardio: r.cardio || [], plan: r.plan })).map(l => ({ ...l, n: since(l.d) })).filter(l => l.n >= 0).sort((a, b) => b.r.at.localeCompare(a.r.at));
}
const setsOf = (l, muscles) => l.sets.reduce((t, e) => t + (e.d ? 0 : muscles.reduce((a, m) => a + (muscleOf(e)[m] || 0), 0)), 0);
const muscleOf = e => X[e.x]?.m || FREE[e.n] || {};
const plans = () => store.plans() || [{ from: "2000-01-01", days: PLAN }];
const planFor = d => plans().filter(p => p.from <= iso(d)).at(-1)?.days || plans()[0].days, planned = d => planFor(d)[(d.getDay() + 6) % 7];
/* RULE 1, what today is: of the parts with two days of rest, the one that has waited longest; the plan decides a tie */
function today() {
  const plan = planned(noon()), all = ["push", "pull", "legs"].map(k => ({ k, wait: LOG.find(l => l.k === k)?.n ?? Infinity }));
  const order = (a, b) => (a.wait === b.wait ? 0 : b.wait - a.wait) || (b.k === plan) - (a.k === plan), ok = all.filter(x => x.wait >= 2).sort(order);
  return { all, plan, pick: (ok[0] || [...all].sort(order)[0]).k };
}
/* RULE 2, the next set: up a step after the top of the range with 2 or more left, down a step below the range */
const nextW = (x, w, reps, left) => w == null || typeof reps !== "number" ? w : reps >= x.hi && left >= 2 ? w + x.step : reps < x.lo ? Math.max(0, w - x.step) : w;
/* RULE 3, rest: long for the big lifts, short for the small ones, half a minute more after a set with nothing left */
const restFor = (x, left) => x.rest + (left === 0 ? 30 : 0);
// a weight to begin with: after the last time it was done, else one kept in the Sheet, else empty
function firstWeight(x, name) {
  for (const l of LOG) { const e = l.sets.filter(e => e.n === name && !e.d && e.w != null).at(-1); if (e) return { w: nextW(x, e.w, e.r, e.l ?? 0), from: `from ${D(l.d)}` }; }
  const w = store.startWeights()[name]; return w == null ? { w: null, from: "" } : { w, from: "from your old notes" };
}

const btn = (act, label, cls = "btn", extra = "") => `<button type="button" class="${cls}" data-act="${esc(act)}" ${extra}>${label}</button>`;
const SHORT = { push: "Ps", pull: "Pl", legs: "Lg", run: "Rn", bike: "Bk", swim: "Sw", climb: "Cl", free: "Ow" };
const tag = k => `<span class="tag ${KIND(k)}">${SHORT[k] || "–"}</span>`;
function figure(m) { // a plain drawing of our own: front and back, with the muscles that work
  const c = (...k) => { const v = Math.max(...k.map(x => m[x] || 0)); return v >= 1 ? "m1" : v ? "m2" : ""; };
  const r = (x, y, w, h, k = "", q = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" class="${k}"/>`;
  const side = (o, front) => `<circle cx="${o + 18}" cy="7" r="5.5"/>` + [o + 2, o + 28].map(x => r(x, 14, 6, 9, front ? c("fdelt", "sdelt") : c("rdelt", "sdelt")) + r(x, 24, 6, 13, front ? c("blong", "bshort", "brach") : c("tlong", "tlat")) + r(x, 38, 5, 11)).join("")
    + (front ? r(o + 9, 14, 8.5, 12, c("chest")) + r(o + 18.5, 14, 8.5, 12, c("chest")) + r(o + 11, 27, 14, 15, c("abs")) : r(o + 9, 14, 18, 9, c("uback")) + r(o + 9, 24, 8.5, 11, c("lats")) + r(o + 18.5, 24, 8.5, 11, c("lats")) + r(o + 12, 36, 12, 6, c("lback")))
    + [o + 9, o + 18.5].map(x => (front ? r(x, 43, 8.5, 18, c("quads")) : r(x, 43, 8.5, 7, c("glutes")) + r(x, 51, 8.5, 11, c("hams"))) + r(x + 1, 63, 6.5, 12, front ? "" : c("calves"))).join("");
  return `<svg class="body ${s.kind}" viewBox="0 0 80 76" role="img" aria-label="Works ${Object.keys(m).map(k => Object.values(BODY).map(b => b[1][k] && `${b[0]} ${b[1][k]}`).find(Boolean)).join(", ")}">${side(0, true)}${side(42, false)}</svg>`;
}

/* ---------- the statistics: three layouts ---------- */
const VIEWS = { split: "Split", areas: "Areas", parts: "Muscles" };
function rowsFor(view, open) {
  const cardio = { id: "cardio", n: "Cardio", f: l => l.cardio.length ? 1 : 0 };
  if (view === "split") return [...["push", "pull", "legs"].map(k => ({ id: k, n: NAME[k], f: l => l.k === k ? setsOf(l, Object.values(PARTS).flat()) : 0 })), cardio];
  if (view === "areas") return [...Object.entries(AREAS).map(([n, p]) => ({ id: n, n, f: l => setsOf(l, p.flatMap(x => PARTS[x])) })), cardio];
  return [...Object.entries(BODY).flatMap(([k, [n, sub]]) => [{ id: k, n, exp: Object.keys(sub).length > 1, f: l => setsOf(l, PARTS[k]) }, ...(open === k ? Object.entries(sub).map(([m, name]) => ({ id: m, n: name, sub: 1, f: l => setsOf(l, [m]) })) : [])]), cardio];
}
function timeline(view, open, days) { // A: one row each, one column per day; the thin tail is two days of recovery
  const L = 104, w = 336, rows = rowsFor(view, open), H = view === "parts" ? 24 : 34, cw = (w - L) / days, h = rows.length * H + 22, at = n => L + (days - 1 - n) * cw; let o = "";
  for (let n = days - 1; n >= 0; n--) if (ago(n).getDay() === 1) o += `<line x1="${at(n)}" x2="${at(n)}" y1="0" y2="${h - 18}" stroke="var(--line)"/>${n > 3 ? `<text x="${at(n) + 2}" y="${h - 5}">${D(ago(n))}</text>` : ""}`;
  rows.forEach((r, i) => {
    const y = i * H, mid = y + H / 2, name = `<text class="n" x="${r.sub ? 14 : 0}" y="${mid + 4}">${r.exp ? (open === r.id ? "▾ " : "▸ ") : ""}${r.n}</text>`;
    o += r.exp ? `<g class="exp" data-act="open:${r.id}" role="button" tabindex="0" aria-expanded="${open === r.id}" aria-label="${r.n}: show its parts"><rect x="0" y="${y}" width="${L}" height="${H}" fill="transparent"/>${name}</g>` : name;
    const hits = LOG.filter(l => l.n < days && r.f(l)), col = l => r.id === "cardio" ? "cardio" : KIND(l.k) === "none" ? "cardio" : KIND(l.k);
    for (const l of hits) if (r.id !== "cardio") o += `<rect x="${at(l.n) + cw}" y="${mid - 1.5}" width="${Math.max(0, Math.min(2 * cw, w - at(l.n) - cw))}" height="3" fill="var(--${col(l)})" opacity=".45"/>`;
    for (const l of hits) { const v = r.f(l), bh = r.id === "cardio" ? 8 : Math.min(H - 6, 5 + v * (view === "split" ? 1.8 : view === "areas" ? 2 : 2.6)); o += `<rect class="hit" x="${at(l.n) + 1}" y="${mid - bh / 2}" width="${Math.max(3, cw - 2)}" height="${bh}" rx="2" fill="var(--${col(l)})"><title>${W(l.d)} ${D(l.d)} · ${NAME[l.k]}${r.id === "cardio" ? "" : ` · ${v} sets for ${r.n}`}</title></rect>`; }
  });
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="group" aria-label="Days trained, last ${days} days">${o}</svg><div class="key"><span class="push"><i class="dot"></i>Push</span><span class="pull"><i class="dot"></i>Pull</span><span class="legs"><i class="dot"></i>Legs</span><span class="cardio"><i class="dot"></i>Cardio, other</span></div><p class="s dim">Taller: more sets. Thin tail: two days of recovery.</p>`;
}
const week = (r, i) => LOG.filter(l => l.n >= i * 7 && l.n < i * 7 + 7).reduce((t, l) => t + r.f(l), 0), WEEKS = [5, 4, 3, 2, 1, 0];
function heat(view, open) { // B: sets per week, darker is more
  const rows = rowsFor(view, open), max = Math.max(1, ...rows.flatMap(r => WEEKS.map(i => week(r, i))));
  return `<table class="heat"><thead><tr><th>Sets, week to</th>${WEEKS.map(i => `<th scope="col">${D(ago(i * 7)).replace(" ", "<br>")}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr><th scope="row" class="${r.sub ? "sub" : ""}">${r.exp ? `<button type="button" data-act="open:${r.id}" aria-expanded="${open === r.id}" style="background:none;border:0;padding:0;min-height:28px;cursor:pointer">${open === r.id ? "▾" : "▸"} ${r.n}</button>` : r.n}</th>${WEEKS.map(i => { const v = week(r, i); return `<td style="background:rgba(var(--heat),${v ? (.08 + .42 * v / max).toFixed(2) : .03})">${v || "·"}</td>`; }).join("")}</tr>`).join("")}</tbody></table><p class="s dim">A main muscle counts 1 per set, a helping one ½. Cardio: number of times.</p>`;
}
function balance() { // C: this week against the range to aim for
  const top = 20, rows = Object.keys(BODY).map(k => ({ n: BODY[k][0], v: week({ f: l => setsOf(l, PARTS[k]) }, 0), t: TARGET[k] })), verdict = r => r.v < r.t[0] ? `${r.t[0] - r.v} short` : r.v > r.t[1] ? "over" : "in range";
  return `<p class="s dim">Sets in the last 7 days. The grey band is the range to aim for: a placeholder, to be set with you.</p>${rows.map(r => `<div class="meter" title="${r.n}: ${r.v} sets, aim ${r.t[0]} to ${r.t[1]}"><span>${r.n}</span><span class="t"><i class="z" style="left:${r.t[0] / top * 100}%;width:${(r.t[1] - r.t[0]) / top * 100}%"></i><i class="f" style="width:${Math.min(100, r.v / top * 100)}%"></i></span><span class="s"><b>${r.v}</b><br><span class="dim">${verdict(r)}</span></span></div>`).join("")}`;
}

/* ---------- the state: what is on screen, and the workout that is going on (kept, so closing the app loses nothing) ---------- */
const NEW = { on: "", kind: "pull", item: 0, set: 0, part: 0, phase: "ready", done: [], w: {}, reps: null, left: null, sheet: "", zone: "", swap: {}, note: "", few: 0, late: 0, begun: 0, until: 0, full: 0, base: 0, all: 0, f: "Pull-up", fw: "", other: "", km: "", min: "", cardio: [], day0: 0 };
const KEPT = Object.keys(NEW), TABS = { log: "Log", plan: "Plan", stats: "Stats" };
const s = { ...structuredClone(NEW), ...(store.draft() || {}), tab: TABS[location.hash.slice(1)] ? location.hash.slice(1) : "log", view: "list", stat: "A", by: "split", open: "", month: 0, seen: "", undo: "", msg: "", cloud: false };
const WORK = () => WORKOUT[s.kind], it = () => WORK()[s.item], id = () => it().p[it().kind === "super" ? s.part : 0], x = () => X[id()], isDrop = () => it().kind === "drop" && s.set === it().sets - 1;
const parts = () => isDrop() ? 3 : it().p.length, nameOf = k => s.swap[k] || X[k].n, count = i => s.done.filter(d => d.i === i && d.last).length, total = () => WORK().reduce((a, w) => a + w.sets, 0);
const baseW = k => s.w[nameOf(k)] !== undefined ? s.w[nameOf(k)] : firstWeight(X[k], nameOf(k)).w;
const weight = () => { const b = baseW(id()); return b != null && isDrop() && s.part ? Math.round(b * .8 ** s.part / x().step) * x().step : b; };
const last = () => s.done.at(-1), remains = () => Math.max(0, Math.ceil((s.until - Date.now()) / 1000)), passed = () => Math.floor((Date.now() - s.begun) / 1000);
const restOn = sec => { s.until = Date.now() + sec * 1000; s.full = sec; };

const header = (h, sub, right = "") => `<div class="top"><div><h3>${h}</h3><small>${sub}</small></div>${right}</div>`;
const tabs = () => `<nav class="tabs" aria-label="Main">${Object.entries(TABS).map(([k, l]) => btn("tab:" + k, l, "", s.tab === k ? 'aria-current="page"' : "")).join("")}</nav>`;
const seg = (act, now, o) => `<div class="seg" role="group">${Object.entries(o).map(([k, l]) => btn(`${act}:${k}`, l, "", `aria-pressed="${now === k}"`)).join("")}</div>`;
const weekHead = () => ["M", "T", "W", "T", "F", "S", "S"].map(d => `<span class="dim">${d}</span>`).join("");
const SAYS = { off: "Only on this phone. Connect", saving: "Saving…", saved: "✓ Saved to your Sheet", waiting: "On this phone. Sheet: trying again", refused: "The Sheet said no. Connect again" };
const saveButton = () => btn("cloud", SAYS[store.status().status], "btn plain sync");

function cloudSheet() {
  const c = store.status(), on = c.status !== "off" && c.status !== "refused";
  return `<button type="button" class="shade" data-act="cloud" aria-label="Close"></button><div class="sheet" role="dialog" aria-label="Saving"><h4 class="big" style="font-size:22px">Saving</h4><p class="s dim">Everything is kept on this phone first, and works without internet.</p>
    ${on ? `<p style="margin:12px 0">${SAYS[c.status]}${c.waiting ? `. ${plural(c.waiting, "workout")} not sent yet` : ""}${c.last ? `<br><span class="s dim">Last saved ${esc(new Date(c.last).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }))}</span>` : ""}</p>${btn("syncnow", "Save now", "btn main")}` : `<div class="lab"><label for="pin">Your PIN from the reading app</label></div><input id="pin" class="in" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="4 digits"><div style="height:8px"></div>${btn("pin", "Connect to Google Sheet", "btn main")}<p class="s dim" style="margin-top:8px">Once on each device. Workouts already on this phone are sent too.</p>`}
    <p class="msg" role="status">${esc(s.msg)}</p>${btn("copy", "Download a copy", "btn plain wide")}<div class="lab">Look</div><div class="pick">${Object.entries({ mix: "Blend", tng: "TNG", voy: "Voyager", light: "Light" }).map(([k, l]) => btn("look:" + k, l, "chip", `aria-pressed="${store.look() === k}"`)).join("")}</div>${btn("cloud", "Close", "btn plain wide")}</div>`;
}
const setText = e => `${esc(e.n)}: ${e.w == null ? "" : e.w + " lb × "}${e.r == null ? "reps not noted" : plural(e.r, "rep")}${e.l == null ? "" : `, ${e.l}${e.l === 4 ? "+" : ""} left`}${e.d ? " (drop)" : ""}`, cardioText = c => `${NAME[c.k]}${c.km != null ? ` ${c.km} km` : ""}${c.min != null ? ` ${c.min} min` : ""}`;
function entry(l) {
  const names = [...new Set(l.sets.map(e => X[e.x] && X[e.x].n === e.n ? X[e.x].short : e.n))], sum = [...names.map(esc), ...l.cardio.map(cardioText)].join(", ") || esc(l.r.note) || "no details", open = s.seen === l.key;
  return btn("see:" + l.key, `<span class="s dim">${W(l.d)}<br>${D(l.d)}</span><span><b>${NAME[l.k]}</b><br><span class="s dim">${sum}</span></span>${tag(l.k)}`, "li", `aria-expanded="${open}"`)
    + (open ? `<div class="more s">${l.sets.map(e => `<div>${setText(e)}</div>`).join("")}${l.cardio.map(c => `<div>${cardioText(c)}</div>`).join("")}${l.r.note ? `<p class="dim">${esc(l.r.note)}</p>` : ""}${btn("del:" + l.key, "Remove", "btn plain", 'style="margin-top:8px"')}</div>` : "");
}
function log() {
  const t = today(), days = n => n === Infinity ? "not logged yet" : n === 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`, wait = Object.fromEntries(t.all.map(a => [a.k, a.wait])), fresh = t.all.every(a => a.wait === Infinity);
  const why = a => a.wait < 2 ? "just trained" : a.k !== t.pick ? "can wait" : fresh ? (a.k === t.plan ? "today's plan" : "a place to start") : "waited longest";
  const moved = t.plan && t.plan !== t.pick ? KIND(t.plan) === "cardio" ? `Your plan says ${NAME[t.plan]} today.` : `Your plan says ${NAME[t.plan]}, ${wait[t.plan] < 2 ? `but you did that ${days(wait[t.plan])}` : `but ${NAME[t.pick]} has waited longer`}.` : !t.plan ? "Your plan says rest today." : "";
  const second = t.plan && t.plan !== t.pick ? btn("plan:" + t.plan, `${NAME[t.plan]}, as planned`, "btn plain") : btn("pick", "Another part", "btn plain");
  const card = `<div class="card ${t.pick}"><small class="dim">${fresh ? "Today, by your plan" : "Today, by your last workouts"}</small><h4>${NAME[t.pick]}</h4><div class="why">${t.all.map(a => `<span class="${a.k}"><i class="dot"></i>${NAME[a.k]}</span><span class="dim">${days(a.wait)}</span><span>${why(a)}</span>`).join("")}</div>${moved ? `<p class="s dim" style="margin-bottom:12px">${moved}</p>` : ""}${btn("start:" + t.pick, `Start ${NAME[t.pick]}`, "btn main")}<div class="two" style="margin-top:8px">${second}${btn("free", "Just log", "btn plain")}</div>${s.picking ? `<div class="pick">${["push", "pull", "legs"].filter(k => k !== t.pick).map(k => btn("start:" + k, `Start ${NAME[k]}`, "chip")).join("")}</div>` : ""}</div>`;
  const undo = s.undo ? `<div class="two" style="align-items:center;margin-bottom:12px"><span>Workout removed</span>${btn("undo", "Undo", "btn plain")}</div>` : "";
  const list = LOG.map(entry).join("") || `<p class="dim" style="padding:12px 0">Your workouts will appear here. Start one above, or press Just log.</p>`;
  return header("Log", `${W(noon())} ${D(noon())}`, saveButton()) + `<div class="scr">${card}${undo}${seg("view", s.view, { list: "List", cal: "Calendar" })}${s.view === "list" ? list : calendar()}</div>${tabs()}`;
}
function calendar() {
  const now = noon(), first = new Date(now.getFullYear(), now.getMonth() + s.month, 1, 12), len = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), cells = Array((first.getDay() + 6) % 7).fill("<span></span>");
  for (let i = 1; i <= len; i++) { const d = new Date(first.getFullYear(), first.getMonth(), i, 12), n = since(d), l = LOG.find(e => e.n === n), p = planned(d); cells.push(l ? btn("day1:" + l.key, `${i}${tag(l.k)}`, `d ${n ? "" : "today"}`, `aria-label="${D(d)}: ${NAME[l.k]}. Show it"`) : `<div class="d ${n ? "" : "today"}">${i}${n <= 0 && p ? `<span class="tag ghost ${KIND(p)}">${SHORT[p]}</span>` : ""}</div>`); }
  return `<div class="month">${btn("month:-1", "‹", "btn plain", 'aria-label="Month before"')}<b>${first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</b>${btn("month:1", "›", "btn plain", 'aria-label="Month after"')}</div><div class="cal">${weekHead()}${cells.join("")}</div><p class="s dim" style="margin-top:8px">Filled: done. Dashed: planned. Ps push, Pl pull, Lg legs, Rn run, Bk bike, Sw swim, Cl climb, Ow own choice.</p>`;
}
function planScreen() {
  const mon = (noon().getDay() + 6) % 7, begun = LOG.at(-1)?.n ?? -1, days = planFor(noon());
  const rows = [0, 1, 2, 3, 4, 5, 6].map(i => { const n = mon - i, d = ago(n), ls = LOG.filter(e => e.n === n), p = planned(d), same = ls.some(l => l.k === p); return `<tr><td>${W(d)}</td><td>${p ? `${tag(p)} ${NAME[p]}` : "Rest"}</td><td>${ls.map(l => `${tag(l.k)} ${NAME[l.k]}`).join("<br>") || (n > 0 && n <= begun ? "nothing" : "")}</td><td class="s dim">${ls.length ? same ? "as planned" : "changed" : n > 0 && n <= begun && p ? "missed" : n === 0 ? "today" : ""}</td></tr>`; }).join("");
  return header("Plan", "Your week, and what became of it", saveButton()) + `<div class="scr"><div class="card"><h4>Every week</h4><p class="s dim">An example to start from: tap a day to change it. Days before today keep the plan they had.</p><div class="cal" style="margin-top:10px">${weekHead()}${days.map((k, i) => btn("day:" + i, tag(k), "d", `aria-label="${DAYS[i]}day: ${k ? NAME[k] : "rest"}. Change"`)).join("")}</div></div><div class="card"><h4>This week</h4><table class="tbl"><thead><tr><th></th><th>Planned</th><th>Done</th><th></th></tr></thead><tbody>${rows}</tbody></table></div><div class="card"><h4>Where you train</h4><p class="s dim">An example gym. It sorts the swaps when something is taken.</p>${["Cables", "Dumbbells", "Bars", "Machines"].map(z => `<div class="li" style="grid-template-columns:96px 1fr"><b>${z}</b><span class="s dim">${[...Object.values(X).filter(e => e.zone === z).map(e => e.n), ...Object.values(ALT).flat().filter(a => a[1] === z).map(a => a[0])].filter((v, i, a) => a.indexOf(v) === i).join(", ")}</span></div>`).join("")}</div></div>${tabs()}`;
}
function stats() {
  const views = seg("by", s.by, VIEWS), body = s.stat === "A" ? views + timeline(s.by, s.open, 28) : s.stat === "B" ? views + heat(s.by, s.open) : balance();
  return header("Stats", s.stat === "A" ? "Last 4 weeks" : s.stat === "B" ? "Last 6 weeks" : "Last 7 days", saveButton()) + `<div class="scr">${seg("stat", s.stat, { A: "Days", B: "Weeks", C: "Balance" })}${LOG.length ? "" : `<p class="dim" style="margin-bottom:12px">Nothing logged yet: this fills up with your first workout.</p>`}${body}</div>${tabs()}`;
}

/* ---------- during a workout ---------- */
function workout() {
  const over = `<div class="over" aria-label="Exercises today">${WORK().map((w, i) => btn("go:" + i, `${w.p.map(k => s.swap[k] || X[k].short).join(" + ")}<br><span class="dim">${count(i)}/${w.sets}</span>`, count(i) >= w.sets ? "done" : i === s.item ? "now" : "")).join("")}</div>`;
  const top = header(NAME[s.kind], `${s.done.filter(d => d.last).length} of ${total()} sets`, s.phase === "over" ? "" : btn("end", "Finish", "btn plain"));
  if (s.phase === "over") return top + `<div class="scr">${finish()}</div>`;
  const e = x(), k = id(), w = weight(), own = s.w[nameOf(k)] === undefined ? firstWeight(e, nameOf(k)).from : "";
  const rows = s.done.filter(d => d.i === s.item).map(d => `<div><span>${d.label}</span><span>${lb(d.w)} × ${d.reps === "?" ? "not noted" : d.reps}</span><span class="dim">${d.left == null ? "" : `${d.left}${d.left === 4 ? "+" : ""} left`}</span></div>`).join("");
  const kind = it().kind === "super" ? `<span class="s dim">Superset: no rest between the two</span>` : it().kind === "drop" ? `<span class="s dim">Last set is a drop set</span>` : "";
  const extra = s.set >= it().sets, what = isDrop() ? `Drop ${s.part + 1} of 3` : `Set ${s.set + 1}${extra ? ", extra" : ` of ${it().sets}`}${it().kind === "super" ? ` · ${"AB"[s.part]}` : ""}`;
  const headx = `<div class="ex"><div><h4>${esc(nameOf(k))}</h4><p class="s dim">${e.lo}–${e.hi} reps, stop with about 2 left${s.swap[k] ? "" : ` · ${e.zone}`}</p>${kind}</div>${figure(e.m)}</div>`;
  const cx = last() ? X[last().k] : e, range = s.all ? Array.from({ length: 28 }, (_, i) => i + 1) : Array.from({ length: 7 }, (_, i) => cx.hi - 5 + i);
  const chips = `<div class="lab">How many reps? <span>tap to save</span></div><div class="chips ${s.all ? "all" : ""}">${range.map(n => btn("reps:" + n, n, "chip" + (n === cx.hi ? " plan" : ""), `aria-pressed="${s.reps === n}"`)).join("")}</div>${s.all ? "" : btn("all", "Another number", "btn plain wide", 'style="margin-top:6px"')}<div class="lab">How many were left in you? <span>optional</span></div><div class="chips">${[0, 1, 2, 3, "4+"].map(n => btn("left:" + n, n, "chip", `aria-pressed="${s.left === parseInt(n)}"`)).join("")}</div>`;
  const ends = s.set + 1 >= it().sets && !WORK().some((q, i) => i !== s.item && count(i) < q.sets);
  let main = "";
  if (s.phase === "ready") main = `<div class="sets">${rows}<div class="cur"><span>${isDrop() ? `Drop ${s.part + 1}` : `Set ${s.set + 1}`}</span><span><span data-cur>${w == null ? "your weight" : lb(w)}</span> × ${s.few ? `${Math.max(3, e.lo - 2)}–${e.lo}` : `${e.lo}–${e.hi}`}</span><span></span></div></div><div class="step">${btn("w:-1", "−", "", `aria-label="${e.step} lb less"`)}<div><input class="big num" data-in="weight" type="number" inputmode="decimal" min="0" step="any" value="${w ?? ""}" placeholder="–" aria-label="Weight in pounds"> lb</div>${btn("w:1", "+", "", `aria-label="${e.step} lb more"`)}</div><p class="s dim" style="text-align:center;min-height:20px">${w == null ? "Tap the line to type a weight, or leave it empty" : own}</p><div style="margin-top:8px">${btn("go", "Start set", "btn main")}</div><div class="two" style="margin-top:8px">${btn("sheet:swap", "Taken? Swap", "btn plain")}${btn("later", "Do it later", "btn plain")}</div>`;
  if (s.phase === "set") main = `<p class="dim" style="text-align:center;margin-top:16px">${what} · ${lb(w)}</p><div class="big clock" data-clock>${mmss(passed())}</div><div style="margin-top:16px">${btn("stop", s.part < parts() - 1 ? "Done, next one" : "Done, start resting", "btn main")}</div>`;
  if (s.phase === "log") main = `<p style="margin-top:10px"><b>${what}</b> · ${lb(last().w)}</p>${chips}<div style="margin-top:14px">${btn("nextpart", "Go on, reps not noted", "btn plain wide")}</div>`;
  if (s.phase === "rest") main = `<p class="dim" style="text-align:center">Resting</p><div class="big clock" data-clock>${mmss(remains())}</div><div class="bar"><i data-bar style="width:${100 * remains() / s.full}%"></i></div><div class="two">${btn("rest:-15", "−15 s")}${btn("rest:15", "+15 s")}</div><p style="margin-top:12px"><b>${last().label}</b> · ${lb(last().w)}</p>${chips}<div style="margin-top:14px">${btn("next", `${ends ? "To the end" : "Skip the rest"}${s.reps != null ? "" : ", reps not noted"}`, "btn plain wide")}</div>`;
  if (s.phase === "due" || s.phase === "wait") main = `<p class="big" style="font-size:30px;margin:14px 0 2px">${s.phase === "wait" ? `<span data-clock>${mmss(remains())}</span> more rest` : "Rest is over"}</p><p class="dim" style="margin-bottom:12px">Next: ${what.toLowerCase()}, ${w == null ? "" : lb(w) + " × "}${e.lo}–${e.hi}</p>${btn("next", s.phase === "wait" ? "Ready now" : "Ready", "btn main")}<div style="height:8px"></div>${btn("notyet", "Not yet", "btn plain wide")}${last() && (last().reps === "?" || s.late) ? `<p style="margin-top:14px"><b>${last().label}</b> · ${lb(last().w)} ${last().reps === "?" ? "still needs its reps" : `× ${last().reps}, noted`}</p>${chips}` : ""}`;
  if (s.phase === "notyet") { const lw = w && Math.max(e.step, Math.round(w * .9 / e.step) * e.step); main = `<p class="big" style="font-size:24px;margin:14px 0 10px">What would help?</p>${btn("longer", `<span><b>Rest longer</b><br><span class="s dim">45 seconds more, then the same set</span></span><span>+0:45</span>`, "btn opt")}${lw && lw < w ? btn("lighter:" + lw, `<span><b>Go lighter</b><br><span class="s dim">about 10% less, same reps</span></span><span>${lw} lb</span>`, "btn opt") : ""}${btn("fewer", `<span><b>Do fewer</b><br><span class="s dim">same weight, stop earlier</span></span><span>${Math.max(3, e.lo - 2)}–${e.lo} reps</span>`, "btn opt")}${btn("enough", `<span><b>Enough of this one</b><br><span class="s dim">go to the next exercise</span></span><span></span>`, "btn opt")}`; }
  return top + `<div class="scr">${over}<div class="card" style="margin-bottom:0">${headx}${main}</div></div>` + (s.sheet === "swap" ? swap(k) : "");
}
function swap(k) {
  const list = [...(s.swap[k] ? [[X[k].n, X[k].zone, "the one you started with"]] : []), ...(ALT[k] || [])].filter(a => a[0] !== nameOf(k) && (!s.zone || a[1] === s.zone));
  return `<button type="button" class="shade" data-act="sheet:" aria-label="Close"></button><div class="sheet" role="dialog" aria-label="Swap ${esc(nameOf(k))}"><h4 class="big" style="font-size:22px">Instead of ${esc(nameOf(k))}</h4><p class="s dim">Same main muscle. Where is there room?</p><div class="pick">${["", "Cables", "Dumbbells", "Bars", "Machines"].map(z => btn("zone:" + z, z || "Anywhere", "chip", `aria-pressed="${s.zone === z}"`)).join("")}</div>${list.map(a => btn("swap:" + a[0], `<span><b>${a[0]}</b><br><span class="s dim">${a[2]}</span></span><span class="s dim">${a[1]}</span>`, "btn opt")).join("") || `<p class="dim" style="margin:12px 0">Nothing for this muscle there. Try another zone.</p>`}${btn("later", `<span><b>Keep it, but later</b><br><span class="s dim">moves to the next exercise</span></span>`, "btn plain opt")}${btn("sheet:", "Close", "btn plain wide")}</div>`;
}
function finish() {
  const by = {}; for (const d of s.done) if (!d.drop) for (const [m, v] of Object.entries(X[d.k].m)) { const p = Object.keys(PARTS).find(q => PARTS[q].includes(m)); by[p] = (by[p] || 0) + v; }
  const n = s.done.filter(d => d.last).length, blank = s.done.filter(d => d.reps === "?").length, any = s.done.length;
  return `<h4 class="big" style="font-size:28px">${any ? `${NAME[s.kind]}, done` : "Nothing logged yet"}</h4><p class="dim">${n} of ${total()} sets${blank ? `, ${blank} without reps` : ""}</p>${any ? `<table class="tbl" style="margin:12px 0"><tbody>${Object.entries(by).map(([p, v]) => `<tr><td>${BODY[p][0]}</td><td class="r">${v} sets</td></tr>`).join("")}</tbody></table><p class="lab">Compared with the plan</p><p class="s dim">${[n < total() ? `${plural(total() - n, "set")} not done.` : "Every set done.", ...Object.entries(s.swap).filter(([, b]) => s.done.some(d => d.n === b)).map(([a, b]) => `${esc(b)} instead of ${X[a].n}.`)].join(" ")}</p><p class="lab"><label for="note">Anything to remember?</label></p><textarea id="note" data-in="note" placeholder="Optional">${esc(s.note)}</textarea>` : ""}<div style="margin-top:12px">${btn("save", any ? "Save workout" : "Close", "btn main")}</div><p class="msg" role="status">${esc(s.msg)}</p>${btn("back", "Back to the workout", "btn plain wide")}`;
}
function free() {
  const c = CARDIO.find(k => NAME[k] === s.f), chips = [...Object.keys(FREE), ...CARDIO.map(k => NAME[k])], some = s.done.length || s.cardio.length || s.note.trim(), field = (k, l, ph = "Optional") => `<label>${l}<input class="in" data-in="${k}" inputmode="decimal" value="${esc(s[k])}" placeholder="${ph}"></label>`;
  return header("Just log", "No plan, your order", btn("leave", some ? "Save" : "Close", "btn plain")) + `<div class="scr"><div class="card"><h4>What did you do?</h4><p class="s dim">It counts in the stats like any workout.</p><div class="pick">${chips.map(n => btn("f:" + n, n, "chip", `aria-pressed="${s.f === n}"`)).join("")}${btn("f:other", "Other…", "chip", `aria-pressed="${s.f === "other"}"`)}</div>${s.f === "other" ? `<input class="in" data-in="other" aria-label="Name of the exercise" placeholder="Its name" value="${esc(s.other)}"><p class="s dim" style="margin-top:4px">Kept in your log, but not counted for a muscle.</p>` : ""}
    ${c ? `<div class="fields">${field("km", "Distance, km")}${field("min", "Time, minutes")}</div>` : `<div class="lab">Reps</div><div class="chips ${s.all ? "all" : ""}">${(s.all ? Array.from({ length: 28 }, (_, i) => i + 1) : [6, 7, 8, 9, 10, 11, 12]).map(n => btn("reps:" + n, n, "chip", `aria-pressed="${s.reps === n}"`)).join("")}</div>${s.all ? "" : btn("all", "Another number", "btn plain wide", 'style="margin-top:6px"')}<div class="fields">${field("fw", "Weight, lb")}</div>`}
    <div style="margin-top:12px">${btn(c ? "addcardio:" + c : "addset", c ? `Add this ${NAME[c].toLowerCase()}` : "Add this set", "btn main")}</div><p class="msg" role="status">${esc(s.msg)}</p><div class="sets">${s.done.map((d, i) => `<div><span>Set ${i + 1}</span><span>${esc(d.n)} × ${d.reps}${d.w == null ? "" : `, ${d.w} lb`}</span>${btn("drop1:" + i, "Remove", "btn plain s")}</div>`).join("")}${s.cardio.map((q, i) => `<div><span></span><span>${cardioText(q)}</span>${btn("dropc:" + i, "Remove", "btn plain s")}</div>`).join("")}</div></div><p class="lab"><label for="own">Or in your own words</label></p><textarea id="own" data-in="note" placeholder="For example: three easy routes, then stretching">${esc(s.note)}</textarea><div style="margin-top:12px">${btn("savefree", "Save workout", "btn main")}</div></div>`;
}

/* ---------- drawing, and what the buttons do ---------- */
let drawn = "";
function draw() {
  const a = document.activeElement, f = root.contains(a) && a.dataset.act, y = root.querySelector(".scr")?.scrollTop, at = [s.on, s.tab, s.phase, s.item, s.set, s.part].join();
  root.innerHTML = (s.on === "work" ? workout() : s.on === "free" ? free() : { log, plan: planScreen, stats }[s.tab]()) + (s.cloud ? cloudSheet() : "");
  if (drawn === at && y) root.querySelector(".scr").scrollTop = y; drawn = at;
  if (f) [...root.querySelectorAll("[data-act]")].find(b => b.dataset.act === f)?.focus({ preventScroll: true });
  document.title = `${s.on === "work" ? NAME[s.kind] : s.on === "free" ? "Just log" : TABS[s.tab]} · Fitness`;
  keep(); awake();
}
const keep = () => store.setDraft(s.on ? Object.fromEntries(KEPT.map(k => [k, s[k]])) : null);
let lock = null; // the screen stays on during a workout, where the phone allows it
async function awake() {
  try { if (s.on === "work" && s.phase !== "over" && !lock && !document.hidden) { lock = "asked"; lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } else if (s.on !== "work" && lock?.release) lock.release(); } catch { lock = null; }
}
const reset = o => Object.assign(s, structuredClone(NEW), { msg: "", picking: 0, cloud: false }, o);
function step(skip) { // on to the next set, exercise or the end
  s.reps = s.left = null; s.part = 0; s.few = 0; s.all = 0;
  if (skip || ++s.set >= it().sets) { const n = WORK().findIndex((w, i) => i !== s.item && count(i) < w.sets); if (n < 0) { s.phase = "over"; return; } s.item = n; s.set = count(n); }
}
function advance() { // the weight of the next set follows from this one
  if (it().kind !== "drop") for (const q of s.done.filter(o => o.i === s.item && o.set === s.set)) s.w[q.n] = nextW(X[q.k], q.w, q.reps, q.left ?? 0);
  step();
}
function record(k, sets, cardio) { // one workout, one row in the Sheet
  const at = new Date().toISOString();
  const ok = store.add({ at, event: "fitness", itemId: k, v: 1, day: iso(s.day0 ? new Date(s.day0) : new Date()), plan: planned(noon()) || "", sets, cardio, note: s.note.trim() });
  refresh(); return ok;
}
const after = ok => { if (ok) { reset({ on: "" }); s.tab = "log"; s.view = "list"; } else s.msg = "This phone's storage is full, so it was not saved. Free some space and press Save again."; };
function saveFree() {
  if (!s.done.length && !s.cardio.length && !s.note.trim()) { s.msg = "Add a set first, or write a line."; return; }
  const sum = { push: 0, pull: 0, legs: 0 }, side = { chest: "push", fdelt: "push", sdelt: "push", tlong: "push", tlat: "push", quads: "legs", hams: "legs", glutes: "legs", calves: "legs", lats: "pull", uback: "pull", rdelt: "pull", blong: "pull", bshort: "pull", brach: "pull" };
  for (const d of s.done) { const m = Object.entries(FREE[d.n] || {}).find(([, v]) => v === 1)?.[0]; if (side[m]) sum[side[m]]++; }
  const most = Object.entries(sum).sort((a, b) => b[1] - a[1])[0], k = most[1] ? most[0] : !s.done.length && s.cardio.length ? s.cardio[0].k : "free";
  after(record(k, s.done.map(d => ({ n: d.n, w: d.w, r: d.reps })), s.cardio));
}
const later = () => { s.sheet = ""; const n = WORK().findIndex((w, i) => i !== s.item && count(i) < w.sets); if (n >= 0) { s.item = n; s.set = count(n); s.part = 0; s.few = 0; s.phase = "ready"; } };
const setW = v => { const k = nameOf(id()); s.w[k] = v != null && isDrop() && s.part ? Math.round(v / .8 ** s.part / x().step) * x().step : v; };
const acts = {
  tab: v => { s.tab = v; s.undo = ""; if (location.hash.slice(1) !== v) history.pushState(null, "", "#" + v); }, view: v => s.view = v, stat: v => s.stat = v, by: v => { s.by = v; s.open = ""; }, open: v => s.open = s.open === v ? "" : v,
  month: v => s.month += +v, see: v => s.seen = s.seen === v ? "" : v, day1: v => { s.view = "list"; s.seen = v; },
  del: v => { store.remove(v, true); s.undo = v; refresh(); }, undo: () => { store.remove(s.undo, false); s.undo = ""; refresh(); },
  day: i => { const o = ["push", "pull", "legs", "run", "bike", "swim", "climb", null], t = iso(noon()), ps = structuredClone(plans()); let p = ps.at(-1); if (p.from !== t) ps.push(p = { from: t, days: [...p.days] }); p.days[i] = o[(o.indexOf(p.days[i]) + 1) % o.length]; store.setPlans(ps); },
  pick: () => s.picking = !s.picking, start: k => reset({ on: "work", kind: k, day0: Date.now() }), free: () => reset({ on: "free", day0: Date.now() }),
  plan: k => KIND(k) === "cardio" ? reset({ on: "free", f: NAME[k], day0: Date.now() }) : acts.start(k),
  f: v => { s.f = v; s.msg = ""; s.reps = null; s.fw = ""; }, all: () => s.all = 1,
  addset: () => { const n = s.f === "other" ? s.other.trim() : s.f; if (!n) s.msg = "Type its name first."; else if (!s.reps) s.msg = "Tap how many reps first."; else { s.done.push({ n, reps: s.reps, w: num(s.fw) }); s.msg = ""; } },
  addcardio: k => { s.cardio.push({ k, km: num(s.km), min: num(s.min) }); s.km = s.min = s.msg = ""; }, drop1: i => s.done.splice(+i, 1), dropc: i => s.cardio.splice(+i, 1),
  savefree: saveFree, leave: () => s.done.length || s.cardio.length || s.note.trim() ? saveFree() : reset({ on: "" }),
  w: v => setW(Math.max(0, (weight() ?? 0) + v * x().step)),
  go: v => { if (v !== undefined) { if (count(+v) < WORK()[v].sets) { s.item = +v; s.set = count(+v); s.part = 0; s.few = 0; s.phase = "ready"; s.reps = s.left = null; } } else { s.phase = "set"; s.begun = Date.now(); s.reps = s.left = null; s.late = 0; } },
  stop: () => { const end = s.part >= parts() - 1, k = id(); s.w[nameOf(k)] = baseW(k); s.done.push({ i: s.item, k, n: nameOf(k), set: s.set, w: weight(), reps: "?", left: null, last: end, drop: isDrop() && s.part > 0, label: isDrop() ? `Drop ${s.part + 1}` : `Set ${s.set + 1}${it().kind === "super" ? "AB"[s.part] : ""}` });
    s.few = 0; s.all = 0; s.reps = s.left = null; if (end) { s.base = restFor(x()); restOn(s.base); s.phase = "rest"; } else s.phase = "log"; },
  reps: n => { s.reps = +n; if (s.on !== "work") return; const d = last(); d.reps = +n; s.all = 0;
    if (s.phase === "due" || s.phase === "wait") { s.late = 1; if (X[d.k] && !d.drop && WORK()[d.i].kind !== "drop") s.w[d.n] = nextW(X[d.k], d.w, +n, d.left ?? 0); } if (s.phase === "log") acts.nextpart(); },
  nextpart: () => { s.part++; s.reps = s.left = null; s.all = 0; s.phase = "ready"; },
  left: n => { s.left = last().left = parseInt(n); if (s.phase === "rest") { const f = restFor(x(), s.left); s.until += (f - s.base) * 1000; s.base = f; s.full = Math.max(s.full, remains()); } },
  rest: v => { s.until = Math.max(Date.now() + 1000, s.until + v * 1000); s.full = Math.max(s.full, remains()); },
  next: () => { s.late = 0; if (s.phase === "rest") advance(); if (s.phase !== "over") s.phase = "ready"; },
  notyet: () => s.phase = "notyet", longer: () => { restOn(45); s.phase = "wait"; }, lighter: v => { s.w[nameOf(id())] = +v; s.phase = "ready"; }, fewer: () => { s.few = 1; s.phase = "ready"; }, enough: () => { step(true); if (s.phase !== "over") s.phase = "ready"; },
  later, sheet: v => { s.sheet = v; s.zone = ""; }, zone: v => s.zone = v, swap: v => { const k = id(); if (v === X[k].n) delete s.swap[k]; else s.swap[k] = v; s.sheet = ""; },
  end: () => { if (s.phase === "rest") advance(); s.phase = "over"; }, back: () => { s.phase = "ready"; s.msg = ""; },
  save: () => s.done.length ? after(record(s.kind, s.done.map(d => ({ x: d.k, n: d.n, w: d.w, r: d.reps === "?" ? null : d.reps, l: d.left, ...(d.drop ? { d: 1 } : {}) })), [])) : reset({ on: "" }),
  cloud: () => { s.cloud = !s.cloud; s.msg = ""; }, look: v => { store.setLook(v); look(); }, syncnow: () => { store.sync(); },
  pin: async () => { const p = root.querySelector("#pin").value.trim(); s.msg = "Checking…"; draw(); try { s.msg = await store.connect(p) ? "Connected." : "That PIN isn't right. Try again."; } catch { s.msg = "No connection. Try again when you have internet."; } draw(); },
  copy: () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([store.copy()], { type: "application/json" })); a.download = `fitness-${iso(noon())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); },
};
const look = () => { const k = store.look(); document.documentElement.dataset.look = k; document.querySelector("meta[name=theme-color]").content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim(); };
const act = e => {
  const b = e.target.closest?.("[data-act]"); if (!b || e.type === "keydown" && !(b.tagName === "g" && (e.key === "Enter" || e.key === " "))) return;
  e.preventDefault(); const i = b.dataset.act.indexOf(":"); i < 0 ? acts[b.dataset.act]() : acts[b.dataset.act.slice(0, i)](b.dataset.act.slice(i + 1)); draw();
};
root.addEventListener("click", act); root.addEventListener("keydown", act);
root.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "pin") acts.pin(); if (e.key === "Escape" && (s.sheet || s.cloud)) { s.sheet = ""; s.cloud = false; draw(); } });
root.addEventListener("input", e => { const k = e.target.dataset.in; if (!k) return; if (k === "weight") { const v = num(e.target.value); setW(v); root.querySelector("[data-cur]").textContent = v == null ? "your weight" : lb(weight()); } else s[k] = e.target.value; keep(); });
// The clock counts from the time it started, so it is right after the phone was locked
function tick() {
  if (s.on !== "work") return; const c = root.querySelector("[data-clock]");
  if (s.phase === "set" && c) c.textContent = mmss(passed());
  if (s.phase === "rest" || s.phase === "wait") {
    const t = remains();
    if (t <= 0) { if (s.phase === "rest") advance(); if (s.phase !== "over") { s.phase = "due"; s.late = last().reps === "?" ? 1 : 0; } navigator.vibrate?.([200, 100, 200]); draw(); }
    else if (c) { c.textContent = mmss(t); const b = root.querySelector("[data-bar]"); if (b) b.style.width = 100 * t / s.full + "%"; }
  }
}
setInterval(tick, 500);
let day = iso(noon());
document.addEventListener("visibilitychange", () => { if (document.hidden) return; if (day !== iso(noon())) { day = iso(noon()); refresh(); if (!s.on) draw(); } tick(); awake(); });
addEventListener("popstate", () => { const h = location.hash.slice(1); s.tab = TABS[h] ? h : "log"; if (!s.on) draw(); });
// A save finished or another device's workouts came in: redraw, but never while something is being typed
store.onChange(data => { if (data) refresh(); const typing = /INPUT|TEXTAREA/.test(document.activeElement?.tagName || ""); if (!s.on && !typing) draw(); });
refresh(); look(); draw(); store.sync();
if ("serviceWorker" in navigator && location.hostname !== "localhost" || new URLSearchParams(location.search).has("sw")) navigator.serviceWorker.register("sw.js").catch(() => {});
