import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = path.join(ROOT, 'dist');

export function isMain(metaUrl) {
  return Boolean(process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(metaUrl));
}

export function logStep(index, total, title) {
  console.log(`[${index}/${total}] ${title}`);
}

export function logDetail(message) {
  console.log(`    ${message}`);
}

export function formatSize(bytes) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)}kb`;
}
