(() => {
  const key = 'treemeliority-market-theme';
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let chosen = null;
  try {
    const value = localStorage.getItem(key);
    if (value === 'light' || value === 'dark') chosen = value;
  } catch (_) {}
  function current() {
    return chosen || (system.matches ? 'dark' : 'light');
  }
  function apply() {
    if (chosen) root.dataset.theme = chosen;
    else delete root.dataset.theme;
    const dark = current() === 'dark';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? '#181b1a' : '#fffdf8';
    const button = document.getElementById('theme-toggle');
    if (button) {
      const icon = button.querySelector('.theme-icon');
      const label = button.querySelector('.theme-label');
      if (icon) icon.textContent = dark ? '☼' : '☾';
      if (label) label.textContent = dark ? 'Light mode' : 'Dark mode';
      button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }
  }
  function init() {
    const button = document.getElementById('theme-toggle');
    if (!button) return;
    button.addEventListener('click', () => {
      chosen = current() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key, chosen); } catch (_) {}
      apply();
    });
    apply();
    button.hidden = false;
  }
  apply();
  if (system.addEventListener) system.addEventListener('change', () => { if (!chosen) apply(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
