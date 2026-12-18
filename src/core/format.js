export function mimeFromPath(path) {
  const ext = String(path).toLowerCase().split('?')[0].split('.').pop();
  const map = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
    webp: 'image/webp', gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif',
  };
  return map[ext] || 'image/jpeg';
}

export function bytesToBase64(bytes) {
  const arr = new Uint8Array(bytes.buffer || bytes, bytes.byteOffset || 0, bytes.byteLength);
  let binary = '';
  const CHUNK = 0x8000; // 分块，避免 apply 参数过多栈溢出
  for (let i = 0; i < arr.length; i += CHUNK) {
    binary += String.fromCharCode.apply(null, arr.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

// 内容哈希：对 data URL 计算 16 位十六进制指纹，用于判断是否重复导入同一张图。
export function contentHash(data) {
  const s = String(data);
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 + c, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
