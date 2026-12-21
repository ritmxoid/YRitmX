import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const OFFLINE_FAVICON_DATA_URL =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none"><rect width="64" height="64" rx="16" fill="#090D0B"/><rect x="13" y="22" width="7" height="22" rx="3.5" fill="#A3E635"/><rect x="24" y="13" width="7" height="38" rx="3.5" fill="#84CC16"/><rect x="35" y="19" width="7" height="26" rx="3.5" fill="#BEF264"/><rect x="46" y="27" width="7" height="16" rx="3.5" fill="#4D7C0F"/><circle cx="49.5" cy="18.5" r="3.5" fill="#A3E635"/></svg>'
  );

function stripExternalAssetsForOfflineHtml(rawHtml: string): string {
  let html = rawHtml;

  // Mark <html> as standalone offline build
  html = html.replace(/<html([^>]*)>/i, (_match, attrs: string) => {
    if (attrs.includes('data-standalone-offline')) return `<html${attrs}>`;
    return `<html${attrs} data-standalone-offline="true">`;
  });

  // Update document title cleanly
  html = html.replace(
    /<title>[\s\S]*?<\/title>/i,
    '<title>YRitmX — Offline Standalone Media Player</title>'
  );

  // Strip Google Tag Manager head block, async script, and noscript iframe
  html = html.replace(/<!--\s*Google Tag Manager\s*-->[\s\S]*?<!--\s*End Google Tag Manager\s*-->/gi, '');
  html = html.replace(/<script[^>]*googletagmanager\.com[^>]*><\/script>/gi, '');
  html = html.replace(/<noscript><iframe[^>]*googletagmanager\.com[^>]*><\/iframe><\/noscript>/gi, '');

  // Strip Google Fonts preconnect & external stylesheet links
  html = html.replace(/<link[^>]*fonts\.googleapis\.com[^>]*\/?>/gi, '');
  html = html.replace(/<link[^>]*fonts\.gstatic\.com[^>]*\/?>/gi, '');

  // Strip external canonical / sitemap / llms / SEO JSON-LD / remote OG image tags
  html = html.replace(/<link[^>]*rel=["'](?:canonical|sitemap|alternate|apple-touch-icon)["'][^>]*\/?>/gi, '');
  html = html.replace(/<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '');
  html = html.replace(/<meta[^>]*yritmx\.pages\.dev[^>]*\/?>/gi, '');

  // Inline SVG favicon data URI instead of /icon.svg
  html = html.replace(/<link[^>]*rel=["'](?:icon|shortcut icon)["'][^>]*\/?>/gi, '');
  html = html.replace(
    /<\/head>/i,
    `    <link rel="icon" type="image/svg+xml" href="${OFFLINE_FAVICON_DATA_URL}" />\n  </head>`
  );

  // Remove crossorigin attributes on inline module scripts/styles for file:// compatibility
  html = html.replace(/\s+crossorigin(?:=["'][^"']*["'])?/gi, '');

  return html;
}

export default defineConfig(() => {
  const outDir = path.resolve(__dirname, 'dist-standalone');
  const targetPublicFile = path.resolve(__dirname, 'public/yritmx-offline.html');

  return {
    base: './',
    define: {
      'import.meta.env.VITE_OFFLINE_STANDALONE': JSON.stringify('true'),
    },
    build: {
      outDir,
      emptyOutDir: true,
      copyPublicDir: false,
      assetsInlineLimit: 100 * 1024 * 1024,
      cssCodeSplit: false,
      chunkSizeWarningLimit: 10000,
    },
    plugins: [
      {
        name: 'offline-standalone-stubs',
        enforce: 'pre',
        resolveId(source, importer) {
          if (source === 'virtual:pwa-register') {
            return path.resolve(__dirname, 'src/utils/pwaRegisterStub.ts');
          }
          const isSiblingFromUtils =
            source === './firebaseCloud' &&
            Boolean(importer && importer.replace(/\\/g, '/').includes('/src/utils/'));
          if (
            isSiblingFromUtils ||
            source === './utils/firebaseCloud' ||
            source === '../utils/firebaseCloud' ||
            source.endsWith('/utils/firebaseCloud') ||
            source.endsWith('/utils/firebaseCloud.ts')
          ) {
            return path.resolve(__dirname, 'src/utils/firebaseCloudOfflineStub.ts');
          }
          return null;
        },
        transformIndexHtml: {
          order: 'post',
          handler(html) {
            return stripExternalAssetsForOfflineHtml(html);
          },
        },
        closeBundle(error?: Error) {
          if (error) return;
          const builtHtmlPath = path.join(outDir, 'index.html');
          if (!fs.existsSync(builtHtmlPath)) return;
          const cleaned = stripExternalAssetsForOfflineHtml(
            fs.readFileSync(builtHtmlPath, 'utf-8')
          );
          fs.mkdirSync(path.dirname(targetPublicFile), { recursive: true });
          fs.writeFileSync(targetPublicFile, cleaned, 'utf-8');
          fs.rmSync(outDir, { recursive: true, force: true });
        },
      },
      react(),
      tailwindcss(),
      viteSingleFile({
        removeViteModuleLoader: true,
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
  };
});
