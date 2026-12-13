/**
 * Automated regression test suite for AKARAI deployment & PWA artifact validation.
 *
 * Prevents regressions such as failing to parse minified Workbox `sw.js` precache
 * arrays (`url:"..."`), missing core offline assets, duplicate precache entries,
 * base-path drift, or lockfile desynchronization.
 */

import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { extractPrecacheEntries, validateDist } from './validate-dist';

interface TestCase {
  id: string;
  name: string;
  run: () => void;
}

function makeTempDistFixture(swContent: string, overrides?: { basePath?: string; registerSw?: string }): string {
  const base = overrides?.basePath ?? '/Akarai-V2/';
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'akarai-dist-test-'));
  fs.mkdirSync(path.join(tmpDir, 'assets'), { recursive: true });

  fs.writeFileSync(
    path.join(tmpDir, 'index.html'),
    `<!doctype html><html><head><link rel="manifest" href="${base}manifest.webmanifest"><script src="${base}registerSW.js"></script><script type="module" src="${base}assets/index-abc.js"></script><link rel="stylesheet" href="${base}assets/index-abc.css"></head><body><div id="root"></div></body></html>`
  );
  fs.writeFileSync(path.join(tmpDir, '404.html'), '<!doctype html><html><body></body></html>');
  fs.writeFileSync(
    path.join(tmpDir, 'manifest.webmanifest'),
    JSON.stringify({
      name: 'Akarai',
      start_url: base,
      scope: base,
      id: base,
      icons: [
        { src: `${base}akarai-icon-192.png`, sizes: '192x192', type: 'image/png' },
        { src: `${base}akarai-icon-512.png`, sizes: '512x512', type: 'image/png' },
        { src: `${base}akarai-maskable-192.png`, sizes: '192x192', type: 'image/png' },
        { src: `${base}akarai-maskable-512.png`, sizes: '512x512', type: 'image/png' },
      ],
    })
  );
  fs.writeFileSync(
    path.join(tmpDir, 'registerSW.js'),
    overrides?.registerSw ??
      `if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('${base}sw.js',{scope:'${base}'})})}`
  );
  fs.writeFileSync(path.join(tmpDir, 'sw.js'), swContent);
  fs.writeFileSync(path.join(tmpDir, '.nojekyll'), '');
  fs.writeFileSync(
    path.join(tmpDir, 'build-info.json'),
    JSON.stringify({ app: 'Akarai', commitSha: 'testsha123', basePath: base, builtAt: new Date().toISOString() })
  );
  fs.writeFileSync(path.join(tmpDir, 'akarai-icon-192.png'), 'png');
  fs.writeFileSync(path.join(tmpDir, 'akarai-icon-512.png'), 'png');
  fs.writeFileSync(path.join(tmpDir, 'akarai-symbol.png'), 'png');
  fs.writeFileSync(path.join(tmpDir, 'assets', 'index-abc.js'), 'console.log("ok");');
  fs.writeFileSync(path.join(tmpDir, 'assets', 'index-abc.css'), 'body{}');

  return tmpDir;
}

