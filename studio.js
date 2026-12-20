// the host studio shell for buzz by testerlabs: toasts, the plan chip, keyboard help, the theme picker, the quiz brand,
// the day-of-the-show checklist, team avatars and the cards on "your night". host window only.
// Studio is a small API for the other host files (setup.js, quiz-host.js, builder.js ...): they call it if it is there.

const e8 = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isHost = () => typeof view !== "undefined" && view === "host";
const proOn = () => !!(window.Pro && Pro.on());

/* ---------- toasts: what happened, then (sometimes) one button to undo it ---------- */
let toastBox = null, lastToast = { t: "", at: 0 };
function toast(text, kind, action) {
  if (!isHost() || !text) return;
  if (lastToast.t === text && Date.now() - lastToast.at < 4000) return; lastToast = { t: text, at: Date.now() };
  if (!toastBox) { toastBox = document.createElement("div"); toastBox.id = "toasts"; toastBox.setAttribute("role", "status"); toastBox.setAttribute("aria-live", "polite"); document.body.appendChild(toastBox); }
  const el = document.createElement("div"); el.className = "toast2 " + (kind || "ok");
  el.innerHTML = '<i class="dot"></i><span>' + e8(text) + '</span>' + (action ? '<button type="button" class="tact">' + e8(action.label) + '</button>' : '') + '<button type="button" class="tx" aria-label="close">&times;</button>';
  const gone = () => { el.classList.add("out"); setTimeout(() => el.remove(), 260); };
  el.querySelector(".tx").onclick = gone;
  if (action) el.querySelector(".tact").onclick = () => { try { action.fn(); } catch (e) {} gone(); };
  toastBox.appendChild(el); while (toastBox.children.length > 3) toastBox.firstChild.remove();
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(gone, action ? 9000 : 4200);
}

/* ---------- plan chip ---------- */
const planChip = () => '<button class="tchip plan ' + (proOn() ? "pro" : "free") + '" data-plan="" title="' + (proOn() ? "buzz pro is on" : "see what pro adds") + '"><i class="pdot' + (proOn() ? " ok" : "") + '"></i>' + (proOn() ? "pro" : "free") + '</button>';
document.addEventListener("click", e => {
  const b = e.target.closest("[data-plan]"); if (!b || !isHost() || !window.Pro) return;
  Pro.sheet(b.dataset.plan || undefined);
});
window.addEventListener("buzz-pro", () => { if (!isHost()) return; try { renderTop(); renderHost(); } catch (e) {} toast(Pro.on() ? "buzz pro is on" : "back to the free plan", "ok"); });

/* ---------- theme picker ---------- */
const THEME_NOTE = { lab: "the testerlabs look: calm and dark. free.", christmas: "snow, village and the elf. festive team names.", halloween: "orange on near black.", birthday: "warm gold on midnight blue.", pub: "amber and dark wood." };
function themePickerHTML() {
  const cur = window.themeOf ? themeOf() : "lab", list = (window.BuzzTheme && BuzzTheme.list) || { lab: { name: "testerlabs" } };
  return '<div class="themepick" role="group" aria-label="show theme">' + Object.entries(list).map(([k, t]) => {
    const locked = t.pro && !proOn();
    return '<button type="button" class="tpick' + (cur === k ? " on" : "") + '" data-theme-pick="' + k + '" aria-pressed="' + (cur === k) + '" data-t="' + k + '"><span class="tsw" data-theme-sw="' + k + '"><i></i><i></i><i></i></span><b>' + e8(t.name) + '</b><small>' + e8(THEME_NOTE[k] || "") + '</small>' + (locked ? '<em class="protag">pro</em>' : "") + '</button>';
  }).join("") + '</div>';
}
function setTheme(t, quiet) {
  const T = window.BuzzTheme && BuzzTheme.list[t]; if (!T) return;
  if (T.pro && !Pro.gate("themes")) return;
  const prev = window.themeOf ? themeOf() : "lab"; if (prev === t) return;
  S.theme = t;
  try { const q = QuizHost.Q(); q.elf.on = xmas() && q.rounds.some(r => r.type === "elf"); } catch (e) {}
  save(); if (window.applyTheme) applyTheme(); renderHost();
  if (!quiet) toast("theme: " + T.name, "ok", { label: "undo", fn: () => setTheme(prev, true) });
}
document.addEventListener("click", e => { const b = e.target.closest("[data-theme-pick]"); if (b && isHost()) setTheme(b.dataset.themePick); });

