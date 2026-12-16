#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

export const BUDGETS = Object.freeze({
  entryJsGzipKb: 115,
  entryCssGzipKb: 32,
  lazyChunkGzipKb: 60,
  imageWarnKb: 600,
  imageFailKb: 1200,
});

const EXCLUDED_LAZY_PREFIXES = [
  'index-',
  'three-core-',
  'r3f-vendor-',
  'supabase-vendor-',
  'react-vendor-',
];

const IMAGE_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.gif',
  '.svg',
]);

function bytesToKb(bytes) {
  return bytes / 1024;
}

function formatKb(kb) {
  return `${kb.toFixed(1)} kB`;
}

function measureFile(filePath) {
  const raw = fs.readFileSync(filePath);
  const gzipped = zlib.gzipSync(raw);
  return {
    rawBytes: raw.length,
    gzipBytes: gzipped.length,
    rawKb: bytesToKb(raw.length),
    gzipKb: bytesToKb(gzipped.length),
  };
}

function walkFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

/**
 * Evaluates mobile performance budgets against a Vite `dist/` build directory.
 *
 * @param {string} distDir - Path to the built `dist` directory.
 * @param {{ publicImagesDir?: string }} [options]
 */
export function evaluateDistBudgets(distDir, options = {}) {
  const resolvedDist = path.resolve(distDir);
  const assetsDir = path.join(resolvedDist, 'assets');
  const htmlPath = path.join(resolvedDist, 'index.html');
  const publicImagesDir = options.publicImagesDir
    ? path.resolve(options.publicImagesDir)
    : path.resolve(resolvedDist, '..', 'public', 'images');

  const failures = [];
  const warnings = [];
  const checks = [];

  if (!fs.existsSync(resolvedDist) || !fs.existsSync(assetsDir)) {
    const message = `Build directory not found or incomplete: ${resolvedDist} (run "npm run build" first)`;
    return {
      distDir: resolvedDist,
      passed: false,
      checks: [],
      entryJs: null,
      entryCss: null,
      lazyChunks: [],
      webglIsolation: {
        htmlPath,
        containsThreeCore: false,
        containsR3fVendor: false,
        passed: false,
      },
      images: {
        scannedDir: publicImagesDir,
        totalCount: 0,
        warnings: [],
        failures: [],
        passed: true,
      },
      warnings,
      failures: [message],
    };
  }

  const assetFiles = fs.readdirSync(assetsDir).sort();

  // 1. Entry JS (index-*.js)
  const entryJsFile = assetFiles.find((f) => /^index-.*\.js$/.test(f)) ?? null;
  let entryJs = null;
  if (!entryJsFile) {
    const msg = 'Missing entry JS bundle (expected dist/assets/index-*.js)';
    failures.push(msg);
    checks.push({
      category: 'Entry JS',
      name: 'index-*.js',
      rawBytes: 0,
      gzipBytes: 0,
      gzipKb: 0,
      budgetKb: BUDGETS.entryJsGzipKb,
      status: 'fail',
      detail: 'Missing',
    });
  } else {
    const stats = measureFile(path.join(assetsDir, entryJsFile));
    const passed = stats.gzipKb <= BUDGETS.entryJsGzipKb;
    entryJs = {
      file: entryJsFile,
      ...stats,
      budgetKb: BUDGETS.entryJsGzipKb,
      passed,
    };
    if (!passed) {
      failures.push(
        `Entry JS "${entryJsFile}" is ${formatKb(stats.gzipKb)} gzipped (budget <= ${BUDGETS.entryJsGzipKb} kB)`,
      );
    }
    checks.push({
      category: 'Entry JS',
      name: entryJsFile,
      rawBytes: stats.rawBytes,
      gzipBytes: stats.gzipBytes,
      gzipKb: stats.gzipKb,
      budgetKb: BUDGETS.entryJsGzipKb,
      status: passed ? 'pass' : 'fail',
      detail: `${formatKb(stats.gzipKb)} / ${BUDGETS.entryJsGzipKb} kB`,
    });
  }

  // 2. Entry CSS (index-*.css)
  const entryCssFile = assetFiles.find((f) => /^index-.*\.css$/.test(f)) ?? null;
  let entryCss = null;
  if (!entryCssFile) {
    const msg = 'Missing entry CSS bundle (expected dist/assets/index-*.css)';
    failures.push(msg);
    checks.push({
      category: 'Entry CSS',
      name: 'index-*.css',
      rawBytes: 0,
      gzipBytes: 0,
      gzipKb: 0,
      budgetKb: BUDGETS.entryCssGzipKb,
      status: 'fail',
      detail: 'Missing',
    });
  } else {
    const stats = measureFile(path.join(assetsDir, entryCssFile));
    const passed = stats.gzipKb <= BUDGETS.entryCssGzipKb;
    entryCss = {
      file: entryCssFile,
      ...stats,
      budgetKb: BUDGETS.entryCssGzipKb,
      passed,
    };
    if (!passed) {
      failures.push(
        `Entry CSS "${entryCssFile}" is ${formatKb(stats.gzipKb)} gzipped (budget <= ${BUDGETS.entryCssGzipKb} kB)`,
      );
    }
    checks.push({
      category: 'Entry CSS',
      name: entryCssFile,
      rawBytes: stats.rawBytes,
      gzipBytes: stats.gzipBytes,
      gzipKb: stats.gzipKb,
      budgetKb: BUDGETS.entryCssGzipKb,
      status: passed ? 'pass' : 'fail',
      detail: `${formatKb(stats.gzipKb)} / ${BUDGETS.entryCssGzipKb} kB`,
    });
  }

  // 3. Lazy route chunks (all .js in dist/assets/ excluding index-* & vendor chunks)
  const lazyChunkFiles = assetFiles.filter(
    (f) =>
      f.endsWith('.js') &&
      !EXCLUDED_LAZY_PREFIXES.some((prefix) => f.startsWith(prefix)),
  );

  const lazyChunks = lazyChunkFiles
    .map((file) => {
      const stats = measureFile(path.join(assetsDir, file));
      const passed = stats.gzipKb <= BUDGETS.lazyChunkGzipKb;
      if (!passed) {
        failures.push(
          `Lazy chunk "${file}" is ${formatKb(stats.gzipKb)} gzipped (budget <= ${BUDGETS.lazyChunkGzipKb} kB)`,
        );
      }
      return {
        file,
        ...stats,
        budgetKb: BUDGETS.lazyChunkGzipKb,
        passed,
      };
    })
    .sort((a, b) => b.gzipBytes - a.gzipBytes);

  for (const chunk of lazyChunks) {
    checks.push({
      category: 'Lazy Chunk',
      name: chunk.file,
      rawBytes: chunk.rawBytes,
      gzipBytes: chunk.gzipBytes,
      gzipKb: chunk.gzipKb,
      budgetKb: BUDGETS.lazyChunkGzipKb,
      status: chunk.passed ? 'pass' : 'fail',
      detail: `${formatKb(chunk.gzipKb)} / ${BUDGETS.lazyChunkGzipKb} kB`,
    });
  }

  // 4. 3D WebGL isolation in dist/index.html
  let htmlContent = '';
  let htmlExists = fs.existsSync(htmlPath);
  if (htmlExists) {
    htmlContent = fs.readFileSync(htmlPath, 'utf8');
  } else {
    failures.push(`Missing HTML entry file: ${htmlPath}`);
  }

  const containsThreeCore = htmlContent.includes('three-core');
  const containsR3fVendor = htmlContent.includes('r3f-vendor');
  const webglPassed = htmlExists && !containsThreeCore && !containsR3fVendor;

  if (containsThreeCore) {
    failures.push(
      'dist/index.html references "three-core" — 3D Three.js must not block initial mobile first paint',
    );
  }
  if (containsR3fVendor) {
    failures.push(
      'dist/index.html references "r3f-vendor" — React Three Fiber must not block initial mobile first paint',
    );
  }

  const webglIsolation = {
    htmlPath,
    containsThreeCore,
    containsR3fVendor,
    passed: webglPassed,
  };

  checks.push({
    category: '3D Isolation',
    name: 'dist/index.html',
    rawBytes: htmlContent.length,
    gzipBytes: 0,
    gzipKb: 0,
    budgetKb: 0,
    status: webglPassed ? 'pass' : 'fail',
    detail: webglPassed
      ? 'No three-core / r3f-vendor'
      : `Found: ${[
          containsThreeCore ? 'three-core' : null,
          containsR3fVendor ? 'r3f-vendor' : null,
        ]
          .filter(Boolean)
          .join(', ')}`,
  });

  // 5. Static image check (public/images/)
  const imageFiles = walkFiles(publicImagesDir).filter((filePath) =>
    IMAGE_EXTENSIONS.has(path.extname(filePath).toLowerCase()),
  );
  const imageWarnings = [];
  const imageFailures = [];

  for (const filePath of imageFiles) {
    const bytes = fs.statSync(filePath).size;
    const kb = bytesToKb(bytes);
    const relPath = path.relative(publicImagesDir, filePath);

    if (kb > BUDGETS.imageFailKb) {
      imageFailures.push({
        file: relPath,
        bytes,
        kb,
        limitKb: BUDGETS.imageFailKb,
      });
      failures.push(
        `Static image "${relPath}" is ${formatKb(kb)} (hard limit <= ${BUDGETS.imageFailKb} kB)`,
      );
    } else if (kb > BUDGETS.imageWarnKb) {
      imageWarnings.push({
        file: relPath,
        bytes,
        kb,
        limitKb: BUDGETS.imageWarnKb,
      });
      warnings.push(
        `Static image "${relPath}" is ${formatKb(kb)} (warning threshold > ${BUDGETS.imageWarnKb} kB)`,
      );
    }
  }

  imageWarnings.sort((a, b) => b.bytes - a.bytes);
  imageFailures.sort((a, b) => b.bytes - a.bytes);

  const images = {
    scannedDir: publicImagesDir,
    totalCount: imageFiles.length,
    warnings: imageWarnings,
    failures: imageFailures,
    passed: imageFailures.length === 0,
  };

  return {
    distDir: resolvedDist,
    passed: failures.length === 0,
    checks,
    entryJs,
    entryCss,
    lazyChunks,
    webglIsolation,
    images,
    warnings,
    failures,
  };
}

