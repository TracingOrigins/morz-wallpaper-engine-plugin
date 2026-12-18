import { state } from '../core/state.js';
import { t } from '../core/i18n.js';
import { settingsSchema } from '../core/settings.js';

// 打开本插件设置：宿主全局桥 → openForm → open → 提示手动入口
export async function openPluginSettings() {
  if (!state.ctxRef) return false;
  const pluginId = String((state.ctxRef.manifest && state.ctxRef.manifest.id) || 'morz.wallpaper-engine');
  const refresh = () => { void state.actions.refreshWallpaper(); state.actions.updatePanel(); };
  const sdkOpen = typeof window !== 'undefined' && typeof window.__sdkOpenSettings === 'function'
    ? window.__sdkOpenSettings
    : null;
  if (sdkOpen) {
    try {
      await Promise.resolve(sdkOpen(pluginId));
      refresh();
      return true;
    } catch (_) { /* 继续降级 */ }
  }
  if (state.ctxRef.settings && typeof state.ctxRef.settings.openForm === 'function') {
    try {
      await Promise.resolve(state.ctxRef.settings.openForm(settingsSchema()));
      refresh();
      return true;
    } catch (_) { /* 继续降级 */ }
  }
  if (state.ctxRef.settings && typeof state.ctxRef.settings.open === 'function') {
    try {
      await Promise.resolve(state.ctxRef.settings.open());
      refresh();
      return true;
    } catch (_) { /* 继续降级 */ }
  }
  state.ctxRef.ui.notice(
    t('settings.manual', 'Open Settings → Plugins → Wallpaper Engine', '请到 设置 → 插件 → 壁纸引擎 打开设置'),
    { kind: 'info' },
  );
  return false;
}
