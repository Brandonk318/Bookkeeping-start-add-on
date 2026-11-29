# Phase 2 — Polish pass 1: restore lost registration validators + de-flake currency/FX tests

First polish PR after the build queue (PRs #119–#135) merged. Three files, +36/−3.

## 1. 🔒 Restored: public registration validation (real regression, caught by the suite audit)

`RegisterBody` in `backend/routers/auth.py` had **no validators on current main**: public registration accepted empty/whitespace names, names over 120 chars, and passwords of any size — while `tests/test_public_registration_validation.py` (11 tests) failed deterministically.

Root cause: the validators were added 2026-10-15 in `0d3bc17` ("Apply PR #47 changes onto current main (rebased): registration validation") and were silently dropped by the multi-currency Phase 1 merge (`7cb0401`, PR #107 line), whose branch carried a pre-validator `auth.py`. The tests survived; the code didn't.

This PR restores the exact validator block from `0d3bc17` (password must be 12–72 UTF-8 bytes — bcrypt truncates at 72; names stripped, 1–120 chars), keeping the `plan` field added by shop packaging. All 12 registration tests (validation + workspace isolation) pass.

**Behavior note for the walkthrough:** signup now returns 422 for weak passwords / blank names — verify the UI surfaces that gracefully.

## 2. Test determinism: dedicated event loops (the known flaky pattern)

`test_currency_phase4.py` and `test_fx_phase2.py` both used the legacy `asyncio.get_event_loop().run_until_complete(...)` helper. Any earlier test calling `asyncio.run()` leaves the thread with no usable current loop, so both files failed with `RuntimeError: There is no current event loop` whenever suite order/worker assignment shifted (both pass standalone — 10/10 and 13/13). Replaced with the dedicated-loop helper PR #123 established. These were the last two `get_event_loop()` users in the suite.

## Suite state (full backend suite, sandbox)

| | Before (main) | After (this PR) |
|---|---|---|
| Passed | 248 | **278** |
| Failed | 32 | **2** |
| Errors | 28 | 28 |

After-state is **identical across 3 consecutive runs** (the before-state composition varied run to run due to the flake). Nothing new crept in with the merge wave — the before-set was exactly the catalogued 32/28.

Remaining 2 failed + 28 errors are all environmental (need a live server + seeded Mongo, unavailable from the sandbox): `tests/backend_test.py` (2 failed / 22 errors, `requests` with no base URL), `test_hvac_jobs.py` (2, needs `REACT_APP_BACKEND_URL`), `test_qbo_expansion.py` (2, reads Emergent-era path `/app/frontend/.env` at import), `test_audit_quick_wins.py` (2, needs `MONGO_URL`/live Mongo).

## Live verification (against the deployed services)

- API `/api/healthz` → 200; `/api/health` → `{"db":"ok","pending_ops":0}`; web → 200, title "Mind at Ease Solutions HVAC — Job Costing & Books".
- CORS: web origin echoed with credentials on simple + preflight requests; a foreign origin receives no `access-control-allow-origin`. Source config (`FRONTEND_URL` allowlist in `server.py`) matches.
- ⚠️ **Both Render services are still running Oct 15 deploys** (API `1fca6602`, web `16a69f8c`) — nothing from the Oct 16 merge wave is live, despite `autoDeploy: yes`. The deployed web `index.html` therefore still shows pre-#119 residue (emergent.sh meta, `emergent-main.js`, inline PostHog); **source on main is clean** (verified: new meta description, no emergent script, no PostHog). This is a deploy-trigger problem, not a code problem — tracked as P0 in the punch list (manual redeploy + investigate the auto-deploy webhook). DB-backed flows remain unverifiable from the sandbox (outbound Mongo blocked) and are covered by the fake-DB suite.

## Branding residue sweep

No user-visible residue left to fix: EN locale renders every legacy `barber` key as neutral "Staff"; remaining `barber` occurrences are the structural role key / internal field names (kept deliberately). The only "emergent" string in live backend code is the `EMERGENT_LLM_KEY` env-var name (copilot/voice) — internal, never rendered; renaming it needs a coordinated Render env change, so it's on the punch list, not in this PR.

## Dependency audit (pip-audit, report-only)

13 unique advisories in 4 packages. **None are trivially safe bumps** (each is coupled or unfixable upstream), so none are bumped here:

- `pymongo 4.6.3` — CVE-2026-88029, CVE-2026-96747, CVE-2026-96748, CVE-2026-96749 → fixed 4.18.2, but `motor==3.3.1` constrains pymongo; upgrade them together.
- `starlette 0.37.2` (via `fastapi==0.110.1`) — 7 CVEs incl. CVE-2024-47874 (multipart DoS), CVE-2025-54121, CVE-2026-48710 (host-header URL reconstruction) → fixed by a FastAPI/starlette upgrade train.
- `python-jose 3.5.0` — CVE-2026-85394, no fix released. `ecdsa 0.19.2` (transitive) — CVE-2024-23342 (Minerva), no fix released.

Recommendation: one planned framework/driver upgrade PR (FastAPI + starlette + motor + pymongo together) with the full suite re-run. Frontend audit could not run: **the repo has no `package-lock.json`/`yarn.lock`** — builds are non-reproducible until a lockfile is committed (punch-listed).

Full human/live-environment punch list from this pass: `POLISH_PUNCHLIST.md` in the QA worktree (P0 stale deploys; browser walkthrough; SMTP/Stripe/Plaid/TaxBandits live cycles; scheduler live run; Atlas password rotation; DNS; domain verification).
