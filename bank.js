// question bank, spreadsheet import and share links (pro). lives in the questions tab.
//  - bank: search every question in your saved library and the ready-made packs, add one to the current round in one click
//  - import: paste or load a spreadsheet (round type, question, answer, extra), see which rows are bad, then import the good ones
//  - share link: the whole quiz packed into the address after "#q=" (deflate + base64url), so nothing goes to a server.
//    opening such a link offers to load it. opening a link is free; making one needs pro.
import { TYPES, parseItem, Q } from "./quiz-host.js";

const e10 = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isHost = () => typeof view !== "undefined" && view === "host";
const NL = String.fromCharCode(10);
const toast = (t, k, a) => window.Studio && Studio.toast(t, k, a);

/* ---------- reading a quiz text file ("## type | title" then one question per line) ---------- */
export function parseQuizText(txt) {
  const out = []; let cur = null;
  String(txt || "").split(NL).forEach(l => {
    const s = l.trim(); if (!s) return;
    if (s.startsWith("##")) { const c = s.replace(/^#+/, "").split("|").map(x => x.trim()), t = (c[0] || "").toLowerCase(); if (!TYPES[t]) { cur = null; return; } cur = { type: t, title: c[1] || TYPES[t].title, items: [] }; out.push(cur); return; }
    if (s.startsWith("#") || !cur || cur.type === "elf") return;
    const it = parseItem(cur.type, s.split("|").map(x => x.trim())); if (it) cur.items.push(it);
  });
  return out;
}
const itemText = (type, it) => type === "first" ? it.a + " or " + it.b : type === "clue" || type === "pixel" || type === "tune" ? (it.a || "") + (type === "clue" ? " " + (it.clues || []).join(" ") : "") : (it.q || "") + " " + (it.a != null ? it.a : "");
const itemLabel = (type, it) => type === "first" ? it.a + " (" + it.ya + ") or " + it.b + " (" + it.yb + ")" : type === "clue" ? it.a + ": " + ((it.clues || [])[0] || "") : type === "pixel" || type === "tune" ? it.a : (it.q || "") + (it.a != null && it.a !== "" && type !== "unique" ? " | " + it.a : "");

/* ---------- sources: library, previous rounds and the ready-made packs ---------- */
let index = null, loading = null, srcMsg = "";
async function packList() {
  try { const j = await fetch("./quizzes/index.json").then(r => r.ok ? r.json() : Promise.reject()); const arr = Array.isArray(j) ? j : j.packs || j.quizzes || []; return arr.map(x => typeof x === "string" ? { name: x.replace(/\.txt$/, ""), title: x.replace(/\.txt$/, "") } : { name: String(x.file || x.slug || x.id || x.name || "").replace(/\.txt$/, ""), title: x.title || x.name || x.id }).filter(x => /^[a-z0-9-]+$/.test(x.name)); }
  catch (e) { return ["quick", "starter", "christmas", "pub-quiz"].map(n => ({ name: n, title: n })); }
}
async function load() {
  if (index) return index; if (loading) return loading;
  loading = (async () => {
    const all = [], add = (src, rounds) => rounds.forEach(r => (r.items || []).forEach((it, i) => all.push({ src, type: r.type, round: r.title, it, i, text: (src + " " + r.title + " " + TYPES[r.type].title + " " + itemText(r.type, it)).toLowerCase() })));
    const q = Q(); if (q.roundsBackup) add("your previous rounds", q.roundsBackup.filter(r => r.items));
    try { if (window.Library && Library.rounds) { const lib = await Library.rounds(); if (lib && lib.length) add("your library", lib.filter(r => r.items && !r.tb)); } } catch (e) {}
    const packs = await packList();
    await Promise.all(packs.map(p => fetch("./quizzes/" + p.name + ".txt").then(r => r.ok ? r.text() : "").catch(() => "").then(t => add(p.title, parseQuizText(t)))));
    index = all; loading = null; return all;
  })();
  return loading;
}

/* ---------- csv / spreadsheet ---------- */
function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false; const t = String(text || "").replace(/\r\n?/g, NL), tab = t.includes("\t"), sep = tab ? "\t" : ",";
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"' && !cell) q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === NL) { row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim()));
}
const TYPE_BY = (() => { const m = {}; Object.entries(TYPES).forEach(([k, t]) => { m[k] = k; m[t.title.toLowerCase()] = k; }); Object.assign(m, { "general knowledge": "paper", "quiz": "paper", "text": "paper", "song": "tune", "music": "tune", "map": "map", "price": "price", "closest": "closest", "first": "first", "bluff": "bluff", "unique": "unique", "clue": "clue", "pixel": "pixel", "picture": "pixel" }); return m; })();
const cellsFor = (type, q, a, x) => {
  const ex = String(x || "").split("|").map(s => s.trim());
  switch (type) {
    case "tune": return [a || q, x || ""];
    case "unique": return [q, x || ""];
    case "clue": return [a || q].concat(String(q || "").split(";").map(s => s.trim()).filter(Boolean).filter(s => s !== a)).concat(ex.filter(Boolean));
    case "pixel": return [a, x || ""];
    case "first": return [q, a].concat(ex);
    default: return [q, a].concat(ex);
  }
};
export function readRows(text) {
  const rows = parseCSV(text), out = [];
  rows.forEach((r, n) => {
    const c = r.map(x => String(x == null ? "" : x).trim());
    if (n === 0 && /^(round\s*type|type|round)$/i.test(c[0])) return;
    const type = TYPE_BY[(c[0] || "").toLowerCase()], row = { n: n + 1, type: c[0], q: c[1] || "", a: c[2] || "", x: c[3] || "" };
    if (!type) { row.err = "round type “" + (c[0] || "") + "” is not one of: " + Object.keys(TYPES).filter(k => k !== "elf").join(", "); out.push(row); return; }
    row.t = type;
    const it = parseItem(type, cellsFor(type, row.q, row.a, row.x));
    if (!it) row.err = "needs: " + TYPES[type].help; else row.it = it;
    out.push(row);
  });
  return out;
}

/* ---------- share link ---------- */
const b64u = u8 => { let s = ""; u8.forEach(b => { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const unb64u = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function pipe(stream, bytes) { const w = stream.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(stream.readable).arrayBuffer()); }
export async function pack(text) {
  const raw = new TextEncoder().encode(text);
  if (typeof CompressionStream === "undefined") return "r." + b64u(raw);
  return b64u(await pipe(new CompressionStream("deflate"), raw));
}
export async function unpack(s) {
  if (s.startsWith("r.")) return new TextDecoder().decode(unb64u(s.slice(2)));
  return new TextDecoder().decode(await pipe(new DecompressionStream("deflate"), unb64u(s)));
}
async function shareURL() {
  const txt = window.Builder ? Builder.quizText() : ""; if (!txt.trim()) return null;
  return location.origin + location.pathname + "#q=" + await pack(txt);
}

/* ---------- the panel in the questions tab ---------- */
let st = { q: "", results: null, rows: null, csv: "", msg: "", open: false, shareMsg: "" };
function html() {
  if (!(window.Pro && Pro.has("bank"))) {
    return '<details class="panel bankbox locked"><summary><b>question bank, import and share</b><em class="protag">pro</em></summary><p class="sub">search every saved and ready-made question, import a spreadsheet, and share a whole quiz as a link that never touches a server.</p><div class="row"><button class="btn" data-plan="bank">unlock with pro</button></div></details>';
  }
  let h = '<details class="panel bankbox" id="bankbox"' + (st.open ? " open" : "") + '><summary><b>question bank, import and share</b></summary>';
  h += '<h3 class="bqh">search the bank</h3><div class="row"><input type="search" id="bankq" placeholder="search every question: a word, a name, a round type" aria-label="search the question bank" value="' + e10(st.q) + '"></div><div id="bankres">' + resultsHTML() + '</div>';
  h += '<h3 class="bqh">import a spreadsheet</h3><p class="sub">columns: <code>round type, question, answer, extra</code>. copy cells from a spreadsheet or paste a csv. extra: for which came first it is <code>thing B | year B</code>; for the map <code>lat, long</code>; for a clue ladder put the clues in the question box, separated by <code>;</code>.</p>' +
    '<textarea id="bankcsv" aria-label="spreadsheet rows" placeholder="paper, What is the capital of Australia?, Canberra,&#10;closest, How many keys on a piano?, 88, keys">' + e10(st.csv) + '</textarea>' +
    '<div class="row"><button class="btn sm" data-bank="preview">preview</button><label class="btn sm">load a csv file<input type="file" id="bankfile" accept=".csv,.tsv,.txt" hidden></label></div><div id="bankprev">' + previewHTML() + '</div>';
  h += '<h3 class="bqh">share this quiz as a link</h3><p class="sub">the quiz is packed into the link itself. nobody has to sign in and nothing is stored on a server.</p><div class="row"><button class="btn sm" data-bank="share">copy share link</button></div><p class="sub" id="bankshare">' + e10(st.shareMsg) + '</p>';
  return h + '</details>';
}
function resultsHTML() {
  if (!st.q.trim()) return '<p class="sub">type a word to search. ' + (index ? index.length.toLocaleString("en-GB") + ' questions are ready to search.' : 'the first search loads the packs.') + '</p>';
  if (!st.results) return '<p class="sub">searching...</p>';
  if (!st.results.length) return '<p class="sub">nothing found for “' + e10(st.q) + '”. try a shorter word.</p>';
  return '<ul class="bankres">' + st.results.map((x, k) => '<li><span class="chip">' + e10(TYPES[x.type].title) + '</span><span class="bq">' + e10(itemLabel(x.type, x.it)) + '<small>' + e10(x.src) + ' &middot; ' + e10(x.round) + '</small></span><button class="btn sm" data-bank="add" data-k="' + k + '">add</button></li>').join("") + '</ul>';
}
function previewHTML() {
  if (!st.rows) return "";
  if (!st.rows.length) return '<p class="sub">no rows found.</p>';
  const good = st.rows.filter(r => r.it), bad = st.rows.filter(r => r.err);
  return '<p class="sub"><b>' + good.length + '</b> good row' + (good.length === 1 ? "" : "s") + (bad.length ? ', <b class="badn">' + bad.length + '</b> to fix' : "") + '.</p><div class="scroll csvprev"><table class="csvtab"><thead><tr><th>row</th><th>type</th><th>question</th><th>answer</th><th></th></tr></thead><tbody>' +
    st.rows.slice(0, 80).map(r => '<tr class="' + (r.err ? "bad" : "ok") + '"><td>' + r.n + '</td><td>' + e10(r.t ? TYPES[r.t].title : r.type) + '</td><td>' + e10(r.q) + '</td><td>' + e10(r.a) + '</td><td>' + (r.err ? '<span class="why">' + e10(r.err) + '</span>' : '<span class="okdot"></span>') + '</td></tr>').join("") + '</tbody></table></div>' +
    '<div class="row"><button class="btn main sm" data-bank="import"' + (good.length ? "" : " disabled") + '>import ' + good.length + ' question' + (good.length === 1 ? "" : "s") + '</button><span class="sub">' + (bad.length ? 'bad rows are skipped.' : "") + '</span></div>';
}
function repaint() { const r = document.getElementById("bankres"), p = document.getElementById("bankprev"); if (r) r.innerHTML = resultsHTML(); if (p) p.innerHTML = previewHTML(); }
let qT = 0;
document.addEventListener("input", e => {
  if (!isHost()) return;
  if (e.target.id === "bankq") {
    st.q = e.target.value; st.results = null; repaint(); clearTimeout(qT);
    qT = setTimeout(async () => { const all = await load(), words = st.q.toLowerCase().split(/\s+/).filter(Boolean); st.results = words.length ? all.filter(x => words.every(w => x.text.includes(w))).slice(0, 30) : []; repaint(); }, 200);
  } else if (e.target.id === "bankcsv") st.csv = e.target.value;
});
document.addEventListener("change", e => {
  if (e.target.id === "bankfile" && e.target.files[0] && isHost()) e.target.files[0].text().then(t => { st.csv = t; st.rows = readRows(t); st.open = true; renderHost(); });
});
document.addEventListener("toggle", e => { if (e.target.id === "bankbox") st.open = e.target.open; }, true);
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-bank]"); if (!b || !isHost()) return; const a = b.dataset.bank;
  if (!Pro.gate("bank")) return;
  if (a === "add") {
    const x = (st.results || [])[+b.dataset.k]; if (!x || !window.Builder) return;
    const undo = Builder.addItem(x.type, JSON.parse(JSON.stringify(x.it)), x.round);
    toast("added to " + (undo && undo.title || "your quiz"), "ok", undo ? { label: "undo", fn: undo.undo } : null);
  } else if (a === "preview") { const t = document.getElementById("bankcsv"); st.csv = t ? t.value : st.csv; st.rows = readRows(st.csv); repaint(); }
  else if (a === "import") {
    const good = (st.rows || []).filter(r => r.it); if (!good.length) return;
    const q = Q(), before = q.rounds.length, made = [];
    good.forEach(r => { let rd = made.find(m => m.type === r.t); if (!rd) { rd = { type: r.t, title: TYPES[r.t].title, dur: TYPES[r.t].dur, items: [] }; made.push(rd); q.rounds.push(rd); } rd.items.push(r.it); });
    st.rows = null; st.csv = ""; save(); renderHost();
    toast("imported " + good.length + " question" + (good.length === 1 ? "" : "s") + " in " + made.length + " round" + (made.length === 1 ? "" : "s"), "ok", { label: "undo", fn: () => { q.rounds.splice(before, made.length); save(); renderHost(); } });
  } else if (a === "share") {
    const u = await shareURL(); if (!u) { st.shareMsg = "add some questions first."; repaint(); const m = document.getElementById("bankshare"); if (m) m.textContent = st.shareMsg; return; }
    let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch (err) {}
    st.shareMsg = (ok ? "link copied (" : "copy this link (") + Math.round(u.length / 1024 * 10) / 10 + " KB): " + (ok ? "" : u); const m = document.getElementById("bankshare"); if (m) m.textContent = st.shareMsg;
    if (u.length > 32000) toast("that link is very long. a quiz file may be safer to send", "warn"); else if (ok) toast("share link copied", "ok");
  }
});

