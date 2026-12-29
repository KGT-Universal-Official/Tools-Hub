import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

const STATIC_ROOT_FILES = [
  'style.css',
  'script.js',
  'manifest.json',
  'sw.js',
  'logo.png',
  'insta.png',
  'sitemap.xml',
  'robots.txt',
];

function copyFileSafe(srcFile: string, destFile: string): void {
  if (!fs.existsSync(srcFile)) {
    return;
  }
  fs.mkdirSync(path.dirname(destFile), { recursive: true });
  fs.copyFileSync(srcFile, destFile);
}

function copyDirSafe(srcDir: string, destDir: string): void {
  if (!fs.existsSync(srcDir)) {
    return;
  }
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirSafe(srcPath, destPath);
    } else if (entry.isFile()) {
      copyFileSafe(srcPath, destPath);
    }
  }
}

export default defineConfig(() => {
  const rootDir = import.meta.dirname;
  const publicDir = path.resolve(rootDir, 'public');

  return {
    base: './',
    publicDir,
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: false,
    },
    plugins: [
      {
        name: 'copy-static-kgt-files',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          fs.mkdirSync(distDir, { recursive: true });

          // Guarantee every file in public/ (including sitemap.xml and robots.txt) is in dist/
          copyDirSafe(publicDir, distDir);

          for (const file of STATIC_ROOT_FILES) {
            const srcFile = path.resolve(rootDir, file);
            const destFile = path.resolve(distDir, file);
            // Prefer public/ when both exist (e.g. sitemap.xml, robots.txt)
            if (!fs.existsSync(destFile)) {
              copyFileSafe(srcFile, destFile);
            } else if (file !== 'sitemap.xml' && file !== 'robots.txt') {
              copyFileSafe(srcFile, destFile);
            }
          }

          // Ensure .nojekyll exists so GitHub Pages never ignores underscore files/assets
          fs.writeFileSync(path.resolve(distDir, '.nojekyll'), '');

          const distIndex = path.resolve(distDir, 'index.html');
          if (fs.existsSync(distIndex)) {
            const html = fs.readFileSync(distIndex, 'utf8');
            const updatedHtml = html.replace(
              /href="\.\/assets\/manifest-[^"]+\.json"/g,
              'href="./manifest.json"',
            );
            if (updatedHtml !== html) {
              fs.writeFileSync(distIndex, updatedHtml);
            }
          }
        },
      },
    ],
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
