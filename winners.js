// the final results as a picture to share in the group chat: the podium, then everyone else.
// used by the laptop (save) and the phone remote (share). draws on a canvas, no outside images, no emoji.
// colours come from the page's theme (lab by default), type is inconsolata like the rest of buzz.
const W = 1080, H = 1350;
const MONO = "Inconsolata, 'Cascadia Mono', Consolas, monospace";

function pal() {
  const cs = getComputedStyle(document.documentElement), v = (n, d) => (cs.getPropertyValue(n) || "").trim() || d;
  return { bg: v("--surface", "#0F1115"), panel: v("--surface-raised", "#171A20"), ink: v("--ink", "#EEEBE4"), mute: v("--ink-muted", "#9AA0AB"), line: v("--line", "#262A32"), brand: v("--brand", "#71AB97"), on: v("--on-brand", "#0F1115"), gold: v("--brand", "#71AB97") };
}
function fit(ctx, text, max, size, weight) {
  let s = size;
  do { ctx.font = weight + " " + s + "px " + MONO; s -= 2; } while (ctx.measureText(text).width > max && s > 16);
  return text;
}
const half = n => { const a = Math.abs(n), w = Math.floor(a), h = a - w >= .5 ? ".5" : ""; return (n < 0 ? "−" : "") + (w + h || "0"); };
function crown(x, cx, cy, s, color) {
  x.fillStyle = color; x.beginPath();
  x.moveTo(cx - s, cy + s * .6); x.lineTo(cx - s * 1.1, cy - s * .5); x.lineTo(cx - s * .5, cy); x.lineTo(cx, cy - s * .8); x.lineTo(cx + s * .5, cy); x.lineTo(cx + s * 1.1, cy - s * .5); x.lineTo(cx + s, cy + s * .6); x.closePath(); x.fill();
}

// the title: the quiz name (the host passes the brand name first when there is one). only the christmas theme may say christmas.
function cleanTitle(t) {
  t = String(t || "").trim(); const th = window.BuzzTheme ? window.BuzzTheme.current() : "lab";
  if (!t || (/christmas|xmas/i.test(t) && th !== "christmas")) return "quiz night";
  return t;
}
export function drawWinners(title, teams, awards) {
  title = cleanTitle(title);
  const P = pal(), c = document.createElement("canvas"); c.width = W; c.height = H;
  const x = c.getContext("2d");
  x.fillStyle = P.bg; x.fillRect(0, 0, W, H);
  // calm grid and a faint glow, like the tv
  x.strokeStyle = P.line; x.globalAlpha = .45; x.lineWidth = 1;
  for (let i = 0; i <= W; i += 60) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); }
  for (let j = 0; j <= H; j += 60) { x.beginPath(); x.moveTo(0, j); x.lineTo(W, j); x.stroke(); }
  x.globalAlpha = 1;
  const g = x.createRadialGradient(W / 2, 0, 20, W / 2, 0, 900); g.addColorStop(0, P.brand + "40"); g.addColorStop(1, "transparent");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const rows = teams.slice().sort((a, b) => b.score - a.score);
  let place = 0; rows.forEach((r, i) => { if (i === 0 || r.score !== rows[i - 1].score) place = i + 1; r.place = place; });
  x.textAlign = "left"; x.fillStyle = P.mute; x.font = "600 30px " + MONO;
  x.fillText(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }).toLowerCase(), 70, 96);
  x.fillStyle = P.brand; x.font = "700 76px " + MONO; x.fillText(">", 70, 190);
  x.fillStyle = P.ink; fit(x, title, W - 230, 76, "700"); x.fillText(title.toLowerCase(), 130, 190);
  // podium: 2nd, 1st, 3rd
  const pod = [rows[1], rows[0], rows[2]], hs = [250, 340, 220], cx = [W / 2 - 300, W / 2, W / 2 + 300], base = 790;
  x.textAlign = "center";
  pod.forEach((r, i) => {
    if (!r) return;
    const h = hs[i], left = cx[i] - 140, first = r.place === 1, top = base - h;
    // block: brand for first place, the theme's raised panel for the rest. the team colour is only a thin stripe on top
    x.fillStyle = first ? P.brand : P.panel;
    x.beginPath(); if (x.roundRect) x.roundRect(left, top, 280, h, [14, 14, 0, 0]); else x.rect(left, top, 280, h); x.fill();
    if (!first) { x.strokeStyle = P.line; x.lineWidth = 2; x.stroke(); }
    x.fillStyle = r.color || P.brand; x.fillRect(left + 24, top, 232, 8);
    x.fillStyle = first ? P.on : P.ink;
    x.font = "700 100px " + MONO; x.fillText(String(r.place), cx[i], top + 120);
    x.font = "700 40px " + MONO; x.fillText(half(r.score), cx[i], top + 176);
    x.fillStyle = P.ink; fit(x, r.name, 270, 40, "700"); x.fillText(r.name, cx[i], top - 24);
    if (r.place === 1) crown(x, cx[i], base - h - 100, 38, P.brand);
  });
  // everyone else
  x.textAlign = "left"; let y = base + 84;
  rows.slice(3).slice(0, awards && awards.length ? 5 : 8).forEach(r => {
    x.fillStyle = P.mute; x.font = "600 34px " + MONO; x.fillText(String(r.place), 150, y);
    x.fillStyle = r.color || P.ink; x.beginPath(); x.arc(225, y - 12, 10, 0, 7); x.fill();
    x.fillStyle = P.ink; fit(x, r.name, 560, 34, "600"); x.fillText(r.name, 255, y);
    x.textAlign = "right"; x.font = "600 34px " + MONO; x.fillText(half(r.score), W - 150, y); x.textAlign = "left";
    y += 54;
  });
  // awards, when the host has pro
  if (awards && awards.length) {
    y = Math.max(y + 20, H - 200); x.fillStyle = P.line; x.fillRect(150, y - 44, W - 300, 2);
    x.fillStyle = P.mute; x.font = "600 26px " + MONO; x.fillText("awards", 150, y - 8);
    awards.slice(0, 3).forEach((a, i) => { x.fillStyle = P.brand; x.font = "700 28px " + MONO; x.fillText(a.name, 150, y + 34 + i * 38); x.fillStyle = P.ink; x.textAlign = "right"; x.font = "600 28px " + MONO; x.fillText(a.team, W - 150, y + 34 + i * 38); x.textAlign = "left"; });
  }
  x.textAlign = "left"; x.fillStyle = P.mute; x.font = "600 26px " + MONO; x.fillText("buzz", 70, H - 46);
  const wd = x.measureText("buzz").width; x.fillStyle = P.brand; x.fillRect(70 + wd + 6, H - 70, 14, 26);
  x.textAlign = "right"; x.fillStyle = P.mute; x.fillText("by testerlabs", W - 70, H - 46);
  return c;
}
async function fontsReady() { try { await Promise.all([document.fonts.load("700 40px Inconsolata"), document.fonts.load("600 40px Inconsolata")]); } catch (e) { } }
export async function winnersBlob(title, teams, awards) {
  await fontsReady();
  return new Promise((ok, bad) => drawWinners(title, teams, awards).toBlob(b => b ? ok(b) : bad(new Error("no picture")), "image/png"));
}
export async function saveWinners(title, teams, awards) {
  const b = await winnersBlob(title, teams, awards), a = document.createElement("a");
  a.href = URL.createObjectURL(b); a.download = (title || "quiz").replace(/[^\w -]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() + "-results.png";
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