/* ---------- brand (pro): your quiz name and logo on the tv and phones ---------- */
function brandHTML() {
  const b = S.brand || {}, locked = !(window.Pro && Pro.has("brand")), src = b.logo ? (window.Pics ? Pics.src(b.logo) : b.logo) : "";
  return '<div class="brandbox' + (locked ? " locked" : "") + '"><div class="ph"><h3>your brand</h3>' + (locked ? '<button class="btn sm" data-plan="brand">unlock with pro</button>' : '<span class="chip">on the tv and phones</span>') + '</div>' +
    '<p class="sub">your own name and logo in place of "buzz" on the tv and on every phone.</p>' +
    '<div class="row" style="align-items:end"><label class="bf" style="flex:1;min-width:200px"><span>brand name</span><input id="brandName" maxlength="40" placeholder="' + e8(S.title || "your quiz night") + '" value="' + e8(b.name || "") + '"></label>' +
    '<div class="brandlogo">' + (src ? '<img alt="your logo" src="' + e8(src) + '">' : '<span class="sub">no logo</span>') + '</div>' +
    '<label class="btn sm">' + (b.logo ? "change logo" : "upload a logo") + '<input type="file" id="brandFile" accept="image/*" hidden></label>' + (b.logo ? '<button class="btn sm" data-brand="clear">remove logo</button>' : "") + '</div>' +
    '<p class="sub" id="brandMsg"></p></div>';
}
document.addEventListener("input", e => {
  if (e.target.id !== "brandName" || !isHost()) return;
  if (!Pro.gate("brand")) { e.target.value = ""; return; }
  S.brand = Object.assign({ name: "", logo: "" }, S.brand, { name: e.target.value }); if (!S.brand.name && !S.brand.logo) delete S.brand;
  save(); if (window.applyTheme) applyTheme();
});
document.addEventListener("change", e => {
  if (e.target.id !== "brandFile" || !isHost()) return;
  const f = e.target.files[0]; if (!f) return;
  if (!Pro.gate("brand")) return;
  const m = document.getElementById("brandMsg"); if (m) m.textContent = "adding the logo...";
  (window.Pics ? Pics.add(f) : Promise.reject(new Error("pictures are not ready"))).then(id => {
    S.brand = Object.assign({ name: "", logo: "" }, S.brand, { logo: id }); save(); if (window.applyTheme) applyTheme(); renderHost(); toast("logo added", "ok");
  }).catch(err => { if (m) m.textContent = err.message || "that picture could not be added"; });
});
document.addEventListener("click", e => {
  const b = e.target.closest('[data-brand="clear"]'); if (!b || !isHost()) return;
  if (S.brand) { S.brand.logo = ""; if (!S.brand.name) delete S.brand; } save(); if (window.applyTheme) applyTheme(); renderHost(); toast("logo removed", "ok");
});
// a small copy of the logo (a few KB) that goes in the room, so phones can show it
const thumbs = {};
function logoThumb(ref) {
  if (/^https:/.test(ref)) return Promise.resolve(ref);
  if (thumbs[ref]) return thumbs[ref];
  const src = window.Pics ? Pics.src(ref) : ""; if (!src) return Promise.resolve("");
  return thumbs[ref] = new Promise(res => {
    const im = new Image();
    im.onload = () => { const k = Math.min(1, 192 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); try { res(c.toDataURL("image/webp", .8)); } catch (e) { res(""); } };
    im.onerror = () => res(""); im.src = src;
  }).then(d => { if (!d) delete thumbs[ref]; return d; });
}

/* ---------- avatars (a glyph each team picked on its phone), when assets/avatars.js is there ---------- */
function avatar(k) {
  const id = ((S.live || {}).avatar || {})[k], svg = window.BuzzAvatars && id != null ? window.BuzzAvatars[id] : "";
  return svg ? '<span class="av" aria-hidden="true" title="' + e8(id) + '">' + (typeof svg === "string" ? svg : "") + "</span>" : "";
}

/* ---------- the day of the show: a checklist that follows the theme ---------- */
const DAY = {
  lab: ["a quick run through of round one"],
  christmas: ["snacks and mince pies out", "tinsel on the tv table"],
  halloween: ["lights low (candles stay safe)", "a prize for the best costume"],
  birthday: ["balloons up, cake somewhere safe", "a prize for the birthday team"],
  pub: ["agree when last orders is", "beer mats and pens on every table"]
};
function dayItems() {
  const q = window.QuizHost ? QuizHost.Q() : { rounds: [] }, rs = q.rounds.filter(r => !r.tb), th = window.themeOf ? themeOf() : "lab";
  const l = ["laptop charged and plugged in", "tv plugged in and showing the laptop", "sound on and tested", "wifi works, or a phone hotspot is ready"];
  if (rs.some(r => r.type === "paper" || r.type === "tune")) l.push("pens and printed answer sheets on every table");
  if (rs.some(r => r.type === "tune")) l.push("spotify ready on the speaker");
  if ((S.teams || []).length) l.push("every captain has the join link on their phone");
  return l.concat(DAY[th] || []).concat(["press start presenting"]);
}
function checklistHTML() {
  const done = S.dayList || {}, items = dayItems(), n = items.filter(t => done[t]).length;
  return '<details class="daylist panel"' + (n && n < items.length ? " open" : "") + '><summary><b>the day of the show</b><span class="chip">' + n + ' of ' + items.length + '</span></summary>' +
    '<ul class="checks daychecks">' + items.map(t => '<li class="' + (done[t] ? "ok" : "") + '"><label><input type="checkbox" data-day="' + e8(t) + '"' + (done[t] ? " checked" : "") + '> ' + e8(t) + '</label></li>').join("") + '</ul>' +
    '<div class="row"><button class="btn sm" data-day-clear="1">clear the ticks</button></div></details>';
}
document.addEventListener("change", e => {
  const t = e.target.dataset && e.target.dataset.day; if (t == null || !isHost()) return;
  S.dayList = S.dayList || {}; if (e.target.checked) S.dayList[t] = 1; else delete S.dayList[t]; save(); renderHost();
});
document.addEventListener("click", e => { if (e.target.closest("[data-day-clear]") && isHost()) { S.dayList = {}; save(); renderHost(); } });

