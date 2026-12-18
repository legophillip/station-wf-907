"use strict";
/* Station WF-907 — gamified study app for AD0-E907. All progress is kept in localStorage on the device. */

const KEY = "wf907-v1";
const EXAM = { total: 53, pass: 35, minutes: 106 };
const PASS_RATE = EXAM.pass / EXAM.total;           // 0.66
const INTERVALS = [0, 1, 2, 4, 8, 16, 32];           // Leitner box -> days until due
const MISSION_SIZE = 10;
// Question difficulty unlocked per rank index: short questions first, scenarios later.
const UNLOCKS = [{ rank: 0, d: 1, label: "Short questions" }, { rank: 2, d: 2, label: "Scenario questions" }, { rank: 4, d: 3, label: "Hard scenarios (★★★)" }];
const RANKS = [
  [0, "Cadet"], [150, "Requestor"], [400, "Contributor"], [800, "Planner"],
  [1400, "Group Admin"], [2200, "System Admin"], [3200, "Core Developer Expert"],
];

/* ---------- sprites (12x12 pixel art) ---------- */
const PAL = { k: "#05061a", w: "#eef1ff", r: "#ff4d5e", y: "#ffd600", c: "#00e5ff", m: "#ff40a0", p: "#9b5cff",
  g: "#3dff8b", o: "#ff9a3d", t: "#19c2b0", s: "#8d93b5", b: "#3b5bdb", d: "#5a3d9b", h: "#c9d4ff" };
const SPRITES = {
  ship:    ["....cc......", "...cwwc.....", "...cwbc.....", "..cwwwwc....", "..cwbbwc....", ".mcwwwwcm...", ".mmcwwcmm...", ".mm.yy.mm...", "....yy......", "...y..y.....", "............", "............"],
  kraken:  ["...pppppp...", "..pppppppp..", ".pppppppppp.", ".ppwkppwkpp.", ".pppppppppp.", ".pppprrpppp.", "..pppppppp..", ".pp.pp.pp.p.", "p..p.p..p..p", "p.p..p.p..p.", ".p..p...p.p.", "............"],
  gremlin: ["g..........g", "gg.gggggg.gg", ".gggggggggg.", ".gyyggggyyg.", ".gykggggkyg.", ".gggggggggg.", ".ggwkwkwkgg.", "..gggggggg..", "...gg..gg...", "..ggg..ggg..", "............", "............"],
  ogre:    ["...oooooo...", "..oooooooo..", ".oowwoowwoo.", ".oowkoowkoo.", ".oooooooooo.", "oooowwwwoooo", "ooowkwwkwooo", ".oooooooooo.", "..oo.oo.oo..", "..oo.oo.oo..", ".ooo....ooo.", "............"],
  ghost:   ["...wwwwww...", "..wwwwwwww..", ".wwwwwwwwww.", ".wwkkwwkkww.", ".wwkkwwkkww.", ".wwwwwwwwww.", ".wwwwkkwwww.", ".wwwwwwwwww.", ".wwwwwwwwww.", ".ww.ww.ww.w.", ".w...w...w..", "............"],
  hydra:   ["t....t....t.", "tt..ttt..tt.", "tyt.tyt.tyt.", "ttt.ttt.ttt.", ".t...t...t..", ".tt..t..tt..", "..tt.t.tt...", "...ttttt....", "..ttttttt...", ".ttttttttt..", ".tt.....tt..", "............"],
  golem:   ["...ssssss...", "..sssssss s.", "..sycssycs..", "..ssssssss..", "ssssssssssss", "ss.ssbbss.ss", "ss.ssbbss.ss", "ss.ssssss.ss", "...ss..ss...", "...ss..ss...", "..sss..sss..", "............"],
  yeti:    ["...hhhhhh...", "..hhhhhhhh..", ".hhbbhhbbhh.", ".hhbkhhbkhh.", ".hhhhhhhhhh.", ".hhhwwwwhhh.", "hhhhhhhhhhhh", "hh.hhhhhh.hh", "hh.hhhhhh.hh", "...hh..hh...", "..hhh..hhh..", "............"],
};
/* Companion critters ("Stationlings"): 3 species x 3 evolution stages. */
Object.assign(SPRITES, {
  voltpup:  ["............", "............", "...c....c...", "..cc....cc..", "..cccccccc..", ".ccwkccwkcc.", ".cccccccccc.", "..ccckkccc..", "...cccccc..y", "..cccccccyy.", "..c.c..c.c..", "............"],
  voltwolf: ["..c......c..", "..cc....cc..", ".ccc....ccc.", ".cccccccccc.", "ccwkccccwkcc", "cccccccccccc", ".cccwwwwccc.", "..cccccccc.y", ".bcccccccbyy", ".bccccccccby", ".cc.cc.cc.c.", ".cc.cc.cc.c."],
  voltaris: ["y.c..yy..c.y", "yycc.yy.ccyy", ".yccyyyyccy.", ".cccccccccc.", "ccwkccccwkcc", "cccccccccccc", "ycccwwwwcccy", "yycccccccyy.", ".bcccyycccb.", "bbccccccccbb", ".cc.cc.cc.c.", "bcc.cc.cc.cb"],
  nebkit:   ["............", "............", "..m......m..", "..mm....mm..", "..mmmmmmmm..", ".mmwkmmwkmm.", ".mmmmmmmmmm.", "..mmmrrmmm..", "...mmmmmm.p.", "..mmmmmmmpp.", "..m.m..m.m..", "............"],
  nebulynx: [".m........m.", ".mm......mm.", ".mmm....mmm.", ".mmmmmmmmmm.", "mmwkmmmmwkmm", "mpmmmmmmmmpm", ".mmmmrrmmmm.", "..mmmmmmmm.p", ".pmmmmmmmmpp", ".pmmmmmmmmp.", ".mm.mm.mm.m.", "pmm.mm.mm.m."],
  nebulion: ["p.m.wppw.m.p", "ppmmpppp.mpp", ".pmmmmmmmmp.", "pmmmmmmmmmmp", "mmwkmmmmwkmm", "mpmmmmmmmmpm", "pmmmmrrmmmmp", "ppmmmmmmmmpp", ".pmmmwwmmmp.", "ppmmmmmmmmpp", ".mm.mm.mm.m.", "pmm.mm.mm.mp"],
  fizzle:   ["............", "......y.....", ".....yo.....", "....yooy....", "....oyyo....", "...owkwko...", "...oooooo...", "...ooyyoo...", "....oooo....", ".....oo.....", "....o..o....", "............"],
  blazewing:["......y.....", ".....yoy....", "....yooy....", "r..oyyyyo..r", "rr.owkwkooor", "rrooooooooor", ".rroooyyoorr", "..rooooooor.", "....oyyoo...", ".....oo.....", "....oo.oo...", "...oo...oo.."],
  solarix:  ["y....yy....y", "yy..yooy..yy", ".yyyoyyoyyy.", "rr.oyyyyo.rr", "rrrowkwkoorr", "rroooooooorr", "rrooowwooorr", ".rrooyyoorr.", "..rrooooorr.", "...ryooyr...", "....oo.oo...", "...yy...yy.."],
});
const SPECIES = {
  volt:  { stages: ["voltpup", "voltwolf", "voltaris"], names: ["Voltpup", "Voltwolf", "Voltaris"], type: "Spark", blurb: "A loyal circuit pup. Fast learner, loves streaks." },
  neb:   { stages: ["nebkit", "nebulynx", "nebulion"], names: ["Nebkit", "Nebulynx", "Nebulion"], type: "Cosmic", blurb: "A curious nebula kitten. Purrs at good reports." },
  fizz:  { stages: ["fizzle", "blazewing", "solarix"], names: ["Fizzle", "Blazewing", "Solarix"], type: "Solar", blurb: "A tiny star spark. Burns brighter with every boss." },
};
const EVOLVE_AT = [10, 25];                                   // levels where the companion evolves
const STATS = { 1: "Authority", 2: "Intake", 3: "Strategy", 4: "Focus", 5: "Insight", 6: "Method", 7: "Charisma" };
const petLevel = xp => Math.min(60, 1 + Math.floor(Math.sqrt(xp / 12)));   // Lv L needs 12*(L-1)^2 XP
const petXpFor = L => 12 * (L - 1) ** 2;
const petStage = L => EVOLVE_AT.filter(l => L >= l).length;
function sprite(name, px = 48) {
  const rows = SPRITES[name] || SPRITES.ship;
  let rects = "";
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch]) rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[ch]}"/>`; }));
  return `<svg width="${px}" height="${px}" viewBox="0 0 12 12" shape-rendering="crispEdges">${rects}</svg>`;
}
const petSprite = (px = 64) => S.pet ? sprite(SPECIES[S.pet.species].stages[petStage(petLevel(S.xp))], px) : "";
const petSpecies = () => S.pet ? SPECIES[S.pet.species].names[petStage(petLevel(S.xp))] : "";

