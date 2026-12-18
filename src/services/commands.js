import { state } from '../core/state.js';
import { t } from '../core/i18n.js';
import { clearCustomImages } from './storage.js';
import { openPluginSettings } from './settingsOpen.js';

// 本插件命令的统一数据源：既注册到 ctx.ui.command，也供面板命令列表展示
export function commandList() {
  return [
    { id: 'next', name: t('cmd.next', 'Wallpaper: Next', '壁纸：下一张'), run: () => state.actions.refreshWallpaper('next') },
    { id: 'prev', name: t('cmd.prev', 'Wallpaper: Previous', '壁纸：上一张'), run: () => state.actions.refreshWallpaper('prev') },
    { id: 'random', name: t('cmd.random', 'Wallpaper: Random', '壁纸：随机一张'), run: () => state.actions.refreshWallpaper('random') },
    {
      id: 'clearCustom',
      name: t('cmd.clearCustom', 'Wallpaper: Clear custom wallpapers', '壁纸：清除自定义壁纸'),
      run: async () => {
        await clearCustomImages();
        if (state.ctxRef.ui.notice) {
          state.ctxRef.ui.notice(t('clear.ok', 'Custom wallpapers cleared', '已清除自定义壁纸'), { kind: 'info' });
        }
        await state.actions.refreshWallpaper();
        state.actions.updatePanel();
      },
    },
    { id: 'open-settings', name: t('cmd.settings', 'Wallpaper: Open settings', '壁纸：打开设置'), run: () => openPluginSettings() },
  ];
}

// 命令列表按钮：用 quickPick 展示本插件命令，选择后执行
export function openCommandList() {
  const ui = state.ctxRef && state.ctxRef.ui;
  if (!ui || typeof ui.quickPick !== 'function') {
    if (ui && ui.notice) {
      ui.notice(t('cmd.noPicker', 'Command list unavailable', '当前宿主不支持命令列表'), { kind: 'warning' });
    }
    return;
  }
  const byLabel = new Map();
  const items = commandList().map((cmd) => {
    byLabel.set(cmd.name, cmd);
    return { label: cmd.name, detail: cmd.detail || '', icon: 'command' };
  });
  if (!items.length) return;
  ui.quickPick({
    placeholder: t('cmd.pick', 'Wallpaper commands', '壁纸命令'),
    items,
    onPick(item) {
      const cmd = byLabel.get(item && item.label);
      if (cmd) Promise.resolve(cmd.run()).catch(() => {});
    },
    onCancel() {},
  });
}
