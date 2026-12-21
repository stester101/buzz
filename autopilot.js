// autopilot (pro) and practice solo (pro). the show runs itself: questions open, close on their timers, the answer shows,
// then the next question and the next round, with a countdown bar the host can pause, skip or stop.
// it only presses the same buttons the host would press (QuizHost.act), so every rule of the game stays the same.
//   - paper and tune rounds: it moves through the questions on a timer, then waits at "type the scores" unless every
//     team's score is filled in by a rehearsal bot.
//   - buzzer rounds (clue ladder, pixel reveal): a bot's buzz is judged by comparing what it said (PhonesBotGuess)
//     with the answer; a real team's buzz waits for the host's right or wrong.
import { Q, norm, BUZZ, PAPER, askDur, voteDur, hasEx } from "./quiz-host.js";

const e9 = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isHost = () => typeof view !== "undefined" && view === "host";
const PACE = { relaxed: 1.6, normal: 1, quick: .4 };
const pace = () => PACE[S.apPace] || 1;
const ms = s => Math.max(1100, s * pace() * 1000);
const QH = () => window.QuizHost;
const tn = k => (S.teams && S.teams[k] && S.teams[k].name) || "team " + (+k + 1);
const online = () => (S.live && S.live.online) || {};
const isBot = k => !!S.bots && !online()[k];

let paused = false, due = 0, K = "", cur = null, totalWait = 1, lastTick = 0, bar = null, shownHold = "";

/* ---------- what happens next, for the state the show is in ---------- */
function describe() {
  const q = Q(), r = q.rounds[q.r], teams = S.teams || [], H = QH();
  if (!q.rounds.length) return { hold: "add a round first" };
  if (!teams.length) return { hold: "set up the teams first" };
  if (!H || !r) return { hold: "loading" };
  if (q.brk && q.brk.on) return { hold: "on a break: end the break to carry on" };
  if (q.prac && q.prac.on) return { hold: "the practice question is on: end it to carry on" };
  const st = q.stage, it = (H.current() || {}).it, n = r.type === "elf" ? 1 : (r.items || []).length, last = q.r >= q.rounds.length - 1;
  const base = [q.r, q.i, q.ex ? 1 : 0, st, q.clue || 0, q.mi || 0, q.review ? 1 : 0, q.rounds.length].join(":");
  const A = (S.live && S.live.answers) || {}, got = Object.keys(A).length, now = Date.now();
  const P = () => H.act("primary");
  if (!q.started && st === "intro") return { K: base + ":start", label: "round " + (q.r + 1) + " starts", wait: ms(4), act: () => { H.startRound(q.r); } };
  if (st === "intro") return { K: base, label: hasEx(r) ? "practice question" : "first question", wait: ms(hasEx(r) ? 8 : 6), act: P };
  if (st === "ask") {
    if (PAPER(r.type)) {
      const d = q.ex ? 12 : (askDur(r) || (r.type === "tune" ? 32 : 26));
      return { K: base, label: q.ex ? "show the practice answer" : (q.i >= n - 1 ? "start marking" : "next " + (r.type === "tune" ? "song" : "question")), wait: ms(d), act: P, early: () => r.type === "paper" && !q.ex && got >= teams.length && now - q.t0 > ms(2.6) };
    }
    if (BUZZ(r.type)) {
      const b = H.firstBuzz();
      if (b != null) {
        if (isBot(b)) {
          const guess = window.PhonesBotGuess && PhonesBotGuess(b), right = !!(guess && it && norm(guess) === norm(it.a));
          return { K: base + ":b" + b, label: "judge " + tn(b) + ": " + (right ? "right" : "wrong") + (guess ? " (said " + guess + ")" : ""), wait: ms(2.4), act: () => H.act(right ? "right" : "wrong") };
        }
        const typed = A[b] && typeof A[b].v === "string" ? A[b].v.trim() : "";
        if (typed) { const n = norm(typed), m = norm(it && it.a), right = !!n && !!m && (n === m || (Math.min(n.length, m.length) >= 4 && (n.includes(m) || m.includes(n)))); return { K: base + ":h" + b, label: "judge " + tn(b) + ": " + (right ? "right" : "wrong") + " (typed " + typed + ")", wait: ms(2.4), act: () => H.act(right ? "right" : "wrong") }; }
        return { hold: tn(b) + " buzzed: type your guess on the phone, or press right or wrong" };
      }
      if (r.type === "clue") { const cd = askDur(r) || 10; return { K: base + ":w", label: (q.clue || 0) < ((it && it.clues) || []).length - 1 ? "next clue" : "nobody got it: reveal", wait: ms(cd), act: P }; }
      return { K: base + ":w", label: "nobody got it: reveal", wait: ((r.dur || 25) * Math.min(1, pace()) + 3) * 1000, act: P };
    }
    // phone rounds: the host's own timer closes the answers; autopilot closes early when every team is in
    const dur = askDur(r), left = dur ? Math.max(0, q.t0 + dur * 1000 - (q.pause || now)) : 0;
    return { K: base, label: got >= teams.length ? "close the answers" : "close the answers (" + got + " of " + teams.length + " in)", wait: dur ? left + 1800 : ms(30), act: P, early: () => got >= teams.length && now - q.t0 > ms(2.6) };
  }
  if (st === "closed") return { K: base, label: "show the answer", wait: ms(2.5), act: P };
  if (st === "vote") { const vd = voteDur(r), left = Math.max(0, q.t0 + vd * 1000 - (q.pause || now)); return { K: base, label: "show the answer (" + got + " of " + teams.length + " voted)", wait: left + 1800, act: P, early: () => got >= teams.length && now - q.t0 > ms(2.6) }; }
  if (st === "reveal") return { K: base, label: q.ex ? "start the real questions" : (q.i >= n - 1 ? "finish the round" : "next question"), wait: ms(q.ex ? 7 : ({ bluff: 20, unique: 15, map: 11, closest: 11, price: 11, first: 9, clue: 9, pixel: 9, elf: 9 }[r.type] || 8)), act: P };
  if (st === "mark") return { K: base, label: q.mi < n - 1 ? "next answer" : "type the scores", wait: ms(4.5), act: P };
  if (st === "score") {
    const g = H.remoteView().grid || [];
    if (g.length && g.every(x => x.pre != null)) { const vals = {}; g.forEach(x => { vals[x.k] = x.pre; }); return { K: base, label: "save the scores", wait: ms(4), act: () => H.act("grid", vals) }; }
    return { hold: "type each team's score on the run the quiz tab, then press save scores", go: "show" };
  }
  if (st === "done") {
    if (!last) return { K: base, label: "start round " + (q.r + 2), wait: ms(8), act: P };
    if (H.tiedTop().length) return { K: base + ":tie", label: "run the tie-breaker", wait: ms(6), act: () => H.act("tie") };
    return { K: base + ":end", label: "the quiz is over", wait: ms(3), act: () => { stop(true); } };
  }
  return { hold: "waiting" };
}

