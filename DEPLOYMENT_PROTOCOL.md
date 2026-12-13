# AKARAI Permanent Deployment Reliability Protocol

This document is the binding engineering and release-reliability standard for **AKARAI** (`systemsdesignai-cmyk/Akarai-V2`). It applies to every future change — including every update generated through Google AI Studio — and works alongside `AGENTS.md` and `.github/workflows/deploy-pages.yml`.

---

## 1. Mandatory Pre-Push Verification Checklist

Before every authorized GitHub push to `main` (or pull request targeting `main`), all of the following checks MUST pass:

```bash
npm run predeploy
```

`npm run predeploy` executes every required gate in sequence:

1. **TypeScript Compilation (`npm run lint`)**
   - Runs `tsc --noEmit` with zero errors.
2. **Existing Application & Data-Safety Regression Tests (`npm test`)**
   - Runs `tsx scripts/verify-prototype.ts` (all 7 suites, verifying payment math, rollback safety, backup/restore, tenancy overlap guards, clean-workspace startup, and IndexedDB preservation).
3. **Deployment Validator & Lockfile Regression Tests (`npm run test:deploy`)**
   - Runs `tsx scripts/test-deploy-validation.ts` (all 8 suites):
     - Dependency and lockfile consistency (`package.json` vs `bun.lock`).
     - Minified (`url:"..."`) and unminified (`"url": "..."`) Workbox `precacheAndRoute([...])` parsing.
     - Rejection of empty/missing precache lists, duplicate precache URLs, missing on-disk precached files, and wrong GitHub Pages base paths.
4. **Production Build (`NODE_ENV=production npm run build`)**
   - Builds the production Vite + PWA bundle into `dist/` with `workbox.mode: 'production'` (ensuring identical minified `dist/sw.js` output locally and in CI regardless of ambient `NODE_ENV=development`).
   - Emits `dist/.nojekyll` and `dist/build-info.json` (`commitSha`, `refName`, `basePath`, `builtAt`).
   - Prunes `dist/assets/aistudio/` reference uploads from the published bundle.
5. **Production Artifact, PWA, Base-Path & Security Validation (`npm run verify:deploy`)**
   - Runs `tsx scripts/validate-dist.ts` against the actual generated `dist/` output and MUST pass all **9/9** checks:
     1. Required production, SPA fallback (`404.html`), PWA (`manifest.webmanifest`, `sw.js`, `registerSW.js`), `.nojekyll`, `build-info.json`, and official AKARAI icons exist.
     2. Zero symlinks in `dist/`.
     3. Reference uploads (`dist/assets/aistudio/`) are pruned.
     4. Artifact size (`<= 50 MiB`) and file count (`<= 500`) remain safely within GitHub Pages operational budgets.
     5. PWA manifest `start_url`, `scope`, `id`, and all icon URLs align with `/Akarai-V2/`.
     6. Base-path consistency across `index.html`, `manifest.webmanifest`, `registerSW.js`, and `sw.js` (`NavigationRoute` bound to `/Akarai-V2/index.html`) with zero legacy `/Akeray-LandLordOS/` references.
     7. Service worker precache integrity: parses `precacheAndRoute([...])`, confirms non-empty unique entries, verifies every precached file exists on disk in `dist/`, confirms core app-shell entries (`index.html`, `manifest.webmanifest`, `registerSW.js`, primary JS/CSS bundles), and verifies `skipWaiting()`, `clientsClaim()`, and `cleanupOutdatedCaches()`.
     8. `build-info.json` validity.
     9. Static secret-leak scan detects zero credential/key patterns (`ghp_`, `github_pat_`, `AIza`, PEM private keys) in built assets.

**Validation Script Rule**: Any newly introduced or modified validation script MUST be executed against an actual `NODE_ENV=production` generated `dist/` artifact before committing or pushing.

---

## 2. Automated CI/CD Enforcement (`.github/workflows/deploy-pages.yml`)

