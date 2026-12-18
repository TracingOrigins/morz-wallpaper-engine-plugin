import { DEFAULTS } from './constants.js';
import { t } from './i18n.js';

export function settingsSchema() {
  return [
    {
      key: 'veil',
      label: t('setting.veil', 'Wallpaper veil (%)', '壁纸遮罩浓度 (%)'),
      type: 'number', min: 0, max: 85,
      value: DEFAULTS.veil,
    },
    {
      key: 'glassBlur',
      label: t('setting.glassBlur', 'Glass blur (px)', '弹出层模糊程度 (px)'),
      type: 'number', min: 0, max: 30,
      value: DEFAULTS.glassBlur,
    },
    {
      key: 'glassOpacity',
      label: t('setting.glassOpacity', 'Glass opacity (%)', '弹出层底色浓度 (%)'),
      type: 'number', min: 0, max: 100,
      value: DEFAULTS.glassOpacity,
    },
    {
      key: 'backdropBlur',
      label: t('setting.backdropBlur', 'Backdrop blur (px)', '遮罩层模糊程度 (px)'),
      type: 'number', min: 0, max: 30,
      value: DEFAULTS.backdropBlur,
    },
    {
      key: 'blurBackdrop',
      label: t('setting.blurBackdrop', 'Blur dialog backdrops', '弹框背景模糊（遮罩层毛玻璃）'),
      type: 'boolean',
      value: DEFAULTS.blurBackdrop,
    },
    {
      key: 'blurApp',
      label: t('setting.blurApp', 'Blur app behind context menu', '弹出菜单出现时模糊应用背景'),
      type: 'boolean',
      value: DEFAULTS.blurApp,
    },
    {
      key: 'rotateSeconds',
      label: t('setting.rotate', 'Auto-rotate interval (seconds, 0 = off)', '自动切换间隔（秒，0 = 关闭）'),
      type: 'number', min: 0, max: 86400,
      value: DEFAULTS.rotateSeconds,
    },
    {
      key: 'debugLog',
      label: t('setting.debugLog', 'Print logs to console', '在控制台打印日志'),
      type: 'boolean',
      value: DEFAULTS.debugLog,
      advanced: true,
    },
  ];
}
