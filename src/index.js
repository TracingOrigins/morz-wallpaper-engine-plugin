/* Wallpaper Engine — 源码入口。根目录 main.js 由构建生成，请勿手动编辑。 */
import { state } from './core/state.js';
import { DEFAULTS, IMAGE_EXT } from './core/constants.js';
import { t, logWarn } from './core/i18n.js';
import { getTimers } from './core/timers.js';
import { settingsSchema } from './core/settings.js';
import { loadCustomImages, loadSource, loadView } from './services/storage.js';
import { importFile, extractTargetPath, extractWorkspaceId } from './services/imageImport.js';
import { commandList, openCommandList } from './services/commands.js';
import { openPluginSettings } from './services/settingsOpen.js';
import { isDark, watchTheme } from './services/theme.js';
import { activeName, refreshWallpaper, restartRotate } from './services/wallpaper.js';
import { buildPanel, updatePanel } from './ui/panel.js';
import { applyVars, clearVars } from './ui/vars.js';

state.actions.refreshWallpaper = refreshWallpaper;
state.actions.updatePanel = updatePanel;
state.actions.openCommandList = openCommandList;
state.actions.openPluginSettings = openPluginSettings;

function cleanup() {
  if (state.disposed) return;
  state.disposed = true;
  if (state.rotateTimer) {
    try { if (state.timerApi) state.timerApi.clear(state.rotateTimer); } catch (_) { /* ignore */ }
    state.rotateTimer = null;
  }
  state.panelRoot = null;
  clearVars();
  state.ctxRef = null;
}

export async function activate(ctx) {
  state.ctxRef = ctx;
  state.timerApi = getTimers(ctx);
  state.disposed = false;

  // 先声明 schema 再读取设置，旧宿主缺接口时降级，不让 activate 整体失败
  if (ctx.settings && typeof ctx.settings.defineSchema === 'function') {
    ctx.settings.defineSchema(settingsSchema());
  }
  state.settings = Object.assign({}, DEFAULTS, (await ctx.settings.get()) || {});
  if (typeof ctx.onDispose === 'function') ctx.onDispose(cleanup);

  applyVars();

  state.statusHandle = ctx.ui.statusBar({
    id: 'wallpaper-engine',
    text: () => t('statusPrefix', 'Wallpaper', '壁纸') + ' ' + (state.currentPath ? activeName() : t('none', 'No wallpaper', '未设置壁纸')),
    title: () => t('statusTitle', 'Current wallpaper · click to open list', '当前壁纸 · 点击打开列表'),
    onClick: () => ctx.ui.openPanel('list'),
  });

  for (const cmd of commandList()) {
    ctx.ui.command({ id: cmd.id, name: cmd.name, run: cmd.run });
  }

  // 文件树右键：SDK 只支持平铺菜单，两个入口分别对应浅色 / 深色
  if (typeof ctx.ui.fileTreeMenu === 'function') {
    for (const mode of ['light', 'dark']) {
      ctx.ui.fileTreeMenu({
        label: mode === 'dark'
          ? t('menu.setDark', 'Set as dark wallpaper', '设为深色壁纸')
          : t('menu.setLight', 'Set as light wallpaper', '设为浅色壁纸'),
        icon: 'image',
        when: 'file',
        enabled: (target) => IMAGE_EXT.test(extractTargetPath(target)),
        run: (target) => {
          const path = extractTargetPath(target);
          const workspaceId = extractWorkspaceId(target);
          if (!path) return;
          void importFile(path, mode, workspaceId).then((res) => {
            if (!res.ok) logWarn('import failed', { path, mode, msg: res.msg });
            if (!state.ctxRef) return;
            state.ctxRef.ui.notice(
              res.ok ? t('import.ok', 'Imported', '已导入') + ': ' + res.name : res.msg,
              { kind: res.ok ? 'info' : 'warning' },
            );
          });
        },
      });
    }
  }

  ctx.ui.panel({
    id: 'list',
    name: t('panel.name', 'Wallpapers', '壁纸列表'),
    icon: '<path d="M3 5h18v14H3z"/><path d="m3 16 5-5 4 4 3-3 4 4"/>',
    render: () => {
      const root = document.createElement('div');
      state.panelRoot = root;
      void buildPanel().then((content) => root.replaceChildren(content));
      return root;
    },
  });

  if (ctx.settings && typeof ctx.settings.onChange === 'function') {
    ctx.settings.onChange(async () => {
      if (state.disposed) return;
      state.settings = Object.assign({}, DEFAULTS, (await ctx.settings.get()) || {});
      applyVars();
      restartRotate();
      updatePanel();
    });
  }

  state.lastDark = isDark();
  watchTheme();

  state.timerApi.setTimeout(async () => {
    if (state.disposed) return;
    await loadCustomImages();
    await loadSource();
    await loadView();
    await refreshWallpaper();
    if (!state.disposed) restartRotate();
  }, 0);
}

export function deactivate() {
  cleanup();
}
