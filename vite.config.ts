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
];

function copyFileSafe(srcFile: string, destFile: string): void {
  if (!fs.existsSync(srcFile)) {
    return;
  }
  fs.mkdirSync(path.dirname(destFile), { recursive: true });
  fs.copyFileSync(srcFile, destFile);
}

export default defineConfig(() => {
  return {
    base: './',
    publicDir: 'public',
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
          const distDir = path.resolve(__dirname, 'dist');
          fs.mkdirSync(distDir, { recursive: true });

          for (const file of STATIC_ROOT_FILES) {
            const srcFile = path.resolve(__dirname, file);
            const destFile = path.resolve(distDir, file);
            copyFileSafe(srcFile, destFile);
          }

          // Ensure .nojekyll exists so GitHub Pages never ignores underscore files/assets
          const noJekyllPath = path.resolve(distDir, '.nojekyll');
          if (!fs.existsSync(noJekyllPath)) {
            fs.writeFileSync(noJekyllPath, '');
          }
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
