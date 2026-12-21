// host side of the phone link. runs only in the host window (not the TV): it owns the room, publishes team
// names and the current prompt, and collects buzzes, answers and who is connected into S.live, which the
// TV window receives through the normal same-browser sync.
import { ready, R, set, update, onValue, serverTimestamp, remove, onConnected, get, TEAM_COLS, MAPS } from "./quiz-link.js";

const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ";
const reactSeen = {};
let code = null, linked = false, online = false, err = "", snap = { buzz: {}, answers: {}, presence: {} }, teamSig = "";

function live() {
  if (!S.live) S.live = { prompt: { kind: "idle", id: 0 }, buzz: [], answers: {}, online: {}, showJoin: false };
  const L = S.live; if (!L.prompt) L.prompt = { kind: "idle", id: 0 }; if (!L.buzz) L.buzz = []; if (!L.answers) L.answers = {}; if (!L.online) L.online = {};
  return L;
}
function roomCode() {
  if (!S.room) { S.room = Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join(""); save(); }
  return S.room;
}
// the version tag makes a phone fetch the newest page instead of a copy it kept
const BV = () => { const m = /\?v=(\w+)/.exec((document.querySelector('script[type="importmap"]') || {}).textContent || ""); return m ? "&v=" + m[1] : ""; };
function joinURL() { return location.origin + location.pathname.replace(/[^/]*.html$/, "") + "play.html?r=" + code + BV(); }
window.joinURL = c => location.origin + location.pathname.replace(/[^/]*.html$/, "") + "play.html?r=" + c + BV();

// rebuild S.live from the latest snapshots for the prompt that is open now
function derive() {
  const L = live(), pid = String(L.prompt.id || 0);
  const b = snap.buzz[pid] || {};
  L.buzz = Object.entries(b).map(([team, t]) => ({ team: +team, t })).sort((a, z) => a.t - z.t);
  L.answers = snap.answers[pid] || {};
  const on = {};
  Object.entries(snap.presence || {}).forEach(([team, devs]) => { if (devs && Object.keys(devs).length) on[team] = Object.keys(devs).length; });
  L.online = on;
}
function commit() { derive(); save(); renderPhones(); if (window.renderRail) renderRail(); if (window.renderTop && view === "host") renderTop(); }

async function start() {
  if (view !== "host" || linked) return;
  linked = true;
  try {
    await ready();
    code = roomCode();
    onConnected(c => { online = c; renderPhones(); });
    onValue(R(code, "buzz"), s => { snap.buzz = s.val() || {}; commit(); });
    onValue(R(code, "answers"), s => { snap.answers = s.val() || {}; commit(); });
    onValue(R(code, "presence"), s => { snap.presence = s.val() || {}; commit(); });
    // a team plays its joker (double points) on the round that is starting
    onValue(R(code, "joker"), s => {
      const v = s.val(); if (!v) return;
      Object.entries(v).forEach(([k, r]) => { if (window.QuizHost) QuizHost.playJoker(+k, false, +r); });
      remove(R(code, "joker")).catch(() => {});
    });
    // a team's phone picked its own name on first join
    onValue(R(code, "rename"), s => {
      const v = s.val(); if (!v) return;
      let ch = false;
      Object.entries(v).forEach(([k, x]) => {
        const t = (S.teams || [])[+k], n = x && typeof x.name === "string" ? x.name.replace(/\s+/g, " ").trim().slice(0, 30) : "";
        if (t && n && !t.named) { t.name = n; t.named = true; ch = true; if (Array.isArray(S.qtDraft) && S.qtDraft[+k] != null) S.qtDraft[+k] = n; }
      });
      remove(R(code, "rename")).catch(() => {});
      if (ch) { save(); if (window.renderHost) renderHost(); }
    });
    // reactions from phones (pro): kept as the last 20 {k,w,t}, dropped after 8 seconds
    let first = true;
    onValue(R(code, "react"), s => {
      const v = s.val() || {}, ids = Object.keys(v);
      if (first) { first = false; ids.forEach(id => { reactSeen[id] = -1; }); return; }
      let ch = false;
      ids.forEach(id => {
        if (reactSeen[id] != null) return; reactSeen[id] = Date.now();
        const x = v[id]; if (!x || typeof x.k !== "number" || !/^(cheer|boo|wow|lol|clap)$/.test(x.w || "")) return;
        if (!(window.Pro && Pro.has("reactions"))) return;
        const L = live(); L.react = (L.react || []).concat([{ k: x.k, w: x.w, t: typeof x.t === "number" ? x.t : Date.now(), id }]).slice(-20); ch = true;
      });
      if (ch) commit();
    });
    // each team's avatar (a glyph id picked on its phone)
    onValue(R(code, "avatar"), s => { const v = s.val() || {}, o = {}; Object.keys(v).forEach(k => { if (v[k] != null) o[k] = v[k]; }); live().avatar = o; commit(); });
    // make sure the room's prompt matches what the host thinks is open (e.g. after a reload)
    if (!(S.quiz && S.quiz.started) && live().prompt && live().prompt.kind !== "idle") live().prompt = { id: Date.now(), kind: "idle", open: false, locked: [] };
    await set(R(code, "prompt"), live().prompt);
    pushTeams(true);
    err = "";
  } catch (e) { err = "couldn't connect to the phone link: " + (e && e.code || e); linked = false; }
  renderPhones();
}

