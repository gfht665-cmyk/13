/**
 * mordix_ai — إدارة المظهر الليلي والنهاري (Theme Manager Service)
 * يحفظ التفضيل محلياً ويطبق الصنف dark على عنصر html
 * بدون أي إيموجيات (Zero Emojis)
 */

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    const exports = factory();
    root.ThemeManager = exports;
    root.toggleTheme = exports.toggle.bind(exports);
  }
})(typeof self !== 'undefined' ? self : this, function () {

  const THEME_KEY = 'mordix_ai_theme';

  const ThemeManager = {
    THEME_KEY,

    getTheme() {
      try {
        if (typeof localStorage !== 'undefined') {
          const saved = localStorage.getItem(THEME_KEY);
          if (saved === 'dark' || saved === 'light') return saved;
        }
      } catch (e) {}
      return 'light';
    },

    apply(theme) {
      const resolved = theme === 'dark' ? 'dark' : 'light';
      if (typeof document !== 'undefined' && document.documentElement) {
        if (resolved === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }

      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(THEME_KEY, resolved);
        }
      } catch (e) {}

      this.syncToggleButton(resolved);
      return resolved;
    },

    syncToggleButton(resolved) {
      if (typeof document === 'undefined') return;
      const btn = document.getElementById('theme-toggle-btn');
      const sunIcon = document.getElementById('theme-icon-sun');
      const moonIcon = document.getElementById('theme-icon-moon');
      if (btn) {
        const label = resolved === 'dark' ? 'تفعيل الوضع النهاري' : 'تفعيل الوضع الليلي';
        btn.setAttribute('title', label);
        btn.setAttribute('aria-label', label);
      }
      if (sunIcon) sunIcon.classList.toggle('hidden', resolved !== 'dark');
      if (moonIcon) moonIcon.classList.toggle('hidden', resolved === 'dark');
    },

    toggle() {
      const next = this.getTheme() === 'dark' ? 'light' : 'dark';
      return this.apply(next);
    },

    init() {
      return this.apply(this.getTheme());
    }
  };

  return ThemeManager;
});
