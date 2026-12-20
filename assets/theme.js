// buzz: picks the theme before the page paints. order: ?theme= in the url, then the show's theme (saved by the host
// as localStorage "buzz-theme", shared by host and tv windows; phones get it from the room), then "lab".
// party themes are pro: without pro they fall back to lab. window.BuzzTheme.set(name) switches live.
(function () {
  var THEMES = { lab: { name: "testerlabs", pro: false }, christmas: { name: "christmas", pro: true }, halloween: { name: "halloween", pro: true }, birthday: { name: "birthday", pro: true }, pub: { name: "pub night", pro: true } };
  var h = document.documentElement, mode = h.getAttribute("data-mode");
  function proOn() { try { return !!JSON.parse(localStorage.getItem("buzz-pro") || "null"); } catch (e) { return false; } }
  function pick(t) { return THEMES[t] && (!THEMES[t].pro || proOn() || h.hasAttribute("data-guest")) ? t : "lab"; }
  var q = null; try { q = new URLSearchParams(location.search).get("theme"); } catch (e) {}
  var t = pick(q || (function () { try { return localStorage.getItem("buzz-theme"); } catch (e) { return null; } })() || "lab");
  h.setAttribute("data-theme", t);
  window.BuzzTheme = {
    list: THEMES, current: function () { return h.getAttribute("data-theme"); },
    // save: true when the host picks it (stored for the show); phones call set(name) with the room's theme, unsaved
    set: function (name, save) { var n = save ? pick(name) : (THEMES[name] ? name : "lab"); h.setAttribute("data-theme", n); if (save) try { localStorage.setItem("buzz-theme", n); } catch (e) {} window.dispatchEvent(new CustomEvent("buzz-theme", { detail: n })); return n; }
  };
  // the host and tv windows share localStorage: follow a change made in the other window
  window.addEventListener("storage", function (e) { if (e.key === "buzz-theme" && e.newValue) window.BuzzTheme.set(e.newValue); });
  if (!mode && h.hasAttribute("data-doc")) h.setAttribute("data-mode", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
})();