// publish team names + colours (only), whenever the teams change
function pushTeams(force) {
  if (!code) return;
  const J = (S.quiz && S.quiz.jokers) || {};
  const t = (S.teams || []).map((x, k) => ({ name: x.name, color: TEAM_COLS[k % TEAM_COLS.length], named: !!x.named, joker: J[k] != null ? J[k] : -1 }));
  const sig = JSON.stringify(t);
  if (!force && sig === teamSig) return;
  teamSig = sig;
  set(R(code, "teams"), t.length ? t : null).catch(() => {});
}
// the quiz name shown at the top of the phone page
let titleSig = null;
function pushTitle() { if (!code) return; const t = window.quizTitle ? quizTitle() : "quiz night"; if (t === titleSig) return; titleSig = t; set(R(code, "title"), t).catch(() => { titleSig = null; }); }
setInterval(pushTitle, 3000);
// the show's theme and the host's own brand (name + small logo), so phones and the tv look the same
let themeSig = null, brandSig = null;
function pushTheme() { if (!code) return; const t = (window.BuzzTheme && BuzzTheme.current()) || "lab", rx = !!(window.Pro && Pro.has("reactions")), sig = t + ":" + rx; if (sig === themeSig) return; themeSig = sig; set(R(code, "theme"), t).catch(() => { themeSig = null; }); set(R(code, "opts/reactions"), rx).catch(() => {}); } // phones show the reaction bar only when the host has pro
async function pushBrand() {
  if (!code) return;
  const b = S.brand, on = !!(b && (b.name || b.logo) && window.Pro && Pro.has("brand")), sig = on ? JSON.stringify(b) : "";
  if (sig === brandSig) return; brandSig = sig;
  try {
    let logo = on && b.logo ? b.logo : "";
    if (logo && !/^https:/.test(logo) && window.Studio) { logo = await Studio.logoThumb(logo); if (!logo) { brandSig = null; return; } }
    await set(R(code, "brand"), on ? { name: b.name || "", logo: /^(https:|data:image)/.test(logo) ? logo : "" } : null);
  } catch (e) { brandSig = null; }
}
setInterval(() => { pushTheme(); pushBrand(); const L = live(), n = (L.react || []).length; if (n) { const keep = (L.react || []).filter(x => reactSeen[x.id] > 0 && Date.now() - reactSeen[x.id] < 8000); if (keep.length !== n) { L.react = keep; commit(); } } Object.keys(reactSeen).forEach(id => { if (reactSeen[id] > 0 && Date.now() - reactSeen[id] > 60000 && code) { delete reactSeen[id]; remove(R(code, "react/" + id)).catch(() => {}); } }); }, 1000);
window.addEventListener("buzz-theme", () => pushTheme());
window.addEventListener("buzz-pro", () => { brandSig = null; });
const baseSave = window.save;
window.save = function () {
  if (code && !S.room) S.room = code; // a restart or new night keeps the same room, so phones stay connected
  baseSave(); try { pushTeams(false); renderPhones(); } catch (e) {}
};

