import { build } from 'vite';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

const entries = [
  {
    name: 'UicxServiceWorker',
    entry: resolve(rootDir, 'src/background/service-worker.ts'),
    fileName: 'service-worker.js',
    emptyOutDir: true,
    copyPublicDir: true,
  },
  {
    name: 'UicxContent',
    entry: resolve(rootDir, 'src/content/index.ts'),
    fileName: 'content.js',
    emptyOutDir: false,
    copyPublicDir: false,
  },
  {
    name: 'UicxMainWorldBridge',
    entry: resolve(rootDir, 'src/content/main-world-bridge.ts'),
    fileName: 'main-world-bridge.js',
    emptyOutDir: false,
    copyPublicDir: false,
  },
  {
    name: 'UicxUnsupportedPopup',
    entry: resolve(rootDir, 'src/popup/unsupported.ts'),
    fileName: 'unsupported.js',
    emptyOutDir: false,
    copyPublicDir: false,
  },
];

for (const item of entries) {
  await build({
    root: rootDir,
    configFile: false,
    publicDir: item.copyPublicDir ? resolve(rootDir, 'public') : false,
    build: {
      outDir: resolve(rootDir, 'dist'),
      emptyOutDir: item.emptyOutDir,
      copyPublicDir: item.copyPublicDir,
      target: 'es2022',
      minify: 'esbuild',
      sourcemap: false,
      lib: {
        entry: item.entry,
        name: item.name,
        formats: ['iife'],
        fileName: () => item.fileName,
      },
      rollupOptions: {
        output: {
          extend: false,
          inlineDynamicImports: true,
        },
      },
    },
  });
}

console.log('✓ 构建完成：dist/service-worker.js, dist/content.js, dist/main-world-bridge.js, dist/unsupported.js');
