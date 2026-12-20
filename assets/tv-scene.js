// buzz tv scenery per theme + themed "hider" for the elf round (owner: show). loaded by tv-night.js.
// the christmas scene (aurora, snow, village, elf) is drawn by host.html; every other theme is drawn here into #tvscene.
// all motion lives in tv-themes.css and stops under prefers-reduced-motion. no emoji: everything is css or svg.
const isTv = () => location.hash === "#tv";
const theme = () => (window.BuzzTheme && window.BuzzTheme.current()) || document.documentElement.getAttribute("data-theme") || "lab";
let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const R = (a, b) => a + rnd() * (b - a);
const f = n => +n.toFixed(1);

/* ---------- hiders: the thing that peeks out in "spot the elf", one per theme (viewBox 100 x 124, eyes have class "eye") ---------- */
export const HIDERS = {
  lab: '<svg viewBox="0 0 100 124" aria-hidden="true"><rect x="22" y="14" width="56" height="86" rx="6" fill="#71AB97"/><rect x="22" y="14" width="56" height="86" rx="6" fill="none" stroke="#93C4B1" stroke-width="3"/><rect class="eye" x="35" y="40" width="9" height="16" rx="2" fill="#0F1115"/><rect class="eye" x="56" y="40" width="9" height="16" rx="2" fill="#0F1115"/><path d="M38 72h24" stroke="#0F1115" stroke-width="4" stroke-linecap="round"/><path d="M34 100v14M66 100v14M28 114h12M60 114h12" stroke="#71AB97" stroke-width="5" stroke-linecap="round"/><path d="M22 52L8 44M78 52l14-8" stroke="#71AB97" stroke-width="5" stroke-linecap="round"/></svg>',
  halloween: '<svg viewBox="0 0 100 124" aria-hidden="true"><path d="M50 22c0-8 4-14 10-16" stroke="#6BA43A" stroke-width="6" stroke-linecap="round" fill="none"/><ellipse cx="50" cy="76" rx="42" ry="40" fill="#F07D1A"/><path d="M50 36c-16 8-24 24-24 40s8 32 24 40M50 36c16 8 24 24 24 40s-8 32-24 40" stroke="#C4570A" stroke-width="3" fill="none"/><path d="M26 66l14 2-8-14zM74 66l-14 2 8-14z" fill="#2A1608"/><path d="M30 88l8 8 6-7 6 7 6-7 8 7 6-8-6-4-8 5-6-6-6 6-8-5z" fill="#2A1608"/><circle class="eye" cx="38" cy="64" r="3" fill="#FFD27A"/><circle class="eye" cx="62" cy="64" r="3" fill="#FFD27A"/></svg>',
  birthday: '<svg viewBox="0 0 100 124" aria-hidden="true"><path d="M50 108c-2 6 2 10 0 16" stroke="#F4F1EA" stroke-width="2" fill="none"/><path d="M50 4c24 0 38 20 38 42 0 24-18 46-38 58-20-12-38-34-38-58C12 24 26 4 50 4z" fill="#F07A8C"/><path d="M30 18c-8 8-12 18-12 30" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M44 104l6 8 6-8z" fill="#D55A70"/><circle class="eye" cx="38" cy="50" r="3.4" fill="#2A1020"/><circle class="eye" cx="62" cy="50" r="3.4" fill="#2A1020"/><path d="M40 64q10 10 20 0" stroke="#2A1020" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="30" cy="62" r="4.5" fill="#FFC94A" opacity=".55"/><circle cx="70" cy="62" r="4.5" fill="#FFC94A" opacity=".55"/></svg>',
  pub: '<svg viewBox="0 0 100 124" aria-hidden="true"><path d="M72 40h8c8 0 12 6 12 14v22c0 8-4 14-12 14h-8" stroke="#E8BD68" stroke-width="7" fill="none"/><path d="M18 30h56l-4 84H22z" fill="#D9A441"/><path d="M18 30h56l-1 14H19z" fill="#F7EBD0"/><path d="M12 30c0-10 8-16 16-14 4-8 18-8 22 0 8-4 20 2 20 12H12z" fill="#FBF4E2"/><circle class="eye" cx="36" cy="72" r="3.6" fill="#2A1A06"/><circle class="eye" cx="58" cy="72" r="3.6" fill="#2A1A06"/><path d="M38 88q9 8 18 0" stroke="#2A1A06" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M28 56v44" stroke="#fff" stroke-opacity=".3" stroke-width="4" stroke-linecap="round"/></svg>'
};
export const HIDER_NAME = { lab: "cursor", halloween: "pumpkin", birthday: "balloon", pub: "pint", christmas: "elf" };
export const hiderName = () => HIDER_NAME[theme()] || "elf";
export const hiderSvg = fallback => HIDERS[theme()] || fallback;