/* ---------- opening a share link ---------- */
let offerEl = null;
async function offer() {
  const m = /^#q=([A-Za-z0-9_.-]+)$/.exec(location.hash); if (!m || !isHost()) return;
  let txt = ""; try { txt = await unpack(m[1]); } catch (e) { toast("that share link is damaged", "error"); history.replaceState(null, "", location.pathname + location.search); return; }
  const rounds = parseQuizText(txt), n = rounds.reduce((s, r) => s + r.items.length, 0);
  history.replaceState(null, "", location.pathname + location.search);
  if (!rounds.length) { toast("that share link has no questions in it", "warn"); return; }
  if (offerEl) offerEl.remove();
  const have = Q().rounds.filter(r => !r.tb).length;
  offerEl = document.createElement("div"); offerEl.className = "helpsheet"; offerEl.setAttribute("role", "dialog"); offerEl.setAttribute("aria-modal", "true"); offerEl.setAttribute("aria-label", "load a shared quiz");
  offerEl.innerHTML = '<div class="helpcard"><h3><b>&gt;</b> a shared quiz</h3><p class="sub">this link holds <b>' + rounds.length + ' round' + (rounds.length === 1 ? "" : "s") + '</b> and <b>' + n + ' question' + (n === 1 ? "" : "s") + '</b>:</p><ul class="offerlist">' + rounds.map(r => '<li>' + e10(r.title) + ' <span class="sub">' + e10(TYPES[r.type].title) + ' &middot; ' + r.items.length + '</span></li>').join("") + '</ul>' +
    (have ? '<p class="sub">you already have ' + have + ' round' + (have === 1 ? "" : "s") + '. replacing keeps them as a backup you can put back.</p>' : "") +
    '<div class="row"><button class="btn main" data-offer="replace">' + (have ? "replace my rounds" : "load it") + '</button>' + (have ? '<button class="btn" data-offer="add">add to the end</button>' : "") + '<button class="btn" data-offer="no">not now</button></div></div>';
  offerEl.onclick = e => {
    const b = e.target.closest("[data-offer]"); if (!b && e.target !== offerEl) return; const a = b ? b.dataset.offer : "no";
    if (a !== "no" && window.Builder) { Builder.loadQuiz(txt, a === "replace"); toast("loaded the shared quiz: " + n + " questions", "ok"); try { localStorage.setItem("bz_tab", "builder"); } catch (_) {} hostTab = "builder"; renderHost(); }
    offerEl.remove(); offerEl = null;
  };
  document.body.appendChild(offerEl);
}
window.addEventListener("hashchange", () => { if (/^#q=/.test(location.hash)) offer(); });
if (isHost()) { if (/^#q=/.test(location.hash)) setTimeout(offer, 300); }

window.Bank = { html, load, readRows, pack, unpack, parseQuizText, shareURL, status: () => (index ? index.length : 0) };
if (isHost() && hostTab === "builder") { try { renderHost(); } catch (e) {} }