/* ---------- state ---------- */
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const weekOf = d => Math.floor((d + 3) / 7);
function freshState() {
  return { xp: 0, cards: {}, read: {}, log: [], breaches: [], flags: {}, bosses: {}, sound: true, pet: null, path: {},
    streak: { count: 0, last: null, freezes: 1, freezeWeek: weekOf(today()) }, missionDay: null, created: today() };
}
let S = load();
function load() {
  try { return Object.assign(freshState(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch { return freshState(); }
}
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }

let BANK = null, Q = {}, L = {}, session = null, timerHandle = null;

/* ---------- helpers ---------- */
const $ = sel => document.querySelector(sel);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pct = x => Math.round(x * 100);
const section = n => BANK.sections.find(s => s.n === n);
const maxDifficulty = () => { const r = rankFor(S.xp).i; return UNLOCKS.filter(u => r >= u.rank).pop().d; };
const unlocked = q => q.difficulty <= maxDifficulty();
const nextUnlock = () => UNLOCKS.find(u => u.d > maxDifficulty());
const qsOf = (n, all = false) => BANK.questions.filter(q => q.section === n && (all || unlocked(q)));
const learnOf = n => BANK.learn.filter(c => c.section === n);
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.style.display = "block";
  clearTimeout(toast.h); toast.h = setTimeout(() => (t.style.display = "none"), 2200);
}
let actx = null;
function beep(kind) {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const notes = { good: [660, 990], bad: [220, 160], level: [523, 659, 784, 1046], win: [392, 523, 659, 784, 1046] }[kind];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * 0.09;
      o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(0.06, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
      o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.13);
    });
  } catch { /* audio is optional */ }
}

/* ---------- progress maths ---------- */
function rankFor(xp) {
  let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++;
  const next = RANKS[i + 1];
  return { i, name: RANKS[i][1], floor: RANKS[i][0], next: next ? next[0] : null, nextName: next ? next[1] : null };
}
// Estimated chance of answering a section question right: recent accuracy, pulled toward guessing (25%) when there is little data.
function sectionAcc(n) {
  const recent = S.log.filter(l => l.s === n && (Q[l.id]?.difficulty || 2) >= 2).slice(-25);
  const ok = recent.filter(l => l.ok).length, k = 5;
  return (ok + 0.25 * k) / (recent.length + k);
}
const examAnswers = () => S.log.filter(l => (Q[l.id]?.difficulty || 2) >= 2).length;
function predicted() {
  return Math.round(BANK.sections.reduce((sum, s) => sum + EXAM.total * s.weight / 100 * sectionAcc(s.n), 0));
}
function mastery(qs) {
  if (!qs.length) return 0;
  return qs.reduce((m, q) => m + Math.min((S.cards[q.id]?.box || 0), 5) / 5, 0) / qs.length;
}
function streakNow() {
  const st = S.streak, d = today();
  if (st.freezeWeek !== weekOf(d)) { st.freezes = 1; st.freezeWeek = weekOf(d); }
  if (st.last == null) return 0;
  const gap = d - st.last;
  return gap <= 1 || (gap === 2 && st.freezes > 0) ? st.count : 0;
}
function bumpStreak() {
  const st = S.streak, d = today();
  streakNow();
  if (st.last === d) return false;
  const gap = st.last == null ? 99 : d - st.last;
  if (gap === 1) st.count++;
  else if (gap === 2 && st.freezes > 0) { st.freezes--; st.count++; toast("Streak freeze used ❄"); }
  else st.count = 1;
  st.last = d; return true;
}
const isDue = q => S.cards[q.id] && S.cards[q.id].due <= today();
const dueCount = () => BANK.questions.filter(q => unlocked(q) && isDue(q)).length;

/* ---------- picking questions ---------- */
function pickMission(pool = BANK.questions.filter(unlocked), size = MISSION_SIZE) {
  const due = pool.filter(isDue).sort((a, b) => S.cards[a.id].due - S.cards[b.id].due || S.cards[a.id].box - S.cards[b.id].box);
  const picked = due.slice(0, Math.ceil(size * 0.7));
  // New cards: favour sections where the exam weight is high and accuracy is low.
  // Unread briefings first and easy before hard, so new topics are learned before they are tested.
  const fresh = shuffle(pool.filter(q => !S.cards[q.id])).sort((a, b) => a.difficulty - b.difficulty);
  const need = s => s.weight * (1 - sectionAcc(s.n)) * (0.6 + Math.random() * 0.8);
  while (picked.length < size && fresh.length) {
    const order = BANK.sections.slice().sort((a, b) => need(b) - need(a)).map(s => s.n);
    const idx = order.map(n => fresh.findIndex(q => q.section === n)).find(i => i >= 0);
    picked.push(fresh.splice(idx, 1)[0]);
  }
  if (picked.length < size) {
    const rest = pool.filter(q => !picked.includes(q)).sort((a, b) => (S.cards[a.id]?.box || 0) - (S.cards[b.id]?.box || 0));
    picked.push(...rest.slice(0, size - picked.length));
  }
  return shuffle(picked);
}
function pickMock() {
  const out = [];
  let counts = BANK.sections.map(s => ({ n: s.n, c: Math.round(EXAM.total * s.weight / 100) }));
  counts.forEach(({ n, c }) => out.push(...shuffle(qsOf(n, true).filter(q => q.difficulty >= 2)).slice(0, c)));
  return shuffle(out);
}

