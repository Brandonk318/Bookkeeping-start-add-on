# Polish Punch List — Phase 2 (Test & Polish)

Compiled 2026-10-16 from the `fix/polish-pass-1` pass. Everything below still needs a
human, real credentials, or a live environment. Items verified from the sandbox are
marked as such; the rest are explicitly unverified.

## 🔴 P0 — Production is running stale code (verified from sandbox)

- [ ] **Neither Render service has deployed since 2026-10-15.** API live deploy =
      commit `1fca6602` (Oct 15, 17:50 UTC); web live deploy = commit `16a69f8c`
      (Oct 15, 18:10 UTC). Everything merged Oct 16 (PRs #119–#135) is NOT live.
      `autoDeploy: yes` is set on both services and branch is `main`, so the
      GitHub → Render auto-deploy webhook appears not to be firing.
      **Owner: user** (Render dashboard) — trigger manual deploys for
      `bookkeeping-api` and `bookkeeping-web`, then check why auto-deploy missed
      the Oct 16 pushes (Render dashboard → service → Settings → Build & Deploy,
      or reconnect the GitHub repo). **Unblocks: every live check below.**
- [ ] After redeploy, re-verify the web bundle: the currently deployed
      `index.html` still carries pre-#119 residue (meta "A product of emergent.sh",
      `emergent-main.js`, inline PostHog). Source on `main` is clean — this should
      disappear with the redeploy; confirm it does.

## Browser walkthrough (needs the redeployed site + a human at a browser)

Owner: user (or agent via a live-browser session). Sandbox cannot do this pass.

- [ ] Registration: create a new workspace end-to-end. **Note:** the restored
      `RegisterBody` validators (this PR) reject passwords outside 12–72 UTF-8
      bytes and empty/over-120-char names — verify the UI surfaces the 422s
      gracefully instead of a generic error.
- [ ] Login + logout; demo login; role switching (owner / accountant /
      bookkeeper / staff) and that gated nav items hide/show correctly.
