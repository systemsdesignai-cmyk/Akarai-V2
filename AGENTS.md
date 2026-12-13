# AKARAI Engineering & Permanent Deployment Reliability Protocol

This document defines mandatory engineering, verification, deployment, incident-response, and rollback rules for the **AKARAI** (`systemsdesignai-cmyk/Akarai-V2`) codebase. All contributors and automated agents MUST follow these rules without exception.

---

## 1. Mandatory Preservation Guarantees

Every change to AKARAI MUST preserve all existing:
- Core workflows and business logic (properties, units, tenants, tenancies, ZAR rent ledger, payments, reversals, adjustments, deposits, receipts, maintenance, communications, documents, backup/restore, tenant portal).
- Official AKARAI logo, icons, brand palette (`#0145F2`, `#EDF1F5`, `#000000`), light/dark modes, and typography.
- Local IndexedDB (`Dexie`) schema compatibility and user data preservation.
- Multilingual support (6 languages) and custom keyboard functionality.
- Responsive layouts across mobile (320px+), tablet (640px+), and desktop (1024px–1920px+).
- Zero paid dependencies or new third-party expenditure.

Do not redesign unrelated features or alter application logic when performing deployment or infrastructure maintenance.

---

## 2. Mandatory Pre-Deployment Verification Gate

Before pushing any production update to `main` or triggering a production deployment, run the full local pre-deployment verification pipeline:

```bash
npm run predeploy
```

This runs, in order:
1. `npm run lint` — TypeScript static type validation (`tsc --noEmit`).
2. `npm test` — Automated regression and data-safety verification suite (`tsx scripts/verify-prototype.ts`, 7/7 suites).
3. `npm run build` — Production Vite + PWA bundle build into `dist/` (emitting `dist/.nojekyll` and `dist/build-info.json`).
4. `npm run verify:deploy` — Production artifact & security hygiene validation (`tsx scripts/validate-dist.ts`), confirming:
   - Required production, SPA fallback, PWA, and metadata files exist (`index.html`, `404.html`, `manifest.webmanifest`, `sw.js`, `registerSW.js`, `.nojekyll`, `build-info.json`, official icons).
   - Zero symlinks in `dist/`.
   - Design-review uploads (`dist/assets/aistudio/`) are pruned and excluded from the production bundle.
   - Base path consistency (`/Akarai-V2/` or `VITE_BASE_PATH`) across `index.html`, `manifest.webmanifest`, and `sw.js` with zero legacy `/Akeray-LandLordOS/` references.
   - Zero duplicate precache URLs in `dist/sw.js`.
   - Total artifact size (`<= 50 MiB` operational budget) and file count (`<= 500` files) remain safely within GitHub Pages limits.
   - Static secret-leak scan detects zero credential patterns in generated outputs.

Never push a production change if any step fails. Never bypass checks, suppress errors, or disable security controls.

---

## 3. CI/CD Deployment Safeguards (`.github/workflows/deploy-pages.yml`)

The GitHub Pages workflow enforces:
- **Overlap Prevention**: Production runs (`push` to `main` and `workflow_dispatch`) share concurrency group `pages` with `cancel-in-progress: false` so an active GitHub Pages sync is never interrupted or overlapped. Pull requests run verification in isolated `pr-verify-*` groups without deploying.
- **Pre-Deploy Gate**: `build` runs `npm run lint`, `npm test`, `npm run build`, and `npm run verify:deploy` before calling `actions/upload-pages-artifact`.
- **Standard Safe Timeouts**: `actions/deploy-pages@v4` uses standard timeouts; never inflate timeouts merely to conceal a stalled deployment or infrastructure issue.
- **Failure Diagnostics**: On `deploy` failure, the workflow snapshots `https://www.githubstatus.com/api/v2/summary.json` to distinguish GitHub platform incidents from repository issues.
- **Post-Deploy Live Verification**: The `verify-live` job runs `scripts/verify-live-deploy.ts` against the live Pages URL and verifies HTTP 200 on `/`, `/404.html`, `/manifest.webmanifest`, `/sw.js`, primary JS/CSS bundles, official icons, and confirms live `/build-info.json` matches `${{ github.sha }}`.

