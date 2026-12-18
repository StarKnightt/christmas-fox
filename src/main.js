// Boot: pick the dev contact sheet or the game.
const params = new URLSearchParams(location.search);

// Wavedash-ready: the same build can be published there later.
try { if (window.Wavedash && typeof window.Wavedash.init === 'function') window.Wavedash.init(); } catch { /* optional host */ }

if (import.meta.env.DEV && params.has('sheet')) {
  import('./sheet.js').then((m) => m.run(params.get('sheet')));
} else {
  import('./game.js').then((m) => m.boot(params));
}
