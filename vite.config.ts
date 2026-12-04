import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

function optimizeLighthouseHtml(): Plugin {
  return {
    name: 'optimize-lighthouse-html',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml(html, ctx) {
      let out = html;
      const bundle = ctx?.bundle;
      if (!bundle) return out;

      // 1. Prevent eager modulepreload of deferred firebase-vendor chunk
      out = out.replace(
        /<link\s+rel="modulepreload"[^>]*href="[^"]*firebase-vendor[^"]*"[^>]*>\s*/gi,
        ''
      );

      // 2. Discover hashed Hero LCP WebP assets and inject high-priority preload for instant LCP discovery
      const bundleKeys = Object.keys(bundle);
      const heroSmKey = bundleKeys.find(
        (k) => k.includes('hero_botanical_showcase_1796196369380_sm') && k.endsWith('.webp')
      );
      const heroLgKey = bundleKeys.find(
        (k) =>
          k.includes('hero_botanical_showcase_1796196369380') &&
          !k.includes('_sm') &&
          k.endsWith('.webp')
      );
      if (heroSmKey || heroLgKey) {
        const hrefPath = `/${heroSmKey || heroLgKey}`;
        const srcsetAttr =
          heroSmKey && heroLgKey
            ? ` imagesrcset="/${heroSmKey} 600w, /${heroLgKey} 960w" imagesizes="(max-width: 1023px) 92vw, 480px"`
            : '';
        const preloadTag = `<link rel="preload" as="image" href="${hrefPath}"${srcsetAttr} fetchpriority="high" />`;
        out = out.replace('</head>', `    ${preloadTag}\n  </head>`);
      }

      // 3. Inline built CSS into <style> to eliminate render-blocking stylesheet network request
      out = out.replace(
        /<link\s+rel="stylesheet"[^>]*href="\/?([^"]+\.css)"[^>]*>/gi,
        (match, cssRelPath: string) => {
          const cleanKey = cssRelPath.replace(/^\/+/, '');
          const asset = bundle[cleanKey];
          if (asset && asset.type === 'asset' && typeof asset.source === 'string') {
            return `<style>${asset.source}</style>`;
          }
          return match;
        }
      );

      return out;
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), optimizeLighthouseHtml()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname || process.cwd(), '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio to prevent WebSocket connection errors and flickering.
      hmr: false,
      watch: null,
    },
    build: {
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
              return 'firebase-vendor';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'icons-vendor';
            }
            if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) {
              return 'react-vendor';
            }
          },
        },
      },
    },
  };
});