/* ---------- the loop ---------- */
function tick() {
  if (!isHost() || !window.QuizHost) return;
  if (!S.autopilot) { hideBar(); K = ""; return; }
  if (window.Pro && !Pro.has("autopilot")) { S.autopilot = false; save(); hideBar(); return; }
  const now = Date.now(), d = describe();
  if (d.hold) { if (!paused) { cur = d; K = ""; } drawBar(d); lastTick = now; return; }
  if (d.K !== K) { K = d.K; due = now + (d.wait == null ? 1e12 : d.wait); totalWait = Math.max(500, d.wait || 1); cur = d; }
  else cur = Object.assign(cur || {}, { label: d.label, early: d.early, act: d.act });
  if (paused) due += now - lastTick;
  lastTick = now;
  if (!paused && d.early && d.early()) due = Math.min(due, now);
  if (!paused && now >= due) { due = now + 2500; try { d.act(); } catch (e) { console.warn("autopilot", e); } }
  drawBar(d);
}
setInterval(tick, 200);

/* ---------- the bar ---------- */
function ensureBar() {
  if (bar) return bar;
  bar = document.createElement("div"); bar.id = "apbar"; bar.className = "apbar"; bar.setAttribute("role", "status"); bar.hidden = true;
  bar.innerHTML = '<span class="apk"><i class="apdot"></i>autopilot</span><span class="aptxt" id="aptxt"></span><span class="approg"><i id="apfill"></i></span>' +
    '<button type="button" class="btn sm" data-ap="pause" id="appause">pause</button><button type="button" class="btn sm" data-ap="skip" id="apskip">skip</button><button type="button" class="btn sm" data-ap="go" id="apgo" hidden>open</button><button type="button" class="btn sm" data-ap="stop">stop</button>';
  document.body.appendChild(bar); return bar;
}
function hideBar() { if (bar) bar.hidden = true; }
function drawBar(d) {
  ensureBar();
  const presenting = document.documentElement.classList.contains("presenting");
  bar.hidden = presenting; if (presenting) return;
  const now = Date.now(), t = document.getElementById("aptxt"), f = document.getElementById("apfill"), pb = document.getElementById("appause"), sk = document.getElementById("apskip"), go = document.getElementById("apgo");
  bar.classList.toggle("hold", !!d.hold); bar.classList.toggle("paused", paused);
  let txt, pct = 0;
  if (d.hold) { txt = d.hold; sk.disabled = true; go.hidden = !d.go; }
  else { const left = Math.max(0, Math.ceil((due - now) / 1000)); txt = paused ? "paused: " + d.label : d.label + " in " + left + "s"; pct = paused ? 1 - Math.max(0, due - now) / totalWait : 1 - Math.max(0, due - now) / totalWait; sk.disabled = false; go.hidden = true; }
  if (t.textContent !== txt) t.textContent = txt;
  f.style.width = Math.max(0, Math.min(100, pct * 100)).toFixed(1) + "%";
  const pt = paused ? "resume" : "pause"; if (pb.textContent !== pt) pb.textContent = pt;
  window.__ap = { txt, paused, hold: !!d.hold };
}

