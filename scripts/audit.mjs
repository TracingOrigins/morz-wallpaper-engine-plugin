import * as fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT, DIST, isMain } from './lib.mjs';

const EXPECTED_FILES = ['icon.svg', 'main.js', 'manifest.json', 'styles.css'];
const BUNDLE_LIMIT = 5 * 1024 * 1024;
const NODE_BUILTINS = /(?:require\s*\(\s*['"]node:|from\s*['"]node:)/;

async function readJson(file) {
  return JSON.parse(await fs.readFile(file, 'utf8'));
}

async function exists(file) {
  try {
    await fs.stat(file);
    return true;
  } catch {
    return false;
  }
}

function auditManifest(manifest, pkg, failures) {
  if (manifest.sdk !== 1) failures.push('manifest.sdk 必须为 1');
  if (!manifest.id || typeof manifest.id !== 'string') failures.push('manifest.id 缺失');
  if (!manifest.name || !manifest.nameI18n) failures.push('manifest 缺少 name/nameI18n');
  if (!manifest.description || !manifest.descriptionI18n) failures.push('manifest 缺少 description/descriptionI18n');
  if (!manifest.version) failures.push('manifest.version 缺失');
  if (manifest.styles !== 'styles.css') failures.push('manifest.styles 必须为 styles.css');
  if (manifest.icon !== 'icon.svg') failures.push('manifest.icon 必须为 icon.svg');

  const permissions = Array.isArray(manifest.permissions) ? manifest.permissions : [];
  if (!permissions.includes('settings')) failures.push('permissions 缺少 settings');

  if (pkg.version !== manifest.version) {
    failures.push(`package.json 版本 ${pkg.version} 与 manifest ${manifest.version} 不一致`);
  }
}

function auditBundle(code, failures) {
  if (!code.trim()) failures.push('dist/main.js 为空');
  if (Buffer.byteLength(code) > BUNDLE_LIMIT) failures.push('dist/main.js 超过 5 MB');
  if (!/\bactivate\b/.test(code)) failures.push('dist/main.js 缺少 activate');
  if (!/\bdeactivate\b/.test(code)) failures.push('dist/main.js 缺少 deactivate');
  if (/\beval\s*\(/.test(code)) failures.push('dist/main.js 包含 eval(');
  if (/new\s+Function\s*\(/.test(code)) failures.push('dist/main.js 包含 new Function(');
  if (NODE_BUILTINS.test(code)) failures.push('dist/main.js 包含 Node 内建模块引用');
  if (/-----BEGIN (?:RSA |EC |OPENSSH |)?PRIVATE KEY-----/.test(code)) failures.push('dist/main.js 包含私钥内容');
  if (/[?&](?:key|token|apikey)=[0-9a-fA-F]{32}/.test(code)) failures.push('dist/main.js 疑似包含明文 API Key');
  if (/https?:\/\/(?:localhost|127\.0\.0\.1|192\.168\.|10\.)/.test(code)) failures.push('dist/main.js 包含私有地址');
}

async function auditDist(failures) {
  const entries = await fs.readdir(DIST, { withFileTypes: true });
  const names = entries.filter((entry) => entry.isFile()).map((entry) => entry.name).sort();
  const expected = [...EXPECTED_FILES].sort();

  if (names.length !== entries.length) failures.push('dist/ 包含子目录');
  if (JSON.stringify(names) !== JSON.stringify(expected)) {
    failures.push(`dist/ 文件清单不符：期望 ${expected.join(', ')}，实际 ${names.join(', ')}`);
  }

  const styles = await fs.readFile(path.join(DIST, 'styles.css'), 'utf8');
  if (!styles.trim()) failures.push('dist/styles.css 为空');

  const icon = await fs.readFile(path.join(DIST, 'icon.svg'), 'utf8');
  if (!/<svg[\s>]/i.test(icon)) failures.push('dist/icon.svg 缺失或不是 SVG');

  const bundle = await fs.readFile(path.join(DIST, 'main.js'), 'utf8');
  auditBundle(bundle, failures);
}

export async function runAudit() {
  if (!(await exists(DIST))) {
    throw new Error('dist 不存在，请先运行 npm run build');
  }

  const failures = [];
  const manifest = await readJson(path.join(DIST, 'manifest.json'));
  const pkg = await readJson(path.join(ROOT, 'package.json'));

  auditManifest(manifest, pkg, failures);
  await auditDist(failures);

  return failures;
}

if (isMain(import.meta.url)) {
  runAudit()
    .then((failures) => {
      if (failures.length) {
        console.error('dist 审计失败：');
        failures.forEach((message) => console.error(`- ${message}`));
        process.exitCode = 1;
        return;
      }
      console.log('dist 审计通过');
    })
    .catch((error) => {
      console.error('dist 审计异常：', error.message || error);
      process.exitCode = 1;
    });
}
