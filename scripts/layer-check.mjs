#!/usr/bin/env node
/**
 * Architectural Layering Guardrail
 *
 * Enforces unidirectional dependencies across src/:
 *   core       -> core, config, types
 *   utils      -> core, utils, config, types
 *   lib        -> lib, config, types
 *   services   -> core, utils, lib, services, config, types
 *   store      -> core, utils, lib, services, store, config, types
 *   components -> core, utils, lib, services, store, components, config, types (never features)
 *   features   -> any lower layer (no cross-feature deep imports disallowed yet)
 */

import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = path.resolve(process.cwd(), 'src');

const ALLOWED_LAYERS = {
  core: new Set(['core', 'config', 'types']),
  utils: new Set(['core', 'utils', 'config', 'types']),
  lib: new Set(['lib', 'config', 'types']),
  services: new Set(['core', 'utils', 'lib', 'services', 'config', 'types']),
  store: new Set(['core', 'utils', 'lib', 'services', 'store', 'config', 'types']),
  components: new Set([
    'core',
    'utils',
    'lib',
    'services',
    'store',
    'components',
    'config',
    'types',
  ]),
};

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '__tests__') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.(test|spec)\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const files = walk(SRC_DIR);
const fileSet = new Set(files);

function resolveImport(fromFile, spec) {
  if (!spec.startsWith('.')) return null;
  const base = path.resolve(path.dirname(fromFile), spec);
  for (const candidate of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, 'index.ts'),
    path.join(base, 'index.tsx'),
  ]) {
    if (fileSet.has(candidate)) return candidate;
  }
  return null;
}

function getLayer(absPath) {
  const rel = path.relative(SRC_DIR, absPath);
  const firstSegment = rel.split(path.sep)[0];
  return firstSegment;
}

const IMPORT_RE = /^import\s+(?!type\s)[\s\S]*?\s+from\s+['"]([^'"]+)['"];?/gm;
const violations = [];

for (const file of files) {
  const fromLayer = getLayer(file);
  const allowed = ALLOWED_LAYERS[fromLayer];
  if (!allowed) continue;

  const content = fs.readFileSync(file, 'utf8');
  for (const match of content.matchAll(IMPORT_RE)) {
    const resolved = resolveImport(file, match[1]);
    if (!resolved) continue;
    const toLayer = getLayer(resolved);
    if (!allowed.has(toLayer)) {
      violations.push({
        from: path.relative(process.cwd(), file),
        to: path.relative(process.cwd(), resolved),
        fromLayer,
        toLayer,
      });
    }
  }
}

if (violations.length > 0) {
  console.error(`\n[layer-check] Found ${violations.length} architectural layering violation(s):\n`);
  for (const v of violations) {
    console.error(`  - ${v.from} (${v.fromLayer}) -> ${v.to} (${v.toLayer})`);
  }
  console.error('');
  process.exit(1);
}

console.log(`[layer-check] OK — ${files.length} source files checked, 0 layering violations.`);