/* ---------- controls ---------- */
function toggle(on) {
  const want = on == null ? !S.autopilot : !!on;
  if (want && !(window.Pro && Pro.gate("autopilot"))) { renderHost(); return false; }
  S.autopilot = want; paused = false; K = ""; save();
  if (!want) hideBar();
  window.Studio && Studio.toast(want ? "autopilot is on. the quiz runs itself" : "autopilot is off", "ok");
  renderHost(); return want;
}
function stop(done) { S.autopilot = false; paused = false; K = ""; save(); hideBar(); window.Studio && Studio.toast(done ? "the quiz is over. autopilot is off" : "autopilot is off", "ok"); renderHost(); }
function pause() { if (!S.autopilot) return; paused = !paused; lastTick = Date.now(); window.Studio && Studio.toast(paused ? "autopilot paused" : "autopilot is running", "ok"); drawBar(cur && cur.hold ? cur : describe()); }
function skip() { if (!S.autopilot || !cur || cur.hold) return; due = Date.now(); paused = false; }
document.addEventListener("click", e => {
  const b = e.target.closest("[data-ap]"); if (!b || !isHost()) return; const a = b.dataset.ap;
  if (a === "toggle") toggle();
  else if (a === "pause") pause(); else if (a === "skip") skip(); else if (a === "stop") stop();
  else if (a === "go") { const t = document.querySelector('#tabs [data-tab="show"]'); if (t) t.click(); }
});
document.addEventListener("change", e => {
  if (e.target.id === "apSwitch") { const on = e.target.checked; if (!toggle(on)) e.target.checked = false; }
  if (e.target.id === "apPace") { S.apPace = e.target.value; save(); }
});
export function switchInner() {
  const hasAp = !!(window.Pro && Pro.has("autopilot")), on = !!S.autopilot && hasAp;
  return '<div class="row apsw"><label class="switch"><input type="checkbox" id="apSwitch"' + (on ? " checked" : "") + '><i></i>autopilot ' + (on ? "on" : "off") + '</label>' +
    '<label class="apacelbl">pace <select id="apPace" aria-label="autopilot pace">' + [["relaxed", "relaxed"], ["normal", "normal"], ["quick", "quick"]].map(([v, l]) => '<option value="' + v + '"' + ((S.apPace || "normal") === v ? " selected" : "") + '>' + l + '</option>').join("") + '</select></label>' +
    (hasAp ? "" : '<button type="button" class="btn sm" data-plan="autopilot">unlock with pro</button>') + '</div>';
}
export function switchHTML() { return '<section class="apstrip panel">' + switchInner() + '<span class="sub">space or the big button still works. press <kbd>a</kbd> to switch, <kbd>p</kbd> to pause, <kbd>s</kbd> to skip the wait.</span></section>'; }

/* ---------- practice solo: you plus three bot teams, autopilot on ---------- */
const SOLO_NAMES = ["quizzly bears", "the byte-sized", "les quizerables", "agatha quiztie", "tinfoil hat trick", "the know-it-owls", "trivia newton john", "quiz khalifa"];
async function solo() {
  if (!isHost() || !(window.Pro && Pro.gate("solo"))) return;
  const q = Q();
  try {
    if (!q.rounds.filter(r => !r.tb).length) {
      const t = await fetch("./quizzes/quick.txt").then(r => r.ok ? r.text() : Promise.reject());
      if (window.Builder) Builder.loadQuiz(t, true);
    }
  } catch (e) { window.Studio && Studio.toast("could not load a quiz to practise with", "warn"); return; }
  const q2 = Q();
  if (!q2.rounds.filter(r => !r.tb).length) { window.Studio && Studio.toast("add a round first, then practise", "warn"); return; }
  if (q2.started && q2.stage !== "done" && Object.keys(q2.scores || {}).length && !window.confirm("a show is in progress. practising solo starts it again from the top. carry on?")) return;
  const names = ["you"].concat(SOLO_NAMES.slice().sort(() => Math.random() - .5).slice(0, 3));
  S.guestMode = false; S.captains = []; S.qtDraft = null;
  quickTeams(names);
  const L = S.live || (S.live = {}); L.showJoin = false;
  QH().freshShow();
  S.bots = true; S.autopilot = true; S.solo = true; S.apPace = "relaxed"; paused = false; K = "";
  hostTab = "show"; try { localStorage.setItem("bz_tab", "show"); } catch (_) {}
  QH().startRound(0); save(); renderHost();
  window.Studio && Studio.toast("practice solo: you and 3 bot teams. autopilot is running", "ok");
}
document.addEventListener("click", e => { if (e.target.closest("[data-solo]") && isHost()) solo(); });

window.Autopilot = { toggle, pause, skip, stop, solo, switchHTML, switchInner, state: () => ({ on: !!S.autopilot, paused, due, label: cur && (cur.label || cur.hold) }) };
if (isHost()) { try { renderHost(); } catch (e) {} }
