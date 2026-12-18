import { state } from '../core/state.js';
import { CUSTOM_KEY, SOURCE_KEY, VIEW_KEY } from '../core/constants.js';
import { t } from '../core/i18n.js';

export async function loadCustomImages() {
  try {
    const data = await state.ctxRef.storage.get(CUSTOM_KEY);
    state.customImages = (data && Array.isArray(data.light) && Array.isArray(data.dark)) ? data : null;
  } catch (_) {
    state.customImages = null;
  }
}

export async function loadSource() {
  try {
    const saved = await state.ctxRef.storage.get(SOURCE_KEY);
    state.source = saved === 'custom' && state.customImages ? 'custom' : 'builtin';
  } catch (_) {
    state.source = 'builtin';
  }
}

export async function setSource(next) {
  if (next !== 'builtin' && next !== 'custom') return;
  if (next === 'custom' && !state.customImages) {
    state.ctxRef.ui.notice(t('source.empty', 'No custom wallpapers yet', '还没有自定义壁纸，请先导入'), { kind: 'warning' });
    return;
  }
  state.source = next;
  try { await state.ctxRef.storage.set(SOURCE_KEY, state.source); } catch (_) { /* 忽略 */ }
  await state.actions.refreshWallpaper();
  state.actions.updatePanel();
}

export async function loadView() {
  try {
    const saved = await state.ctxRef.storage.get(VIEW_KEY);
    state.panelView = saved === 'grid' ? 'grid' : 'list';
  } catch (_) {
    state.panelView = 'list';
  }
}

export async function setView(next) {
  if (next !== 'list' && next !== 'grid') return;
  if (next === state.panelView) return;
  state.panelView = next;
  try { await state.ctxRef.storage.set(VIEW_KEY, state.panelView); } catch (_) { /* 忽略 */ }
  state.actions.updatePanel();
}

export function cloneCustom() {
  if (!state.customImages) return { light: [], dark: [] };
  return {
    light: Array.isArray(state.customImages.light) ? state.customImages.light.slice() : [],
    dark: Array.isArray(state.customImages.dark) ? state.customImages.dark.slice() : [],
  };
}

export async function saveCustom(next) {
  try {
    await state.ctxRef.storage.set(CUSTOM_KEY, next);
  } catch (_) {
    return false;
  }
  state.customImages = next;
  state.thumbCache.clear();
  state.source = 'custom';
  try { await state.ctxRef.storage.set(SOURCE_KEY, state.source); } catch (_) { /* 忽略 */ }
  await state.actions.refreshWallpaper();
  state.actions.updatePanel();
  return true;
}

// 删除单张自定义壁纸：path 形如 "custom/dark/x.png"
export async function deleteCustomWallpaper(path) {
  if (state.source !== 'custom' || !state.customImages) return;
  const parts = String(path).split('/');
  if (parts.length < 3 || parts[0] !== 'custom') return;
  const mode = parts[1] === 'dark' ? 'dark' : 'light';
  const name = parts.slice(2).join('/');
  const next = cloneCustom();
  const before = next[mode].length;
  next[mode] = next[mode].filter((item) => item.name !== name);
  if (next[mode].length === before) return;
  const ok = await saveCustom(next);
  if (ok && state.ctxRef.ui.notice) {
    state.ctxRef.ui.notice(t('delete.ok', 'Wallpaper deleted', '已删除壁纸'), { kind: 'info' });
  }
}

export async function clearCustomImages() {
  try {
    await state.ctxRef.storage.remove(CUSTOM_KEY);
  } catch (_) { /* 忽略 */ }
  state.customImages = null;
  state.source = 'builtin';
  try { await state.ctxRef.storage.remove(SOURCE_KEY); } catch (_) { /* 忽略 */ }
  state.thumbCache.clear();
}
