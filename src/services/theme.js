import { state } from '../core/state.js';
import { t } from '../core/i18n.js';

export function isDark() {
  try {
    if (state.ctxRef.theme && typeof state.ctxRef.theme.isDark === 'function') {
      return !!state.ctxRef.theme.isDark();
    }
  } catch (_) { /* 旧宿主无该接口时回退到 body class */ }
  return !!(document.body && document.body.classList.contains('theme-dark'));
}

export function modeKey() {
  return isDark() ? 'dark' : 'light';
}

export function modeLabel() {
  return modeKey() === 'dark'
    ? t('mode.dark', 'Dark', '深色')
    : t('mode.light', 'Light', '浅色');
}

export function watchTheme() {
  if (state.ctxRef.theme && typeof state.ctxRef.theme.onChange === 'function') {
    state.ctxRef.theme.onChange(() => { void state.actions.refreshWallpaper(); });
    return;
  }
  // 旧宿主：观察 body class 里的 theme-dark 变化
  const observer = new MutationObserver(() => {
    const darkNow = isDark();
    if (darkNow !== state.lastDark) {
      state.lastDark = darkNow;
      void state.actions.refreshWallpaper();
    }
  });
  observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  if (typeof state.ctxRef.onDispose === 'function') state.ctxRef.onDispose(() => observer.disconnect());
}
