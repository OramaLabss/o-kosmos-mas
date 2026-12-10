import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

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

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), cloudflarePagesFunctionsDevPlugin(mode)],
  build: {
    chunkSizeWarningLimit: 850,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) {
            return 'three-core';
          }
          if (
            id.includes('node_modules/@react-three/') ||
            id.includes('node_modules/three-stdlib/') ||
            id.includes('node_modules/maath/')
          ) {
            return 'r3f-vendor';
          }
          if (id.includes('node_modules/@supabase/')) {
            return 'supabase-vendor';
          }
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/zustand/')
          ) {
            return 'react-vendor';
          }
          return undefined;
        },
      },
    },
  },
}));
