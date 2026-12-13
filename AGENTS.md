# AKARAI Engineering & Deployment Agent Instructions

All contributors and automated coding agents (including every update generated through Google AI Studio) MUST treat this file and `DEPLOYMENT_PROTOCOL.md` as **mandatory, non-negotiable constraints** for every AKARAI update.

---

## 1. Mandatory Pre-Push Verification Gate

Before any authorized push to `main`, run:

```bash
npm run predeploy
```

This enforces:
1. `npm run lint` — TypeScript compilation (`tsc --noEmit`).
2. `npm test` — Application regression & data-safety suite (`scripts/verify-prototype.ts`, 7/7).
3. `npm run test:deploy` — Deployment/PWA validator regression & `bun.lock` consistency suite (`scripts/test-deploy-validation.ts`, 8/8).
4. `NODE_ENV=production npm run build` — Production Vite + Workbox (`mode: 'production'`) build emitting `dist/.nojekyll` and `dist/build-info.json`.
5. `npm run verify:deploy` — All 9 production artifact, PWA precache, `/Akarai-V2/` base-path, size/symlink, and secret-scan checks (`scripts/validate-dist.ts`, 9/9).

**Critical Parity Rule**: Always test validation scripts against a real `NODE_ENV=production` build (minified `dist/sw.js`), never solely against an unminified `NODE_ENV=development` build.

---

## 2. Strict Preservation Requirements

Do NOT:
- Remove, redesign, or modify unrelated features, UI/UX, branding, typography, or responsive layouts.
- Delete, reset, or break existing IndexedDB (`Dexie`) or `localStorage` user data structures.
- Remove multilingual (6-language) or offline/installable PWA capabilities.
- Disable failing validation checks, suppress errors, bypass security controls, or inflate deployment timeouts to mask unresolved issues.
- Introduce unnecessary or paid dependencies, expose credentials/secrets, or migrate away from GitHub Pages.

---

## 3. CI/CD, Concurrency, `syncing_files` Safeguards & Rollback

See `DEPLOYMENT_PROTOCOL.md` for the full specification enforced by `.github/workflows/deploy-pages.yml`:
- Production deployments serialize in concurrency group `pages` (`cancel-in-progress: false`); PRs run verification only (`pr-verify-*`) without deploying.
- On `deploy` failure (such as a GitHub Pages `syncing_files` timeout), inspect workflow logs and GitHub Status (`https://www.githubstatus.com/api/v2/summary.json`) before editing application code; use bounded retries (max 2) only for confirmed transient GitHub incidents.
- After every production push, monitor `build`, `deploy`, and `verify-live` to terminal status and verify live `https://systemsdesignai-cmyk.github.io/Akarai-V2/build-info.json` matches the deployed commit SHA.
- Roll back regressions via clean `git revert --no-edit <BAD_COMMIT_SHA>` + `npm run predeploy` + `git push origin main` (never force-push `main`).

---

## 4. Truthful Execution & Blocker Reporting

- Never claim commands, CI runs, or live browser checks passed if they were not executed.
- Never report deployment success based solely on a local build or `git push`.
- Explicitly report environment/permission blockers (e.g., missing `.git`, `gh`, or GitHub tokens in Google AI Studio) and list remaining checks requiring execution after push.
