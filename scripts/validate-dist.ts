/**
 * Pre-deployment validation gate for AKARAI production GitHub Pages artifacts.
 *
 * Verifies:
 * 1. Required build, SPA fallback, PWA, and deployment metadata files exist in dist/
 * 2. Zero symlinks and zero leftover design-review uploads (assets/aistudio/)
 * 3. Base path consistency across index.html, manifest.webmanifest, and sw.js
 * 4. No duplicate precache entries in Workbox service worker (dist/sw.js)
 * 5. Artifact size & file count within safe GitHub Pages operational budgets
 * 6. Basic static secret-leak scan across generated HTML/JS/JSON files
 */

import fs from 'fs';
import path from 'path';

const DIST_DIR = path.resolve(import.meta.dirname, '..', 'dist');
const EXPECTED_BASE = process.env.VITE_BASE_PATH ?? '/Akarai-V2/';
const MAX_DIST_BYTES = 50 * 1024 * 1024; // 50 MiB operational budget (Pages hard limit is 1 GiB)
const MAX_DIST_FILES = 500;

interface ValidationResult {
  name: string;
  passed: boolean;
  detail: string;
}

const results: ValidationResult[] = [];

function check(name: string, passed: boolean, detail: string): void {
  results.push({ name, passed, detail });
}

function walkFiles(dir: string): { files: string[]; symlinks: string[] } {
  const files: string[] = [];
  const symlinks: string[] = [];

  function visit(current: string): void {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isSymbolicLink()) {
        symlinks.push(path.relative(DIST_DIR, full));
      } else if (entry.isDirectory()) {
        visit(full);
      } else if (entry.isFile()) {
        files.push(full);
      }
    }
  }

  visit(dir);
  return { files, symlinks };
}

