import { state } from '../core/state.js';
import { IMAGE_EXT, CUSTOM_MAX } from '../core/constants.js';
import { t, logWarn } from '../core/i18n.js';
import { mimeFromPath, bytesToBase64, contentHash } from '../core/format.js';
import { cloneCustom, saveCustom } from './storage.js';

// readBlob 返回标准 Blob；兼容少量宿主返回的 ArrayBuffer/TypedArray/data URL。
export async function blobToDataUrl(value, path) {
  const mime = mimeFromPath(path);
  if (typeof value === 'string') {
    return value.startsWith('data:') ? value : 'data:' + mime + ';base64,' + value.trim();
  }
  if (typeof value.arrayBuffer === 'function') {
    return 'data:' + (value.type || mime) + ';base64,' + bytesToBase64(new Uint8Array(await value.arrayBuffer()));
  }
  if (Object.prototype.toString.call(value) === '[object ArrayBuffer]') {
    return 'data:' + mime + ';base64,' + bytesToBase64(new Uint8Array(value));
  }
  if (ArrayBuffer.isView(value)) {
    return 'data:' + mime + ';base64,' + bytesToBase64(value);
  }
  throw new TypeError('unsupported binary type: ' + Object.prototype.toString.call(value));
}

// 压缩导入图片：调用宿主原生 ctx.images.compress（Rust），参数固定；GIF 保留动画不压缩。
export async function compressBlob(blob, path) {
  const clean = String(path || '');
  const isGif = /\.gif$/i.test(clean) || /image\/gif/i.test(String((blob && blob.type) || ''));
  if (isGif) return blobToDataUrl(blob, clean);
  const out = await state.ctxRef.images.compress(blob, { maxEdge: 2560, quality: 0.82 });
  return blobToDataUrl(out, clean);
}

// 读取并压缩图片：readBlob 显式带 workspaceId，不再依赖当前活动文档所在工作区。
export async function readAsDataUrl(path, workspaceId) {
  const clean = String(path || '').replace(/\\/g, '/').trim();
  if (!state.ctxRef.vault || typeof state.ctxRef.vault.readBlob !== 'function') {
    throw new Error('vault.readBlob unavailable');
  }
  try {
    const blob = await state.ctxRef.vault.readBlob(clean, { workspaceId });
    if (blob != null) return await compressBlob(blob, clean);
  } catch (_) { /* 统一到下方提示 */ }
  throw new Error(t('readBlob.hint', 'Cannot read image. Check that the image belongs to the current workspace.', '无法读取图片，请确认图片属于当前工作区。'));
}

export function extractTargetPath(target) {
  if (typeof target === 'string') return target.trim();
  if (target && typeof target === 'object') {
    return String(target.path || target.filePath || target.id || '').trim();
  }
  return '';
}

export function extractWorkspaceId(target) {
  return target && typeof target === 'object' ? String(target.workspaceId || '').trim() : '';
}

// 文件树右键：把单张图片导入到指定模式（按内容判重，重复跳过）
export async function importFile(path, mode, workspaceId) {
  const targetMode = mode === 'dark' ? 'dark' : 'light';
  const clean = String(path || '').replace(/\\/g, '/').trim();
  if (!clean || !IMAGE_EXT.test(clean)) {
    return { ok: false, msg: t('import.notImage', 'Not an image file', '请选择图片文件') };
  }
  let data;
  try {
    data = await readAsDataUrl(clean, workspaceId);
  } catch (err) {
    logWarn('read failed', clean, err);
    return { ok: false, msg: t('readFail', 'Failed to read wallpaper', '读取壁纸失败') + ': ' + clean };
  }
  const fileName = clean.split('/').pop() || 'wallpaper.jpg';
  const ext = (fileName.match(/\.[a-z0-9]+$/i) || ['.jpg'])[0];
  const hash = contentHash(String(data).replace(/^data:[^,]*,/, ''));
  const name = hash + ext.toLowerCase();
  const next = cloneCustom();
  const bucket = next[targetMode];
  if (bucket.some((item) => (item.id || item.name.split('.')[0]) === hash)) {
    return { ok: false, msg: t('import.duplicate', 'Already imported (same image)', '已导入过相同图片') };
  }
  if (bucket.length >= CUSTOM_MAX) {
    return { ok: false, msg: t('import.full', 'Wallpaper limit reached', '已达到数量上限') + ': ' + CUSTOM_MAX };
  }
  bucket.push({ id: hash, name, displayName: fileName, data });

  const ok = await saveCustom(next);
  return ok ? { ok: true, mode: targetMode, name: fileName } : { ok: false, msg: t('import.saveFail', 'Failed to save wallpapers', '保存壁纸失败') };
}
