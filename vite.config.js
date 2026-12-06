import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// 自訂外掛：在執行 vite build 時自動將根目錄的 PWA 設定檔、Service Worker 與圖示複製至 dist/
function copyPwaRootAssets() {
  return {
    name: 'copy-pwa-root-assets',
    closeBundle() {
      const rootDir = process.cwd();
      const outDir = path.resolve(rootDir, 'dist');
      if (!fs.existsSync(outDir)) return;

      for (const file of ['manifest.webmanifest', 'sw.js']) {
        const src = path.resolve(rootDir, file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.resolve(outDir, file));
        }
      }

      const indexHtmlPath = path.resolve(outDir, 'index.html');
      if (fs.existsSync(indexHtmlPath)) {
        let html = fs.readFileSync(indexHtmlPath, 'utf8');
        html = html.replace(
          /href="\.\/assets\/manifest-[^"]+\.webmanifest"/g,
          'href="./manifest.webmanifest"'
        );
        fs.writeFileSync(indexHtmlPath, html, 'utf8');
      }

      const iconsSrc = path.resolve(rootDir, 'icons');
      const iconsDest = path.resolve(outDir, 'icons');
      if (fs.existsSync(iconsSrc)) {
        fs.mkdirSync(iconsDest, { recursive: true });
        for (const f of fs.readdirSync(iconsSrc)) {
          fs.copyFileSync(path.resolve(iconsSrc, f), path.resolve(iconsDest, f));
        }
      }
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [copyPwaRootAssets()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 1100
  },
  server: {
    host: true,
    port: 5173
  }
});
