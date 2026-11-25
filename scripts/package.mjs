import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const distDir = resolve(rootDir, 'dist');
const releaseDir = resolve(rootDir, 'release');

const manifestPath = resolve(distDir, 'manifest.json');
if (!existsSync(manifestPath)) {
  console.error('✗ 未找到 dist/manifest.json，请先运行 npm run build');
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const version = manifest.version;
if (!version || typeof version !== 'string') {
  console.error('✗ dist/manifest.json 缺少有效的 version 字段');
  process.exit(1);
}

mkdirSync(releaseDir, { recursive: true });
const zipName = `uipin-v${version}.zip`;
const zipPath = resolve(releaseDir, zipName);

if (existsSync(zipPath)) {
  rmSync(zipPath);
}

execFileSync(
  'zip',
  ['-r', '-q', zipPath, '.', '-x', '*.DS_Store', '-x', '__MACOSX/*', '-x', '*.map'],
  { cwd: distDir, stdio: 'inherit' }
);

const sizeKb = (statSync(zipPath).size / 1024).toFixed(1);
console.log(`✓ 已生成商店提交包: release/${zipName} (${sizeKb} KB)`);
