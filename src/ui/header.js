import { state } from '../core/state.js';
import { t } from '../core/i18n.js';
import { modeLabel } from '../services/theme.js';
import { setSource, setView } from '../services/storage.js';
import { IMAGE_SVG, PREV_SVG, NEXT_SVG, RANDOM_SVG, GEAR_SVG, COMMAND_SVG } from './icons.js';

export function iconButton(svg, title, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'wp-icon-btn';
  button.title = title;
  button.setAttribute('aria-label', title);
  button.innerHTML = svg;
  button.addEventListener('click', onClick);
  return button;
}

export function buildSourceTabs() {
  const row = document.createElement('div');
  row.className = 'wp-source-tabs';

  const left = document.createElement('div');
  left.className = 'wp-tab-group';
  for (const key of ['builtin', 'custom']) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wp-source-tab' + (state.source === key ? ' active' : '');
    button.textContent = key === 'builtin'
      ? t('source.builtin', 'Built-in', '内置')
      : t('source.custom', 'Custom', '自定义');
    button.addEventListener('click', () => { void setSource(key); });
    left.append(button);
  }
  row.append(left);

  const viewButton = document.createElement('button');
  viewButton.type = 'button';
  viewButton.className = 'wp-view-toggle';
  const isList = state.panelView === 'list';
  viewButton.textContent = (isList
    ? t('view.list', 'List', '列表')
    : t('view.grid', 'Grid', '卡片')) + ' ⇄';
  viewButton.title = isList
    ? t('view.switch.grid', 'Switch to grid view', '点击切换为卡片视图')
    : t('view.switch.list', 'Switch to list view', '点击切换为列表视图');
  viewButton.addEventListener('click', () => { void setView(isList ? 'grid' : 'list'); });
  row.append(viewButton);
  return row;
}

export function buildHeader() {
  const header = document.createElement('div');
  header.className = 'wp-header';

  const brand = document.createElement('div');
  brand.className = 'wp-header-brand';
  const imageIcon = document.createElement('span');
  imageIcon.className = 'wp-brand-icon';
  imageIcon.innerHTML = IMAGE_SVG;
  brand.append(imageIcon);

  const name = document.createElement('span');
  name.className = 'wp-header-name';
  name.textContent = t('panel.brand', 'Wallpaper', '壁纸引擎');
  brand.append(name);

  const sub = document.createElement('span');
  sub.className = 'wp-header-sub';
  sub.textContent = modeLabel();
  brand.append(sub);
  header.append(brand);

  const actions = document.createElement('div');
  actions.className = 'wp-header-actions';
  actions.append(iconButton(PREV_SVG, t('btn.prev', 'Previous wallpaper', '上一张'), () => { void state.actions.refreshWallpaper('prev'); }));
  actions.append(iconButton(NEXT_SVG, t('btn.next', 'Next wallpaper', '下一张'), () => { void state.actions.refreshWallpaper('next'); }));
  actions.append(iconButton(RANDOM_SVG, t('btn.random', 'Random wallpaper', '随机一张'), () => { void state.actions.refreshWallpaper('random'); }));
  actions.append(iconButton(COMMAND_SVG, t('btn.commands', 'Plugin commands', '插件命令列表'), () => { state.actions.openCommandList(); }));
  actions.append(iconButton(GEAR_SVG, t('btn.settings', 'Open plugin settings', '打开插件设置'), () => { void state.actions.openPluginSettings(); }));
  header.append(actions);
  return header;
}
