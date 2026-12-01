(function () {
  try {
    var t = localStorage.getItem('focusflow_theme');
    if (t !== 'light' && t !== 'dark') {
      t =
        window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches
          ? 'light'
          : 'dark';
    }
    document.documentElement.setAttribute('data-theme', t);
    if (t === 'light') document.documentElement.classList.add('light');
  } catch (e) {
    /* ignore storage access errors */
  }
})();