/* ---------- recording answers ---------- */
function record(q, ok) {
  const c = S.cards[q.id] || { box: 0, due: today(), right: 0, wrong: 0 };
  const wasBreach = S.breaches.includes(q.id);
  if (ok) { c.box = Math.min(c.box + 1, INTERVALS.length - 1); c.right++; }
  else { c.box = 0; c.wrong++; }
  c.due = today() + INTERVALS[c.box]; c.last = Date.now();
  S.cards[q.id] = c;
  S.log.push({ id: q.id, s: q.section, ok, t: Date.now() });
  if (S.log.length > 3000) S.log = S.log.slice(-3000);
  if (ok && wasBreach) S.breaches = S.breaches.filter(id => id !== q.id);
  if (!ok && !S.breaches.includes(q.id)) S.breaches.push(q.id);
  if (ok && S.pet) S.pet.stats[q.section] = (S.pet.stats[q.section] || 0) + (session?.mode === "train" ? 2 : 1);
  let xp = ok ? 10 + (q.difficulty === 3 ? 5 : 0) + (wasBreach ? 5 : 0) : 0;
  addXp(xp);
  return xp;
}
function addXp(n) {
  const before = rankFor(S.xp).i, lvBefore = petLevel(S.xp); S.xp += n;
  const after = rankFor(S.xp), lv = petLevel(S.xp);
  if (S.pet && lv > lvBefore) {
    const evolved = petStage(lv) > petStage(lvBefore), sp = SPECIES[S.pet.species];
    if (evolved) S.pet.evolvePending = { from: sp.names[petStage(lvBefore)], to: sp.names[petStage(lv)] };
    setTimeout(() => { toast(`${S.pet.name} reached Lv ${lv}!${evolved ? " Something is happening…" : ""}`); beep("level"); }, 900);
  }
  if (after.i > before) {
    const u = UNLOCKS.find(x => x.rank === after.i);
    setTimeout(() => { toast("Rank up: " + after.name + "!" + (u ? " Unlocked: " + u.label : "")); beep("level"); }, 400);
  }
  save();
}

/* ---------- sessions ---------- */
function start(mode, opts = {}) {
  let queue, title, timeLimit = null, boss = null;
  if (mode === "mission") { queue = pickMission(); title = S.missionDay === today() ? "Bonus round" : "Daily mission"; }
  else if (mode === "deck") { queue = pickMission(qsOf(opts.n)); title = section(opts.n).deck; }
  else if (mode === "breach") { queue = shuffle(S.breaches.map(id => Q[id]).filter(q => q && unlocked(q))).slice(0, MISSION_SIZE); title = "Hull breaches"; }
  else if (mode === "boss") {
    queue = shuffle(qsOf(opts.n)).slice(0, 10); const s = section(opts.n);
    title = "Boss: " + s.boss; boss = { n: opts.n, hp: queue.length, max: queue.length };
  } else if (mode === "topic") {
    queue = topicQuiz(opts.n, opts.o); title = `S${opts.n}.${opts.o} ${section(opts.n).topics[opts.o - 1]}`;
  } else if (mode === "train") {
    queue = pickMission(qsOf(opts.n), 5); title = `Training: ${STATS[opts.n]}`;
  } else if (mode === "mock") { queue = pickMock(); title = "Final boss: mock exam"; timeLimit = Date.now() + queue.length * 2 * 60000; }
  if (!queue.length) { toast("No cards here yet"); return; }
  session = { mode, title, queue, idx: 0, results: [], requeued: new Set(), timeLimit, boss, earned: 0, n: opts.n, o: opts.o };
  showQuestion();
}
function current() { return session.queue[session.idx]; }