function setPrompt(kind, extra) {
  const p = Object.assign({ id: Date.now(), kind, open: kind !== "idle", locked: [] }, extra || {});
  const bk = S.quiz && S.quiz.brk; if (bk && bk.on) p.brk = bk.until;
  live().prompt = p;
  if (code) set(R(code, "prompt"), p).catch(e => { err = "couldn't send to phones: " + (e.code || e); renderPhones(); });
  commit(); botsFor(p);
}
/* rehearsal bots: answer and buzz for any team without a phone connected (setup tab switch) */
let botTimers = [], botGuess = {};
const BOT_WORDS = ["banana", "a sock", "purple", "the moon", "Kevin", "a teapot", "42", "a goose", "cheese", "Dave", "France", "pizza", "a traffic cone", "Brian", "a haunted toaster", "Belgium", "a very small horse", "gravy", "Nigel"];
const FAKE_WORDS = ["Gerald", "a badger", "Tuesday", "seventeen", "a spoon", "Norway", "the vicar", "velvet", "a kazoo", "Margaret", "the moon", "custard"];
// each bot team plays at its own level, so the scores spread out like real teams: sharp, middling, hopeless
const SKILL = [.72, .6, .5];
const pickOne = a => a[Math.floor(Math.random() * a.length)];
// skill goes by the bot's place among the phone-less teams, so the first bot is always the sharp one
const botSkill = k => { let n = 0; for (let j = 0; j < k; j++) if (!(live().online || {})[j]) n++; return SKILL[n % SKILL.length]; };
const rnd = () => Math.random(), between = (a, b) => a + rnd() * (b - a);
const gauss = () => (rnd() + rnd() + rnd() - 1.5) / .5; // about -1..1, peaked at 0
// a third of the time a bot goes for one of the two most obvious answers (listed first), so teams can still clash
const pool = (list, used) => { if (list && list.length > 3 && rnd() < .33) return pickOne(list.slice(0, 2)); const free = (list || []).filter(x => !used.has(String(x).toLowerCase())); return free.length ? pickOne(free) : pickOne(list && list.length ? list : BOT_WORDS); };
function botsFor(p) {
  botTimers.forEach(clearTimeout); botTimers = []; botGuess = {};
  if (!S.bots || !code || !p || !p.open || p.kind === "idle") return;
  const H = window.QuizHost, cur = H && H.current(), it = cur && cur.it, r = cur && cur.r, q = H ? H.Q() : {};
  const used = new Set(); // bots spread over different answers, like real teams would (they can still clash)
  (S.teams || []).forEach((t, k) => {
    if ((live().online || {})[k]) return;
    if (p.kind === "buzzer" && (p.locked || []).includes(k)) return;
    const sk = botSkill(k);
    let wait;
    if (p.kind === "buzzer" && r && r.type === "pixel") { // the picture sharpens: better bots buzz a little earlier
      const dur = (r.dur || 25) * 1000, done = Math.max(0, Date.now() - (q.t0 || Date.now()));
      wait = Math.max(1200, between(.3, .85) * dur * (1.15 - sk * .4) - done);
      if (rnd() > .55 + sk * .4) return; // some bots never buzz on this one
    } else if (p.kind === "buzzer") { // clue ladder: hard clues first, so bots mostly wait for the easier ones
      const c = q.clue || 0, n = it && it.clues ? it.clues.length : 5, step = c / Math.max(1, n - 1); // 0 on the first clue, 1 on the last
      if (rnd() > sk * (.3 + .7 * step) + (step >= 1 ? .2 : 0)) return;
      wait = between(2500, 9000);
    } else if (p.kind === "text") wait = between(5000, 14000); // typing takes a while
    else if (p.kind === "choice") wait = between(2000, 7500);
    else wait = between(3000, 11000);
    botTimers.push(setTimeout(() => {
      const P = live().prompt; if (!P || P.id !== p.id || !P.open) return;
      if (p.kind === "buzzer") {
        let right;
        if (r && r.type === "pixel") { const f = Math.min(1, Math.max(0, (Date.now() - (q.t0 || Date.now())) / ((r.dur || 25) * 1000))); right = rnd() < .2 + f * .5 + sk * .3; }
        else { const c = q.clue || 0, n = it && it.clues ? it.clues.length : 5; right = rnd() < .25 + (c / Math.max(1, n - 1)) * .45 + sk * .3; }
        botGuess[k] = it && it.a && right ? it.a : pool(it && it.wrong, used);
        set(R(code, "buzz/" + p.id + "/" + k), serverTimestamp()); return;
      }
      let v = null;
      if (p.kind === "map") { const b = it && it.lat != null ? it : { lat: 52, lon: -1 }, s = (p.map === "world" ? 30 : p.map === "europe" ? 9 : 2.4) * (1.25 - sk); v = { lat: +(b.lat + gauss() * s * .6).toFixed(4), lon: +(b.lon + gauss() * s).toFixed(4) }; }
      else if (p.kind === "number") {
        const tr = it && it.price ? it.price : it && typeof it.a === "number" ? it.a : (q.elf && q.elf.shown) || 5;
        const money = it && it.price; v = tr * (1 + gauss() * (1.05 - sk) * (money ? .45 : .6));
        if (money) v = Math.max(.5, v < 3 ? Math.round(v * 2) / 2 : Math.round(v) - (rnd() < .4 ? .01 : 0)); // shop-style guesses: 2.50, 6, 69.99
        else v = Math.max(0, Math.round(v));
      }
      else if (p.kind === "text" && r && r.type === "bluff") v = pool(it && it.fakes && it.fakes.length ? it.fakes : FAKE_WORDS, used);
      else if (p.kind === "text" && r && r.type === "tune") { const pr = String((it && it.a) || "").split(/\s+[–—-]\s+/); v = it && it.a ? (rnd() < .25 + sk * .45 ? String(it.a) : rnd() < .5 ? pr[0] : pickOne(BOT_WORDS)) : pickOne(BOT_WORDS); }
      else if (p.kind === "text" && r && r.type === "paper") v = it && it.a && rnd() < .35 + sk * .45 ? String(it.a) : (it && it.bots && it.bots.length ? pool(it.bots.filter(w => String(w).toLowerCase() !== String(it.a).toLowerCase()).concat(["not sure", "no idea"]), used) : pickOne(BOT_WORDS));
      else if (p.kind === "text") v = rnd() < .97 && it && it.bots && it.bots.length ? pool(it.bots, used) : pickOne(BOT_WORDS);
      else if (p.kind === "choice" && p.noSelf && H && H.res) { // bluff vote: find the truth or fall for a fake (never their own)
        const Rr = H.res(), opts = (Rr && Rr.options) || [], L = "ABCDEFGHIJ";
        const ti = opts.findIndex(o => o.truth), others = opts.map((o, j) => j).filter(j => !opts[j].truth && !(opts[j].teams || []).includes(k));
        const j = ti >= 0 && (rnd() < .3 + sk * .5 || !others.length) && !((Rr.found || []).includes(k)) ? ti : others.length ? pickOne(others) : -1;
        if (j >= 0) v = L[j];
      }
      else if (p.kind === "choice" && it && it.ya != null && (p.options || []).length === 2) v = (it.ya < it.yb) === (rnd() < .5 + sk * .35) ? "A" : "B";
      else if (p.kind === "choice") v = "ABCDEFGHIJ"[Math.floor(rnd() * Math.max(1, (p.options || []).length || 4))];
      if (typeof v === "string") used.add(v.toLowerCase());
      if (v != null) set(R(code, "answers/" + p.id + "/" + k), { v, t: serverTimestamp(), bot: true });
    }, wait));
  });
}
// paper and tune rounds: a bot team's score, the same every time the grid is drawn
window.BotPaper = (k, ri, n) => {
  if (!S.bots || (live().online || {})[k]) return null;
  let h = (ri + 1) * 7919 + (k + 1) * 104729; h = (h ^ (h >>> 13)) * 1274126177; const u = ((h >>> 0) % 1000) / 1000;
  return Math.max(0, Math.min(n, Math.round(n * (botSkill(k) * .85 + (u - .5) * .35))));
};
window.PhonesBotGuess = k => botGuess[k]; // what a rehearsal bot "said" when it buzzed, so the host can judge it
window.PhonesStatus = () => ({
  online, code,
  async ping() { if (!code) return null; const t0 = performance.now(); await set(R(code, "ping"), serverTimestamp()); await get(R(code, "ping")); return Math.round(performance.now() - t0); }
});
function closePrompt() {
  const p = live().prompt; if (!p || p.kind === "idle") return;
  p.open = false; if (code) update(R(code, "prompt"), { open: false });
  commit();
}
function lockTeam(team) {
  const p = live().prompt; if (!p) return;
  p.locked = Array.from(new Set([...(p.locked || []), team]));
  if (code) update(R(code, "prompt"), { locked: p.locked });
  commit();
}
function clearBuzz(keepLocked) { // keepLocked: a new clue wipes the buzz queue but wrong teams stay out
  const p = live().prompt; if (!p || !code) return;
  const lk = keepLocked ? (p.locked || []) : [];
  remove(R(code, "buzz/" + p.id)); update(R(code, "prompt"), { locked: lk, open: true });
  p.locked = lk; p.open = true; commit(); botsFor(p); // bots get another go too
}

