import { state } from '../core/state.js';

export function applyVars() {
  if (!document.body) return;
  const body = document.body;
  body.style.setProperty('--wp-veil', String(state.settings.veil) + '%');
  body.style.setProperty('--wp-glass-blur', String(state.settings.glassBlur) + 'px');
  body.style.setProperty('--wp-glass-opacity', String(state.settings.glassOpacity) + '%');
  body.style.setProperty('--wp-backdrop-blur', String(state.settings.backdropBlur) + 'px');
  body.classList.toggle('wp-blur-app', !!state.settings.blurApp);
  body.classList.toggle('wp-blur-backdrop', !!state.settings.blurBackdrop);
  if (state.statusHandle) state.statusHandle.refresh();
}

export function clearVars() {
  if (!document.body) return;
  document.body.classList.remove('wp-blur-app');
  document.body.classList.remove('wp-blur-backdrop');
  for (const name of ['--wp-image', '--wp-veil', '--wp-glass-blur', '--wp-glass-opacity', '--wp-backdrop-blur']) {
    document.body.style.removeProperty(name);
  }
}
