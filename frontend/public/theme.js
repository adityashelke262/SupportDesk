// Runs before the page is drawn, so a dark theme never starts with a white flash.
// ThemeProvider.jsx takes over once React has started.
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem('theme');
  } catch {
    // Storage can be blocked. The system setting is used then.
  }
  var isDark =
    saved === 'dark' ||
    (saved !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
})();
