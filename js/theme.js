// PKCTheme — cross-page dark/light persistence
(function () {
  function getTheme() {
    return localStorage.getItem('pkc-theme') || 'light';
  }

  // Set data-theme immediately (called inline in <head> for FOUC prevention,
  // but also here so theme.js works standalone on any page).
  document.documentElement.setAttribute('data-theme', getTheme());

  function updateBtn() {
    var btn = document.getElementById('themeBtn');
    if (btn) btn.textContent = getTheme() === 'dark' ? '☀' : '☾';
  }

  // Update button icon once the DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateBtn);
  } else {
    updateBtn();
  }

  window.PKCTheme = {
    get: getTheme,
    set: function (t) {
      localStorage.setItem('pkc-theme', t);
      document.documentElement.setAttribute('data-theme', t);
      updateBtn();
    },
    toggle: function () {
      this.set(getTheme() === 'dark' ? 'light' : 'dark');
    }
  };
})();