GitHub Actions automatically enforces every gate:
- **Strict Lockfile Install**: Uses `bun install --frozen-lockfile` (never silently falling back to an unlocked install that masks lockfile drift).
- **PR Verification Without Deploying**: Pull requests targeting `main` execute the complete `build` verification job (`lint`, `test`, `test:deploy`, `NODE_ENV=production npm run build`, `verify:deploy`) in an isolated concurrency group (`pr-verify-<ref>`) without touching production GitHub Pages.
- **Overlap Prevention**: Production runs (`push` to `main` and `workflow_dispatch`) serialize inside concurrency group `pages` with `cancel-in-progress: false` so active GitHub Pages file syncs are never interrupted or overlapped.
- **Post-Deployment Live Verification (`verify-live`)**: After `actions/deploy-pages@v4` succeeds, `verify-live` executes `scripts/verify-live-deploy.ts` with bounded retries (6 attempts × 10s) to confirm HTTP 200 on `/`, `/404.html`, `/manifest.webmanifest`, `/sw.js`, primary JS/CSS bundles, official icons, and exact `commitSha` match in `/build-info.json`.

---

## 3. GitHub Pages `syncing_files` Timeout Safeguards & Incident Protocol

Historical reference: Workflow Run #6 (`49155873702`, 2026-12-13) succeeded during `build` (22s, 8.07 MB artifact) and timed out after 10m 07s in `syncing_files` during GitHub Incident `3frb6d8ttxj6` (Webhooks failover 4 minutes prior).

When a GitHub Pages deployment stalls in `syncing_files` or fails:
1. **Never mask the problem**: Do **not** inflate `actions/deploy-pages` timeouts, suppress validation failures, or disable checks to force a green run.
2. **Diagnose first**:
   - Inspect workflow job logs and the automatic `GitHub Service Status Snapshot` emitted by `deploy` on failure (`https://www.githubstatus.com/api/v2/summary.json`).
   - Confirm there are no overlapping deployments in the `github-pages` environment.
   - Verify the uploaded `github-pages` artifact passes all 9 checks in `npm run verify:deploy` locally with `NODE_ENV=production`.
3. **Transient GitHub Infrastructure Incident**:
   - Do **not** make speculative application code edits.
   - Wait until GitHub Status reports operational/mitigated recovery, then perform a **bounded retry** (maximum **2** retries of the failed `deploy` job or `workflow_dispatch`).
   - If still failing after 2 bounded retries, halt retries and escalate with exact run IDs, timestamps, and status logs.
4. **Confirmed Repository Defect**:
   - Fix only the confirmed root cause, add a regression test preventing recurrence, run `npm run predeploy`, push, and monitor through `verify-live`.

---

## 4. Strict Preservation Rules

All updates MUST preserve:
- Existing application functionality, workflows, and business logic.
- Official AKARAI branding, logos, color system (`#0145F2`, `#EDF1F5`, `#000000`), typography, light/dark modes, and responsive layouts (320px mobile through 1920px desktop).
- Existing user data, `localStorage` keys, and IndexedDB (`Dexie`) schemas.
- Multilingual support (6 languages) and offline/installable PWA behavior.
- GitHub Pages hosting with zero paid dependencies or added expenditure.

---

## 5. Rollback Procedure

1. Identify the last verified production commit on `main`.
2. Perform a clean forward rollback (never force-push `main`):
   ```bash
   git checkout main
   git pull origin main
   git revert --no-edit <BAD_COMMIT_SHA>
   npm run predeploy
   git push origin main
   ```
3. Monitor `Deploy Akarai to GitHub Pages` until `build`, `deploy`, and `verify-live` all succeed, and confirm live `/build-info.json` serves the revert commit SHA.

---

## 6. Google AI Studio & Truthful Reporting Constraints

- Always execute every verification check supported in the current environment (`npm run predeploy`, `tsc --noEmit`, automated tests, artifact validation).
- Never fabricate command outputs or claim a deployment succeeded based solely on a local build or `git push`.
- If the environment lacks `.git`, `gh` CLI, GitHub credentials, or headless browser access, explicitly report those blockers and list the exact unverified live/CI steps requiring execution in GitHub Actions or a real browser.