const tests: TestCase[] = [
  {
    id: 'D01-MINIFIED-WORKBOX',
    name: 'Parses minified production Workbox precacheAndRoute (unquoted keys)',
    run: () => {
      const minifiedSw =
        'define(["./workbox-835c8c05"],function(e){"use strict";self.skipWaiting(),e.clientsClaim(),e.precacheAndRoute([{url:"index.html",revision:"abc123"},{url:"assets/index-CT8y06Gq.js",revision:null},{url:"manifest.webmanifest",revision:"def456"}],{}),e.cleanupOutdatedCaches()});';
      const parsed = extractPrecacheEntries(minifiedSw);
      assert.equal(parsed.foundCall, true);
      assert.equal(parsed.entries.length, 3);
      assert.deepEqual(parsed.entries[0], { url: 'index.html', revision: 'abc123' });
      assert.deepEqual(parsed.entries[1], { url: 'assets/index-CT8y06Gq.js', revision: null });
      assert.deepEqual(parsed.entries[2], { url: 'manifest.webmanifest', revision: 'def456' });
    },
  },
  {
    id: 'D02-UNMINIFIED-WORKBOX',
    name: 'Parses unminified development Workbox precacheAndRoute (quoted keys)',
    run: () => {
      const devSw = `
        workbox.precacheAndRoute([{
          "url": "index.html",
          "revision": "c0238c850de47b0b29383030bf8671cc"
        }, {
          "url": "assets/index-h7FX2lPh.css",
          "revision": null
        }], {});
      `;
      const parsed = extractPrecacheEntries(devSw);
      assert.equal(parsed.foundCall, true);
      assert.equal(parsed.entries.length, 2);
      assert.equal(parsed.entries[0].url, 'index.html');
      assert.equal(parsed.entries[1].url, 'assets/index-h7FX2lPh.css');
    },
  },
  {
    id: 'D03-SINGLE-QUOTES-AND-NOISE',
    name: 'Parses single-quoted entries and ignores unrelated url properties outside precacheAndRoute',
    run: () => {
      const sw = `
        const unrelated = { url: "https://example.com/not-precached" };
        a.precacheAndRoute([{url:'index.html',revision:'1'},{'url':'registerSW.js','revision':'2'}], {});
        const trailing = { "url": "ignored.js" };
      `;
      const parsed = extractPrecacheEntries(sw);
      assert.equal(parsed.foundCall, true);
      assert.deepEqual(
        parsed.entries.map((e) => e.url),
        ['index.html', 'registerSW.js']
      );
    },
  },
  {
    id: 'D04-EMPTY-OR-MISSING-PRECACHE',
    name: 'Fails validation when precacheAndRoute is empty or absent',
    run: () => {
      const emptyParsed = extractPrecacheEntries('e.precacheAndRoute([],{});');
      assert.equal(emptyParsed.foundCall, true);
      assert.equal(emptyParsed.entries.length, 0);

      const missingParsed = extractPrecacheEntries('self.skipWaiting();');
      assert.equal(missingParsed.foundCall, false);
      assert.equal(missingParsed.entries.length, 0);
    },
  },
  {
    id: 'D05-FIXTURE-PASS-MINIFIED',
    name: 'Full validateDist passes 9/9 on valid minified production fixture',
    run: () => {
      const validSw =
        'define(["./wb"],function(e){"use strict";self.skipWaiting(),e.clientsClaim(),e.precacheAndRoute([{url:"index.html",revision:"1"},{url:"manifest.webmanifest",revision:"2"},{url:"registerSW.js",revision:"3"},{url:"assets/index-abc.js",revision:null},{url:"assets/index-abc.css",revision:null}],{}),e.cleanupOutdatedCaches(),e.registerRoute(new e.NavigationRoute(e.createHandlerBoundToURL("/Akarai-V2/index.html"),{}))});';
      const dir = makeTempDistFixture(validSw);
      try {
        const res = validateDist({ distDir: dir, expectedBase: '/Akarai-V2/' });
        assert.equal(res.length, 9);
        const failed = res.filter((r) => !r.passed);
        assert.equal(failed.length, 0, `Expected 0 failures, got: ${JSON.stringify(failed)}`);
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    },
  },
  {
    id: 'D06-FIXTURE-FAIL-DUPLICATE-AND-MISSING-FILE',
    name: 'validateDist fails on duplicate precache URLs and non-existent precached files',
    run: () => {
      const brokenSw =
        'define(["./wb"],function(e){self.skipWaiting(),e.clientsClaim(),e.precacheAndRoute([{url:"index.html",revision:"1"},{url:"index.html",revision:"1"},{url:"assets/missing-file.js",revision:null},{url:"manifest.webmanifest",revision:"2"},{url:"registerSW.js",revision:"3"},{url:"assets/index-abc.css",revision:null}],{}),e.cleanupOutdatedCaches(),e.registerRoute(new e.NavigationRoute(e.createHandlerBoundToURL("/Akarai-V2/index.html"),{}))});';
      const dir = makeTempDistFixture(brokenSw);
      try {
        const res = validateDist({ distDir: dir, expectedBase: '/Akarai-V2/' });
        const swCheck = res.find((r) => r.name === 'Service worker precache integrity');
        assert.ok(swCheck, 'Expected SW check result');
        assert.equal(swCheck.passed, false);
        assert.match(swCheck.detail, /duplicates/);
        assert.match(swCheck.detail, /missing on disk/);
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    },
  },
  {
    id: 'D07-FIXTURE-FAIL-WRONG-BASE-PATH',
    name: 'validateDist rejects mismatched registerSW or NavigationRoute base path',
    run: () => {
      const wrongBaseSw =
        'define(["./wb"],function(e){self.skipWaiting(),e.clientsClaim(),e.precacheAndRoute([{url:"index.html",revision:"1"},{url:"manifest.webmanifest",revision:"2"},{url:"registerSW.js",revision:"3"},{url:"assets/index-abc.js",revision:null},{url:"assets/index-abc.css",revision:null}],{}),e.cleanupOutdatedCaches(),e.registerRoute(new e.NavigationRoute(e.createHandlerBoundToURL("/wrong/index.html"),{}))});';
      const dir = makeTempDistFixture(wrongBaseSw);
      try {
        const res = validateDist({ distDir: dir, expectedBase: '/Akarai-V2/' });
        const baseCheck = res.find((r) => r.name === 'Base path consistency (no legacy path leak)');
        assert.ok(baseCheck);
        assert.equal(baseCheck.passed, false);
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    },
  },
  {
    id: 'D08-LOCKFILE-CONSISTENCY',
    name: 'Repository package.json dependencies are consistently recorded in bun.lock',
    run: () => {
      const rootDir = path.resolve(import.meta.dirname, '..');
      const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8')) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
      };
      const lockPath = path.join(rootDir, 'bun.lock');
      assert.equal(fs.existsSync(lockPath), true, 'bun.lock must exist');
      const lockContent = fs.readFileSync(lockPath, 'utf8');
      const declared = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
      const missing = Object.keys(declared).filter((dep) => !lockContent.includes(`"${dep}"`));
      assert.deepEqual(missing, [], `Dependencies missing from bun.lock: ${missing.join(', ')}`);
    },
  },
];

let passed = 0;
for (const tc of tests) {
  try {
    tc.run();
    passed += 1;
    console.log(`[PASS] ${tc.id}: ${tc.name}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[FAIL] ${tc.id}: ${tc.name} — ${msg}`);
    process.exitCode = 1;
  }
}

console.log(`\n=== AKARAI DEPLOY VALIDATION REGRESSION SUMMARY ===\nPassed: ${passed}/${tests.length}`);
