// buzz by testerlabs: small helpers for the product pages (index, pricing, guide, 404). no framework.
// load it right after theme.js in the head: it keeps these pages on the lab theme and follows the device for light or dark.
(function () {
  var h = document.documentElement;
  h.setAttribute("data-theme", "lab");
  var mq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  function mode() { h.setAttribute("data-mode", mq && mq.matches ? "dark" : "light"); }
  mode(); if (mq && mq.addEventListener) mq.addEventListener("change", mode);

  function proSync() {
    var on = !!(window.Pro && window.Pro.on());
    h.classList.toggle("pro-on", on);
  }
  window.addEventListener("buzz-pro", proSync);
  window.addEventListener("storage", function (e) { if (e.key === "buzz-pro") proSync(); });

  document.addEventListener("DOMContentLoaded", function () {
    proSync();
    var hd = document.querySelector(".site-header");
    if (hd) { var f = function () { hd.classList.toggle("scrolled", window.scrollY > 8); }; f(); window.addEventListener("scroll", f, { passive: true }); }
    // buttons that open the unlock sheet or lock pro again
    document.addEventListener("click", function (e) {
      var u = e.target.closest("[data-unlock]"), l = e.target.closest("[data-lock]");
      if (u && window.Pro) { e.preventDefault(); window.Pro.sheet(); }
      if (l && window.Pro) { e.preventDefault(); window.Pro.lock(); }
    });
    // the table of contents marks the section in view
    var toc = document.querySelector(".toc");
    if (toc && "IntersectionObserver" in window) {
      var links = {}; toc.querySelectorAll("a[href^='#']").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting && links[en.target.id]) { Object.keys(links).forEach(function (k) { links[k].classList.remove("on"); }); links[en.target.id].classList.add("on"); } }); }, { rootMargin: "-20% 0px -70% 0px" });
      Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
    }
  });
})();
// the footer "exit" link: scrolls to the top and says the command worked
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest("a.exit"); if (!a) return;
  e.preventDefault(); window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  var n = document.querySelector(".foot-note"); if (n) { n.setAttribute("data-was", n.getAttribute("data-was") || n.textContent); n.textContent = "exit 0. nothing went wrong, you are still here."; setTimeout(function () { n.textContent = n.getAttribute("data-was"); }, 3200); }
});