function patchPrompt(extra) {
  const p = live().prompt; if (!p) return;
  Object.assign(p, extra); if (code) update(R(code, "prompt"), extra);
  commit();
}
// send one team's answer back: it's deleted and their phone asks them to answer again
function sendBack(team, why) {
  const p = live().prompt; if (!p || !code) return;
  remove(R(code, "answers/" + p.id + "/" + team));
  const back = Object.assign({}, p.back || {}); back[team] = (back[team] || 0) + 1;
  const whyMap = Object.assign({}, p.why || {}); if (why) whyMap[team] = why; else delete whyMap[team];
  p.back = back; p.why = whyMap; update(R(code, "prompt"), { back, why: whyMap });
  delete (snap.answers[String(p.id)] || {})[team];
  commit();
}
// the host enters an answer for a team whose phone has died. it is stored exactly like a phone's answer
function hostAnswer(team, v) {
  const p = live().prompt; if (!p || !p.open || p.kind === "idle") return;
  const pid = String(p.id); (snap.answers[pid] = snap.answers[pid] || {})[team] = { v, t: Date.now(), host: true };
  if (code) set(R(code, "answers/" + p.id + "/" + team), { v, t: serverTimestamp(), host: true }).catch(() => {});
  commit();
}
// a message from the host to every phone and the TV ("food's here")
function msg(text, secs) {
  const t = String(text || "").trim().slice(0, 120);
  S.msg = t ? { id: Date.now(), text: t, until: Date.now() + (secs || 60) * 1000 } : null;
  if (code) set(R(code, "msg"), S.msg).catch(() => {});
  save();
}
window.Phones = { setPrompt, closePrompt, patchPrompt, lockTeam, clearBuzz, sendBack, hostAnswer, msg };