function briefingHtml(c, i, total) {
  const s = section(c.section);
  return `<div class="small dim">📖 Briefing${total ? ` ${i + 1}/${total}` : ""} · ${esc(s.deck)} · S${s.n}</div>
    <div class="panel pop"><h1 style="text-transform:none">${esc(c.term)}</h1><div class="prompt">${esc(c.plain)}</div>
    <div class="small dim pixel" style="margin-top:10px">Adobe wording</div>
    <blockquote>“${esc(c.fact)}”<div class="small"><a href="${esc(c.url)}" target="_blank" rel="noopener">Source: ${esc(c.source)} ↗</a></div></blockquote></div>`;
}
function markRead(c) { if (!S.read[c.id]) { S.read[c.id] = today(); addXp(3); } }
function showQuestion() {
  const q = current();
  const brief = q.learn && L[q.learn];
  if (brief && !S.read[brief.id] && !session.briefed) {
    session.briefed = true;
    $("#app").innerHTML = `<div class="qhead"><button class="btn ghost" style="width:auto;margin:0" data-act="quit">✕ Quit</button><span>${esc(session.title)}</span><span>${session.idx + 1}/${session.queue.length}</span></div>
      <p class="small dim">New topic: read this first, then answer a short question about it.</p>${briefingHtml(brief)}${flagHtml(brief.id)}
      <div class="sticky"><button class="btn primary" data-act="gotit">Got it ▶ (+3 XP)</button></div>`;
    window.scrollTo(0, 0); return;
  }
  session.briefed = false;
  if (brief) markRead(brief);
  session.order = shuffle(q.options.map((_, i) => i));
  session.sel = new Set(); session.answered = false;
  const multi = q.answer.length > 1;
  const s = section(q.section);
  const b = session.boss;
  $("#app").innerHTML = `
    <div class="qhead"><button class="btn ghost" style="width:auto;margin:0" data-act="quit">✕ Quit</button>
      <span>${esc(session.title)}</span><span>${session.idx + 1}/${session.queue.length}${session.timeLimit ? ` · <b class="timer" id="timer"></b>` : ""}</span></div>
    ${session.mode === "train" && S.pet ? `<div class="boss" id="petbox">${petSprite(80)}<div class="small dim">${esc(S.pet.name)} trains ${esc(STATS[s.n])} · ${S.pet.stats[s.n] || 0}</div></div>` : ""}
    ${b ? `<div class="boss" id="bossbox">${S.pet ? `<span class="petfight" id="petfight">${petSprite(56)}</span>` : ""}${sprite(s.sprite, 96)}<div class="bar red"><i style="width:${pct(b.hp / b.max)}%"></i></div><div class="small dim">${esc(s.boss)} · HP ${b.hp}/${b.max}</div></div>` : ""}
    <div class="small dim">${esc(s.deck)} · S${s.n} · ${q.type === "duel" ? "Word duel" : q.type === "multi" ? "Choose two" : "Scenario"} · ${"★".repeat(q.difficulty)}</div>
    <div class="prompt">${esc(q.prompt)}</div>
    <div id="opts">${session.order.map((oi, k) => `<button class="opt" data-act="opt" data-i="${oi}"><span class="k">${"ABCDE"[k]}</span><span class="grow">${esc(q.options[oi])}<span class="why"></span></span></button>`).join("")}</div>
    <div id="after"></div>
    <div class="sticky"><button class="btn primary" id="check" data-act="check" disabled>${multi ? "Check (pick 2)" : "Check"}</button></div>`;
  tickTimer();
  window.scrollTo(0, 0);
}
function tickTimer() {
  clearInterval(timerHandle);
  if (!session?.timeLimit) return;
  const upd = () => {
    const left = Math.max(0, session.timeLimit - Date.now()), el = $("#timer");
    if (el) el.textContent = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, "0")}`;
    if (!left) { clearInterval(timerHandle); toast("Time is up!"); finish(); }
  };
  upd(); timerHandle = setInterval(upd, 1000);
}
function toggleOpt(i) {
  if (session.answered) return;
  const q = current(), multi = q.answer.length > 1;
  if (multi) { session.sel.has(i) ? session.sel.delete(i) : session.sel.size < 2 && session.sel.add(i); }
  else session.sel = new Set([i]);
  document.querySelectorAll(".opt").forEach(b => b.classList.toggle("sel", session.sel.has(+b.dataset.i)));
  $("#check").disabled = session.sel.size !== q.answer.length;
}
function check() {
  const q = current();
  if (session.answered) return next();
  session.answered = true;
  const ok = q.answer.length === session.sel.size && q.answer.every(a => session.sel.has(a));
  const firstTry = !session.requeued.has(q.id);
  const xp = firstTry ? record(q, ok) : (ok ? 0 : 0);
  if (firstTry) session.results.push({ id: q.id, ok, chosen: [...session.sel] });
  session.earned += xp;
  if (session.mode === "mock") { beep(ok ? "good" : "bad"); return next(); }    // exam mode: no feedback until the end
  beep(ok ? "good" : "bad");
  if (session.boss && ok) { session.boss.hp--; const bb = $("#bossbox"); bb.classList.add("hit"); bb.querySelector("i").style.width = pct(session.boss.hp / session.boss.max) + "%"; bb.querySelector(".small").textContent = `${section(q.section).boss} · HP ${session.boss.hp}/${session.boss.max}`;
    if (S.pet) { const mv = S.pet.moves.length ? S.pet.moves[Math.floor(Math.random() * S.pet.moves.length)] : "Ping"; const pf = $("#petfight"); if (pf) { pf.classList.remove("lunge"); void pf.offsetWidth; pf.classList.add("lunge"); } toast(`${S.pet.name} used ${mv}!`); } }
  if (session.mode === "train" && ok && S.pet) { $("#petbox")?.classList.add("hit"); const t = $("#petbox .small"); if (t) t.textContent = `${S.pet.name} trains ${STATS[q.section]} · ${S.pet.stats[q.section]} (+2)`; }
  // Wrong answers in practice modes come back once at the end of the session.
  if (!ok && ["mission", "deck", "breach", "topic", "train"].includes(session.mode) && firstTry) { session.queue.push(q); session.requeued.add(q.id); }
  document.querySelectorAll(".opt").forEach(b => {
    const i = +b.dataset.i, right = q.answer.includes(i);
    b.classList.add(right ? (session.sel.has(i) ? "right" : "missed") : session.sel.has(i) ? "wrong" : "x");
    if (!right && q.distractors[i]) b.querySelector(".why").textContent = q.distractors[i];
  });
  $("#after").innerHTML = `
    <div class="verdict ${ok ? "pass" : "fail"} pop">${ok ? `✔ Correct${xp ? ` +${xp} XP` : ""}` : "✖ Not quite"}</div>
    <div>${esc(q.explain)}</div>
    <blockquote>“${esc(q.quote)}”<div class="small"><a href="${esc(q.url)}" target="_blank" rel="noopener">Source: ${esc(q.source)} ↗</a></div></blockquote>
    ${flagHtml(q.id)}`;
  $("#check").disabled = false;
  $("#check").textContent = session.idx + 1 < session.queue.length ? "Next ▶" : "Finish ▶";
}
function next() {
  if (session.idx + 1 < session.queue.length) { session.idx++; showQuestion(); }
  else finish();
}
function finish() {
  clearInterval(timerHandle);
  const r = session.results, right = r.filter(x => x.ok).length, total = r.length || 1;
  let lines = [], bonus = 0;
  if (session.mode === "mission") {
    if (S.missionDay !== today()) { S.missionDay = today(); bonus += 25; if (bumpStreak()) lines.push(`🔥 Streak: ${S.streak.count} day${S.streak.count > 1 ? "s" : ""}`); }
  }
  if (session.mode === "boss") {
    const won = right / total >= PASS_RATE, n = session.boss.n, s = section(n);
    const bs = S.bosses[n] = S.bosses[n] || { wins: 0, tries: 0 };
    bs.tries++;
    if (won) { bs.wins++; bonus += 100; lines.push(`${esc(s.boss)} defeated! (${Math.min(bs.wins, 2)}/2 wins)`); if (bs.wins === 2) { bonus += 200; lines.push(`🛠 ${esc(s.deck)} repaired!`); } }
    else lines.push(`${esc(s.boss)} survived. You need ${pct(PASS_RATE)}% to win.`);
  }
  let after = `<button class="btn primary" data-act="home">Back to the station</button>`;
  if (session.mode === "topic") {
    const { n, o } = session, key = `${n}-${o}`, ratio = right / total, prev = S.path[key];
    const stars = ratio >= 1 ? 3 : ratio >= 0.8 ? 2 : ratio >= PASS_RATE ? 1 : 0;
    if (stars) {
      const first = !prev?.done;
      S.path[key] = { done: true, stars: Math.max(stars, prev?.stars || 0), day: today() };
      lines.push(`${"★".repeat(stars)}${"☆".repeat(3 - stars)} Topic cleared!`);
      if (first) { bonus += 30; lines.push("+30 XP topic bonus");
        const mv = section(n).topics[o - 1]; if (S.pet && !S.pet.moves.includes(mv)) { S.pet.moves.push(mv); lines.push(`${esc(S.pet.name)} learned the move <b>${esc(mv)}</b>!`); } }
    } else lines.push(`You need ${pct(PASS_RATE)}% to clear this topic. Read the cards again and retry.`);
    const nx = nextTopic();
    after = `${stars && nx ? `<button class="btn primary" data-act="topic" data-n="${nx.n}" data-o="${nx.o}">Next topic ▶<span class="sub">S${nx.n}.${nx.o} ${esc(section(nx.n).topics[nx.o - 1])}</span></button>` : ""}
      ${stars ? "" : `<button class="btn primary" data-act="lesson" data-n="${n}" data-o="${o}" data-i="0">📖 Read the lesson again</button>`}
      <button class="btn" data-act="path">🗺 Back to the path</button>`;
  }
  if (session.mode === "train" && S.pet) {
    lines.push(`${petSprite(72)}<br>${esc(S.pet.name)}'s ${esc(STATS[session.n])} is now <b>${S.pet.stats[session.n] || 0}</b>`);
    after = `<button class="btn primary" data-act="train" data-n="${session.n}">Train again ▶</button><button class="btn" data-act="pet">◀ ${esc(S.pet.name)}</button>`;
  }
  if (bonus) addXp(bonus);
  save();
  const won = right / total >= PASS_RATE;
  beep(won ? "win" : "bad");
  let review = "";
  if (session.mode === "mock") {
    const scaled = Math.round(right / total * EXAM.total);
    lines.unshift(`<div class="score ${scaled >= EXAM.pass ? "pass" : "fail"}">${scaled}/${EXAM.total}</div><div class="dim small">Pass mark ${EXAM.pass}/${EXAM.total}${total < EXAM.total ? ` · scaled from ${right}/${total} (the bank is still growing)` : ""}</div>`);
    const per = BANK.sections.map(s => { const rs = r.filter(x => Q[x.id].section === s.n); return rs.length ? `<div class="row small"><span class="grow">S${s.n} ${esc(s.deck)}</span><b>${rs.filter(x => x.ok).length}/${rs.length}</b></div>` : ""; }).join("");
    review = `<div class="panel">${per}</div>` + r.filter(x => !x.ok).map(x => { const q = Q[x.id]; return `<div class="panel small"><b>${esc(q.prompt)}</b><div class="pass">✔ ${q.answer.map(a => esc(q.options[a])).join(" + ")}</div><div class="fail">✖ ${x.chosen.map(a => esc(q.options[a])).join(" + ") || "(no answer)"}</div><div class="dim">${esc(q.explain)}</div><a href="${esc(q.url)}" target="_blank" rel="noopener">Source ↗</a></div>`; }).join("");
  }
  $("#app").innerHTML = `
    <h1 class="center">${esc(session.title)}</h1>
    <div class="panel center pop">
      ${session.mode !== "mock" ? `<div class="score">${right}/${r.length}</div>` : ""}
      ${lines.map(l => `<div>${l}</div>`).join("")}
      <div class="pixel" style="color:var(--yellow);margin-top:8px">+${session.earned + bonus} XP</div>
    </div>
    ${review}
    ${after}`;
  session = null;
}

