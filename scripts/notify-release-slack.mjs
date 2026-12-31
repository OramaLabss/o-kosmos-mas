#!/usr/bin/env node
/**
 * Posts production release start/complete notifications to Slack.
 *
 * Environment variables:
 *   SLACK_WEBHOOK_URL  - Slack incoming webhook URL (skips gracefully if unset)
 *   RELEASE_PHASE      - 'start' | 'complete'
 *   COMMIT_SHA         - Full git commit SHA
 *   COMMIT_MESSAGE     - Commit message (first line used as summary)
 *   COMMIT_URL         - Link to commit on GitHub
 *   ACTOR              - GitHub username who triggered the merge/push
 *   CHECK_CONCLUSION   - (complete phase) check_run conclusion ('success', 'failure', etc.)
 *   BUILD_URL          - (complete phase) Cloudflare Workers Builds URL
 *   PRODUCTION_URL     - Base production URL (default: https://mythiko-chorio.oramalabs.dev)
 */

const PRODUCTION_URL = (process.env.PRODUCTION_URL || 'https://mythiko-chorio.oramalabs.dev').replace(/\/+$/, '');
const VERSION_POLL_ATTEMPTS = 5;
const VERSION_POLL_DELAY_MS = 3_000;

function firstLine(raw, fallback = 'Production update') {
  const line = String(raw || '')
    .split(/\r?\n/)[0]
    ?.trim();
  return (line || fallback).slice(0, 180);
}

function isValidWebhookUrl(raw) {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}

async function fetchLiveBuildVersion(shortSha) {
  for (let attempt = 0; attempt < VERSION_POLL_ATTEMPTS; attempt += 1) {
    try {
      const res = await fetch(`${PRODUCTION_URL}/version.json?t=${Date.now()}`, {
        headers: { 'Cache-Control': 'no-cache' },
        signal: AbortSignal.timeout(5_000),
      });
      if (res.ok) {
        const data = await res.json();
        const version = typeof data?.version === 'string' ? data.version.trim() : '';
        if (version && (!shortSha || version.startsWith(shortSha))) {
          return version;
        }
        if (attempt === VERSION_POLL_ATTEMPTS - 1 && version) {
          return version;
        }
      }
    } catch {
      // Retry transiently during edge propagation
    }
    if (attempt < VERSION_POLL_ATTEMPTS - 1) {
      await new Promise((resolve) => setTimeout(resolve, VERSION_POLL_DELAY_MS));
    }
  }
  return null;
}

export async function buildSlackReleaseMessage(env = process.env) {
  const phase = (env.RELEASE_PHASE || '').trim().toLowerCase();
  const fullSha = (env.COMMIT_SHA || '').trim();
  const shortSha = fullSha.slice(0, 8) || 'unknown';
  const summary = firstLine(env.COMMIT_MESSAGE);
  const commitUrl = (env.COMMIT_URL || '').trim();
  const actor = (env.ACTOR || '').trim();
  const buildUrl = (env.BUILD_URL || '').trim();
  const conclusion = (env.CHECK_CONCLUSION || '').trim().toLowerCase();

  const commitRef = commitUrl ? `<${commitUrl}|\`${shortSha}\`>` : `\`${shortSha}\``;

  if (phase === 'start') {
    const lines = [
      '*🚀 Mythiko Chorio — Production Release Started*',
      `• *Commit:* ${commitRef} — ${summary}`,
    ];
    if (actor) lines.push(`• *Triggered by:* \`${actor}\``);
    lines.push(`• *Target:* ${PRODUCTION_URL}`);
    return { text: lines.join('\n') };
  }

  if (phase === 'complete') {
    if (conclusion === 'success') {
      const liveVersion = await fetchLiveBuildVersion(shortSha);
      const lines = [
        '*✅ Mythiko Chorio — Production Release Live*',
        `• *Commit:* ${commitRef} — ${summary}`,
        `• *Live Build:* \`${liveVersion || shortSha}\``,
        `• *App:* ${PRODUCTION_URL}`,
      ];
      if (buildUrl) lines.push(`• *Cloudflare Build:* <${buildUrl}|View build log>`);
      return { text: lines.join('\n') };
    }

    const statusLabel = conclusion || 'failed';
    const lines = [
      `*❌ Mythiko Chorio — Production Release ${statusLabel.toUpperCase()}*`,
      `• *Commit:* ${commitRef} — ${summary}`,
    ];
    if (buildUrl) lines.push(`• *Cloudflare Build:* <${buildUrl}|Inspect failure>`);
    return { text: lines.join('\n') };
  }

  throw new Error(`Unsupported RELEASE_PHASE: "${phase}"`);
}

async function main() {
  const webhookUrl = (process.env.SLACK_WEBHOOK_URL || '').trim();
  if (!webhookUrl) {
    console.log('[release-notify] SLACK_WEBHOOK_URL secret is not configured; skipping notification.');
    return;
  }
  if (!isValidWebhookUrl(webhookUrl)) {
    throw new Error('[release-notify] SLACK_WEBHOOK_URL must be a valid HTTPS URL.');
  }

  const payload = await buildSlackReleaseMessage(process.env);
  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8_000),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`[release-notify] Slack webhook failed (${res.status}): ${body.slice(0, 200)}`);
  }

  console.log(`[release-notify] Sent ${process.env.RELEASE_PHASE} notification to Slack.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
