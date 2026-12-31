import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error ESM script without .d.ts
import { BUDGETS, evaluateDistBudgets } from '../../../scripts/perf-budget.mjs';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const HAS_DIST = fs.existsSync(path.join(DIST_DIR, 'assets'));

describe('Mobile Performance Budget Gate', () => {
  describe.skipIf(!HAS_DIST)('real dist/ build budgets', () => {
    const report = HAS_DIST ? evaluateDistBudgets(DIST_DIR) : null;

    it('keeps main entry JS gzipped <= 115 kB', () => {
      expect(report?.entryJs).not.toBeNull();
      expect(report!.entryJs!.gzipKb).toBeLessThanOrEqual(BUDGETS.entryJsGzipKb);
      expect(report!.entryJs!.passed).toBe(true);
    });

    it('keeps main entry CSS gzipped <= 32 kB', () => {
      expect(report?.entryCss).not.toBeNull();
      expect(report!.entryCss!.gzipKb).toBeLessThanOrEqual(BUDGETS.entryCssGzipKb);
      expect(report!.entryCss!.passed).toBe(true);
    });

    it('keeps every lazy route chunk gzipped <= 60 kB', () => {
      expect(report!.lazyChunks.length).toBeGreaterThan(0);
      for (const chunk of report!.lazyChunks) {
        expect(
          chunk.gzipKb,
          `Lazy chunk ${chunk.file} exceeded ${BUDGETS.lazyChunkGzipKb} kB gzipped (${chunk.gzipKb.toFixed(1)} kB)`,
        ).toBeLessThanOrEqual(BUDGETS.lazyChunkGzipKb);
        expect(chunk.passed).toBe(true);
      }
    });

    it('isolates 3D WebGL chunks (three-core / r3f-vendor) out of dist/index.html', () => {
      expect(report!.webglIsolation.containsThreeCore).toBe(false);
      expect(report!.webglIsolation.containsR3fVendor).toBe(false);
      expect(report!.webglIsolation.passed).toBe(true);
    });
  });

  describe('evaluateDistBudgets synthetic validation', () => {
    it('flags three-core or r3f-vendor references in index.html and oversized images', () => {
      const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mythiko-perf-test-'));
      try {
        const distDir = path.join(tmpRoot, 'dist');
        const assetsDir = path.join(distDir, 'assets');
        const imagesDir = path.join(tmpRoot, 'public', 'images');
        fs.mkdirSync(assetsDir, { recursive: true });
        fs.mkdirSync(imagesDir, { recursive: true });

        fs.writeFileSync(path.join(assetsDir, 'index-abc123.js'), 'console.log("ok");');
        fs.writeFileSync(path.join(assetsDir, 'index-abc123.css'), 'body{margin:0}');
        fs.writeFileSync(path.join(assetsDir, 'StoryTimeScreen-xyz.js'), 'export const x = 1;');
        fs.writeFileSync(
          path.join(distDir, 'index.html'),
          '<html><head><link rel="modulepreload" href="/assets/three-core-123.js"></head></html>',
        );
        // 700 kB warning image + 1300 kB failing image
        fs.writeFileSync(path.join(imagesDir, 'warn.jpg'), Buffer.alloc(700 * 1024));
        fs.writeFileSync(path.join(imagesDir, 'fail.png'), Buffer.alloc(1300 * 1024));

        const result = evaluateDistBudgets(distDir, { publicImagesDir: imagesDir });
        expect(result.passed).toBe(false);
        expect(result.entryJs.passed).toBe(true);
        expect(result.entryCss.passed).toBe(true);
        expect(result.webglIsolation.containsThreeCore).toBe(true);
        expect(result.webglIsolation.passed).toBe(false);
        expect(result.images.warnings).toHaveLength(1);
        expect(result.images.failures).toHaveLength(1);
        expect(result.images.passed).toBe(false);
      } finally {
        fs.rmSync(tmpRoot, { recursive: true, force: true });
      }
    });
  });
});