/* ---------- study mode: read briefings one by one ---------- */
function study(n, i = 0) {
  const cards = learnOf(n);
  if (!cards.length) { toast("No briefings for this deck yet"); return; }
  i = Math.max(0, Math.min(i, cards.length - 1));
  markRead(cards[i]);
  $("#app").innerHTML = `<button class="btn ghost" data-act="deck" data-n="${n}">◀ ${esc(section(n).deck)}</button>
    ${briefingHtml(cards[i], i, cards.length)}${flagHtml(cards[i].id)}
    <div class="row sticky"><button class="btn grow" data-act="study" data-n="${n}" data-i="${i - 1}" ${i ? "" : "disabled"}>◀ Prev</button>
      ${i + 1 < cards.length ? `<button class="btn primary grow" data-act="study" data-n="${n}" data-i="${i + 1}">Next ▶</button>`
        : `<button class="btn primary grow" data-act="deckplay" data-n="${n}">Quiz me ▶</button>`}</div>`;
  window.scrollTo(0, 0);
}

/* ---------- flags + confirm (no prompt()/confirm(): iOS home-screen apps often suppress them) ---------- */
const FLAG_REASONS = ["Wrong answer", "Unclear wording", "Outdated", "Typo", "Too easy / too hard"];
function flagHtml(id) {
  const f = S.flags[id];
  return `<div class="flagbox" data-id="${esc(id)}"><button class="btn ghost" data-act="flagopen">${f ? "⚑ Flagged: " + esc(f) : "⚑ Flag this"}</button>
    <div class="flagform" hidden><div class="chips">${FLAG_REASONS.map(r => `<button class="chip" data-act="flagchip">${esc(r)}</button>`).join("")}</div>
      <textarea class="flagtext" rows="2" placeholder="What is wrong? (optional)">${esc(f || "")}</textarea>
      <div class="row"><button class="btn primary grow" data-act="flagsave">Save flag</button>${f ? `<button class="btn ghost grow" data-act="flagdel">Remove flag</button>` : ""}</div></div></div>`;
}
let pending = null;
function ask(text, yes) {
  pending = yes;
  $("#modal").innerHTML = `<div class="panel pop"><div class="prompt">${esc(text)}</div><div class="row"><button class="btn ghost grow" data-act="modalno">Cancel</button><button class="btn primary grow" data-act="modalyes">Yes</button></div></div>`;
  $("#modal").hidden = false;
}
const closeModal = () => { $("#modal").hidden = true; pending = null; };