/* ---------- "your night": autopilot and practice solo ---------- */
function homeHTML() {
  const ap = window.Autopilot, hasAp = window.Pro ? Pro.has("autopilot") : false, hasSolo = window.Pro ? Pro.has("solo") : false;
  return '<section class="studiocards"><div class="scard"><div class="ph"><h3>autopilot</h3>' + (hasAp ? "" : '<em class="protag">pro</em>') + '</div>' +
    '<p class="sub">the quiz runs itself: questions open, close on their timers, the answer shows, then the next question and the next round. paper rounds wait for you to type the scores.</p>' +
    (ap ? ap.switchInner() : "") + '</div>' +
    '<div class="scard"><div class="ph"><h3>practice solo</h3>' + (hasSolo ? "" : '<em class="protag">pro</em>') + '</div>' +
    '<p class="sub">you and three bot teams play the whole quiz on autopilot. good for learning the controls or trying a new quiz.</p>' +
    '<div class="row"><button class="btn' + (hasSolo ? " main" : "") + '" data-solo="1">practice solo</button></div></div></section>';
}

/* ---------- keyboard help ---------- */
const KEYS = [["space or right arrow", "do the main button (next step)"], ["left arrow", "go back one step"], ["a", "autopilot on or off (run the quiz tab)"], ["p", "pause or resume autopilot"], ["s", "skip the autopilot countdown"], ["u", "undo the last points change"], ["1 to 8", "go to a tab"], ["?", "show or hide this help"], ["esc", "close this help"], ["f and h", "on the tv window: full screen, back to the host view"]];
let helpEl = null;
function toggleHelp(on) {
  if (helpEl) { helpEl.remove(); helpEl = null; if (on !== true) return; }
  if (on === false) return;
  helpEl = document.createElement("div"); helpEl.className = "helpsheet"; helpEl.setAttribute("role", "dialog"); helpEl.setAttribute("aria-modal", "true"); helpEl.setAttribute("aria-label", "keyboard shortcuts");
  helpEl.innerHTML = '<div class="helpcard"><h3><b>&gt;</b> keys</h3><dl>' + KEYS.map(([k, d]) => '<dt><kbd>' + e8(k) + '</kbd></dt><dd>' + e8(d) + '</dd>').join("") + '</dl><div class="row"><button class="btn sm main" data-help-close="1">close</button></div></div>';
  helpEl.onclick = e => { if (e.target === helpEl || e.target.closest("[data-help-close]")) toggleHelp(false); };
  document.body.appendChild(helpEl); const b = helpEl.querySelector("button"); if (b) b.focus();
}
document.addEventListener("click", e => { if (e.target.closest("[data-help]") && isHost()) toggleHelp(); });
document.addEventListener("keydown", e => {
  if (!isHost() || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "Escape" && helpEl) { toggleHelp(false); return; }
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable) return;
  if (document.querySelector(".bz-sheet")) return; // the pro sheet is open
  const k = e.key;
  if (k === "?") { e.preventDefault(); toggleHelp(); }
  else if (k === "a" && window.Autopilot) { e.preventDefault(); Autopilot.toggle(); }
  else if (k === "p" && window.Autopilot) { e.preventDefault(); Autopilot.pause(); }
  else if (k === "s" && window.Autopilot) { e.preventDefault(); Autopilot.skip(); }
  else if (k === "u" && window.QuizHost) { e.preventDefault(); const q = QuizHost.Q(); if (q.log && q.log.length) { QuizHost.undo(); toast("last points change undone", "ok"); } else toast("nothing to undo yet", "warn"); }
  else if (/^[1-9]$/.test(k)) { const t = document.querySelectorAll("#tabs [data-tab]")[+k - 1]; if (t) { e.preventDefault(); t.click(); } }
});

window.Studio = { toast, planChip, themePickerHTML, setTheme, brandHTML, logoThumb, avatar, checklistHTML, homeHTML, help: toggleHelp };
if (isHost()) { try { renderTop(); renderHost(); } catch (e) {} }
