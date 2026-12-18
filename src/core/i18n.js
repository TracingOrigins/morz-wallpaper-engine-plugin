import { state } from './state.js';

export function t(key, en, zh) {
  // 旧宿主没有 ctx.i18n，必须回退，否则 defineSchema 求参时抛错会让设置表单整体消失
  const i18n = state.ctxRef && state.ctxRef.i18n;
  return i18n && typeof i18n.t === 'function' ? i18n.t(key, { en, zh }) : zh;
}

// 调试日志：仅在设置中开启「高级：在控制台打印日志」时输出
export function logWarn(...args) {
  if (state.settings.debugLog && typeof console !== 'undefined' && console.warn) {
    console.warn('[wallpaper-engine]', ...args);
  }
}