function pad(str, len, align = 'left') {
  const s = String(str);
  if (s.length >= len) return s;
  const diff = len - s.length;
  return align === 'right' ? ' '.repeat(diff) + s : s + ' '.repeat(diff);
}

export function formatBudgetReport(result) {
  const lines = [];
  lines.push('');
  lines.push('Mythiko Chorio — Mobile Performance Budget Gate');
  lines.push('==============================================================================');

  const rows = [];
  if (result.entryJs) {
    rows.push([
      result.entryJs.passed ? 'PASS' : 'FAIL',
      'Entry JS',
      result.entryJs.file,
      formatKb(result.entryJs.gzipKb),
      `<= ${result.entryJs.budgetKb} kB`,
    ]);
  }
  if (result.entryCss) {
    rows.push([
      result.entryCss.passed ? 'PASS' : 'FAIL',
      'Entry CSS',
      result.entryCss.file,
      formatKb(result.entryCss.gzipKb),
      `<= ${result.entryCss.budgetKb} kB`,
    ]);
  }

  // Show failing lazy chunks plus top 10 largest lazy chunks
  const shownLazy = new Set();
  const topLazy = [
    ...result.lazyChunks.filter((c) => !c.passed),
    ...result.lazyChunks.slice(0, 10),
  ].filter((c) => {
    if (shownLazy.has(c.file)) return false;
    shownLazy.add(c.file);
    return true;
  });

  for (const chunk of topLazy) {
    rows.push([
      chunk.passed ? 'PASS' : 'FAIL',
      'Lazy Chunk',
      chunk.file,
      formatKb(chunk.gzipKb),
      `<= ${chunk.budgetKb} kB`,
    ]);
  }

  rows.push([
    result.webglIsolation.passed ? 'PASS' : 'FAIL',
    '3D Isolation',
    'dist/index.html',
    result.webglIsolation.passed ? 'isolated' : 'leaked',
    'no three-core/r3f',
  ]);

  const imgStatus = !result.images.passed
    ? 'FAIL'
    : result.images.warnings.length > 0
      ? 'WARN'
      : 'PASS';
  rows.push([
    imgStatus,
    'Static Images',
    `${result.images.totalCount} files`,
    `${result.images.failures.length} fail / ${result.images.warnings.length} warn`,
    `<= ${BUDGETS.imageWarnKb}/${BUDGETS.imageFailKb} kB`,
  ]);

  const colWidths = [6, 14, 38, 16, 18];
  const header = [
    pad('STATUS', colWidths[0]),
    pad('CATEGORY', colWidths[1]),
    pad('ASSET', colWidths[2]),
    pad('ACTUAL (GZIP)', colWidths[3], 'right'),
    pad('BUDGET', colWidths[4], 'right'),
  ].join(' | ');

  lines.push(header);
  lines.push('-'.repeat(header.length));

  for (const row of rows) {
    lines.push(
      [
        pad(row[0], colWidths[0]),
        pad(row[1], colWidths[1]),
        pad(row[2].length > colWidths[2] ? `${row[2].slice(0, colWidths[2] - 1)}…` : row[2], colWidths[2]),
        pad(row[3], colWidths[3], 'right'),
        pad(row[4], colWidths[4], 'right'),
      ].join(' | '),
    );
  }

  if (result.lazyChunks.length > topLazy.length) {
    lines.push(
      `... and ${result.lazyChunks.length - topLazy.length} smaller lazy chunks (all within <= ${BUDGETS.lazyChunkGzipKb} kB gzipped).`,
    );
  }

  if (result.warnings.length > 0) {
    lines.push('');
    lines.push(`Warnings (${result.warnings.length}):`);
    for (const w of result.warnings) {
      lines.push(`  [WARN] ${w}`);
    }
  }

  if (result.failures.length > 0) {
    lines.push('');
    lines.push(`Budget Failures (${result.failures.length}):`);
    for (const f of result.failures) {
      lines.push(`  [FAIL] ${f}`);
    }
  }

  lines.push('');
  lines.push(
    result.passed
      ? 'RESULT: ALL HARD MOBILE PERFORMANCE BUDGETS PASSED.'
      : 'RESULT: MOBILE PERFORMANCE BUDGET GATE FAILED.',
  );
  lines.push('');

  return lines.join('\n');
}

function isDirectExecution() {
  if (!process.argv[1]) return false;
  return path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
}

if (isDirectExecution()) {
  const customDistArg = process.argv.find((arg) => arg.startsWith('--dist='));
  const distDir = customDistArg
    ? customDistArg.slice('--dist='.length)
    : path.resolve(process.cwd(), 'dist');

  const result = evaluateDistBudgets(distDir);
  console.log(formatBudgetReport(result));
  process.exit(result.passed ? 0 : 1);
}
