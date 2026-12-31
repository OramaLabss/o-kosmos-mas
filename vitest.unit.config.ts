import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { configDefaults, defineConfig } from 'vitest/config';

interface CodeRules {
  maxLines: number;
  maxUnitMocks: number;
  excluded3dGlobs: string[];
  excludedStaticDataGlobs: string[];
}

const codeRules = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'scripts/code-rules.json'), 'utf8'),
) as CodeRules;

const isAuditOnly = process.env.COVERAGE_AUDIT_ONLY === '1';

export default defineConfig({
  plugins: [react()],
  test: {
    include: [
      'src/**/*.unit.test.{ts,tsx}',
      'worker/**/*.unit.test.{ts,tsx}',
      'functions/**/*.unit.test.{ts,tsx}',
    ],
    exclude: [...configDefaults.exclude, 'e2e/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'lcov'],
      include: ['src/**/*.{ts,tsx}', 'worker/**/*.ts', 'functions/**/*.ts'],
      exclude: [
        ...codeRules.excluded3dGlobs,
        ...codeRules.excludedStaticDataGlobs,
        '**/*.test.*',
        '**/__tests__/**',
        '**/*.d.ts',
      ],
      ...(isAuditOnly
        ? {}
        : {
            thresholds: {
              lines: 90,
              statements: 90,
              functions: 90,
              branches: 90,
            },
          }),
    },
  },
});