---

## 4. Post-Push Monitoring & Live Verification Procedure

After every authorized push to `main`:
1. Monitor the GitHub Actions run (`Deploy Akarai to GitHub Pages`) until all jobs (`build`, `deploy`, `verify-live`) reach a terminal status.
2. Verify the live site directly (`https://systemsdesignai-cmyk.github.io/Akarai-V2/`):
   ```bash
   npm run verify:live -- --url https://systemsdesignai-cmyk.github.io/Akarai-V2/ --expected-sha <COMMIT_SHA>
   ```
3. Confirm in a real browser that:
   - The intended commit SHA is live in `/build-info.json`.
   - Responsive layouts (mobile, tablet, desktop), navigation, SPA refresh routes, official branding assets, and core property/tenant/payment flows work cleanly.

**Truthful Reporting Rule**: Never report a deployment as successful based solely on a local build, passing tests, or `git push`. If deployment execution or live verification is blocked by missing credentials, repository permissions, or external service outages, explicitly report the blocker and exact current live state.

---

## 5. Deployment Failure Diagnosis & Bounded Retry Protocol

When a GitHub Pages deployment fails (for example, stalling in `syncing_files` and timing out):
1. **Diagnose First — Do Not Blindly Edit Application Code**:
   - Inspect the failed GitHub Actions workflow run, job steps, and complete logs.
   - Check GitHub service health (`https://www.githubstatus.com/api/v2/summary.json`) for active or recently mitigated incidents affecting `Pages`, `Actions`, or `Webhooks`.
   - Check for overlapping or queued deployments in the `github-pages` environment.
   - Inspect the uploaded `github-pages` artifact size, file count, base paths, and local `npm run predeploy` output.
2. **Confirmed Repository Issue**:
   - Fix only the confirmed root cause, run `npm run predeploy`, push, and monitor to terminal status + live verification.
3. **Confirmed Transient Infrastructure Failure** (build & artifact valid, GitHub incident/degradation present):
   - Do **not** make unnecessary application code edits.
   - Wait until GitHub Status confirms recovery/mitigation, then perform a **bounded retry** (maximum **2** retries of the failed deploy job or `workflow_dispatch`).
   - If the deployment still fails after 2 bounded retries, stop retrying, preserve logs/diagnostics, and escalate with exact evidence.

---

## 6. Documented Rollback Procedure

If a newly deployed commit causes a live regression or broken production experience:

### Option A: Clean Forward Rollback (Recommended — Preserves Git History)
1. Identify the last verified good commit SHA on `main` (e.g., via GitHub Deployments history or `git log`).
2. Create a revert commit on `main`:
   ```bash
   git checkout main
   git pull origin main
   git revert --no-edit <BAD_COMMIT_SHA>
   npm run predeploy
   git push origin main
   ```
3. Monitor `Deploy Akarai to GitHub Pages` until `build`, `deploy`, and `verify-live` all succeed.
4. Confirm `/build-info.json` on `https://systemsdesignai-cmyk.github.io/Akarai-V2/` matches the revert commit SHA and verify the live app.

### Option B: Emergency Re-Deploy of a Prior Known-Good Run
- If a bad change is isolated to a single failed deployment and the previous deployment is still live (GitHub Pages retains the last successful deployment on failure), do **not** force-push; keep the live site stable while diagnosing and fixing forward.
- If a prior commit must be restored immediately without merging additional work, create a revert PR or revert commit targeting `main` and allow the `pages` concurrency queue to complete cleanly. Never bypass `npm run predeploy` or force-cancel an active Pages `syncing_files` job unless GitHub explicitly marks it stalled.