/* ---------- host panel ---------- */
const esc2 = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function teamName(k) { return (S.teams && S.teams[k] && S.teams[k].name) || ("team " + (+k + 1)); }
function fmtAns(a) {
  if (!a) return "";
  const v = a.v;
  if (v && typeof v === "object" && "lat" in v) return v.lat.toFixed(2) + ", " + v.lon.toFixed(2);
  return String(v);
}
function qrImg(url, cell) {
  try { const q = qrcode(0, "M"); q.addData(url); q.make(); return q.createDataURL(cell || 4, 2); } catch (e) { return ""; }
}
window.qrImg = qrImg;

function renderPhones() {
  const el = document.getElementById("phonesPanel"); if (!el) return;
  const L = live(), p = L.prompt || { kind: "idle" }, teams = S.teams || [];
  const nTeams = teams.length;
  const status = err ? '<span class="pdot bad"></span>' + esc2(err) : online ? '<span class="pdot ok"></span>connected' : '<span class="pdot"></span>connecting…';
  let h = '<div class="row"><span class="sub">' + status + '</span>' + (code ? '<span class="grow"></span><span class="chip">room ' + esc2(code) + '</span>' : '') + '</div>';
  if (code) {
    const url = joinURL();
    h += '<div class="prow"><img class="pqr" alt="join QR code" src="' + qrImg(url, 4) + '"><div class="pcol"><p class="sub">captains scan this, or open<br><code>' + esc2(url) + '</code></p>' +
      '<div class="row"><button class="btn sm" data-ph="join">' + (L.showJoin ? 'hide join screen on tv' : 'show join screen on tv') + '</button></div></div></div>';
  }
  if (!nTeams) h += '<p class="sub">phones can join once teams are drawn (team names go to the phones, nothing else).</p>';
  else h += '<div class="pteams">' + teams.map((t, k) => '<span class="pteam' + (L.online[k] ? ' on' : '') + '" style="--c:' + TEAM_COLS[k % TEAM_COLS.length] + '"><i></i>' + esc2(t.name) + (L.online[k] > 1 ? ' ×' + L.online[k] : '') + '</span>').join("") + '</div>';
  h += '<div class="row"><span class="sub">test:</span>' +
    [["buzzer", "buzzer"], ["choice", "a-d"], ["number", "number"], ["text", "text"], ["map:uk", "map uk"], ["map:europe", "map europe"], ["map:world", "map world"]]
      .map(([k, l]) => '<button class="btn sm' + ((p.kind + (p.map ? ":" + p.map : "")) === k ? ' on' : '') + '" data-ph="open" data-k="' + k + '">' + l + '</button>').join("") +
    (p.kind !== "idle" ? '<button class="btn sm" data-ph="close"' + (p.open ? '' : ' disabled') + '>close</button><button class="btn sm" data-ph="idle">clear phones</button>' : '') + '</div>';
  if (p.kind === "buzzer") {
    const t0 = L.buzz.length ? L.buzz[0].t : 0;
    h += '<div class="plist">' + (L.buzz.length ? L.buzz.map((b, i) => '<div class="pitem' + ((p.locked || []).includes(b.team) ? ' out' : '') + '"><b>' + (i + 1) + '</b> ' + esc2(teamName(b.team)) + ' <span class="sub">' + (i ? '+' + ((b.t - t0) / 1000).toFixed(2) + 's' : 'first') + '</span><span class="grow"></span>' +
      ((p.locked || []).includes(b.team) ? '<span class="chip">locked out</span>' : '<button class="btn sm" data-ph="lock" data-t="' + b.team + '">wrong, lock out</button>') + '</div>').join("") : '<p class="sub">waiting for a buzz…</p>') + '</div>' +
      '<div class="row"><button class="btn sm" data-ph="rebuzz">reset buzzers</button></div>';
  } else if (p.kind !== "idle") {
    const got = Object.keys(L.answers).length;
    h += '<p class="sub">' + got + ' of ' + nTeams + ' answered' + (p.open ? '' : ' · closed') + '</p><div class="plist">' +
      Object.entries(L.answers).map(([k, a]) => '<div class="pitem"><b>' + esc2(teamName(k)) + '</b><span class="grow"></span>' + esc2(fmtAns(a)) + (p.open ? '<button class="btn sm" data-ph="back" data-t="' + k + '">send back</button>' : '') + '</div>').join("") + '</div>';
  }
  el.innerHTML = h;
}
window.renderPhones = renderPhones;

document.addEventListener("click", e => {
  const b = e.target.closest("[data-ph]"); if (!b || !document.getElementById("phonesPanel").contains(b)) return;
  const a = b.dataset.ph;
  if (a === "join") { live().showJoin = !live().showJoin; commit(); }
  else if (a === "open") {
    const k = b.dataset.k;
    if (k.startsWith("map:")) setPrompt("map", { map: k.slice(4), title: "pin it on the map" });
    else if (k === "choice") setPrompt("choice", { options: ["A", "B", "C", "D"], title: "pick an answer" });
    else if (k === "number") setPrompt("number", { title: "enter a number" });
    else if (k === "text") setPrompt("text", { title: "type your answer" });
    else setPrompt("buzzer", { title: "buzz in!" });
  }
  else if (a === "close") closePrompt();
  else if (a === "idle") setPrompt("idle");
  else if (a === "lock") lockTeam(+b.dataset.t);
  else if (a === "rebuzz") clearBuzz();
  else if (a === "back") sendBack(+b.dataset.t);
});

window.addEventListener("hashchange", () => { if (view === "host") start(); });
if (view === "host") start(); else if (typeof tvLive === "function") tvLive();
