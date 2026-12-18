import * as fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT, DIST, isMain, logDetail } from './lib.mjs';

const ENV_PATH = path.join(ROOT, '.env');
const PLUGINS_PATH_KEY = 'MORZ_PLUGINS_PATH=';
const DEPLOY_FILES = ['main.js', 'manifest.json', 'styles.css'];

async function envExists() {
  try {
    await fs.access(ENV_PATH);
    return true;
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
}

export async function pluginsPath() {
  let text;
  try {
    text = await fs.readFile(ENV_PATH, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return '';
    throw error;
  }

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith(PLUGINS_PATH_KEY)) {
      return trimmed.slice(PLUGINS_PATH_KEY.length).trim().replace(/^["']|["']$/g, '');
    }
  }
  return '';
}

export async function syncDir(source, target) {
  await fs.mkdir(target, { recursive: true });

  // 只同步部署白名单；icon.svg 仅用于 Release，不复制到插件目录。
  const allowed = new Set(DEPLOY_FILES);
  const targetEntries = await fs.readdir(target, { withFileTypes: true });
  for (const entry of targetEntries) {
    if (!allowed.has(entry.name)) {
      await fs.rm(path.join(target, entry.name), { recursive: true, force: true });
    }
  }

  for (const name of DEPLOY_FILES) {
    await fs.copyFile(path.join(source, name), path.join(target, name));
  }
  return { files: DEPLOY_FILES, count: DEPLOY_FILES.length };
}

export async function runDeploy() {
  // 没有 .env 时跳过部署，便于 CI/CD 场景。
  if (!(await envExists())) {
    return { skipped: true };
  }

  try {
    await fs.access(DIST);
  } catch {
    throw new Error('dist 不存在，请先运行 npm run build');
  }

  const base = await pluginsPath();
  if (!base) {
    throw new Error('请在 .env 中设置 MORZ_PLUGINS_PATH');
  }

  const manifest = JSON.parse(await fs.readFile(path.join(DIST, 'manifest.json'), 'utf8'));
  const target = path.resolve(ROOT, base, manifest.id);

  if (target === ROOT || target === DIST || ROOT.startsWith(`${target}${path.sep}`)) {
    throw new Error('MORZ_PLUGINS_PATH 不能指向项目根目录或 dist 的上级目录');
  }

  const { files, count } = await syncDir(DIST, target);
  return { skipped: false, target, files, count };
}

if (isMain(import.meta.url)) {
  runDeploy()
    .then((result) => {
      if (result.skipped) {
        console.warn('警告：未检测到 .env，跳过部署。');
        return;
      }
      console.log(`部署完成：${result.target}`);
      logDetail(`已复制：${result.files.join('、')}`);
    })
    .catch((error) => {
      console.error('部署失败：', error.message || error);
      process.exitCode = 1;
    });
}
