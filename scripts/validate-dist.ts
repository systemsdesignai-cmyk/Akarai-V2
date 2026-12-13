/**
 * Pre-deployment validation gate for AKARAI production GitHub Pages artifacts.
 *
 * Verifies all 9 production artifact checks:
 * 1. Required production, SPA fallback, PWA, and deployment metadata files exist in dist/
 * 2. Zero symlinks in dist/
 * 3. Unused design-review reference uploads (assets/aistudio/) are pruned
 * 4. Artifact size & file count within safe GitHub Pages operational budgets
 * 5. PWA manifest base path & icons alignment
 * 6. Base path consistency across index.html, manifest.webmanifest, registerSW.js, and sw.js
 * 7. Service worker precache integrity (supports minified & unminified Workbox formats, verifies
 *    unique entries, core offline assets, on-disk existence, and update/navigation hooks)
 * 8. Build metadata stamp (build-info.json)
 * 9. Static secret-leak scan across generated HTML/JS/CSS/JSON/manifest outputs
 */

import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const DEFAULT_DIST_DIR = path.resolve(import.meta.dirname, '..', 'dist');
const DEFAULT_EXPECTED_BASE = process.env.VITE_BASE_PATH ?? '/Akarai-V2/';
const MAX_DIST_BYTES = 50 * 1024 * 1024; // 50 MiB operational budget (Pages hard limit is 1 GiB)
const MAX_DIST_FILES = 500;

export interface ValidationResult {
  name: string;
  passed: boolean;
  detail: string;
}

export interface PrecacheEntry {
  url: string;
  revision: string | null;
}

export interface PrecacheExtractionResult {
  foundCall: boolean;
  entries: PrecacheEntry[];
}

/**
 * Extracts the array argument passed to `precacheAndRoute([...])` in a Workbox
 * service worker, handling both minified production output (`url:"..."`) and
 * unminified development output (`"url": "..."`) as well as single or double quotes.
 */
