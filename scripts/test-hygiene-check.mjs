#!/usr/bin/env node
/**
 * Test Pyramid Hygiene & Code Rules Guardrail
 *
 * Enforces:
 * 1. Every *.test.ts(x) under src/, worker/, functions/ is strictly classified as
 *    *.unit.test.ts(x) or *.component.test.ts(x) (no unclassified *.test.ts(x)).
 * 2. Every *.unit.test.ts(x) has <= maxUnitMocks `vi.mock(` calls (from scripts/code-rules.json).
 * 3. .oxlintrc.json's 3D override `files` list matches scripts/code-rules.json `excluded3dGlobs` identically.
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const CODE_RULES_PATH = path.resolve(ROOT_DIR, 'scripts/code-rules.json');
const OXLINTRC_PATH = path.resolve(ROOT_DIR, '.oxlintrc.json');
const TEST_ROOT_DIRS = ['src', 'worker', 'functions'];

const codeRules = JSON.parse(fs.readFileSync(CODE_RULES_PATH, 'utf8'));
const oxlintConfig = JSON.parse(fs.readFileSync(OXLINTRC_PATH, 'utf8'));

const maxUnitMocks = codeRules.maxUnitMocks;
const excluded3dGlobs = codeRules.excluded3dGlobs;

const violations = [];

if (typeof maxUnitMocks !== 'number' || maxUnitMocks < 1) {
  violations.push(
    `[config] scripts/code-rules.json must define a positive numeric "maxUnitMocks" (got ${JSON.stringify(maxUnitMocks)}).`,
  );
}

if (!Array.isArray(excluded3dGlobs) || excluded3dGlobs.length === 0) {
  violations.push(
    `[config] scripts/code-rules.json must define a non-empty "excluded3dGlobs" array.`,
  );
}

function arraysEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return a.every((val, idx) => val === b[idx]);
}

// Verify .oxlintrc.json 3D override matches scripts/code-rules.json excluded3dGlobs identically
const overrides = Array.isArray(oxlintConfig.overrides) ? oxlintConfig.overrides : [];
const srcMaxLinesOffOverrides = overrides.filter(
  (ov) =>
    ov?.rules?.['eslint/max-lines'] === 'off' &&
    Array.isArray(ov.files) &&
    ov.files.some((pattern) => String(pattern).startsWith('src/')),
);

if (srcMaxLinesOffOverrides.length !== 1) {
  violations.push(
    `[oxlint-sync] Expected exactly 1 src/ override disabling "eslint/max-lines" in .oxlintrc.json, found ${srcMaxLinesOffOverrides.length}.`,
  );
} else if (!arraysEqual(srcMaxLinesOffOverrides[0].files, excluded3dGlobs)) {
  violations.push(
    `[oxlint-sync] .oxlintrc.json 3D override files ${JSON.stringify(srcMaxLinesOffOverrides[0].files)} does not identically match scripts/code-rules.json excluded3dGlobs ${JSON.stringify(excluded3dGlobs)}.`,
  );
}

function walkTestFiles(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkTestFiles(full, out);
    } else if (/\.test\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
}

function countViMocks(source) {
  const cleaned = stripComments(source);
  const matches = cleaned.match(/\bvi\.mock\s*\(/g);
  return matches ? matches.length : 0;
}

const allTestFiles = [];
for (const relDir of TEST_ROOT_DIRS) {
  walkTestFiles(path.resolve(ROOT_DIR, relDir), allTestFiles);
}
allTestFiles.sort();

let unitFileCount = 0;
let componentFileCount = 0;
let highestUnitMocks = 0;

for (const absFile of allTestFiles) {
  const relFile = path.relative(ROOT_DIR, absFile);
  const baseName = path.basename(absFile);

  const isUnit = /\.unit\.test\.(ts|tsx)$/.test(baseName);
  const isComponent = /\.component\.test\.(ts|tsx)$/.test(baseName);

  if (!isUnit && !isComponent) {
    violations.push(
      `[classification] Unclassified test file "${relFile}" — must end with *.unit.test.ts(x) or *.component.test.ts(x).`,
    );
    continue;
  }

  if (isComponent) {
    componentFileCount += 1;
    continue;
  }

  unitFileCount += 1;
  const content = fs.readFileSync(absFile, 'utf8');
  const mockCount = countViMocks(content);
  if (mockCount > highestUnitMocks) {
    highestUnitMocks = mockCount;
  }
  if (mockCount > maxUnitMocks) {
    violations.push(
      `[mock-budget] "${relFile}" has ${mockCount} vi.mock() calls (exceeds maxUnitMocks=${maxUnitMocks}). Refactor dependencies or move multi-module flow to *.component.test.ts(x).`,
    );
  }
}

if (violations.length > 0) {
  console.error(`\n[test-hygiene] Found ${violations.length} violation(s):\n`);
  for (const v of violations) {
    console.error(`  - ${v}`);
  }
  console.error('');
  process.exit(1);
}

console.log(
  `[test-hygiene] OK — ${unitFileCount} unit tests (peak vi.mock: ${highestUnitMocks}/${maxUnitMocks}), ${componentFileCount} component tests, 0 unclassified tests, oxlint 3D globs synced.`,
);
