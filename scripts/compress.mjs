import path from 'node:path';
import sharp from 'sharp';

const MAX_EDGE = 2560;
const QUALITY = 82;
const MAX_INPUT_PIXELS = 100_000_000;

const MIME_BY_FORMAT = {
  jpeg: 'image/jpeg',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  avif: 'image/avif',
};

export function mimeFromFormat(format, filename) {
  const ext = path.extname(filename || '').slice(1);
  const key = String(format || ext).toLowerCase();
  return MIME_BY_FORMAT[key] || 'image/jpeg';
}

export async function compressBytes(data, filename) {
  const options = {
    animated: true,
    limitInputPixels: MAX_INPUT_PIXELS,
  };

  try {
    const meta = await sharp(data, options).metadata();
    const format = (meta.format || '').toLowerCase();

    // GIF 及多帧动图保留原文件，避免压缩后丢失动画。
    if (format === 'gif' || Number(meta.pages || 1) > 1) {
      return { data, mime: mimeFromFormat(format, filename) };
    }

    const out = await sharp(data, options)
      .rotate()
      .resize({
        width: MAX_EDGE,
        height: MAX_EDGE,
        fit: 'inside',
        withoutEnlargement: true,
        kernel: sharp.kernel.lanczos3,
      })
      .flatten({ background: { r: 255, g: 255, b: 255, alpha: 1 } })
      .jpeg({ quality: QUALITY, mozjpeg: true })
      .toBuffer();

    // 压缩后反而更大时保留原图。
    if (out.length < data.length) {
      return { data: out, mime: 'image/jpeg' };
    }
    return { data, mime: mimeFromFormat(format, filename) };
  } catch {
    // 解码失败时回退原图，不阻断部署。
    return { data, mime: mimeFromFormat('', filename) };
  }
}
