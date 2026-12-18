import { state } from '../core/state.js';
import { THUMB_SIZE, THUMB_MAX } from '../core/constants.js';
import { dataUrlFor } from '../services/wallpaper.js';

export async function getThumbnail(path) {
  if (state.thumbCache.has(path)) return state.thumbCache.get(path);
  if (state.thumbBusy.has(path)) return '';

  state.thumbBusy.add(path);
  const url = dataUrlFor(path);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
    const ratio = Math.min(1, THUMB_SIZE / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * ratio));
    canvas.height = Math.max(1, Math.round(image.height * ratio));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL('image/jpeg', 0.7);
    if (state.thumbCache.size >= THUMB_MAX) {
      state.thumbCache.delete(state.thumbCache.keys().next().value);
    }
    state.thumbCache.set(path, data);
    return data;
  } catch (_) {
    return '';
  } finally {
    state.thumbBusy.delete(path);
  }
}