/* ---------- learning path: one topic per exam objective, lesson cards then a quiz ---------- */
const topicCards = (n, o) => BANK.learn.filter(c => c.section === n && c.objective === o);
const topicDone = (n, o) => !!S.path[`${n}-${o}`]?.done;
const topicOpen = (n, o) => o === 1 || topicDone(n, o - 1);
function nextTopic() {
  for (const s of BANK.sections) for (let o = 1; o <= s.topics.length; o++) if (!topicDone(s.n, o) && topicOpen(s.n, o)) return { n: s.n, o };
  return null;
}
function topicQuiz(n, o) {
  const cards = topicCards(n, o).map(c => c.id);
  const all = BANK.questions.filter(q => q.section === n && q.objective === o && unlocked(q));
  const short = all.filter(q => q.learn).sort((a, b) => cards.indexOf(a.learn) - cards.indexOf(b.learn));
  const rest = shuffle(all.filter(q => !q.learn));
  return [...short.slice(0, 8), ...rest.slice(0, Math.max(2, 10 - short.length))].slice(0, 10);
}
function pathScreen() {
  const done = Object.values(S.path).filter(p => p.done).length, total = BANK.sections.reduce((a, s) => a + s.topics.length, 0), nx = nextTopic();
  $("#app").innerHTML = `<button class="btn ghost" data-act="home">◀ Station</button><h1>Learning path</h1>
    <div class="panel small"><div class="row"><span class="grow">${done}/${total} topics cleared</span><span class="dim">clear a topic with ${pct(PASS_RATE)}%</span></div><div class="bar green"><i style="width:${pct(done / total)}%"></i></div>
      <div class="dim" style="margin-top:6px">Each topic: read the lesson cards, then pass a short quiz. Every chapter is open, topics inside a chapter unlock in order.</div></div>
    ${BANK.sections.map(s => `<div class="chapter"><div class="row">${sprite(s.sprite, 36)}<div class="grow"><h2 style="margin:0">S${s.n} ${esc(s.deck)}</h2><div class="small dim">${esc(s.name)} · ${s.weight}%</div></div></div>
      <div class="trail">${s.topics.map((t, i) => {
        const o = i + 1, p = S.path[`${s.n}-${o}`], open = topicOpen(s.n, o), cur = nx && nx.n === s.n && nx.o === o;
        return `<button class="node ${p?.done ? "done" : open ? "open" : "locked"} ${cur ? "cur" : ""}" style="margin-left:${[0, 18, 36, 18][i % 4]}%" data-act="topic" data-n="${s.n}" data-o="${o}" ${open ? "" : "disabled"}>
          <span class="dot">${p?.done ? "✔" : open ? o : "🔒"}</span><span class="grow">${esc(t)}<span class="sub">${p?.done ? "★".repeat(p.stars) + "☆".repeat(3 - p.stars) : `${topicCards(s.n, o).length} card${topicCards(s.n, o).length === 1 ? "" : "s"}`}</span></span></button>`;
      }).join("")}</div></div>`).join("")}`;
  const c = document.querySelector(".node.cur"); if (c) c.scrollIntoView({ block: "center" });
}
function topicScreen(n, o) {
  const s = section(n), cards = topicCards(n, o), read = cards.filter(c => S.read[c.id]).length, p = S.path[`${n}-${o}`], qn = topicQuiz(n, o).length;
  $("#app").innerHTML = `<button class="btn ghost" data-act="path">◀ Path</button>
    <div class="small dim">S${n} ${esc(s.deck)} · topic ${o}/${s.topics.length}</div><h1 style="text-transform:none">${esc(s.topics[o - 1])}</h1>
    <div class="panel small"><span class="dim">Exam objective:</span> ${esc(s.objectives[o - 1])}</div>
    ${p?.done ? `<div class="panel small pass">Cleared ${"★".repeat(p.stars)}${"☆".repeat(3 - p.stars)} · retry the quiz for more stars</div>` : ""}
    <button class="btn ${read < cards.length ? "primary" : "yellow"}" data-act="lesson" data-n="${n}" data-o="${o}" data-i="${read < cards.length ? Math.max(0, cards.findIndex(c => !S.read[c.id])) : 0}" ${cards.length ? "" : "disabled"}>📖 ${read ? (read < cards.length ? "Continue the lesson" : "Read the lesson again") : "Start the lesson"}<span class="sub">${read}/${cards.length} cards read</span></button>
    <button class="btn ${read >= cards.length ? "primary" : ""}" data-act="topicquiz" data-n="${n}" data-o="${o}" ${qn ? "" : "disabled"}>⚔ Topic quiz<span class="sub">${qn} questions · ${pct(PASS_RATE)}% clears the topic${read < cards.length ? " · read the lesson first" : ""}</span></button>`;
  window.scrollTo(0, 0);
}
function lesson(n, o, i) {
  const cards = topicCards(n, o);
  if (!cards.length) return topicScreen(n, o);
  i = Math.max(0, Math.min(i, cards.length - 1));
  markRead(cards[i]);
  const last = i + 1 >= cards.length;
  $("#app").innerHTML = `<button class="btn ghost" data-act="topic" data-n="${n}" data-o="${o}">◀ ${esc(section(n).topics[o - 1])}</button>
    <div class="bar"><i style="width:${pct((i + 1) / cards.length)}%"></i></div>
    ${briefingHtml(cards[i], i, cards.length)}${flagHtml(cards[i].id)}
    <div class="row sticky"><button class="btn grow" data-act="lesson" data-n="${n}" data-o="${o}" data-i="${i - 1}" ${i ? "" : "disabled"}>◀ Prev</button>
      ${last ? `<button class="btn primary grow" data-act="topicquiz" data-n="${n}" data-o="${o}">Quiz ▶</button>`
        : `<button class="btn primary grow" data-act="lesson" data-n="${n}" data-o="${o}" data-i="${i + 1}">Next ▶</button>`}</div>`;
  window.scrollTo(0, 0);
}

/* ---------- companion ---------- */
function hatchScreen() {
  $("#app").innerHTML = `<h1 class="center">A stationling egg!</h1>
    <p class="center small dim">Pick a companion. It levels up with your XP, evolves at Lv ${EVOLVE_AT.join(" and ")}, and each deck you train raises one of its stats. Correct answers in boss fights become its attacks.</p>
    ${Object.entries(SPECIES).map(([k, sp]) => `<button class="btn" data-act="pick" data-sp="${k}"><div class="deck">${sprite(sp.stages[0], 56)}<div class="grow">${esc(sp.names[0])} <span class="badge">${esc(sp.type)}</span><span class="sub">${esc(sp.blurb)} Evolves into ${esc(sp.names[1])} → ${esc(sp.names[2])}.</span></div></div></button>`).join("")}
    <button class="btn ghost" data-act="home">Later</button>`;
}
function nameScreen(sp) {
  $("#app").innerHTML = `<div class="center">${sprite(SPECIES[sp].stages[0], 120)}</div><h1 class="center">Name your ${esc(SPECIES[sp].names[0])}</h1>
    <input id="petname" maxlength="14" value="${esc(SPECIES[sp].names[0])}" autocomplete="off">
    <button class="btn primary" data-act="hatch" data-sp="${sp}">Hatch! ✨</button><button class="btn ghost" data-act="hatchmenu">◀ Pick another</button>`;
}
function evolveScreen() {
  const e = S.pet.evolvePending; S.pet.evolvePending = null; save(); beep("win");
  $("#app").innerHTML = `<h1 class="center">What?</h1><p class="center">${esc(S.pet.name)} is evolving!</p>
    <div class="center evolve">${petSprite(140)}</div>
    <div class="panel center pop">${esc(e.from)} evolved into <b class="pixel" style="color:var(--yellow)">${esc(e.to)}</b>!</div>
    <button class="btn primary" data-act="home">Awesome ▶</button>`;
}
function petScreen() {
  if (!S.pet) return hatchScreen();
  const lv = petLevel(S.xp), st = petStage(lv), sp = SPECIES[S.pet.species], nextEvo = EVOLVE_AT.find(l => l > lv);
  const max = Math.max(20, ...Object.values(S.pet.stats));
  const weakest = BANK.sections.slice().sort((a, b) => (S.pet.stats[a.n] || 0) / a.weight - (S.pet.stats[b.n] || 0) / b.weight)[0];
  $("#app").innerHTML = `<button class="btn ghost" data-act="home">◀ Station</button>
    <div class="center petstage">${petSprite(128)}</div>
    <h1 class="center" style="text-transform:none">${esc(S.pet.name)}</h1>
    <div class="center small dim">${esc(sp.names[st])} · ${esc(sp.type)} type · Lv ${lv}${nextEvo ? ` · evolves at Lv ${nextEvo}` : " · final form"}</div>
    <div class="panel"><div class="row small"><span class="grow">Lv ${lv} → ${lv + 1}</span><span class="dim">${S.xp - petXpFor(lv)}/${petXpFor(lv + 1) - petXpFor(lv)} XP</span></div>
      <div class="bar pink"><i style="width:${pct((S.xp - petXpFor(lv)) / (petXpFor(lv + 1) - petXpFor(lv)))}%"></i></div></div>
    <h2>Stats · tap to train</h2>
    ${BANK.sections.map(s => `<button class="statrow" data-act="train" data-n="${s.n}"><span class="sname">${esc(STATS[s.n])}</span><span class="grow"><span class="bar green"><i style="width:${pct((S.pet.stats[s.n] || 0) / max)}%"></i></span><span class="sub">S${s.n} ${esc(s.deck)} · ${s.weight}% of exam</span></span><b>${S.pet.stats[s.n] || 0}</b></button>`).join("")}
    <p class="small dim">Training = 5 questions from that deck. Correct answers give +2 to the stat (+1 everywhere else).</p>
    <div class="panel small">💬 “${esc(weakest ? `My ${STATS[weakest.n]} is weak for an exam that is ${weakest.weight}% ${weakest.deck}. Train it with me?` : "Let's go!")}”</div>
    <h2>Moves (${S.pet.moves.length}/${BANK.sections.reduce((a, s) => a + s.topics.length, 0)})</h2>
    <div class="small">${S.pet.moves.length ? S.pet.moves.map(m => `<span class="chip">${esc(m)}</span>`).join(" ") : `<span class="dim">Clear topics on the learning path to teach ${esc(S.pet.name)} moves.</span>`}</div>`;
  window.scrollTo(0, 0);
}

