import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

interface MinimalNodeReq {
  method?: string;
  on: (event: string, listener: (chunk?: Uint8Array) => void) => void;
}

interface MinimalNodeRes {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (body?: string) => void;
}

/**
 * Local dev bridge that routes `POST /api/customize-room` directly to the Cloudflare Pages
 * Function (`functions/api/customize-room.ts`) during `npm run dev`, reading `GEMINI_API_KEY`
 * strictly server-side from `.dev.vars` or `.env.local` (never exposed to client bundles).
 */
function cloudflarePagesFunctionsDevPlugin(mode: string): Plugin {
  return {
    name: 'cloudflare-pages-functions-dev',
    configureServer(server) {
      server.middlewares.use('/api/customize-room', (rawReq, rawRes) => {
        const req = rawReq as unknown as MinimalNodeReq;
        const res = rawRes as unknown as MinimalNodeRes;
        if (req.method === 'OPTIONS') {
          res.statusCode = 204;
          res.end();
          return;
        }
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: false, fallback: true, code: 'METHOD_NOT_ALLOWED' }));
          return;
        }

        const chunks: Uint8Array[] = [];
        req.on('data', (chunk) => {
          if (chunk) chunks.push(chunk);
        });
        req.on('end', () => {
          void (async () => {
            try {
              const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
              const merged = new Uint8Array(totalLen);
              let offset = 0;
              for (const c of chunks) {
                merged.set(c, offset);
                offset += c.length;
              }
              const bodyText = new TextDecoder().decode(merged);

              const envVars = loadEnv(mode, '.', '');
              let apiKey = envVars.GEMINI_API_KEY;

              if (!apiKey) {
                try {
                  const fsModId = 'node:fs';
                  const fs = (await import(/* @vite-ignore */ fsModId)) as {
                    existsSync: (p: string) => boolean;
                    readFileSync: (p: string, enc: string) => string;
                  };
                  if (fs.existsSync('.dev.vars')) {
                    const rawDevVars = fs.readFileSync('.dev.vars', 'utf8');
                    for (const line of rawDevVars.split('\n')) {
                      const trimmed = line.trim();
                      if (!trimmed || trimmed.startsWith('#')) continue;
                      const eqIdx = trimmed.indexOf('=');
                      if (eqIdx > 0 && trimmed.slice(0, eqIdx).trim() === 'GEMINI_API_KEY') {
                        apiKey = trimmed.slice(eqIdx + 1).trim().replace(/^['"]|['"]$/g, '');
                      }
                    }
                  }
                } catch {
                  // Ignore optional .dev.vars lookup errors
                }
              }

              const workerMod = (await server.ssrLoadModule(
                '/functions/api/customize-room.ts'
              )) as {
                onRequestPost: (ctx: {
                  request: Request;
                  env: { GEMINI_API_KEY?: string };
                }) => Promise<Response>;
              };

              const webReq = new Request('http://127.0.0.1/api/customize-room', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: bodyText,
              });

              const webRes = await workerMod.onRequestPost({
                request: webReq,
                env: { GEMINI_API_KEY: apiKey },
              });

              res.statusCode = webRes.status;
              webRes.headers.forEach((val, key) => {
                res.setHeader(key, val);
              });
              res.end(await webRes.text());
            } catch {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: false, fallback: true, code: 'DEV_BRIDGE_ERROR' }));
            }
          })();
        });
      });
    },
  };
}

function appVersionManifestPlugin(appVersion: string, builtAt: string): Plugin {
  const payload = JSON.stringify({ version: appVersion, builtAt });
  return {
    name: 'mythiko-app-version-manifest',
    configureServer(server) {
      server.middlewares.use('/version.json', (_rawReq, rawRes) => {
        const res = rawRes as unknown as MinimalNodeRes;
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.end(payload);
      });
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: payload,
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const builtAt = new Date().toISOString();
  const commitPrefix =
    process.env.WORKERS_CI_COMMIT_SHA?.slice(0, 8) ||
    process.env.GITHUB_SHA?.slice(0, 8) ||
    'local';
  const appBuildVersion = `${commitPrefix}-${Date.now().toString(36)}`;

  return {
  define: {
    __APP_VERSION__: JSON.stringify(appBuildVersion),
  },
  plugins: [
    appVersionManifestPlugin(appBuildVersion, builtAt),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        name: 'Mythiko Chorio — Mythical Village',
        short_name: 'Mythiko Chorio',
        description:
          'Greek mythology educational game platform for families, teachers, and young explorers.',
        theme_color: '#0B4F9C',
        background_color: '#EDF5FF',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        // Precache only static visual/font assets (never precache .js/.css bundles or
        // index.html). Cloudflare CDN already caches hashed /assets/* immutably, while
        // avoiding SW precache of .js prevents stale-chunk & iOS Safari PWA preload loops.
        globPatterns: ['**/*.{svg,png,webp,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: null,
        runtimeCaching: [
          {
            // Deployed version manifest must always be fetched live to detect new releases.
            urlPattern: ({ url }) => url.pathname === '/version.json',
            handler: 'NetworkOnly',
          },
          {
            // All HTML navigations must always fetch fresh index.html from the network so
            // hashed JS chunk references never go stale across deployments.
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkOnly',
          },
        ],
      },
    }),
    cloudflarePagesFunctionsDevPlugin(mode),
  ],
  build: {
    chunkSizeWarningLimit: 850,
    modulePreload: {
      polyfill: false,
      resolveDependencies(_filename, deps) {
        return deps.filter(
          (dep) => !dep.includes('three-core') && !dep.includes('r3f-vendor'),
        );
      },
    },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'three-core',
              test: /node_modules\/three\//,
              priority: 40,
            },
            {
              name: 'r3f-vendor',
              test: /node_modules\/(@react-three\/|three-stdlib\/|maath\/)/,
              priority: 30,
            },
            {
              name: 'supabase-vendor',
              test: /node_modules\/@supabase\//,
              priority: 20,
            },
            {
              name: 'react-vendor',
              test: /node_modules\/(react|react-dom|react-router|react-router-dom|zustand)\//,
              priority: 10,
            },
          ],
        },
      },
    },
  },
  };
});