/* ---------- scenery ---------- */
const bat = (i) => '<svg class="sc-bat" viewBox="0 0 64 32" aria-hidden="true" style="--y:' + f(R(6, 52)) + '%;--d:' + f(R(18, 34)) + 's;--dl:-' + f(R(0, 30)) + 's;--s:' + f(R(.5, 1.1)) + '"><g class="wing wl"><path d="M32 16C24 6 12 4 2 8c6 2 6 8 4 12 4-3 8-1 10 4 2-4 8-6 16-8z" fill="currentColor"/></g><g class="wing wr"><path d="M32 16c8-10 20-12 30-8-6 2-6 8-4 12-4-3-8-1-10 4-2-4-8-6-16-8z" fill="currentColor"/></g><ellipse cx="32" cy="18" rx="4" ry="7" fill="currentColor"/></svg>';
const balloon = (i, cols) => { const c = cols[i % cols.length]; return '<svg class="sc-balloon" viewBox="0 0 60 130" aria-hidden="true" style="--x:' + f(R(4, 94)) + '%;--d:' + f(R(26, 44)) + 's;--dl:-' + f(R(0, 40)) + 's;--s:' + f(R(.7, 1.3)) + ';--c:' + c + '"><path d="M30 6c14 0 24 12 24 28 0 18-12 32-24 40C18 66 6 52 6 34 6 18 16 6 30 6z" fill="var(--c)"/><path d="M18 18c-5 5-8 11-8 18" stroke="#fff" stroke-opacity=".45" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="M26 74h8l-4 7z" fill="var(--c)"/><path d="M30 81c-4 14 4 24 0 48" stroke="#F4F1EA" stroke-opacity=".5" stroke-width="1.5" fill="none"/></svg>'; };
const BUNT = ["#FFC94A", "#5CC8E0", "#F07A8C", "#F4F1EA", "#9BD45B"];