/* ---------- screens ---------- */
function home() {
  session = null; clearInterval(timerHandle);
  if (S.pet?.evolvePending) return evolveScreen();
  const lv = petLevel(S.xp), nx = nextTopic();
  const rk = rankFor(S.xp), st = streakNow(), enough = examAnswers() >= 10, pred = enough ? predicted() : null;
  const nu = nextUnlock(), unread = BANK.learn.filter(c => !S.read[c.id]).length;
  const missionDone = S.missionDay === today();
  const repaired = BANK.sections.filter(s => (S.bosses[s.n]?.wins || 0) >= 2).length;
  $("#app").innerHTML = `
    <div class="row"><div>${sprite("ship", 56)}</div><div class="grow"><h1>Station WF-907</h1><div class="small dim">AD0-E907 · Workfront Core Developer Expert</div></div></div>
    <div class="panel">
      <div class="row"><b class="pixel grow">${esc(rk.name)}</b><span class="small dim">${S.xp} XP${rk.next ? ` · next: ${esc(rk.nextName)} at ${rk.next}` : ""}</span></div>
      <div class="bar pink"><i style="width:${rk.next ? pct((S.xp - rk.floor) / (rk.next - rk.floor)) : 100}%"></i></div>
    </div>
    ${S.pet ? `<button class="btn petcard" data-act="pet"><div class="deck"><span class="${S.missionDay === today() ? "" : "bob"}">${petSprite(56)}</span><div class="grow">${esc(S.pet.name)} <span class="badge">Lv ${lv}</span>
        <div class="bar pink" style="margin-top:6px"><i style="width:${pct((S.xp - petXpFor(lv)) / (petXpFor(lv + 1) - petXpFor(lv)))}%"></i></div>
        <span class="sub">${S.missionDay === today() ? "Happy: you studied today ✨" : "Waiting for today's mission…"} · tap to train</span></div></div></button>`
      : `<button class="btn yellow" data-act="hatchmenu">🥚 A companion egg is waiting<span class="sub">Hatch a critter that levels up with your XP</span></button>`}
    <div class="stats">
      <div class="stat"><b>${st}🔥</b><span>Streak${S.streak.freezes ? " · ❄" + S.streak.freezes : ""}</span></div>
      <div class="stat"><b class="${pred == null ? "" : pred >= EXAM.pass ? "pass" : "fail"}">${pred ?? "?"}</b><span>Predicted /${EXAM.total}</span></div>
      <div class="stat"><b>${repaired}/7</b><span>Decks fixed</span></div>
    </div>
    ${nu ? `<div class="panel small">🔒 <b>${esc(nu.label)}</b> unlock at <b>${esc(RANKS[nu.rank][1])}</b> (${RANKS[nu.rank][0]} XP). Until then you learn with briefings and short questions.</div>` : ""}
    ${enough ? `<div class="panel small">
      <div class="row"><span class="grow dim">Predicted score vs. pass mark (${EXAM.pass})</span></div>
      <div class="bar ${pred >= EXAM.pass ? "green" : ""}"><i style="width:${pct(pred / EXAM.total)}%"></i><span class="mark" style="left:${pct(PASS_RATE)}%"></span></div>
    </div>` : ""}
    <button class="btn yellow" data-act="path">🗺 Learning path<span class="sub">${nx ? `Next: S${nx.n}.${nx.o} ${esc(section(nx.n).topics[nx.o - 1])}` : "All topics cleared!"} · ${Object.values(S.path).filter(p => p.done).length} topics cleared</span></button>
    <button class="btn ${missionDone ? "" : "primary"}" data-act="mission">${missionDone ? "✔ Daily mission done · bonus round" : "▶ Daily mission"}<span class="sub">${MISSION_SIZE} cards · new topics start with a briefing · ${dueCount()} due${missionDone ? "" : " · keeps your streak"}</span></button>
    <button class="btn yellow" data-act="decks">🛰 Decks: learn & bosses<span class="sub">📖 ${unread} briefings to read · practise a section · beat its boss twice</span></button>
    <button class="btn pink" data-act="breach" ${S.breaches.length ? "" : "disabled"}>🚨 Hull breaches (${S.breaches.length})<span class="sub">Questions you got wrong · +5 XP bonus for each repair</span></button>
    <button class="btn" data-act="mock">☠ Final boss: mock exam<span class="sub">Full exam-length scenarios · 2 min each · best from ${esc(RANKS[4][1])} rank</span></button>
    <button class="btn ghost" data-act="settings">⚙ Settings, backup & flags</button>
    <p class="center small dim">${BANK.questions.length} questions in the bank · v${esc(BANK.version)}</p>`;
}
function decks() {
  $("#app").innerHTML = `<button class="btn ghost" data-act="home">◀ Station</button><h1>Decks</h1>
    ${BANK.sections.map(s => {
      const qs = qsOf(s.n), m = mastery(qsOf(s.n, true)), wins = S.bosses[s.n]?.wins || 0, seen = qs.filter(q => S.cards[q.id]).length;
      return `<button class="btn" data-act="deck" data-n="${s.n}" style="border-color:${wins >= 2 ? "var(--green)" : "var(--line)"}"><div class="deck">${sprite(s.sprite, 44)}<div class="grow">
        <div>${esc(s.deck)} <span class="badge" style="color:${wins >= 2 ? "var(--green)" : "var(--dim)"}">${wins >= 2 ? "repaired" : `boss ${wins}/2`}</span></div>
        <span class="sub">S${s.n} · ${s.weight}% of exam · ${seen}/${qs.length} seen · accuracy ${pct(sectionAcc(s.n))}%</span>
        <div class="bar green" style="margin-top:6px"><i style="width:${pct(m)}%"></i></div></div></div></button>`;
    }).join("")}`;
}
function deck(n) {
  const s = section(n), qs = qsOf(n), wins = S.bosses[n]?.wins || 0;
  $("#app").innerHTML = `<button class="btn ghost" data-act="decks">◀ Decks</button>
    <div class="row">${sprite(s.sprite, 72)}<div class="grow"><h1>${esc(s.deck)}</h1><div class="small dim">Section ${s.n}: ${esc(s.name)} · ${s.weight}%</div></div></div>
    <button class="btn yellow" data-act="study" data-n="${n}" data-i="${Math.max(0, learnOf(n).findIndex(c => !S.read[c.id]))}">📖 Learn: briefings<span class="sub">${learnOf(n).filter(c => S.read[c.id]).length}/${learnOf(n).length} read · read at your own pace</span></button>
    <button class="btn primary" data-act="deckplay" data-n="${n}">▶ Practise this deck<span class="sub">${qs.filter(isDue).length} due · ${qs.filter(q => !S.cards[q.id]).length} new</span></button>
    <button class="btn pink" data-act="boss" data-n="${n}">⚔ Fight ${esc(s.boss)}<span class="sub">${Math.min(10, qs.length)} questions · win with ${pct(PASS_RATE)}% · wins ${wins}/2</span></button>
    <h2>Objectives</h2>
    ${s.objectives.map((o, i) => { const oq = qsOf(n, true).filter(q => q.objective === i + 1); return `<div class="panel small"><div>${i + 1}. ${esc(o)}</div><div class="row" style="margin-top:6px"><div class="bar green grow"><i style="width:${pct(mastery(oq))}%"></i></div><span class="dim">${oq.length} q</span></div></div>`; }).join("")}`;
}
function settings() {
  const flagged = Object.entries(S.flags);
  $("#app").innerHTML = `<button class="btn ghost" data-act="home">◀ Station</button><h1>Settings</h1>
    <button class="btn" data-act="sound">Sound: ${S.sound ? "on" : "off"}</button>
    <h2>Backup</h2>
    <p class="small dim">Progress lives only on this phone. Copy the backup now and then, e.g. into Notes.</p>
    <textarea id="backup" readonly>${esc(JSON.stringify(S))}</textarea>
    <button class="btn" data-act="copy">Copy backup</button>
    <textarea id="restore" placeholder="Paste a backup here to restore it"></textarea>
    <button class="btn" data-act="restore">Restore from pasted backup</button>
    <h2>Flagged questions (${flagged.length})</h2>
    <p class="small dim">Send this list to get the questions fixed.</p>
    <textarea id="flaglist" readonly>${esc(flagged.map(([id, why]) => `${id}: ${why}`).join("\n"))}</textarea>
    <button class="btn" data-act="copyflags" ${flagged.length ? "" : "disabled"}>Copy flag list</button>
    <button class="btn ghost" data-act="clearflags" ${flagged.length ? "" : "disabled"}>Clear all flags</button>
    <h2>Danger zone</h2>
    <button class="btn ghost" data-act="reset" style="border-color:var(--red)">Reset all progress</button>`;
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]"); if (!el || el.disabled) return;
  const n = +el.dataset.n, act = el.dataset.act;
  ({
    home, decks, settings, path: pathScreen, pet: petScreen, hatchmenu: hatchScreen,
    topic: () => topicScreen(n, +el.dataset.o), lesson: () => lesson(n, +el.dataset.o, +el.dataset.i),
    topicquiz: () => start("topic", { n, o: +el.dataset.o }), train: () => S.pet ? start("train", { n }) : hatchScreen(),
    pick: () => nameScreen(el.dataset.sp),
    hatch: () => { const nm = ($("#petname").value || "").trim() || SPECIES[el.dataset.sp].names[0];
      S.pet = { species: el.dataset.sp, name: nm.slice(0, 14), stats: {}, moves: [], hatched: today() }; save(); beep("win"); toast(`${S.pet.name} hatched!`); petScreen(); },
    flagopen: () => { const f = el.closest(".flagbox").querySelector(".flagform"); f.hidden = !f.hidden; },
    flagchip: () => { const t = el.closest(".flagbox").querySelector(".flagtext"); t.value = el.textContent + (t.value && !FLAG_REASONS.includes(t.value) ? ": " + t.value : ""); },
    flagsave: () => { const box = el.closest(".flagbox"), id = box.dataset.id; S.flags[id] = box.querySelector(".flagtext").value.trim() || "flagged"; save(); box.outerHTML = flagHtml(id); toast("Flag saved ⚑"); },
    flagdel: () => { const box = el.closest(".flagbox"), id = box.dataset.id; delete S.flags[id]; save(); box.outerHTML = flagHtml(id); toast("Flag removed"); },
    copyflags: () => { navigator.clipboard?.writeText($("#flaglist").value).then(() => toast("Flags copied"), () => { $("#flaglist").select(); toast("Select & copy manually"); }); },
    clearflags: () => ask("Clear all flags?", () => { S.flags = {}; save(); settings(); }),
    modalyes: () => { const f = pending; closeModal(); f?.(); }, modalno: closeModal,
    mission: () => start("mission"), breach: () => start("breach"), mock: () => start("mock"),
    deck: () => deck(n), deckplay: () => start("deck", { n }), boss: () => start("boss", { n }),
    opt: () => toggleOpt(+el.dataset.i), check,
    gotit: () => showQuestion(), study: () => study(n, +el.dataset.i),
    quit: () => ask("Leave this session? Answers so far are kept.", () => (session?.mode === "topic" ? topicScreen(session.n, session.o) : home())),
    sound: () => { S.sound = !S.sound; save(); settings(); },
    copy: () => { navigator.clipboard?.writeText($("#backup").value).then(() => toast("Backup copied"), () => { $("#backup").select(); toast("Select & copy manually"); }); },
    restore: () => { try { const v = JSON.parse($("#restore").value); if (!v.cards) throw 0; S = Object.assign(freshState(), v); save(); toast("Restored"); home(); } catch { toast("That is not a valid backup"); } },
    reset: () => ask("Delete ALL progress, including your companion?", () => setTimeout(() => ask("Really? This cannot be undone.", () => { S = freshState(); save(); home(); }), 50)),
  })[act]?.();
});

/* ---------- boot ---------- */
fetch("bank.json", { cache: "no-cache" }).then(r => r.json()).then(b => {
  BANK = b; BANK.learn = BANK.learn || []; BANK.questions.forEach(q => (Q[q.id] = q)); BANK.learn.forEach(c => (L[c.id] = c));
  S.breaches = S.breaches.filter(id => Q[id]); S.path = S.path || {};                  // drop removed questions
  home();
}).catch(() => { $("#app").innerHTML = `<p class="center">Could not load the question bank. Check your connection and reopen the app.</p>`; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
