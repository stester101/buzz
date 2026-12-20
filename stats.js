// stats after the game (pro): points by round for every team, how often phone answers scored, how fast teams answered,
// each team's best round, and the results as a spreadsheet. everything is worked out from the show's own record
// (scores, results, answer times), so it works the moment a round is scored.
import { Q, PAPER, TYPES } from "./quiz-host.js";

const e11 = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isHost = () => typeof view !== "undefined" && view === "host";
const col = k => { const C = typeof TEAM_COLS !== "undefined" ? TEAM_COLS : ["#71AB97"]; return C[k % C.length]; };
const tn = k => (S.teams && S.teams[k] && S.teams[k].name) || "team " + (+k + 1);

export function compute() {
  const q = Q(), T = S.teams || [], rs = q.rounds || [], n = T.length;
  const per = rs.map(() => Array(n).fill(0));            // points by round and team
  const asked = Array(n).fill(0), hit = Array(n).fill(0); // phone rounds: questions that scored
  const times = T.map(() => []);
  const phoneQ = rs.map(() => 0);
  Object.entries(q.results || {}).forEach(([key, R]) => {
    const [ri, ii] = key.split(":"); const r = rs[+ri]; if (!r || !R || !R.scored || ii === "ex") return;
    Object.entries(R.pts || {}).forEach(([k, v]) => { if (per[+ri] && k < n) per[+ri][k] += +v || 0; });
    if (!PAPER(r.type) && r.type !== "elf" && ii !== "grid") {
      phoneQ[+ri]++;
      T.forEach((t, k) => { asked[k]++; if (+(R.pts || {})[k] > 0) hit[k]++; });
      Object.entries(R.times || {}).forEach(([k, s]) => { if (times[+k]) times[+k].push(+s); });
    }
  });
  const rows = T.map((t, k) => {
    const row = per.map(p => p[k]), tot = q.scores[k] || 0, adj = tot - row.reduce((s, v) => s + v, 0);
    let best = -1; row.forEach((v, i) => { if (v > 0 && (best < 0 || v > row[best])) best = i; });
    const tm = times[k], avg = tm.length ? tm.reduce((s, v) => s + v, 0) / tm.length : null;
    return { k, name: t.name, row, total: tot, adj, best, acc: asked[k] ? hit[k] / asked[k] : null, asked: asked[k], hit: hit[k], avg, nt: tm.length };
  });
  rows.sort((a, b) => b.total - a.total);
  return { rounds: rs.map((r, i) => ({ i, title: r.title, type: r.type, played: per[i].some(v => v) || Object.keys(q.results || {}).some(x => x.split(":")[0] === String(i) && q.results[x].scored) })), rows, hasData: rows.some(r => r.total || r.row.some(Boolean)) || Object.values(q.results || {}).some(R => R && R.scored) };
}

