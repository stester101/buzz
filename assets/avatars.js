// buzz: 12 team avatars. simple monochrome glyphs that take currentColor (fill and stroke).
// window.BuzzAvatars = { id: "<svg ...>" }; window.BuzzAvatars.ids = list of ids in the order shown on the phone.
// helper: BuzzAvatars.html(id, cls) -> span with the glyph, or "" when the id is unknown.
(function () {
  var S = function (d) { return '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>'; };
  var A = {
    rocket: S('<path d="M24 5c7 5 10 13 9 24H15C14 18 17 10 24 5z"/><circle cx="24" cy="19" r="3.5" fill="currentColor" stroke="none"/><path d="M15 25l-7 8 8-1M33 25l7 8-8-1"/><path d="M20 33v4l4 6 4-6v-4"/>'),
    crown: S('<path d="M7 36L5 15l11 9 8-14 8 14 11-9-2 21z"/><path d="M7 41h34"/>'),
    cat: S('<path d="M9 9l8 6h14l8-6v17c0 9-7 15-15 15S9 35 9 26z"/><circle cx="18" cy="26" r="2" fill="currentColor" stroke="none"/><circle cx="30" cy="26" r="2" fill="currentColor" stroke="none"/><path d="M22 32l2 2 2-2M4 30l9 2M44 30l-9 2"/>'),
    owl: S('<path d="M10 8l7 5h14l7-5v22c0 8-6 12-14 12S10 38 10 30z"/><circle cx="18" cy="23" r="5"/><circle cx="30" cy="23" r="5"/><circle cx="18" cy="23" r="1.6" fill="currentColor" stroke="none"/><circle cx="30" cy="23" r="1.6" fill="currentColor" stroke="none"/><path d="M22 30l2 3 2-3z" fill="currentColor"/>'),
    star: S('<path d="M24 5l5.6 12.2 13.4 1.5-10 9 2.9 13.2L24 34.2 12.1 40.9 15 27.7 5 18.7l13.4-1.5z"/>'),
    bolt: S('<path d="M28 4L10 27h12l-3 17 19-24H26z"/>'),
    ghost: S('<path d="M10 42V22C10 12 16 6 24 6s14 6 14 16v20l-5-4-4 4-5-4-5 4-4-4z"/><circle cx="19" cy="22" r="2.4" fill="currentColor" stroke="none"/><circle cx="29" cy="22" r="2.4" fill="currentColor" stroke="none"/><path d="M21 29c2 2 4 2 6 0"/>'),
    cactus: S('<path d="M20 43V11c0-3 2-5 4-5s4 2 4 5v32"/><path d="M20 28h-5c-3 0-5-2-5-5v-6M28 22h5c3 0 5-2 5-5v-4"/><path d="M12 43h24"/>'),
    anchor: S('<circle cx="24" cy="10" r="4"/><path d="M24 14v28M15 22h18M7 29c1 8 8 13 17 13s16-5 17-13M7 29l-3 4M41 29l3 4"/>'),
    planet: S('<circle cx="24" cy="24" r="10"/><path d="M5 31c-3-5 6-13 19-17s24-4 24 2c0 4-6 9-14 12"/>'),
    fox: S('<path d="M6 8l10 7h16l10-7-2 18c-1 8-9 15-16 15S9 34 8 26z"/><path d="M17 31c3 3 11 3 14 0M24 36v2"/><circle cx="18" cy="25" r="2" fill="currentColor" stroke="none"/><circle cx="30" cy="25" r="2" fill="currentColor" stroke="none"/>'),
    robot: S('<rect x="9" y="14" width="30" height="24" rx="5"/><path d="M24 14V7M20 7h8"/><circle cx="18" cy="25" r="3"/><circle cx="30" cy="25" r="3"/><path d="M18 33h12M4 24v6M44 24v6"/>')
  };
  var ids = Object.keys(A);
  Object.defineProperty(A, "ids", { value: ids, enumerable: false });
  Object.defineProperty(A, "html", { enumerable: false, value: function (id, cls) { return A[id] ? '<span class="bav' + (cls ? " " + cls : "") + '" aria-hidden="true">' + A[id] + "</span>" : ""; } });
  window.BuzzAvatars = A;
  // reaction icons (phones and tv): cheer, boo, wow, lol, clap
  var I = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>'; };
  window.BuzzReact = {
    cheer: I('<path d="M12 3l2.2 5.4 5.8.5-4.4 3.8 1.4 5.7L12 15.4 7 18.4l1.4-5.7L4 8.9l5.8-.5z"/>'),
    boo: I('<path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.7a2 2 0 0 0-2 1.7l-1.4 9a2 2 0 0 0 2 2.3zM17 2h2.700A2.300 2.300 0 0 1 22 4v7a2.300 2.300 0 0 1-2.300 2H17"/>'),
    wow: I('<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="15" cy="10" r=".9" fill="currentColor"/><ellipse cx="12" cy="16" rx="2.200" ry="2.800"/>'),
    lol: I('<circle cx="12" cy="12" r="9"/><path d="M7.500 9.500l3 1.500M16.500 9.500l-3 1.500M7 14h10a5 5 0 0 1-10 0z"/>'),
    clap: I('<path d="M5 14l5-8 4 3-3 7z"/><path d="M13 9l5 3-4 7-4-3"/><path d="M3 6l2 1M7 3l1 2M19 6l-2 1"/>')
  };
  window.BuzzReact.ids = ["cheer", "boo", "wow", "lol", "clap"];
})();
