import * as fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT, DIST, isMain, logDetail } from './lib.mjs';

const SYNC_FILES = ['main.js', 'styles.css'];

export async function runSync() {
  try {
    await fs.access(DIST);
  } catch {
    throw new Error('dist 不存在，请先运行 npm run build');
  }

  for (const name of SYNC_FILES) {
    await fs.copyFile(path.join(DIST, name), path.join(ROOT, name));
  }

  return SYNC_FILES;
}

if (isMain(import.meta.url)) {
  runSync()
    .then((files) => {
      console.log(`根目录同步完成：${files.join('、')}`);
      logDetail('根目录 main.js / styles.css 由构建生成，请勿手动编辑');
    })
    .catch((error) => {
      console.error('根目录同步失败：', error.message || error);
      process.exitCode = 1;
    });
}
