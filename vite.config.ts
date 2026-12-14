import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    // Relative base so the build works on GitHub Pages under /<repo-name>/
    base: './',
    // Compile for older Android WebViews too (avoids a white screen on older phones)
    build: {
      target: ['chrome61', 'es2017'],
      cssTarget: 'chrome61',
      cssCodeSplit: false,
    },
    plugins: [
      react(),
      // Inline the stylesheet into index.html so styling can never fail to load
      {
        name: 'inline-css-into-html',
        apply: 'build',
        enforce: 'post',
        transformIndexHtml: {
          order: 'post',
          handler(html: string, ctx: any) {
            const bundle = ctx?.bundle;
            if (!bundle) return html;
            let out = html;
            for (const [name, asset] of Object.entries<any>(bundle)) {
              if (!name.endsWith('.css') || asset.type !== 'asset') continue;
              const css = String(asset.source);
              const re = new RegExp('<link[^>]*href="[^"]*' + name.split('/').pop()!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[^>]*>');
              if (re.test(out)) {
                out = out.replace(re, '<style>' + css + '</style>');
                delete bundle[name];
              }
            }
            return out;
          },
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
