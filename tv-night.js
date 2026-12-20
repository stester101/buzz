// tv overlays for things that happen around the questions: a short notice when the host changes a score,
// the host's message to the room ("food's here"), and which teams have a joker on this round.
import "./assets/tv-scene.js";
import "./assets/avatars.js";
import { play } from "./sounds.js";
const isTv = () => view === "tv";
const proOn = f => { try { return !window.Pro || window.Pro.has(f); } catch (e) { return true; } };
const SPEAK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>';
const CARD = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 8l1.5 3 3.2.4-2.4 2.2.7 3.2L12 15l-3 1.8.7-3.2-2.4-2.2 3.2-.4z"/></svg>';
const REACT_IC = new Proxy({}, { get: (o, k) => (window.BuzzReact && window.BuzzReact[k]) || "", has: (o, k) => !!(window.BuzzReact && window.BuzzReact[k]) });
let lastFlash = 0, flashT = 0;
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function box(id, cls) {
  let b = document.getElementById(id);
  if (!b) { b = document.createElement("div"); b.id = id; b.className = cls; b.setAttribute("role", "status"); document.body.append(b); }
  return b;
}
function paint() {
  if (!isTv()) return;
  const q = S.quiz || {}, quiz = S.phase === "quiz";
  // score change notice
  const f = q.flash;
  if (f && f.id !== lastFlash && Date.now() - f.id < 8000) {
    lastFlash = f.id;
    const b = box("tvnote", "tvnote");
    b.textContent = f.text; b.classList.toggle("bad", f.good === false); b.classList.add("on");
    clearTimeout(flashT); flashT = setTimeout(() => b.classList.remove("on"), 5000);
  }
  // the host's message
  const m = S.msg, mOn = !!(m && m.text && m.until > Date.now()), mb = box("tvmsg", "tvmsg");
  mb.classList.toggle("on", mOn); if (mOn && mb.dataset.id !== String(m.id)) { mb.dataset.id = String(m.id); mb.innerHTML = '<span class="ic" aria-hidden="true">' + SPEAK + '</span> ' + esc(m.text); }
  // jokers on this round
  const J = q.jokers || {}, r = (q.rounds || [])[q.r], ks = Object.keys(J).filter(k => J[k] === q.r && (S.teams || [])[k]);
  const jb = box("tvjok", "tvjok"), jOn = quiz && r && !r.tb && ks.length > 0 && q.stage !== "done";
  jb.classList.toggle("on", !!jOn);
  if (jOn) { const h = '<span class="ic" aria-hidden="true">' + CARD + '</span> double points: ' + ks.map(k => '<b style="--c:' + TEAM_COLS[k % TEAM_COLS.length] + '">' + esc(S.teams[k].name) + '</b>').join(""); if (jb.innerHTML !== h) jb.innerHTML = h; }
}
if (typeof renderTv === "function") { const base = renderTv; renderTv = function () { base(); try { paint(); } catch (e) {} }; }
setInterval(() => { try { paint(); } catch (e) {} }, 1000);

/* ---- the buzz mark in a corner. the host's own name and logo (pro) already sit in the tv's top bar (host.html), so this stays the small credit ---- */
function logo() {
  if (!isTv()) return;
  let b = document.getElementById("tvcorner");
  if (!b) { b = document.createElement("div"); b.id = "tvcorner"; b.setAttribute("aria-hidden", "true"); b.innerHTML = '<span><b>&gt;</b>buzz<i></i></span><small>by testerlabs</small>'; document.body.append(b); }
}
/* ---- reactions from the phones float up the screen in the team's colour ---- */
const seen = new Set(); let primed = false, lastReact = 0;
function reactions() {
  if (!isTv()) return;
  const list = (S.live && S.live.react) || [];
  const arr = Array.isArray(list) ? list : Object.values(list);
  if (!primed) { arr.forEach(x => seen.add(rid(x))); primed = true; return; }
  if (!proOn("reactions")) return;
  arr.forEach(x => {
    const id = rid(x); if (!x || seen.has(id)) return; seen.add(id);
    if (seen.size > 200) { const it = seen.values(); for (let i = 0; i < 80; i++) seen.delete(it.next().value); }
    if (document.querySelectorAll(".tvreact").length > 14) return;
    const k = x.k, w = REACT_IC[x.w] ? x.w : "cheer", t = (S.teams || [])[k]; if (!t) return;
    const n = document.createElement("div"); n.className = "tvreact";
    n.style.cssText = "--c:" + TEAM_COLS[(+k || 0) % TEAM_COLS.length] + ";--x:" + (6 + Math.random() * 78).toFixed(1) + "%;--sx:" + ((Math.random() - .5) * 8).toFixed(1) + "vw;--d:" + (3 + Math.random() * 1.4).toFixed(2) + "s";
    const id2 = S.live && S.live.avatar && S.live.avatar[k], a = id2 && window.BuzzAvatars && window.BuzzAvatars[id2] ? '<span class="bav" style="width:1.1em;height:1.1em;display:inline-grid">' + window.BuzzAvatars[id2] + '</span>' : "";
    n.innerHTML = REACT_IC[w] + a + '<span>' + esc(t.name) + '</span><small>' + w + '</small>';
    document.body.append(n); setTimeout(() => n.remove(), 4800);
    if (Date.now() - lastReact > 700) { lastReact = Date.now(); if (!S.soundOff) play("react"); }
  });
}
const rid = x => x ? (x.k + "|" + x.w + "|" + x.t) : "";
const tick = () => { try { logo(); reactions(); } catch (e) { } };
if (typeof renderTv === "function") { const base = renderTv; renderTv = function () { base(); tick(); }; }
setInterval(tick, 700);
window.addEventListener("buzz-pro", tick);
