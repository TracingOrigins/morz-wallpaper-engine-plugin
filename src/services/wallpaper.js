import { state } from '../core/state.js';
import { BUILTIN_IMAGES } from '../data/builtin-images.js';
import { IMAGE_EXT } from '../core/constants.js';
import { t } from '../core/i18n.js';
import { modeKey } from './theme.js';

export function activeList() {
  if (state.source === 'custom') return state.customImages;
  return BUILTIN_IMAGES || null;
}

// 按路径找到壁纸项。path 形如 "builtin/light/1.jpg" 或 "custom/dark/<hash>.jpg"。
export function itemForPath(path) {
  const parts = String(path).split('/');
  if (parts.length < 3 || parts[0] !== state.source) return null;
  const list = activeList();
  const bucket = list && list[parts[1]];
  if (!Array.isArray(bucket)) return null;
  const name = parts.slice(2).join('/');
  return bucket.find((x) => x && x.name === name) || null;
}

// 直接返回 data URL 字符串，不走 fetch/blob（宿主 CSP 可能拦截 fetch(data:)）。
export function dataUrlFor(path) {
  const item = itemForPath(path);
  return item ? item.data : '';
}

// 面板显示名：自定义壁纸显示导入时的原文件名，内置壁纸回退到路径末段。
export function displayNameFor(path) {
  const item = itemForPath(path);
  return (item && item.displayName) || String(path).split('/').pop() || path;
}

export function emptyHint() {
  return state.source === 'custom'
    ? t('noCustom', 'No custom wallpapers. Right-click an image to import.', '没有自定义壁纸，可右键图片导入。')
    : t('noImages', 'No images found.', '没有找到图片。');
}

export function activeName() {
  const parts = state.currentPath.split('/');
  return parts[parts.length - 1] || state.currentPath;
}

export async function scanImages() {
  const list = activeList();
  if (!list) return [];
  const mode = modeKey();
  const bucket = list[mode];
  if (!Array.isArray(bucket)) return [];
  return bucket
    .map((item) => state.source + '/' + mode + '/' + item.name)
    .filter((path) => IMAGE_EXT.test(path))
    .sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true }));
}

export async function setWallpaper(path) {
  const next = dataUrlFor(path);
  if (!next || state.disposed) return false;

  document.body.style.setProperty('--wp-image', 'url("' + next + '")');
  state.currentPath = path;
  try {
    await state.ctxRef.storage.set('selected:' + state.source + ':' + modeKey(), path);
  } catch (_) { /* 存储失败不影响显示 */ }

  if (state.statusHandle) state.statusHandle.refresh();
  state.actions.updatePanel();
  return true;
}

export async function refreshWallpaper(pick) {
  if (state.disposed || !state.ctxRef) return;
  state.images = await scanImages();
  state.actions.updatePanel();
  if (!state.images.length) {
    state.currentPath = '';
    document.body.style.removeProperty('--wp-image');
    if (state.statusHandle) state.statusHandle.refresh();
    state.ctxRef.ui.notice(emptyHint(), { kind: 'warning' });
    return;
  }

  let target;
  if (pick === 'next' || pick === 'prev') {
    const index = state.images.indexOf(state.currentPath);
    const step = pick === 'next' ? 1 : -1;
    target = state.images[(index + step + state.images.length) % state.images.length];
  } else if (pick === 'random') {
    target = state.images[Math.floor(Math.random() * state.images.length)];
  } else {
    let saved = '';
    try {
      saved = (await state.ctxRef.storage.get('selected:' + state.source + ':' + modeKey())) || '';
    } catch (_) { /* ignore */ }
    target = state.images.includes(saved) ? saved : state.images[0];
  }

  await setWallpaper(target);
}

export function restartRotate() {
  if (state.rotateTimer) {
    try { state.timerApi.clear(state.rotateTimer); } catch (_) { /* ignore */ }
    state.rotateTimer = null;
  }
  const seconds = Number(state.settings.rotateSeconds) || 0;
  if (seconds > 0 && state.images.length > 1) {
    state.rotateTimer = state.timerApi.setInterval(() => {
      void refreshWallpaper('next');
    }, seconds * 1000);
  }
}
