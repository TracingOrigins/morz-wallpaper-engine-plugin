import * as esbuild from 'esbuild';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT, DIST, isMain, logDetail, formatSize } from './lib.mjs';
import { compressBytes } from './compress.mjs';

const SRC = path.join(ROOT, 'src');
const BUILTIN_PATH = path.join(SRC, 'data', 'builtin-images.js');
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif']);
const IMAGE_LINE = /(export let BUILTIN_IMAGES = \/\* __BUILTIN_IMAGES__ \*\/ ).*$/m;
const BUILTIN_TEMPLATE = 'export let BUILTIN_IMAGES = /* __BUILTIN_IMAGES__ */ null;\n';
const STATIC_FILES = ['manifest.json', 'icon.svg'];
const OUTPUT_FILES = ['main.js', 'styles.css', 'manifest.json', 'icon.svg'];

async function buildImages() {
  const result = {};
  const assets = path.join(ROOT, 'assets');

  for (const mode of ['light', 'dark']) {
    const folder = path.join(assets, mode);
    const items = [];

    let names = [];
    try {
      names = await fs.readdir(folder);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }

    names.sort();
    for (const name of names) {
      if (!IMAGE_EXT.has(path.extname(name).toLowerCase())) continue;

      const filePath = path.join(folder, name);
      const stat = await fs.stat(filePath);
      if (!stat.isFile()) continue;

      const input = await fs.readFile(filePath);
      const { data, mime } = await compressBytes(input, name);
      items.push({
        name,
        data: `data:${mime};base64,${Buffer.from(data).toString('base64')}`,
      });
    }

    result[mode] = items;
  }

  return result;
}

async function writeBuiltinImages(built) {
  await fs.mkdir(path.dirname(BUILTIN_PATH), { recursive: true });

  let source;
  try {
    source = await fs.readFile(BUILTIN_PATH, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    source = BUILTIN_TEMPLATE;
  }
  if (!IMAGE_LINE.test(source)) source = BUILTIN_TEMPLATE;

  const injected = source.replace(IMAGE_LINE, (_match, prefix) => prefix + JSON.stringify(built) + ';');
  await fs.writeFile(BUILTIN_PATH, injected, 'utf8');
}

export async function runBundle() {
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(DIST, { recursive: true });

  const built = await buildImages();
  await writeBuiltinImages(built);

  await esbuild.build({
    entryPoints: [path.join(SRC, 'index.js')],
    outfile: path.join(DIST, 'main.js'),
    bundle: true,
    format: 'cjs',
    platform: 'browser',
    target: 'es2020',
    charset: 'utf8',
    legalComments: 'none',
    logLevel: 'silent',
  });

  await fs.copyFile(path.join(SRC, 'styles.css'), path.join(DIST, 'styles.css'));
  for (const name of STATIC_FILES) {
    await fs.copyFile(path.join(ROOT, name), path.join(DIST, name));
  }

  const stat = await fs.stat(path.join(DIST, 'main.js'));
  const total = Object.values(built).reduce((sum, items) => sum + items.length, 0);
  return { size: stat.size, files: OUTPUT_FILES, total };
}

if (isMain(import.meta.url)) {
  runBundle()
    .then(({ size, files, total }) => {
      console.log('构建完成：dist');
      logDetail(`dist/main.js ${formatSize(size)}`);
      logDetail(`内置壁纸：${total} 张`);
      logDetail(`已打包：${files.join('、')}`);
    })
    .catch((error) => {
      console.error('构建失败：', error.message || error);
      process.exitCode = 1;
    });
}