export function extractPrecacheEntries(swSource: string): PrecacheExtractionResult {
  const callMatch = /\bprecacheAndRoute\s*\(\s*\[/.exec(swSource);
  if (!callMatch) {
    return { foundCall: false, entries: [] };
  }

  // Locate the matching closing bracket of the precache array while respecting JS strings
  const arrayStart = callMatch.index + callMatch[0].length - 1;
  let depth = 0;
  let inQuote: '"' | "'" | '`' | null = null;
  let escaped = false;
  let arrayEnd = -1;

  for (let i = arrayStart; i < swSource.length; i += 1) {
    const ch = swSource[i];
    if (inQuote) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }

    if (ch === '"' || ch === "'" || ch === '`') {
      inQuote = ch;
    } else if (ch === '[') {
      depth += 1;
    } else if (ch === ']') {
      depth -= 1;
      if (depth === 0) {
        arrayEnd = i;
        break;
      }
    }
  }

  if (arrayEnd === -1) {
    return { foundCall: true, entries: [] };
  }

  const arrayBody = swSource.slice(arrayStart + 1, arrayEnd);
  const entries: PrecacheEntry[] = [];

  // Match each object literal inside precacheAndRoute([...])
  const objRegex = /\{([^{}]*)\}/g;
  let objMatch: RegExpExecArray | null;
  while ((objMatch = objRegex.exec(arrayBody)) !== null) {
    const fields = objMatch[1];
    // Supports unquoted, double-quoted, or single-quoted `url` key and single/double-quoted string value
    const urlMatch = /(?:["']url["']|\burl)\s*:\s*(["'])([^"']+)\1/.exec(fields);
    if (!urlMatch) continue;

    const revMatch = /(?:["']revision["']|\brevision)\s*:\s*(?:(["'])([^"']*)\1|(null))/.exec(fields);
    const revision = revMatch && revMatch[2] !== undefined ? revMatch[2] : null;
    entries.push({ url: urlMatch[2], revision });
  }

  // Also support bare string entries if Workbox ever emits plain URL strings in the array
  if (entries.length === 0) {
    const bareStrRegex = /(["'])([^"']+)\1/g;
    let strMatch: RegExpExecArray | null;
    while ((strMatch = bareStrRegex.exec(arrayBody)) !== null) {
      entries.push({ url: strMatch[2], revision: null });
    }
  }

  return { foundCall: true, entries };
}

function walkFiles(distDir: string): { files: string[]; symlinks: string[] } {
  const files: string[] = [];
  const symlinks: string[] = [];

  function visit(current: string): void {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isSymbolicLink()) {
        symlinks.push(path.relative(distDir, full));
      } else if (entry.isDirectory()) {
        visit(full);
      } else if (entry.isFile()) {
        files.push(full);
      }
    }
  }

  visit(distDir);
  return { files, symlinks };
}

export interface ValidateDistOptions {
  distDir?: string;
  expectedBase?: string;
}

export function validateDist(options: ValidateDistOptions = {}): ValidationResult[] {
  const distDir = options.distDir ?? DEFAULT_DIST_DIR;
  const expectedBase = options.expectedBase ?? DEFAULT_EXPECTED_BASE;
  const results: ValidationResult[] = [];

  const check = (name: string, passed: boolean, detail: string): void => {
    results.push({ name, passed, detail });
  };

  if (!fs.existsSync(distDir)) {
    check('Required production & PWA files', false, `dist/ directory does not exist at ${distDir}`);
    return results;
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
  const missing = requiredFiles.filter((rel) => !fs.existsSync(path.join(distDir, rel)));
  check(
    'Required production & PWA files',
    missing.length === 0,
    missing.length === 0 ? `${requiredFiles.length}/${requiredFiles.length} present` : `Missing: ${missing.join(', ')}`
  );

  // 2. Walk dist/ for symlinks, size, file count, and pruned reference uploads
  const { files, symlinks } = walkFiles(distDir);
  const totalBytes = files.reduce((sum, f) => sum + fs.statSync(f).size, 0);
  const totalMb = (totalBytes / (1024 * 1024)).toFixed(2);

  check(
    'Zero symlinks in dist/',
    symlinks.length === 0,
    symlinks.length === 0 ? '0 symlinks found' : `Unexpected symlinks: ${symlinks.join(', ')}`
  );

  const hasAistudioLeak = fs.existsSync(path.join(distDir, 'assets', 'aistudio'));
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

  // 3. Base path & PWA manifest verification
  const safeRead = (rel: string): string => {
    const target = path.join(distDir, rel);
    return fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  };

  const indexHtml = safeRead('index.html');
  const manifestRaw = safeRead('manifest.webmanifest');
  const swJs = safeRead('sw.js');
  const registerSwJs = safeRead('registerSW.js');

  let manifest: Record<string, unknown> = {};
  let manifestValid = false;
  try {
    manifest = JSON.parse(manifestRaw) as Record<string, unknown>;
    const icons = Array.isArray(manifest.icons) ? (manifest.icons as { src?: string }[]) : [];
    const allIconsUseBase =
      icons.length >= 4 &&
      icons.every((ic) => typeof ic.src === 'string' && ic.src.startsWith(expectedBase));
    manifestValid =
      manifest.start_url === expectedBase &&
      manifest.scope === expectedBase &&
      manifest.id === expectedBase &&
      allIconsUseBase;
  } catch {
    manifestValid = false;
  }
  check(
    'PWA manifest base path & icons',
    manifestValid,
    manifestValid
      ? `start_url/scope/id = ${expectedBase}, ${(manifest.icons as unknown[]).length} icons`
      : `Unexpected manifest config (expected base ${expectedBase})`
  );

  const indexUsesBase =
    indexHtml.includes(`href="${expectedBase}manifest.webmanifest"`) &&
    indexHtml.includes(`src="${expectedBase}registerSW.js"`) &&
    indexHtml.includes(`src="${expectedBase}assets/`);
  const registerSwUsesBase =
    registerSwJs.includes(`${expectedBase}sw.js`) &&
    registerSwJs.includes(expectedBase);
  const swNavUsesBase =
    swJs.includes(`createHandlerBoundToURL("${expectedBase}index.html")`) ||
    swJs.includes(`createHandlerBoundToURL('${expectedBase}index.html')`);
  const legacyPathFound =
    indexHtml.includes('/Akeray-LandLordOS/') ||
    manifestRaw.includes('/Akeray-LandLordOS/') ||
    swJs.includes('/Akeray-LandLordOS/') ||
    registerSwJs.includes('/Akeray-LandLordOS/');

  check(
    'Base path consistency (no legacy path leak)',
    indexUsesBase && registerSwUsesBase && swNavUsesBase && !legacyPathFound,
    indexUsesBase && registerSwUsesBase && swNavUsesBase && !legacyPathFound
      ? `All entry, SW registration, and navigation fallback references aligned to ${expectedBase}`
      : `indexUsesBase=${indexUsesBase}, registerSwUsesBase=${registerSwUsesBase}, swNavUsesBase=${swNavUsesBase}, legacyPathFound=${legacyPathFound}`
  );

  // 4. Service worker precache integrity (minified & unminified compatible)
  const { foundCall, entries } = extractPrecacheEntries(swJs);
  const counts = new Map<string, number>();
  for (const entry of entries) {
    counts.set(entry.url, (counts.get(entry.url) ?? 0) + 1);
  }
  const duplicates = [...counts.entries()].filter(([, c]) => c > 1).map(([u]) => u);

  // Verify every precached URL resolves to a real file in dist/
  const missingPrecachedFiles = [...counts.keys()].filter((relUrl) => {
    const normalized = relUrl.startsWith(expectedBase)
      ? relUrl.slice(expectedBase.length)
      : relUrl.replace(/^\/+/, '');
    return !fs.existsSync(path.join(distDir, normalized));
  });

  // Verify essential offline shell assets & automatic update hooks exist
  const hasCoreEntries =
    counts.has('index.html') &&
    counts.has('manifest.webmanifest') &&
    counts.has('registerSW.js') &&
    [...counts.keys()].some((u) => /^assets\/.+\.js$/.test(u)) &&
    [...counts.keys()].some((u) => /^assets\/.+\.css$/.test(u));
  const hasUpdateHooks =
    swJs.includes('skipWaiting()') &&
    swJs.includes('clientsClaim()') &&
    swJs.includes('cleanupOutdatedCaches()');

  const swValid =
    foundCall &&
    entries.length > 0 &&
    duplicates.length === 0 &&
    missingPrecachedFiles.length === 0 &&
    hasCoreEntries &&
    hasUpdateHooks;

  const swIssues: string[] = [];
  if (!foundCall) swIssues.push('precacheAndRoute() call not found');
  if (foundCall && entries.length === 0) swIssues.push('0 precache entries');
  if (duplicates.length > 0) swIssues.push(`duplicates(${duplicates.length}): ${duplicates.slice(0, 5).join(', ')}`);
  if (missingPrecachedFiles.length > 0) {
    swIssues.push(`missing on disk(${missingPrecachedFiles.length}): ${missingPrecachedFiles.slice(0, 5).join(', ')}`);
  }
  if (entries.length > 0 && !hasCoreEntries) swIssues.push('missing core app-shell entries (index.html/manifest/js/css)');
  if (!hasUpdateHooks) swIssues.push('missing skipWaiting/clientsClaim/cleanupOutdatedCaches');

  check(
    'Service worker precache integrity',
    swValid,
    swValid
      ? `${entries.length} unique precache entries verified on disk (auto-update & cache cleanup active)`
      : swIssues.join('; ')
  );

  // 5. Build metadata verification
  let buildInfoValid = false;
  let buildInfoDetail = 'Invalid build-info.json';
  try {
    const info = JSON.parse(safeRead('build-info.json')) as {
      app?: string;
      commitSha?: string;
      basePath?: string;
      builtAt?: string;
    };
    buildInfoValid =
      info.app === 'Akarai' &&
      typeof info.commitSha === 'string' &&
      info.commitSha.length > 0 &&
      info.basePath === expectedBase &&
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
        secretHits.push(`${pat.label} in ${path.relative(distDir, filePath)}`);
      }
    }
  }
  check(
    'Static secret-leak scan on dist/',
    secretHits.length === 0,
    secretHits.length === 0 ? 'No secret patterns detected' : `Found: ${secretHits.join('; ')}`
  );

  return results;
}

function runCli(): void {
  const results = validateDist();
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

const isEntrypoint =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  runCli();
}