function build(host, t) {
  seed = 11; let h = "";
  if (t === "lab") {
    h = '<div class="sc-glow"></div><div class="sc-grid"></div><div class="sc-scan"></div>' + '<div class="sc-vig"></div>';
  } else if (t === "halloween") {
    let stars = ""; for (let i = 0; i < 26; i++) stars += '<circle class="sc-tw" cx="' + f(R(0, 1920)) + '" cy="' + f(R(0, 600)) + '" r="' + f(R(1, 2.4)) + '" style="--dl:-' + f(R(0, 6)) + 's"/>';
    h = '<div class="sc-sky hw"></div><svg class="sc-svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="mg" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#F6E9C8" stop-opacity=".5"/><stop offset="1" stop-color="#F6E9C8" stop-opacity="0"/></radialGradient></defs><g fill="#F2EAE0">' + stars + '</g>' +
      '<circle cx="1560" cy="230" r="300" fill="url(#mg)"/><circle cx="1560" cy="230" r="120" fill="#F2E6C4"/><g fill="#D9C99A" opacity=".55"><circle cx="1520" cy="196" r="22"/><circle cx="1600" cy="268" r="30"/><circle cx="1540" cy="290" r="12"/><circle cx="1610" cy="190" r="10"/></g>' +
      '<path d="M0 930c160-30 280-70 420-60s260 50 420 40 300-70 480-60 360 50 600 20v240H0z" fill="#0B080D"/><g stroke="#070508" stroke-width="14" stroke-linecap="round" fill="none"><path d="M150 960c0-120 6-240-4-340"/><path d="M146 760c-50-40-90-60-130-70M148 690c40-50 80-80 124-96M146 640c-26-20-40-50-44-80M150 600c26-30 50-40 90-60"/></g>' +
      '<g fill="#0B080D"><rect x="1560" y="900" width="46" height="70" rx="22"/><rect x="1650" y="920" width="40" height="60" rx="20"/><rect x="1720" y="896" width="50" height="76" rx="24"/></g></svg>' +
      '<div class="sc-bats">' + [0, 1, 2, 3, 4, 5].map(bat).join("") + '</div><div class="sc-fog f1"></div><div class="sc-fog f2"></div><div class="sc-fog f3"></div><div class="sc-vig"></div>';
  } else if (t === "birthday") {
    let bunt = "", n = 18; for (let i = 0; i < n; i++) { const x = i * (1920 / (n - 1)), y = 54 + 70 * Math.sin(Math.PI * i / (n - 1)) * 0 + 38 * Math.sin(Math.PI * (i / (n - 1))); bunt += '<path d="M' + f(x - 34) + ' ' + f(y - 6) + 'L' + f(x + 34) + ' ' + f(y - 6) + 'L' + f(x) + ' ' + f(y + 66) + 'Z" fill="' + BUNT[i % BUNT.length] + '" opacity=".9"/>'; }
    let conf = ""; for (let i = 0; i < 46; i++) conf += '<i style="left:' + f(R(0, 100)) + '%;--w:' + f(R(7, 14)) + 'px;--h:' + f(R(10, 20)) + 'px;--c:' + BUNT[i % BUNT.length] + ';--d:' + f(R(9, 20)) + 's;--dl:-' + f(R(0, 20)) + 's;--r:' + Math.round(R(200, 700)) + 'deg;--x:' + f(R(-6, 6)) + 'vw"></i>';
    h = '<div class="sc-sky bd"></div><div class="sc-glow bd"></div><svg class="sc-svg top" viewBox="0 0 1920 160" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40Q960 140 1920 40" stroke="#F4F1EA" stroke-opacity=".4" stroke-width="3" fill="none"/>' + bunt.replace(/y="/g, 'y="') + '</svg>' +
      '<div class="sc-balloons">' + Array.from({ length: 8 }, (_, i) => balloon(i, ["#F07A8C", "#FFC94A", "#5CC8E0", "#9BD45B", "#F4F1EA"])).join("") + '</div><div class="sc-conf">' + conf + '</div><div class="sc-vig"></div>';
  } else if (t === "pub") {
    let bok = ""; const cs = ["#D9A441", "#E8BD68", "#D9654F", "#F1E9DA", "#7FB3A1"];
    for (let i = 0; i < 22; i++) bok += '<i style="left:' + f(R(0, 100)) + '%;top:' + f(R(0, 100)) + '%;--s:' + f(R(50, 190)) + 'px;--c:' + cs[i % cs.length] + ';--o:' + f(R(.07, .2)) + ';--d:' + f(R(16, 34)) + 's;--dl:-' + f(R(0, 30)) + 's"></i>';
    h = '<div class="sc-sky pb"></div><div class="sc-chalk"></div><div class="sc-bokeh">' + bok + '</div>' +
      '<svg class="sc-svg" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="sc-doodle" fill="none" stroke="#F1E9DA" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M86 980c60-10 120-14 200-8M96 1000c80-8 160-6 240-14"/><path d="M1580 990l14-34 14 34-34-22h40z"/><path d="M1700 1000c10-30 40-30 50 0M1760 988c10-24 34-24 42 0"/><path d="M110 120l10 24 26 2-20 16 6 26-22-14-22 14 6-26-20-16 26-2z" opacity=".7"/><path d="M1790 150c12-18 34-12 34 6 0 16-22 26-34 38-12-12-34-22-34-38 0-18 22-24 34-6z" opacity=".7"/></g></svg><div class="sc-frame"></div><div class="sc-vig"></div>';
  }
  host.className = "t-" + t; host.innerHTML = h;
}

let node = null, last = "";
function mount() {
  if (!isTv() || !document.body) return;
  document.body.classList.add("tvmode");
  if (!node) { node = document.createElement("div"); node.id = "tvscene"; node.setAttribute("aria-hidden", "true"); document.body.prepend(node); }
  const t = theme(); if (t === last) return; last = t;
  if (t === "christmas") { node.innerHTML = ""; return; }
  build(node, t);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
window.addEventListener("buzz-theme", mount);
window.addEventListener("hashchange", mount);
