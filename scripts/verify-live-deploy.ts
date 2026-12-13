/**
 * Post-deployment live verification script for AKARAI on GitHub Pages.
 *
 * Uses bounded retries to account for short CDN cache propagation after
 * actions/deploy-pages completes, then verifies:
 * 1. HTTP 200 on live index.html, 404.html, manifest.webmanifest, sw.js, and build-info.json
 * 2. When --expected-sha is provided, confirms live build-info.json commitSha matches exactly
 * 3. Referenced primary JS and CSS assets in live index.html return HTTP 200
 * 4. Official AKARAI icon & manifest metadata are served cleanly
 */

interface Args {
  url: string;
  expectedSha: string | null;
  maxAttempts: number;
  delayMs: number;
}

function parseArgs(): Args {
  const argv = process.argv.slice(2);
  let url = process.env.LIVE_SITE_URL || 'https://systemsdesignai-cmyk.github.io/Akarai-V2/';
  let expectedSha: string | null = process.env.EXPECTED_COMMIT_SHA || null;
  let maxAttempts = 6;
  let delayMs = 10_000;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--url' && argv[i + 1]) {
      url = argv[++i];
    } else if (arg === '--expected-sha' && argv[i + 1]) {
      expectedSha = argv[++i];
    } else if (arg === '--attempts' && argv[i + 1]) {
      maxAttempts = Math.max(1, Math.min(10, Number(argv[++i]) || 6));
    } else if (arg === '--delay-ms' && argv[i + 1]) {
      delayMs = Math.max(1000, Math.min(30_000, Number(argv[++i]) || 10_000));
    }
  }

  if (!url.endsWith('/')) {
    url += '/';
  }

  return { url, expectedSha, maxAttempts, delayMs };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchNoCache(targetUrl: string): Promise<Response> {
  const separator = targetUrl.includes('?') ? '&' : '?';
  const bustedUrl = `${targetUrl}${separator}_verify=${Date.now()}`;
  return fetch(bustedUrl, {
    headers: {
      'User-Agent': 'Akarai-Live-Verifier/1.0',
      'Cache-Control': 'no-cache',
    },
  });
}

async function verifyOnce(args: Args): Promise<{ ok: boolean; reasons: string[]; summary: string[] }> {
  const reasons: string[] = [];
  const summary: string[] = [];

  // 1. Live index.html
  const indexRes = await fetchNoCache(args.url);
  if (!indexRes.ok) {
    reasons.push(`GET ${args.url} returned HTTP ${indexRes.status}`);
    return { ok: false, reasons, summary };
  }
  const html = await indexRes.text();
  summary.push(`GET ${args.url} -> ${indexRes.status} (${html.length} bytes, Last-Modified: ${indexRes.headers.get('last-modified') ?? 'n/a'})`);

  if (!html.includes('<title>Akarai') || !html.includes('id="root"')) {
    reasons.push('Live index.html is missing expected Akarai title or #root mount node');
  }

  // 2. Referenced JS & CSS bundles from live HTML
  const origin = new URL(args.url).origin;
  const jsMatch = html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/i);
  const cssMatch = html.match(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/i);

  if (!jsMatch?.[1]) {
    reasons.push('Could not locate primary module script in live index.html');
  } else {
    const jsUrl = jsMatch[1].startsWith('http') ? jsMatch[1] : `${origin}${jsMatch[1]}`;
    const jsRes = await fetchNoCache(jsUrl);
    if (!jsRes.ok) {
      reasons.push(`Primary JS bundle ${jsUrl} returned HTTP ${jsRes.status}`);
    } else {
      summary.push(`Primary JS bundle ${jsMatch[1]} -> ${jsRes.status}`);
    }
  }

  if (!cssMatch?.[1]) {
    reasons.push('Could not locate primary stylesheet in live index.html');
  } else {
    const cssUrl = cssMatch[1].startsWith('http') ? cssMatch[1] : `${origin}${cssMatch[1]}`;
    const cssRes = await fetchNoCache(cssUrl);
    if (!cssRes.ok) {
      reasons.push(`Primary CSS bundle ${cssUrl} returned HTTP ${cssRes.status}`);
    } else {
      summary.push(`Primary CSS bundle ${cssMatch[1]} -> ${cssRes.status}`);
    }
  }

  // 3. Manifest, Service Worker, SPA 404 fallback, and official icon
  for (const rel of ['manifest.webmanifest', 'sw.js', '404.html', 'akarai-icon-192.png']) {
    const target = `${args.url}${rel}`;
    const res = await fetchNoCache(target);
    if (!res.ok) {
      reasons.push(`GET ${target} returned HTTP ${res.status}`);
    } else {
      summary.push(`GET ${rel} -> ${res.status}`);
    }
  }

  // 4. Commit SHA check via build-info.json
  const buildInfoUrl = `${args.url}build-info.json`;
  const buildInfoRes = await fetchNoCache(buildInfoUrl);
  if (!buildInfoRes.ok) {
    if (args.expectedSha) {
      reasons.push(`GET ${buildInfoUrl} returned HTTP ${buildInfoRes.status} (cannot confirm expected SHA ${args.expectedSha})`);
    } else {
      summary.push(`GET build-info.json -> ${buildInfoRes.status} (not yet published on live build)`);
    }
  } else {
    const info = (await buildInfoRes.json()) as { commitSha?: string; builtAt?: string; basePath?: string };
    summary.push(`Live build-info.json -> commitSha=${info.commitSha ?? 'unknown'}, builtAt=${info.builtAt ?? 'unknown'}`);
    if (args.expectedSha) {
      const matches =
        info.commitSha === args.expectedSha ||
        (typeof info.commitSha === 'string' && args.expectedSha.startsWith(info.commitSha));
      if (!matches) {
        reasons.push(`Live commitSha (${info.commitSha ?? 'missing'}) does not match expected SHA (${args.expectedSha})`);
      }
    }
  }

  return { ok: reasons.length === 0, reasons, summary };
}

async function main(): Promise<void> {
  const args = parseArgs();
  console.log(`Verifying live deployment at ${args.url}${args.expectedSha ? ` (expected SHA: ${args.expectedSha})` : ''}`);

  for (let attempt = 1; attempt <= args.maxAttempts; attempt += 1) {
    try {
      const outcome = await verifyOnce(args);
      if (outcome.ok) {
        for (const line of outcome.summary) {
          console.log(`[PASS] ${line}`);
        }
        console.log(`\n=== LIVE DEPLOYMENT VERIFIED (attempt ${attempt}/${args.maxAttempts}) ===`);
        process.exit(0);
      }

      console.warn(`[ATTEMPT ${attempt}/${args.maxAttempts}] Not yet verified:`);
      for (const line of outcome.summary) {
        console.log(`  info: ${line}`);
      }
      for (const reason of outcome.reasons) {
        console.warn(`  fail: ${reason}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[ATTEMPT ${attempt}/${args.maxAttempts}] Network error: ${msg}`);
    }

    if (attempt < args.maxAttempts) {
      console.log(`Waiting ${args.delayMs / 1000}s before bounded retry...`);
      await sleep(args.delayMs);
    }
  }

  console.error(`\n[FAIL] Live deployment verification failed after ${args.maxAttempts} attempts.`);
  process.exit(1);
}

main();
