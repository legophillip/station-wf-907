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
function sprite(name, px = 48) {
  const rows = SPRITES[name] || SPRITES.ship;
  let rects = "";
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (PAL[ch]) rects += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${PAL[ch]}"/>`; }));
  return `<svg width="${px}" height="${px}" viewBox="0 0 12 12" shape-rendering="crispEdges">${rects}</svg>`;
}

/* ---------- state ---------- */
const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const weekOf = d => Math.floor((d + 3) / 7);
function freshState() {
  return { xp: 0, cards: {}, read: {}, log: [], breaches: [], flags: {}, bosses: {}, sound: true,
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
  let xp = ok ? 10 + (q.difficulty === 3 ? 5 : 0) + (wasBreach ? 5 : 0) : 0;
  addXp(xp);
  return xp;
}
function addXp(n) {
  const before = rankFor(S.xp).i; S.xp += n;
  const after = rankFor(S.xp);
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
  } else if (mode === "mock") { queue = pickMock(); title = "Final boss: mock exam"; timeLimit = Date.now() + queue.length * 2 * 60000; }
  if (!queue.length) { toast("No cards here yet"); return; }
  session = { mode, title, queue, idx: 0, results: [], requeued: new Set(), timeLimit, boss, earned: 0 };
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
      <p class="small dim">New topic: read this first, then answer a short question about it.</p>${briefingHtml(brief)}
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
    ${b ? `<div class="boss" id="bossbox">${sprite(s.sprite, 96)}<div class="bar red"><i style="width:${pct(b.hp / b.max)}%"></i></div><div class="small dim">${esc(s.boss)} · HP ${b.hp}/${b.max}</div></div>` : ""}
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
  if (session.boss && ok) { session.boss.hp--; const bb = $("#bossbox"); bb.classList.add("hit"); bb.querySelector("i").style.width = pct(session.boss.hp / session.boss.max) + "%"; bb.querySelector(".small").textContent = `${section(q.section).boss} · HP ${session.boss.hp}/${session.boss.max}`; }
  // Wrong answers in practice modes come back once at the end of the session.
  if (!ok && ["mission", "deck", "breach"].includes(session.mode) && firstTry) { session.queue.push(q); session.requeued.add(q.id); }
  document.querySelectorAll(".opt").forEach(b => {
    const i = +b.dataset.i, right = q.answer.includes(i);
    b.classList.add(right ? (session.sel.has(i) ? "right" : "missed") : session.sel.has(i) ? "wrong" : "x");
    if (!right && q.distractors[i]) b.querySelector(".why").textContent = q.distractors[i];
  });
  $("#after").innerHTML = `
    <div class="verdict ${ok ? "pass" : "fail"} pop">${ok ? `✔ Correct${xp ? ` +${xp} XP` : ""}` : "✖ Not quite"}</div>
    <div>${esc(q.explain)}</div>
    <blockquote>“${esc(q.quote)}”<div class="small"><a href="${esc(q.url)}" target="_blank" rel="noopener">Source: ${esc(q.source)} ↗</a></div></blockquote>
    <button class="btn ghost" data-act="flag">${S.flags[q.id] ? "⚑ Flagged" : "⚑ Flag this question"}</button>`;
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
    <button class="btn primary" data-act="home">Back to the station</button>`;
  session = null;
}

/* ---------- study mode: read briefings one by one ---------- */
function study(n, i = 0) {
  const cards = learnOf(n);
  if (!cards.length) { toast("No briefings for this deck yet"); return; }
  i = Math.max(0, Math.min(i, cards.length - 1));
  markRead(cards[i]);
  $("#app").innerHTML = `<button class="btn ghost" data-act="deck" data-n="${n}">◀ ${esc(section(n).deck)}</button>
    ${briefingHtml(cards[i], i, cards.length)}
    <div class="row sticky"><button class="btn grow" data-act="study" data-n="${n}" data-i="${i - 1}" ${i ? "" : "disabled"}>◀ Prev</button>
      ${i + 1 < cards.length ? `<button class="btn primary grow" data-act="study" data-n="${n}" data-i="${i + 1}">Next ▶</button>`
        : `<button class="btn primary grow" data-act="deckplay" data-n="${n}">Quiz me ▶</button>`}</div>`;
  window.scrollTo(0, 0);
}

/* ---------- screens ---------- */
function home() {
  session = null; clearInterval(timerHandle);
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
    <textarea readonly>${esc(flagged.map(([id, why]) => `${id}: ${why}`).join("\n"))}</textarea>
    <h2>Danger zone</h2>
    <button class="btn ghost" data-act="reset" style="border-color:var(--red)">Reset all progress</button>`;
}

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]"); if (!el || el.disabled) return;
  const n = +el.dataset.n, act = el.dataset.act;
  ({
    home, decks, settings,
    mission: () => start("mission"), breach: () => start("breach"), mock: () => start("mock"),
    deck: () => deck(n), deckplay: () => start("deck", { n }), boss: () => start("boss", { n }),
    opt: () => toggleOpt(+el.dataset.i), check,
    gotit: () => showQuestion(), study: () => study(n, +el.dataset.i),
    quit: () => { if (confirm("Leave this session? Answers so far are kept.")) home(); },
    flag: () => { const q = current(); const why = prompt("What is wrong with this question?", S.flags[q.id] || ""); if (why !== null) { S.flags[q.id] = why || "flagged"; save(); el.textContent = "⚑ Flagged"; } },
    sound: () => { S.sound = !S.sound; save(); settings(); },
    copy: () => { navigator.clipboard?.writeText($("#backup").value).then(() => toast("Backup copied"), () => { $("#backup").select(); toast("Select & copy manually"); }); },
    restore: () => { try { const v = JSON.parse($("#restore").value); if (!v.cards) throw 0; S = Object.assign(freshState(), v); save(); toast("Restored"); home(); } catch { toast("That is not a valid backup"); } },
    reset: () => { if (confirm("Delete ALL progress?") && confirm("Really? This cannot be undone.")) { S = freshState(); save(); home(); } },
  })[act]?.();
});

/* ---------- boot ---------- */
fetch("bank.json", { cache: "no-cache" }).then(r => r.json()).then(b => {
  BANK = b; BANK.learn = BANK.learn || []; BANK.questions.forEach(q => (Q[q.id] = q)); BANK.learn.forEach(c => (L[c.id] = c));
  S.breaches = S.breaches.filter(id => Q[id]);                  // drop removed questions
  home();
}).catch(() => { $("#app").innerHTML = `<p class="center">Could not load the question bank. Check your connection and reopen the app.</p>`; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
