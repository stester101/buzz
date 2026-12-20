// buzz by testerlabs: plans and the pro unlock. no payments yet: pro opens with an unlock code (BUZZ-XXXX-XXXX).
// only the sha-256 of each code is here, so the codes themselves are not in the public source.
// API: Pro.on() · Pro.has(feature) · Pro.limit(name) · Pro.unlock(code) -> Promise<bool> · Pro.gate(feature) (true, or opens the upgrade sheet)
//      Pro.sheet(feature) opens the upgrade sheet · listen for window "buzz-pro" when the plan changes.
(function () {
  var HASHES = ["7b7fe92b77c5e513190199341f08f4941feb59067dffe51c02c78e2c944041bf", "2917ca1319d0c62c53afb82198862fedd766dde45a64ddfeed9ab1d22b4a5358", "10677ab1088232045bf685fe981d2d71fe232ec0aae9cb029bb0cffc555bc84c", "1adf3188fbc020498605a3c9cb972fec652ac5f33a022a52f1d6c7e37893ea2f", "50e02f61177e87b853a715d61206812aca865b650eb5eaaae5bafc2857224041", "df67532820a7afa87139317a7a219809535c815073c077608ac0ef77fccf8132", "7e544d81e5871d7a7c56fa59d1151e5490567fa4fad29b4c2c571db929c34055", "96752685f54118e41f6b58509002a738f19529980b1d576a35571913b79361cb", "34a01d8859dfbe9743a0a210e1be6da2a63fd381915dec689bf7cde363fc3058", "8d1f07d3f2cfb110b6b079acd69ad8c7a9759e07615462f54a0e7323c32af7fc", "967c647dd6a4fbf8388f90696cbaf657fc2e48d75d672f018f8150f6ebe4fa44", "da41d395350b963c760ef005792e6aa2ffe4929361790d43a009a521d24c04ae", "d44b0114887427dd3780fd4990bb1a7b400fbe6d3090502b765132d284204479", "236393d59da7e3fc3b2ffb1320f7a5af44e82e8f757fa5a687d9591ce8b851ac", "5da530b6cd71b7d58a8e5302b4c78937330d5c07ff551fab5ee764d6a2102012", "2a683ad073f86e6929aa9f363e7c08090bb7e3e8ce48d4bb771ba59521736781", "f6f0d80f22e1949e5729ca03e2cc3390609bb31f4eebeed96d5a9a309ca6742b", "c68c3d1ca97880a8591afc7dca49fe14b2b930a6244acd50b10a9a939e5d21ac", "7cd192d00681d1d37509d6fdc5f3413f3a44d8393b78513a5270e2871b6800c8", "f787e451eb0713522d5af828c5eb387363fd42c3075bf28db61a9ce8329b5c63", "eb7e9c1e0978e510eeb47b14ae07a467f47f4216dc6260ac0fca1f8d56bded31", "f9fcf4bf366cf49ba7b64a365ee807f780c80c9834c0033829617079b21343ff", "7070002d34711b580f6a50cfa35d91f7e1d006c0a4599d09496fd7d28e33b56a", "b904b3a201a85e3ded4607fbcd02bf1e77868ffef09395210abdeb242ca8ed9d", "98818abc6fdb163e7f1ee25e19837fe616a4fb241a02ba1aa0ca12f26b998237"];
  var KEY = "buzz-pro";
  // what pro adds. free keeps the whole game for a small night; pro is for hosts who run it often or for big groups
  var FEATURES = {
    themes: "party themes: christmas, halloween, birthday, pub night",
    packs: "every ready-made quiz pack",
    teams: "up to 12 teams (free: 4)",
    autopilot: "autopilot: the quiz runs itself on timers",
    solo: "solo practice against bot teams",
    awards: "end-of-night awards and the results picture",
    reactions: "live reactions from phones on the tv",
    bank: "question bank, spreadsheet import and share links",
    stats: "stats after the game",
    brand: "your own quiz name and logo on the tv"
  };
  var LIMITS = { free: { teams: 4, rounds: 6 }, pro: { teams: 12, rounds: 40 } };
  function state() { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { return null; } }
  function on() { var s = state(); return !!(s && s.ok); }
  async function sha(t) { var b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, "0"); }).join(""); }
  async function unlock(code) {
    var c = String(code || "").trim().toUpperCase().replace(/\s+/g, "");
    if (/^BUZZ[A-Z0-9]{8}$/.test(c)) c = "BUZZ-" + c.slice(4, 8) + "-" + c.slice(8);
    var h = await sha(c); if (HASHES.indexOf(h) < 0) return false;
    localStorage.setItem(KEY, JSON.stringify({ ok: 1, id: h.slice(0, 8), at: Date.now() }));
    window.dispatchEvent(new CustomEvent("buzz-pro", { detail: true })); return true;
  }
  function lock() { localStorage.removeItem(KEY); window.dispatchEvent(new CustomEvent("buzz-pro", { detail: false })); }
  var css = ".bz-sheet{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(5,6,8,.62);backdrop-filter:blur(6px);animation:bzIn var(--dur-quick,.25s) var(--smooth,ease)}" +
    ".bz-card{width:min(460px,92vw);background:var(--surface-raised,#171A20);color:var(--ink,#EEEBE4);border:1px solid var(--line,#262A32);border-radius:var(--r-lg,16px);box-shadow:var(--shadow-3);padding:28px;font:400 15px/1.6 var(--font-body,system-ui)}" +
    ".bz-card h3{margin:0 0 6px;font:700 22px/1.2 var(--font-mono,monospace);letter-spacing:-.01em}.bz-card h3 b{color:var(--brand,#71AB97)}" +
    ".bz-card ul{margin:14px 0;padding:0;list-style:none}.bz-card li{padding:5px 0 5px 22px;position:relative;color:var(--ink-muted,#9AA0AB)}.bz-card li::before{content:'>';position:absolute;left:2px;color:var(--brand,#71AB97);font-family:var(--font-mono,monospace);font-weight:700}" +
    ".bz-card li.hit{color:var(--ink,#EEEBE4)}.bz-row{display:flex;gap:8px;margin-top:14px}.bz-row input{flex:1;height:44px;border-radius:var(--r-md,10px);border:1px solid var(--line,#262A32);background:var(--surface,#0F1115);color:var(--ink,#EEEBE4);padding:0 12px;font:600 15px var(--font-mono,monospace);letter-spacing:.04em;text-transform:uppercase}" +
    ".bz-row button,.bz-x{height:44px;padding:0 18px;border-radius:var(--r-md,10px);border:1px solid var(--brand,#71AB97);background:var(--brand,#71AB97);color:var(--on-brand,#0F1115);font:600 15px var(--font-mono,monospace);cursor:pointer}" +
    ".bz-x{background:transparent;color:var(--ink-muted,#9AA0AB);border-color:transparent;margin-top:6px}.bz-msg{min-height:22px;font:600 13px var(--font-mono,monospace);color:var(--ink-muted,#9AA0AB);margin-top:8px}" +
    "@keyframes bzIn{from{opacity:0}}";
  function sheet(feature) {
    if (!document.getElementById("bz-css")) { var st = document.createElement("style"); st.id = "bz-css"; st.textContent = css; document.head.appendChild(st); }
    var w = document.createElement("div"); w.className = "bz-sheet"; w.setAttribute("role", "dialog"); w.setAttribute("aria-modal", "true"); w.setAttribute("aria-label", "unlock buzz pro");
    var c = document.createElement("div"); c.className = "bz-card"; w.appendChild(c);
    var h = document.createElement("h3"); h.innerHTML = "&gt; buzz <b>pro</b>"; c.appendChild(h);
    var p = document.createElement("p"); p.style.margin = "0"; p.style.color = "var(--ink-muted)"; p.textContent = feature && FEATURES[feature] ? FEATURES[feature] + " is part of pro." : "everything in buzz, for every quiz night."; c.appendChild(p);
    var ul = document.createElement("ul"); Object.keys(FEATURES).forEach(function (k) { var li = document.createElement("li"); li.textContent = FEATURES[k]; if (k === feature) li.className = "hit"; ul.appendChild(li); }); c.appendChild(ul);
    var row = document.createElement("form"); row.className = "bz-row"; var inp = document.createElement("input"); inp.placeholder = "BUZZ-XXXX-XXXX"; inp.setAttribute("aria-label", "unlock code"); inp.autocomplete = "off"; var b = document.createElement("button"); b.type = "submit"; b.textContent = "unlock"; row.append(inp, b); c.appendChild(row);
    var msg = document.createElement("div"); msg.className = "bz-msg"; msg.setAttribute("aria-live", "polite"); msg.textContent = "have a code? type it here. no code yet: see the plans page."; c.appendChild(msg);
    var x = document.createElement("button"); x.className = "bz-x"; x.type = "button"; x.textContent = "not now"; c.appendChild(x);
    function close() { w.remove(); document.removeEventListener("keydown", esc); } function esc(e) { if (e.key === "Escape") close(); }
    x.onclick = close; w.onclick = function (e) { if (e.target === w) close(); }; document.addEventListener("keydown", esc);
    row.onsubmit = async function (e) { e.preventDefault(); msg.textContent = "checking..."; if (await unlock(inp.value)) { msg.textContent = "pro unlocked. exit 0"; setTimeout(close, 900); } else { msg.textContent = "that code didn't work. check it and try again."; } };
    document.body.appendChild(w); setTimeout(function () { inp.focus(); }, 30);
  }
  window.Pro = {
    on: on, unlock: unlock, lock: lock, sheet: sheet, features: FEATURES,
    has: function (f) { return on() || !FEATURES[f]; },
    limit: function (n) { return (on() ? LIMITS.pro : LIMITS.free)[n]; },
    gate: function (f) { if (window.Pro.has(f)) return true; sheet(f); return false; }
  };
})();
