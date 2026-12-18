import { state } from '../core/state.js';
import { t } from '../core/i18n.js';
import { deleteCustomWallpaper } from '../services/storage.js';
import { scanImages, displayNameFor, setWallpaper } from '../services/wallpaper.js';
import { buildHeader, buildSourceTabs } from './header.js';
import { getThumbnail } from './thumbs.js';

export async function buildPanel(list) {
  const wrap = document.createElement('div');
  wrap.className = 'wp-panel';
  wrap.append(buildHeader());
  wrap.append(buildSourceTabs());

  const items = list || await scanImages();
  if (!items.length) {
    const hint = document.createElement('div');
    hint.className = 'wp-hint';
    hint.textContent = state.source === 'custom'
      ? t('noCustom', 'No custom wallpapers. Right-click an image to import.', '没有自定义壁纸，可右键图片导入。')
      : t('noImages', 'No images found.', '没有找到图片。');
    wrap.append(hint);
    return wrap;
  }

  const listWrap = document.createElement('div');
  listWrap.className = 'wp-items ' + state.panelView;
  wrap.append(listWrap);

  const buttons = [];
  for (const path of items) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wp-item' + (path === state.currentPath ? ' active' : '');
    button.dataset.path = path;
    button.title = path;

    const thumb = document.createElement('img');
    thumb.className = 'wp-thumb';
    thumb.alt = '';
    button.append(thumb);

    const label = document.createElement('span');
    label.className = 'wp-item-label';
    label.textContent = displayNameFor(path);
    button.append(label);

    if (state.source === 'custom') {
      button.classList.add('has-delete');
      const del = document.createElement('span');
      del.className = 'wp-delete';
      del.setAttribute('role', 'button');
      del.setAttribute('tabindex', '0');
      del.title = t('delete.tip', 'Delete wallpaper', '删除壁纸');
      del.textContent = '×';
      del.addEventListener('click', (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
        void deleteCustomWallpaper(path);
      });
      del.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.stopPropagation();
          ev.preventDefault();
          void deleteCustomWallpaper(path);
        }
      });
      button.append(del);
    }

    void getThumbnail(path).then((src) => { if (src) thumb.src = src; });
    button.addEventListener('click', async () => {
      const ok = await setWallpaper(path);
      if (ok) {
        for (const item of buttons) item.classList.toggle('active', item.dataset.path === path);
      }
    });
    buttons.push(button);
    listWrap.append(button);
  }
  return wrap;
}

export async function updatePanel() {
  if (!state.panelRoot || !state.panelRoot.isConnected) return;
  state.panelRoot.replaceChildren(await buildPanel(state.images));
}
