import { DEFAULTS } from './constants.js';

export const state = {
  ctxRef: null,
  settings: Object.assign({}, DEFAULTS),
  images: [],
  panelRoot: null,
  currentPath: '',
  rotateTimer: null,
  statusHandle: null,
  timerApi: null,
  disposed: false,
  lastDark: false,
  customImages: null,
  source: 'builtin',
  panelView: 'list',
  thumbCache: new Map(),
  thumbBusy: new Set(),
  actions: {
    refreshWallpaper() {},
    updatePanel() {},
    openCommandList() {},
    openPluginSettings() {},
  },
};
