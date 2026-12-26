#!/usr/bin/env node
/**
 * Local Ephemeral Outbound Stub Server for Full-Stack Integration Tests
 *
 * Guarantees zero live outbound calls to Slack, Resend, or Google Gemini during
 * Tier 3 Playwright + local Wrangler Worker + local Docker Supabase integration runs.
 *
 * Endpoints:
 *   POST /slack-webhook (and /slack-webhook/*) -> records Slack/Webhook alerts & digests
 *   POST /resend (and /resend/*, /emails)      -> records Resend transactional email payloads
 *   POST /gemini (and /gemini/*, /v1beta/*)    -> records Gemini LLM prompts & returns valid RoomState patch
 *   GET  /__health                             -> readiness probe
 *   GET  /__recorded                           -> returns all recorded outbound requests
 *   POST /__reset                              -> clears recorded requests between integration specs
 */

import http from 'node:http';

const HOST = '127.0.0.1';
const PORT = Number(process.env.STUB_PORT || 4199);

const state = {
  requests: [],
  slackWebhook: [],
  resend: [],
  gemini: [],
};

const DEFAULT_GEMINI_ROOM_PATCH = {
  theme: 'space',
  wallColor: '#93c5fd',
  floorColor: '#cbd5e1',
  rugColor: '#fde68a',
  hat: 'space_helmet',
  outfitColor: '#38bdf8',
  interactables: {
    blindsOpen: true,
    ovenOn: false,
    sinkRunning: false,
    fridgeDispensing: false,
    tvOn: true,
    treeLightsOn: true,
    discoActive: false,
  },
  props: [
    { type: 'dinosaur', color: '#10b981' },
    { type: 'beanbag', color: '#a855f7' },
  ],
  spokenSummary: '🚀 Space Dino Room!',
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-goog-api-key',
  });
  res.end(body);
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) {
        resolve({ raw: '', json: null });
        return;
      }
      try {
        resolve({ raw, json: JSON.parse(raw) });
      } catch {
        resolve({ raw, json: null });
      }
    });
    req.on('error', reject);
  });
}

function resetState() {
  state.requests.length = 0;
  state.slackWebhook.length = 0;
  state.resend.length = 0;
  state.gemini.length = 0;
}

export function createStubServer() {
  return http.createServer(async (req, res) => {
    const method = req.method || 'GET';
    const parsedUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    const { pathname } = parsedUrl;

    if (method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-goog-api-key',
      });
      res.end();
      return;
    }

    if (method === 'GET' && pathname === '/__health') {
      sendJson(res, 200, { ok: true, status: 'healthy', host: HOST, port: PORT });
      return;
    }

    if (method === 'GET' && pathname === '/__recorded') {
      sendJson(res, 200, {
        ok: true,
        requests: state.requests,
        slackWebhook: state.slackWebhook,
        resend: state.resend,
        gemini: state.gemini,
      });
      return;
    }

    if (method === 'POST' && pathname === '/__reset') {
      resetState();
      sendJson(res, 200, { ok: true });
      return;
    }

    if (method === 'POST') {
      let parsedBody;
      try {
        parsedBody = await readRequestBody(req);
      } catch {
        sendJson(res, 413, { ok: false, error: 'PAYLOAD_TOO_LARGE' });
        return;
      }

      const entry = {
        method,
        path: pathname,
        query: parsedUrl.search,
        headers: req.headers,
        body: parsedBody.json ?? parsedBody.raw,
        rawBody: parsedBody.raw,
        timestamp: new Date().toISOString(),
      };

      if (pathname === '/slack-webhook' || pathname.startsWith('/slack-webhook/')) {
        state.requests.push({ ...entry, service: 'slack-webhook' });
        state.slackWebhook.push(entry);
        sendJson(res, 200, { ok: true });
        return;
      }

      if (pathname === '/resend' || pathname.startsWith('/resend/') || pathname === '/emails') {
        state.requests.push({ ...entry, service: 'resend' });
        state.resend.push(entry);
        sendJson(res, 200, { id: `stub-email-${state.resend.length}`, ok: true });
        return;
      }

      if (
        pathname === '/gemini' ||
        pathname.startsWith('/gemini/') ||
        pathname.startsWith('/v1beta/models/')
      ) {
        state.requests.push({ ...entry, service: 'gemini' });
        state.gemini.push(entry);
        sendJson(res, 200, {
          candidates: [
            {
              content: {
                role: 'model',
                parts: [{ text: JSON.stringify(DEFAULT_GEMINI_ROOM_PATCH) }],
              },
              finishReason: 'STOP',
            },
          ],
        });
        return;
      }
    }

    sendJson(res, 404, { ok: false, error: 'NOT_FOUND', path: pathname });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const server = createStubServer();
  server.listen(PORT, HOST, () => {
    console.log(`[integration-stub-server] Listening on http://${HOST}:${PORT}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