function chart(d) {
  const rs = d.rounds.filter(r => r.played), n = d.rows.length; if (!rs.length || !n) return "";
  const W = 720, H = 230, L = 34, B = 40, T0 = 12, pw = W - L - 8, ph = H - B - T0;
  const max = Math.max(4, ...d.rows.flatMap(r => rs.map(x => r.row[x.i])));
  const nice = max <= 8 ? 2 : max <= 20 ? 5 : 10, top = Math.ceil(max / nice) * nice, gw = pw / rs.length, bw = Math.max(2, Math.min(18, (gw - 8) / n));
  let s = '<svg class="statchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="points by round for each team">';
  for (let v = 0; v <= top; v += nice) { const y = T0 + ph - v / top * ph; s += '<line x1="' + L + '" x2="' + (W - 8) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" class="grid"/><text x="' + (L - 6) + '" y="' + (y + 4).toFixed(1) + '" class="ax" text-anchor="end">' + v + '</text>'; }
  rs.forEach((r, gi) => {
    const gx = L + gi * gw + (gw - bw * n) / 2;
    d.rows.forEach((row, ti) => { const v = row.row[r.i], h = v / top * ph; s += '<rect x="' + (gx + ti * bw).toFixed(1) + '" y="' + (T0 + ph - h).toFixed(1) + '" width="' + (bw - 1).toFixed(1) + '" height="' + Math.max(0, h).toFixed(1) + '" rx="2" fill="' + col(row.k) + '"><title>' + e11(row.name) + ', ' + e11(r.title) + ': ' + v + '</title></rect>'; });
    s += '<text x="' + (L + gi * gw + gw / 2).toFixed(1) + '" y="' + (H - B + 16) + '" class="ax" text-anchor="middle">' + (gi + 1) + '</text>';
  });
  return s + '<text x="' + (L + pw / 2) + '" y="' + (H - 6) + '" class="ax" text-anchor="middle">round</text></svg>';
}
const fmtT = s => s == null ? "n/a" : s.toFixed(1) + " s";
const pct = v => v == null ? "n/a" : Math.round(v * 100) + "%";

function html() {
  if (!(window.Pro && Pro.has("stats"))) return '<section class="panel lead"><div class="ph"><h2>stats</h2><em class="protag">pro</em></div><p class="sub">after the game: points by round for every team, how often phone answers scored, how fast each team answered, the best round for each team, and a spreadsheet of it all.</p><div class="row"><button class="btn main" data-plan="stats">unlock with pro</button></div></section>';
  const d = compute();
  if (!d.hasData) return '<section class="panel lead"><div class="ph"><h2>stats</h2></div><p class="sub">no results yet. play a round and the stats appear here as soon as it is scored.</p><div class="row"><button class="btn" data-go-tab="show">go to run the quiz</button></div></section>';
  const best = d.rows.map(r => r.best >= 0 ? d.rounds[r.best].title : null);
  return '<section class="panel lead" id="statsPanel"><div class="ph"><h2>stats</h2><div class="row"><button class="btn sm" data-stats="csv">export results (csv)</button><button class="btn sm" data-stats="csv2">export stats (csv)</button></div></div>' +
    '<h3 class="bqh">points by round</h3>' + chart(d) +
    '<div class="statlegend">' + d.rows.map(r => '<span style="--c:' + col(r.k) + '"><i></i>' + e11(r.name) + '</span>').join("") + '</div>' +
    '<h3 class="bqh">the table</h3><div class="scroll"><table class="csvtab stattab"><thead><tr><th>#</th><th>team</th><th>points</th><th>phone answers that scored</th><th>average answer time</th><th>best round</th></tr></thead><tbody>' +
    d.rows.map((r, i) => '<tr><td>' + (i + 1) + '</td><td><i class="sw" style="background:' + col(r.k) + '"></i>' + e11(r.name) + '</td><td class="num">' + r.total + '</td><td class="num">' + pct(r.acc) + (r.asked ? ' <small>' + r.hit + ' of ' + r.asked + '</small>' : '') + '</td><td class="num">' + fmtT(r.avg) + '</td><td>' + (best[i] ? e11(best[i]) + ' <small>' + r.row[r.best] + ' pts</small>' : '<small>none yet</small>') + '</td></tr>').join("") + '</tbody></table></div>' +
    '<p class="sub">answer times come from the phones, from the moment the question opened. teams answered by the host (no phone) have no time. bots count like teams.</p></section>';
}

function download(name, text) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([String.fromCharCode(0xFEFF) + text], { type: "text/csv" })); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function statsCSV() {
  const d = compute(), cell = v => '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"', rs = d.rounds;
  const rows = [["place", "team"].concat(rs.map((r, i) => (i + 1) + ". " + r.title), ["adjusted by hand", "total", "phone answers that scored (%)", "average answer time (s)", "best round"])];
  d.rows.forEach((r, i) => rows.push([i + 1, r.name].concat(r.row, [r.adj, r.total, r.acc == null ? "" : Math.round(r.acc * 100), r.avg == null ? "" : r.avg.toFixed(1), r.best >= 0 ? rs[r.best].title : ""])));
  return rows.map(r => r.map(cell).join(",")).join(String.fromCharCode(13, 10));
}
document.addEventListener("click", e => {
  if (!isHost()) return;
  const g = e.target.closest("[data-go-tab]"); if (g) { const t = document.querySelector('#tabs [data-tab="' + g.dataset.goTab + '"]'); if (t) t.click(); return; }
  const b = e.target.closest("[data-stats]"); if (!b) return;
  if (!Pro.gate("stats")) return;
  if (b.dataset.stats === "csv") { download("quiz-results.csv", window.QuizHost.resultsCSV()); window.Studio && Studio.toast("results saved as a spreadsheet", "ok"); }
  else { download("quiz-stats.csv", statsCSV()); window.Studio && Studio.toast("stats saved as a spreadsheet", "ok"); }
});
// keep the page live while it is open (redraws only when the numbers change)
setInterval(() => { if (!isHost() || hostTab !== "stats" || document.hidden || !(window.Pro && Pro.has("stats"))) return; const m = document.getElementById("hmain"); if (!m) return; const h = html(); if (m.dataset.statsSig !== h) { m.dataset.statsSig = h; m.innerHTML = h; } }, 2000);

window.Stats = { html, compute, statsCSV };
if (isHost()) { try { renderHost(); } catch (e) {} }