function main(): void {
  if (!fs.existsSync(DIST_DIR)) {
    console.error(`[FAIL] dist/ directory does not exist at ${DIST_DIR}. Run "npm run build" first.`);
    process.exit(1);
  }

  // 1. Required files
  const requiredFiles = [
    'index.html',
    '404.html',
    'manifest.webmanifest',
    'sw.js',
    'registerSW.js',
    '.nojekyll',
    'build-info.json',
    'akarai-icon-192.png',
    'akarai-icon-512.png',
    'akarai-symbol.png',
  ];
  const missing = requiredFiles.filter((rel) => !fs.existsSync(path.join(DIST_DIR, rel)));
  check(
    'Required production & PWA files',
    missing.length === 0,
    missing.length === 0 ? `${requiredFiles.length}/${requiredFiles.length} present` : `Missing: ${missing.join(', ')}`
  );

  // 2. Walk dist/ for symlinks, size, file count, and pruned reference uploads
  const { files, symlinks } = walkFiles(DIST_DIR);
  const totalBytes = files.reduce((sum, f) => sum + fs.statSync(f).size, 0);
  const totalMb = (totalBytes / (1024 * 1024)).toFixed(2);

  check(
    'Zero symlinks in dist/',
    symlinks.length === 0,
    symlinks.length === 0 ? '0 symlinks found' : `Unexpected symlinks: ${symlinks.join(', ')}`
  );

  const hasAistudioLeak = fs.existsSync(path.join(DIST_DIR, 'assets', 'aistudio'));
  check(
    'Reference uploads pruned (assets/aistudio)',
    !hasAistudioLeak,
    hasAistudioLeak ? 'dist/assets/aistudio still exists' : 'Pruned cleanly'
  );

  check(
    'Artifact size & file count budget',
    totalBytes <= MAX_DIST_BYTES && files.length <= MAX_DIST_FILES,
    `${totalMb} MiB across ${files.length} files (budget: <=50 MiB, <=${MAX_DIST_FILES} files)`
  );

  // 3. Base path verification
  const indexHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
  const manifestRaw = fs.readFileSync(path.join(DIST_DIR, 'manifest.webmanifest'), 'utf8');
  const swJs = fs.readFileSync(path.join(DIST_DIR, 'sw.js'), 'utf8');

  let manifest: Record<string, unknown> = {};
  let manifestValid = false;
  try {
    manifest = JSON.parse(manifestRaw) as Record<string, unknown>;
    manifestValid =
      manifest.start_url === EXPECTED_BASE &&
      manifest.scope === EXPECTED_BASE &&
      manifest.id === EXPECTED_BASE &&
      Array.isArray(manifest.icons) &&
      manifest.icons.length >= 4;
  } catch {
    manifestValid = false;
  }
  check(
    'PWA manifest base path & icons',
    manifestValid,
    manifestValid
      ? `start_url/scope/id = ${EXPECTED_BASE}, ${(manifest.icons as unknown[]).length} icons`
      : `Unexpected manifest config (expected base ${EXPECTED_BASE})`
  );

  const indexUsesBase =
    indexHtml.includes(`href="${EXPECTED_BASE}manifest.webmanifest"`) &&
    indexHtml.includes(`src="${EXPECTED_BASE}registerSW.js"`) &&
    indexHtml.includes(`src="${EXPECTED_BASE}assets/`);
  const legacyPathFound =
    indexHtml.includes('/Akeray-LandLordOS/') ||
    manifestRaw.includes('/Akeray-LandLordOS/') ||
    swJs.includes('/Akeray-LandLordOS/');

  check(
    'Base path consistency (no legacy path leak)',
    indexUsesBase && !legacyPathFound,
    indexUsesBase && !legacyPathFound
      ? `All entry references aligned to ${EXPECTED_BASE}`
      : `indexUsesBase=${indexUsesBase}, legacyPathFound=${legacyPathFound}`
  );

  // 4. Service worker precache uniqueness
  const precacheUrls = [...swJs.matchAll(/"url"\s*:\s*"([^"]+)"/g)].map((m) => m[1]);
  const counts = new Map<string, number>();
  for (const url of precacheUrls) {
    counts.set(url, (counts.get(url) ?? 0) + 1);
  }
  const duplicates = [...counts.entries()].filter(([, c]) => c > 1).map(([u]) => u);
  check(
    'Service worker precache integrity',
    precacheUrls.length > 0 && duplicates.length === 0,
    duplicates.length === 0
      ? `${precacheUrls.length} unique precache entries`
      : `Duplicate precache entries (${duplicates.length}): ${duplicates.slice(0, 5).join(', ')}`
  );

  // 5. Build metadata verification
  let buildInfoValid = false;
  let buildInfoDetail = 'Invalid build-info.json';
  try {
    const info = JSON.parse(fs.readFileSync(path.join(DIST_DIR, 'build-info.json'), 'utf8')) as {
      app?: string;
      commitSha?: string;
      basePath?: string;
      builtAt?: string;
    };
    buildInfoValid =
      info.app === 'Akarai' &&
      typeof info.commitSha === 'string' &&
      info.commitSha.length > 0 &&
      info.basePath === EXPECTED_BASE &&
      typeof info.builtAt === 'string';
    buildInfoDetail = `commitSha=${info.commitSha}, basePath=${info.basePath}`;
  } catch {
    buildInfoValid = false;
  }
  check('Build metadata stamp (build-info.json)', buildInfoValid, buildInfoDetail);

  // 6. Basic static secret-leak check on built text outputs
  const secretPatterns: { label: string; regex: RegExp }[] = [
    { label: 'GitHub PAT (ghp_)', regex: /\bghp_[A-Za-z0-9]{20,}\b/ },
    { label: 'GitHub Fine-Grained PAT', regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
    { label: 'Google API key (AIza)', regex: /\bAIza[0-9A-Za-z\-_]{35}\b/ },
    { label: 'Private Key PEM', regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  ];
  const secretHits: string[] = [];
  for (const filePath of files) {
    if (!/\.(html|js|css|json|webmanifest)$/.test(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    for (const pat of secretPatterns) {
      if (pat.regex.test(content)) {
        secretHits.push(`${pat.label} in ${path.relative(DIST_DIR, filePath)}`);
      }
    }
  }
  check(
    'Static secret-leak scan on dist/',
    secretHits.length === 0,
    secretHits.length === 0 ? 'No secret patterns detected' : `Found: ${secretHits.join('; ')}`
  );

  // Report summary
  let failed = 0;
  for (const r of results) {
    const tag = r.passed ? '[PASS]' : '[FAIL]';
    console.log(`${tag} ${r.name} — ${r.detail}`);
    if (!r.passed) failed += 1;
  }

  console.log(`\n=== AKARAI DIST VALIDATION SUMMARY ===\nPassed: ${results.length - failed}/${results.length}`);
  if (failed > 0) {
    process.exit(1);
  }
}

main();