- [ ] Dashboard: KPI tiles populate (issue_date fix, PR #121), no crash on a
      fresh tenant with no data.
- [ ] Invoices: create → issue → record payment; statement view; customer
      edit/delete flows (PR #133) incl. 409 duplicate warning and soft-delete.
- [ ] Bills: create → approve → pay; vendor flows mirror customers.
- [ ] Client portal: create a portal link, open it unauthenticated, pay via the
      portal; test the emailed link once SMTP is live (below).
- [ ] Settings: plan/tier display + PlanGate upgrade prompts (PR #134);
      niche pack selection; multi-currency defaults.
- [ ] Language switcher: EN → ES → FR → ZH and back; spot-check accounting
      terms (human terminology review is still outstanding for the new
      payroll/customer strings from PRs #125/#133).
- [ ] Mobile pass: dashboard, invoices, portal on a phone-width viewport.

## Live-provider cycles (need real/sandbox credentials)

- [ ] **SMTP test send** — Owner: user supplies `SMTP_HOST/PORT/USER/PASSWORD/
      FROM/USE_TLS` on the Render API service. Then: collections reminder email
      (PR #122) and portal link email (PR #128) each delivered once, no
      duplicates on re-run. Agent can verify logs/behavior after creds land.
- [ ] **Stripe sandbox cycle** — Owner: user puts test-mode
      `STRIPE_SECRET_KEY` / `STRIPE_PUBLISHABLE_KEY` / `STRIPE_WEBHOOK_SECRET`
      in Render env (see `backend/STRIPE_SETUP.md`). Then: portal "Pay by card"
      → Checkout with a test card → webhook posts Dr 1050 / Cr 1200 exactly
      once; replay the webhook in the Stripe dashboard to confirm idempotency.
- [ ] **Plaid** — BLOCKED on the Mercury business account. Once open: Plaid
      keys in Render env, link a real account, confirm transactions sync and
      the webhook verifies (ES256 path from PR #130). See `backend/PLAID_SETUP.md`.
- [ ] **TaxBandits sandbox** — Owner: user supplies live/sandbox keys. Run one
      full sandbox 1099 cycle per the checklist in PR #126's body
      (`backend/TAXBANDITS_SETUP.md`). Also decide the open schema question from
      #126: 1099 thresholds currently sum ALL contractor payments without
      excluding reimbursements.
- [ ] **Scheduler live run** — collections autopilot + reminders on the deployed
      API: confirm the scheduler process actually fires on Render (it has never
      been observed running live). Check `/api/health` `pending_ops` stays 0.

## Accounts / housekeeping only the user can do

- [ ] **MongoDB Atlas password rotation** — the connection-string password was
      pasted into chat on 2026-10-15; rotate it and update Render env.
- [ ] **MindAtEaseSolutions.com DNS** — add the Cloudflare records so the Render
      custom domain (apex + www) verifies; Cloudflare credential via secure
      capture, not chat.
- [ ] **theaiempireproject.com contact verification** — deadline ~Oct 27, 2026
      (Squarespace); domain/Google Workspace email suspends if missed.
      Google Workspace trial ends Oct 26; first billing Nov 1 (decision
      reminder already scheduled for Oct 23).

## Engineering follow-ups (agent-doable, later PRs)

- [ ] **Frontend has no lockfile** (`package-lock.json`/`yarn.lock` absent) —
      builds are non-reproducible and `npm audit` cannot run. Generate and
      commit a lockfile in a dedicated PR, then audit. (Found in this pass.)
- [ ] **Dependency audit (backend)** — pip-audit (this pass): 13 unique
      advisories in 4 packages — pymongo 4.6.3 (4 CVEs, fix 4.18.2, but
      motor 3.3.1 pins pymongo <4.7, so they must upgrade together),
      starlette 0.37.2 via fastapi 0.110.1 (7 CVEs incl. multipart DoS
      CVE-2024-47874 and host-header CVE-2026-48710; fixed by a FastAPI
      upgrade), python-jose 3.5.0 (CVE-2026-85394, no fix released) and its
      ecdsa 0.19.2 (CVE-2024-23342 Minerva, no fix). None are trivially safe
      bumps; do them as one planned framework/driver upgrade PR with the
      full suite re-run. Details in the polish PR body.
- [ ] `EMERGENT_LLM_KEY` env-var name is the only remaining "emergent" string in
      live backend code (copilot/voice/combo). Internal only — never rendered
      as branding — but renaming it (with a fallback read of the old name)
      would finish the independence pass. Needs a coordinated Render env change.
- [ ] Live-server test files (`backend_test.py`, `test_hvac_jobs.py`,
      `test_qbo_expansion.py`, `test_audit_quick_wins.py`) only run against a
      live server + seeded Mongo; `test_qbo_expansion.py` still reads the
      Emergent-era path `/app/frontend/.env` at import. Point them at env vars
      and give them a CI home, or retire them explicitly — they are the entire
      remaining 2 failed / 28 errors in sandbox suite runs.
- [ ] Receipt storage is still backend-local (no S3/R2); mileage is manual;
      benchmarks need five opted-in shops before numbers mean anything.

## Sandbox-verified in this pass (for the record)

- API `/api/healthz` 200; `/api/health` → `{"db":"ok","pending_ops":0}`.
- Web serves 200; title is "Mind at Ease Solutions HVAC — Job Costing & Books".
- CORS: web origin echoed with credentials; foreign origin gets no
  `access-control-allow-origin`. Source config (`FRONTEND_URL`) matches.
- Full backend suite: 32 failed / 248 passed / 28 errors → **2 failed / 278
  passed / 28 errors** after this PR, identical across repeated runs. All
  remaining failures/errors are the live-server/env set above.
- BUT: all live checks above ran against the stale Oct 15 deploys (see P0).
  DB-backed flows are unverifiable from the sandbox (outbound Mongo blocked)
  and are covered by the fake-DB test suite instead.
