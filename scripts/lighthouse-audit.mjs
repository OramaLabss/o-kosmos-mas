#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_BASE_URL = 'https://mythiko-chorio.oramalabs.dev';
export const DEFAULT_PATHS = ['/welcome', '/preview/story'];

export const STRICT_THRESHOLDS = Object.freeze({
  minPerformance: 80,
  minAccessibility: 90,
  maxCls: 0.1,
});

function slugifyUrl(targetUrl) {
  return targetUrl
    .replace(/^https?:\/\//, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()
    .slice(0, 64);
}

export function resolveTargetUrls(argv = process.argv.slice(2)) {
  const urlArgs = argv
    .filter((arg) => arg.startsWith('--url='))
    .map((arg) => arg.slice('--url='.length).trim())
    .filter(Boolean);

  if (urlArgs.length === 0) {
    return DEFAULT_PATHS.map((p) => new URL(p, DEFAULT_BASE_URL).toString());
  }

  const resolved = [];
  for (const raw of urlArgs) {
    const parsed = new URL(raw);
    if (parsed.pathname === '/' && !raw.endsWith('/?')) {
      for (const p of DEFAULT_PATHS) {
        resolved.push(new URL(p, parsed.origin).toString());
      }
    } else {
      resolved.push(parsed.toString());
    }
  }
  return resolved;
}

export function parseLighthouseReport(reportJson, fallbackUrl = '') {
  const categories = reportJson?.categories ?? {};
  const audits = reportJson?.audits ?? {};

  const toScore = (cat) =>
    typeof cat?.score === 'number' ? Math.round(cat.score * 100) : null;

  const clsAudit = audits['cumulative-layout-shift'];
  const clsNumeric =
    typeof clsAudit?.numericValue === 'number' ? clsAudit.numericValue : null;

  return {
    url: reportJson?.finalDisplayedUrl || reportJson?.requestedUrl || fallbackUrl,
    scores: {
      performance: toScore(categories.performance),
      accessibility: toScore(categories.accessibility),
      bestPractices: toScore(categories['best-practices']),
      seo: toScore(categories.seo),
    },
    vitals: {
      fcp: audits['first-contentful-paint']?.displayValue ?? 'n/a',
      lcp: audits['largest-contentful-paint']?.displayValue ?? 'n/a',
      tbt: audits['total-blocking-time']?.displayValue ?? 'n/a',
      cls:
        clsAudit?.displayValue ??
        (clsNumeric !== null ? clsNumeric.toFixed(3) : 'n/a'),
      clsNumeric,
      speedIndex: audits['speed-index']?.displayValue ?? 'n/a',
    },
  };
}

export function evaluateStrictThresholds(summary) {
  const violations = [];
  const { performance, accessibility } = summary.scores;
  const { clsNumeric } = summary.vitals;

  if (performance === null || performance < STRICT_THRESHOLDS.minPerformance) {
    violations.push(
      `Performance ${performance ?? 'n/a'} < ${STRICT_THRESHOLDS.minPerformance}`,
    );
  }
  if (
    accessibility === null ||
    accessibility < STRICT_THRESHOLDS.minAccessibility
  ) {
    violations.push(
      `Accessibility ${accessibility ?? 'n/a'} < ${STRICT_THRESHOLDS.minAccessibility}`,
    );
  }
  if (clsNumeric === null || clsNumeric > STRICT_THRESHOLDS.maxCls) {
    violations.push(
      `CLS ${clsNumeric !== null ? clsNumeric.toFixed(3) : 'n/a'} > ${STRICT_THRESHOLDS.maxCls}`,
    );
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}

export function formatMarkdownSummary(summaries) {
  const lines = [];
  lines.push('');
  lines.push('### Lighthouse Mobile Audit Summary (Moto G Power · Slow 4G · 4× CPU)');
  lines.push('');
  lines.push(
    '| URL | Perf | A11y | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index |',
  );
  lines.push(
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  );

  for (const s of summaries) {
    const score = (v) => (v === null ? 'n/a' : String(v));
    lines.push(
      `| ${s.url} | ${score(s.scores.performance)} | ${score(s.scores.accessibility)} | ${score(s.scores.bestPractices)} | ${score(s.scores.seo)} | ${s.vitals.fcp} | ${s.vitals.lcp} | ${s.vitals.tbt} | ${s.vitals.cls} | ${s.vitals.speedIndex} |`,
    );
  }

  lines.push('');
  return lines.join('\n');
}

function runLighthouseForUrl(targetUrl) {
  const slug = slugifyUrl(targetUrl);
  const outputDir = fs.existsSync('/tmp') ? '/tmp' : os.tmpdir();
  const outputPath = path.join(outputDir, `mythiko-lighthouse-${slug}.json`);

  const args = [
    '--yes',
    'lighthouse',
    targetUrl,
    '--form-factor=mobile',
    '--throttling-method=simulate',
    '--no-enable-error-reporting',
    '--chrome-flags=--headless=new --no-sandbox',
    '--output=json',
    `--output-path=${outputPath}`,
    '--quiet',
  ];

  console.log(`Running Lighthouse (mobile Slow 4G) on ${targetUrl} ...`);
  const proc = spawnSync('npx', args, {
    stdio: 'inherit',
    env: process.env,
  });

  if (proc.status !== 0) {
    throw new Error(
      `Lighthouse exited with code ${proc.status ?? 'unknown'} for ${targetUrl}`,
    );
  }

  if (!fs.existsSync(outputPath)) {
    throw new Error(`Expected Lighthouse JSON report at ${outputPath}`);
  }

  const raw = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
  return {
    outputPath,
    summary: parseLighthouseReport(raw, targetUrl),
  };
}

function isDirectExecution() {
  if (!process.argv[1]) return false;
  return path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
}

if (isDirectExecution()) {
  const argv = process.argv.slice(2);
  const strict = argv.includes('--strict');
  const urls = resolveTargetUrls(argv);

  const summaries = [];
  const strictFailures = [];

  try {
    for (const url of urls) {
      const { outputPath, summary } = runLighthouseForUrl(url);
      console.log(`Saved JSON report: ${outputPath}`);
      summaries.push(summary);

      if (strict) {
        const check = evaluateStrictThresholds(summary);
        if (!check.passed) {
          strictFailures.push({ url: summary.url, violations: check.violations });
        }
      }
    }
  } catch (err) {
    console.error(`\n[ERROR] ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }

  console.log(formatMarkdownSummary(summaries));

  if (strict) {
    if (strictFailures.length > 0) {
      console.error('Strict Lighthouse gate failed:');
      for (const failure of strictFailures) {
        console.error(`  - ${failure.url}: ${failure.violations.join(', ')}`);
      }
      process.exit(1);
    }
    console.log(
      `Strict Lighthouse gate passed (Perf >= ${STRICT_THRESHOLDS.minPerformance}, A11y >= ${STRICT_THRESHOLDS.minAccessibility}, CLS <= ${STRICT_THRESHOLDS.maxCls}).`,
    );
  }
}
