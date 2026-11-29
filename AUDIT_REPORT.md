# Bookkeeping App — Feature & Wiring Audit

**Repo:** `ccempireproject100K/Bookkeeping-start-add-on`
**Audited tree:** `origin/main` + merged PR #119 (commit `eff354a`), worktree `~/workspace/bk-audit`
**Date:** 2026-10-16
**Mode:** READ-ONLY. No code changed, no PRs opened.
**PR #120** (`fix/customer-dashboard-issues`) is open but **unmerged** — audited separately in §9.

---

## 1. Executive summary

The app is a **substantially real, working double-entry bookkeeping system** — not a prototype shell. Invoicing, bills, expenses, banking/reconciliation, payroll math, taxes (2026 constants verified), reports, jobs, commissions, multi-currency, receipts, and time tracking are all genuinely implemented with real journal-entry posting. There are no `NotImplementedError` stubs and no dead buttons in any audited page; key-gated integrations (Plaid, TaxBandits, receipt OCR, AI copilot) fail gracefully with 503 + setup instructions rather than faking results.

The headline problems are structural, not fake features:

1. **16 dead router files** (~thousands of lines) sit in `backend/routers/` but are never mounted in `server.py` — including the only Stripe code, the email-receipt-inbound webhook, and a parallel legacy invoicing/journal API. Some have broken imports. They look live but serve nothing.
2. **"Automation" that never leaves the database** — collections autopilot, copilot actions, and payment reminders create DB records but send zero emails/SMS (no SMTP configured, no Twilio at all).
3. **Two real KPI bugs** — the KPI page silently returns zeros because it filters invoices on a field (`issue_date`) that is never written.
4. **One broken permission** — `POST /fx/revalue` uses `require("owner")`, which 403s for everyone including owners.
5. **Stripe is not actually integrated** — the mounted portal checkout endpoint does a runtime `import stripe` that will 500 (stripe isn't in requirements); the real Stripe files are dead.

---

## 2. Method

- Extracted all 387 backend routes (method + path + router var, including non-standard router names like `currencies_router`, `public_router`) and 250 unique frontend `api.*` calls; cross-matched them mechanically.
- Three parallel deep-dives: feature areas A (invoicing/bills/expenses/banking/payroll/tax/reports), feature areas B (customers/inventory/jobs/commissions/FX/i18n/receipts/collections/niches/portal/time/copilot), integrations + security.
- High-impact claims (dead-router list, KPI bugs, `require("owner")`) re-verified directly by the audit coordinator.
- PR #120's branch was fetched and diffed separately (see §9).

---

## 3. Feature inventory

Legend: ✅ complete · 🟡 partial · 🔴 stubbed · ⚫ dead code

| # | Area | Status | Backend (mounted?) | Frontend | Notes |
|---|------|--------|--------------------|----------|-------|
| 1 | Invoicing | ✅ | `routers/invoices.py` ✅, `recurring_invoices.py` ✅, `estimates.py` ✅ | Invoices.jsx, RecurringInvoices.jsx, Estimates.jsx | Issue/pay/partials/FX/credits/overpayment→credit; recurring via same issue fn; estimates convert to invoice. **Gaps:** no void endpoint (JE reversal is the escape hatch); invoice emailing absent; reminders are manual-record only |
| 2 | Bills / AP | ✅ | `routers/bills.py` ✅, `purchase_orders.py` ✅ | Bills.jsx, PurchaseOrders.jsx | Pay flow mirrors invoices; PO lifecycle create→approve→receive(GRNI)→bill→cancel real. **Gaps:** no bill void; recurring-bill gen is manual (`generate-next`), monthly = +30d not calendar |
| 3 | Expenses | ✅ | `routers/vendors.py` ✅ (`/vendors/expenses`) | Expenses.jsx | Every expense posts a balanced JE; vendor credits; 1099 summary. **Note:** standalone `routers/expenses.py` is ⚫ dead — live code is in vendors.py |
| 4 | Mileage | ✅ | `routers/mileage.py` ✅ | Mileage.jsx | 2026 IRS rates ($0.725 H1 / $0.76 H2), tenant-overridable, CSV export. **Gap:** trips don't auto-post to ledger |
| 5 | Banking / reconciliation | ✅ | `routers/banking.py` ✅, `cashclose.py` ✅ | Banking.jsx, CashClose.jsx | Accounts, CSV import w/ dedupe, categorize→JE, match, auto-rules, transfers, recon sessions, cash-close w/ variance JE. All buttons wired |
| 6 | Bank feeds (Plaid) | 🟡 | `routers/bankfeed.py` ✅ | Banking.jsx (Plaid Link CDN) | **Real code, key-gated:** link-token/exchange/sync/webhook, Fernet-encrypted tokens. 503 until `PLAID_CLIENT_ID/SECRET` set. **Gap:** webhook has no Plaid signature verification |
| 7 | Payroll | ✅ | `routers/payroll.py` ✅ | Payroll.jsx | Real gross→net math (hourly/salary, FICA 7.65%, flat-% withholding, booth rent), draft→approved→posted, payslips, ledger posting. Honestly disclaimed (estimates only, no filing/deposit). **Gap:** `TEAM_ROLES` still `["owner","barber"]` — barbershop residue |
| 8 | Taxes | ✅ | `routers/tax.py` ✅, `sales_tax.py` ✅, `taxforecast.py` ✅, `taxposture.py` ✅ | Tax.jsx, TaxForecast.jsx | 2026 brackets/deduction/SS wage base/addl Medicare/110% safe harbor verified; 1099-NEC preview $600 threshold; TaxBandits e-file real (draft-only, sandbox default); sales-tax liability aggregation |
| 9 | Reports | ✅ | `routers/ledger.py` ✅, `reports.py` ✅, `aging.py` ✅, `kpis.py` ✅ | 10 report pages | All computed from posted JEs; CSV exports. **Bugs:** KPI zeros (see §4 #1, #2) |
| 10 | Customers | 🟡 | `routers/customers.py` ✅ | Customers.jsx | List/create/statement. **Gaps:** no edit/delete; no dedup; statement name-collision bug (all fixed by unmerged PR #120) |
| 11 | Vendors | ✅ | `routers/vendors.py` ✅ | (Expenses.jsx tabs) | Full CRUD + expenses + credits + 1099 |
| 12 | Inventory | ✅ | `routers/products.py` ✅ | Inventory.jsx | CRUD, restock w/ moving-average + JE, adjustments + JE, low-stock |
| 13 | Jobs / job costing | ✅ | `routers/jobs.py` ✅ | Jobs.jsx, JobProfitability.jsx, QuickSell.jsx | Full lifecycle, cost logging w/ real JEs (materials relieve inventory, labor accrues wages payable), change orders, profitability by job/tech/customer |
| 14 | Commissions | ✅ | `routers/commissions.py` ✅ | Commissions.jsx | Summary/statements/payouts posting real Dr 2300/Cr cash JE. **Caveat:** hardcodes `role=="barber"` |
| 15 | Multi-currency | ✅ | `routers/fx.py` ✅ (+`currencies_router`), `lib/fx.py`, `lib/currencies.py` | CurrencyPicker.jsx | 20 currencies; ECB daily rates (scheduler, off by default); invoice/bill currency validation; cross-currency payments w/ realized FX gain/loss; manual revalue endpoint (**broken perm — §4 #3**). **Gap:** no auto month-end revaluation |
| 16 | i18n | 🟡 | — | all pages, locales en/es/fr/zh-CN | Frontend complete (every page uses `useTranslation`). **Gap:** backend emails/notifications still English; accounting terminology needs human review |
| 17 | Receipts | 🟡 | `routers/receipts.py` ✅ | Receipts.jsx | Upload→scan→review→post real; OpenAI vision OCR key-gated (503 w/ hint). **Gap:** `receipt_inbound.py` (email forwarding webhook) is ⚫ dead — email receipt forwarding cannot work |
| 18 | Collections | 🟡 | `routers/collections.py` ✅ | Collections.jsx | Config/pipeline/autopilot preview/run, late-fee JE posting, idempotent scheduler (off by default). **Gap:** reminders only INSERT DB records — **nothing is ever sent** |
| 19 | Niche packs | ✅ | `routers/edition.py` ✅, `backend/niches/*.yaml` (20) | NicheSwitcher.jsx | 20 packs validate at load; COA seeded from pack at signup; per-tenant `niche_id`. **Gap:** not yet the 33-trade Momo taxonomy; no market-skin composition |
| 20 | Client portal | 🟡 | `routers/portal.py` ✅ | PortalView.jsx (public) | Magic links real (token_urlsafe(32), SHA-256 stored, expiring, revocable); public view/pay posting real JEs; Stripe checkout **broken** (see §5). **Gaps:** no link-delivery channel; no link-management UI |
| 21 | Time tracking | ✅ | `routers/time.py` ✅ | Time.jsx | Clock in/out, manual entries, timesheets, approve/close w/ role gates, audit-logged. **Gap:** no flow into payroll or job labor costs — entries are standalone |
| 22 | Copilot / AI | 🟡 | `routers/copilot.py` ✅, `routers/voice.py` ✅ | Copilot.jsx, Voice.jsx | Grounded chat real (key-gated, `EMERGENT_LLM_KEY`); propose/approve actions exist but execution = DB writes only ("never move money or send mail" per docstring). **Gap:** only 2 action kinds; can't categorize/post/reconcile/send |
| 23 | Recurring (generic) | ⚫ | `routers/recurring.py` ⚫ dead | — | Legacy cron; recurring invoices/bills live in their own mounted routers |
| 24 | Suppliers / Clients (legacy) | ⚫ | `routers/suppliers.py`, `routers/clients.py` ⚫ dead | — | Full CRUD implemented but unreachable; `suppliers.py` has broken imports |

**Stub scan:** zero `NotImplementedError`, zero TODO/FIXME in any mounted router or audited page. Key-gated features (Plaid, receipt OCR, TaxBandits, copilot) 503 gracefully with setup instructions — honest, not fake.

---

## 4. Top 10 wiring gaps

1. **KPIs silently return zeros** — `routers/kpis.py:29` filters invoices on `{"issue_date": {"$gte": start}}`, but `invoices.py` never writes `issue_date` (only `created_at`/`due_date`). `invs` is always empty → avg_ticket, repeat_rate, ar_days, revenue_trend all 0 for every tenant. Fix: stamp `issue_date` at issue or filter on `created_at`. *(Verified by coordinator.)*
2. **KPI `recurring_share` always 0** — `kpis.py:75` sums templates with `status == "active"`, but `recurring_invoices.py` stores `active: bool`, never a `status` field. Fix: filter on `active: True`.
3. **`POST /fx/revalue` 403s for everyone** — `routers/fx.py:35` uses `Depends(require("owner"))`, but `require()` looks up `PERMISSIONS.get("owner", set())` → empty set → 403 for all roles including owners. Fix: `require("ledger:admin")`. *(Verified by coordinator.)*
4. **Stripe checkout 500s if ever enabled** — `routers/portal.py:241` does a runtime `import stripe`, but `stripe` is not in `requirements.txt`. Today `_stripe_configured()` 501s correctly; adding a key without adding the package flips it to a 500. The only complete Stripe code (`routers/payments.py`, `routers/billing.py`) is ⚫ dead and un-importable (references `lib.repo`, `models.*`, `Principal` — none exist). *(Verified by coordinator.)*
5. **Collections autopilot sends nothing** — `routers/collections.py` `_record_reminder` only inserts into `payment_reminders`; `lib/mailer.py` is never called from collections or reminders code. "Automation" = detection + DB records. Needs SMTP config + send wiring (or Twilio — none exists).
6. **Email receipt forwarding is unreachable** — `routers/receipt_inbound.py` (Mailgun webhook, idempotency, inbound-token scheme) is ⚫ dead: not imported in `server.py`. One-line fix to register, or delete.
7. **Copilot actions can't act** — `routers/copilot.py` `ACTION_KINDS = ("chase_invoice", "pay_bill")`; `_exec_chase_invoice` inserts a reminder record, `_exec_pay_bill` inserts a draft payment. No categorization, no posting, no sending. The "AI copilot that acts" queue item starts here.
8. **Time entries don't flow anywhere** — `routers/time.py` is complete standalone, but nothing reads `time_entries`: payroll computes from hourly rates manually, job labor costs are manual entries. The wiring (time→payroll, time→jobs) is the actual build-queue work.
9. **No link-management UI for portal links** — `POST /portal/links` returns the token to the owner, but no page lists/revokes links and there's no delivery (email/SMS) of the link to the customer. Links are creatable only via raw API.
10. **Customers: no edit/delete, no dedup** — `routers/customers.py` has list/create/get/statement only. Duplicates creatable; statements merge same-named customers via `client_name` fallback. **All three fixed by PR #120 (unmerged — see §9).**

**Path-level wiring is otherwise complete:** mechanical cross-match of 387 backend routes vs 250 frontend API calls found **zero** frontend calls to non-existent endpoints. The 4 apparent orphans were template-literal artifacts (`${q}` query strings, `${approve}`/`${action}` path vars). Conversely, 134 backend routes have no frontend caller — mostly CSV exports, `/books/*` legacy surface (dead, §7), `/stock/*` (mounted but unused by UI), and admin/ops endpoints.

---

## 5. Integration reality check

| Integration | Verdict | Detail |
|---|---|---|
| **Plaid** (bank feeds) | 🟢 REAL, key-gated | `routers/bankfeed.py` mounted; raw HTTPS to plaid.com (no SDK); link-token/exchange/sync/disconnect; Fernet-encrypted access tokens; 503 until `PLAID_CLIENT_ID`/`PLAID_SECRET` set; `PLAID_SETUP.md` exists. **Blocked only on the user opening the Mercury account.** Webhook (`bankfeed.py:263`) has **no Plaid signature verification** (log-only today — low risk, fix before it drives behavior) |
| **Stripe** | 🔴 NOT integrated | Only paths are dead (`payments.py`, `billing.py` — unmounted, broken imports) or runtime-broken (`portal.py:241` `import stripe` → 500 since stripe ∉ requirements). "Stripe presentment" from PR #110 lives only in dead files. No keys hardcoded |
| **TaxBandits** (1099 e-file) | 🟢 REAL, key-gated | `routers/tax.py` mounted; OAuth client-assertion + Form1099NEC Create/Status; sandbox default; creates DRAFT only (transmit manual in TaxBandits — deliberate); 503 until `TAXBANDITS_*` set; `TAXBANDITS_SETUP.md` exists. TIN decrypted server-side at send; audit log stores year+amount only |
| **SMTP / email** | 🟡 REAL sender, mostly unwired | `lib/mailer.py` real smtplib+STARTTLS, graceful no-op without `SMTP_HOST`. Actually used by: invites, security alerts, device alerts. **NOT used by:** collections, reminders, portal link delivery, invoice emailing |
| **S3 / R2** | 🟡 Backups only | Receipt/voice uploads → **local disk** (`backend/routers/uploads/...`, tenant-scoped, decent validation: allowlist, 10MB cap, random names). boto3 (in requirements) used only for **encrypted** backups (`.enc` enforced, SSE-AES256, `S3_ENDPOINT_URL` supports R2) |
| **AI providers** | 🟢 REAL, key-gated | No SDKs; raw HTTPS to OpenAI-compatible endpoints. Copilot chat (`EMERGENT_LLM_KEY`, default `gpt-5-mini`, grounded prompt "never invent numbers"); receipt OCR (`OPENAI_API_KEY`, `gpt-4o-mini`); voice Whisper+TTS. All 503 w/ setup hints when unset |
| **Twilio / SMS** | ⚫ NONE | Zero references in backend or frontend |
| **QuickBooks** | ⚫ NONE | Only the phrase "Quick sell" (POS label). No QuickBooks API code |
| **FX rates (ECB)** | 🟢 REAL | Public ECB XML, no key; APScheduler daily refresh w/ Mongo lock; scheduler defaults OFF (`ENABLE_SCHEDULER=false`) |
| **HIBP passwords** | 🟢 REAL | k-anonymity at register, fail-open |

**Key management note:** one `TOKEN_ENCRYPTION_KEY` encrypts everything (Plaid tokens, TOTP secrets, tax IDs, backups) — documented as deliberate (`lib/pii.py`). Key loss = data loss; ensure backup/rotation.

---

## 6. Security posture

**Auth model — solid.** JWT (HS256, 7-day) in HttpOnly+Secure+SameSite cookie, Bearer fallback (`lib/auth.py`). `require(action)` RBAC over roles owner/accountant/bookkeeper/barber. TOTP 2FA real and enforced at login; WebAuthn real (`webauthn` package in requirements). Brute-force: 5/email or 20/IP per 15 min on login (429); global 300 req/min + 2000/hr sliding window (in-memory — single-worker caveat). Session revocation via `token_version` bump. New-device email alerts.

**Auth coverage — no unprotected sensitive endpoints** (mounted routers scanned). Public-by-design: register/login (brute-force + HIBP + TOTP), `/niches` (safe subset), `/currencies` (static), invite peek/accept (token), portal view/pay/checkout (magic-link bearer tokens), webauthn login ceremony, `/api/healthz` (+`/api/health` leaks journal draft count — minor). **Issues:**
- `POST /bankfeed/webhook` — unauthenticated, no signature verification (log-only; fix before it drives behavior).
- `POST /fx/revalue` — `require("owner")` 403s everyone (§4 #3).
- Copilot propose/approve use `get_current_user` without role gating — consider `require()` for approval.
- No CSP header (deliberate per `lib/security_headers.py` docstring — tighten before launch). HSTS/X-Frame/etc. present.
- Dead routers contain unauthenticated routes (`game.py`, `po_links.py`, `receipt_inbound.py`, `recurring.py` `/cron/recurring`) — **not exposed** since unmounted, but another reason to delete them.

**PII:** tax IDs, payout account/routing, TOTP secrets, Plaid tokens encrypted at rest (Fernet); only last4 displayed. Names/emails/phones plaintext (emails necessarily so for login). No secrets/passwords in logs. `/migrate/encrypt-pii` (owner-only) cleans up plaintext PII from earlier builds.

**Secrets:** no hardcoded secrets in code (one dummy `"sk_test_emergent"` in dead `payments.py`, explicitly excluded from config checks). `JWT_SECRET` via `os.environ[...]` — crashes if unset (good, no default). `seed.py` demo passwords env-guarded (`APP_ENV != production`).

**CORS:** single-origin (`FRONTEND_URL` or localhost:3000), credentials allowed — correct for one SPA.

**Multi-tenancy:** `Scoped` wrapper force-injects `tenant_id` consistently; mechanical scan found zero unscoped business-collection queries in mounted routers. Uploads tenant-directory-scoped and served with tenant checks.

---

## 7. Dead code inventory (16 unmounted routers — verified)

`ai, billing, bookkeeping, books_ops, cash, clients, expenses, game, inv_reports, money, movements, payments, po_links, receipt_inbound, recurring, suppliers`

- None imported in `server.py`; none of their routes exist at runtime. Several have **broken imports** (`lib.repo`, `models.*` don't exist) — they'd crash if mounted.
- This is the old Emergent-era "Principal"-auth parallel API (legacy invoicing, journal, P&L, bank import, POS/stock, Stripe billing).
- `receipt_inbound.py` is the trap: the email-receipt-forwarding feature looks built but is unreachable.
- **Recommendation:** delete in a dedicated cleanup PR (or quarantine to `backend/routers_legacy/`). Do not build on them.

**Branding residue missed by PR #119** (non-UI, low priority): `backend/server.py:27` FastAPI title `"The Barber's Ledger"`, `server.py:108` log line `"Barber's Ledger started"`, `getLogger("barbers_ledger")`; `payroll.py:47` `TEAM_ROLES = ["owner", "barber"]`; `posting.py:16-19` `REVENUE_FOR` haircut/beard codes; `reports.py:274-325` booth-rent report; `commissions.py` hardcodes `role=="barber"`.

---

## 8. Wiring gaps by build-queue feature (what each PR actually needs)

1. **Live bank feeds (Plaid)** — code complete; needs only `PLAID_CLIENT_ID`/`PLAID_SECRET`/`TOKEN_ENCRYPTION_KEY` (blocked on Mercury account). Optional hardening: Plaid webhook signature verification. Smallest PR in the queue.
2. **AI copilot that acts** — expand `copilot.py` `ACTION_KINDS` beyond `chase_invoice`/`pay_bill`; add actions: categorize expense, draft/post invoice, match bank txn, generate report; role-gate approval; wire delivery for chase actions (needs SMTP). Medium PR.
3. **Time tracking** — `time.py` + `Time.jsx` complete standalone. PR = wiring: time entries → payroll run line items; time entries → job labor cost lines. Small-medium PR.
4. **Magic-link client portal** — `portal.py` + `PortalView.jsx` real. PR = link-management UI (list/revoke in Invoices or Customers page) + delivery channel (email via `lib/mailer.py`; SMS needs Twilio — none exists). Small-medium PR.
5. **Payroll-lite** — largely exists (`payroll.py` real math + disclaimers). PR = fix `TEAM_ROLES` (barber→generic), contractor vs employee distinction, employer-side payroll tax accrual; optional real withholding tables. Small PR.
6. **Budgeting/forecasting** — budgets + budget-vs-actual + tax forecast + scenario playground (`playground.py`, `simulator.py` — not deep-audited) exist. PR = verify/extend, likely small.
7. **Tax + 1099s** — 2026 constants, 1099 tracking, TaxBandits e-file all real. Blocked only on `TAXBANDITS_*` keys. PR = key config + live verification, or state-tax estimation if wanted. Tiny PR.
8. **Service-shop packaging** — niche packs (20) real; needs expansion 20→33 trades (Momo taxonomy) + trade×market skin resolver port. Content-heavy PR.
9. **Security hardening** — 2FA/TOTP ✅, WebAuthn ✅, brute-force ✅, rate limiting ✅ (in-memory), session revocation ✅, PII encryption ✅ (tax IDs/payouts/TOTP/Plaid), encrypted backups ✅, audit log ✅. Remaining: CSP header, Redis rate limiting, PII masking in UI, Plaid webhook verification, copilot role gating, `require("owner")` fix. Small-medium PR.
10. **Pre-queue fixes worth doing first** — KPI bugs (§4 #1–2), `require("owner")` (§4 #3), dead-router deletion (§7), customer edit/delete + merge PR #120 (§9).

---

## 9. PR #120 delta (open, unmerged — NOT in audited tree)

Branch `fix/customer-dashboard-issues` → `main`. 7 files, +208/−5 (verified via fetch + diffstat):
- `frontend/src/pages/Dashboard.jsx` — wires `useTranslation()` (the crash was a `t` name collision: `const t = data.tiles` shadowed the i18n `t`), null-guards `data.tiles`, error card w/ retry on API failure; +2 i18n keys × 4 locales.
- `backend/routers/customers.py` — `_invoice_matches_statement()`: `customer_id` authoritative; `client_name` fallback only when the name is unique among the tenant's customers; `_find_duplicate()` on create → 409 with `{message, existing_id, existing_name}` when name+email/phone match.
- `backend/tests/test_customer_fixes.py` — 19 new unit tests, reported green.
- **Audit note:** the fixes address §4 #10 fully. The dedup check does a full `find_list()` per create (fine at ≤500 customers). Endpoint-level integration tests need live Mongo (not run in sandbox). Recommend merging after reviewer sign-off, then adding customer edit/delete as a fast-follow (still missing).

---

## 10. Recommended build order (with rationale)

1. **Merge PR #120** — fixes live customer-data bugs; unblocks trust in statements. (Reviewer sign-off pending.)
2. **Fix KPI bugs + `require("owner")`** (§4 #1–3) — one-line-ish fixes, high visibility (dashboard shows zeros; revalue 403s everyone).
3. **Delete the 16 dead routers** — removes the trap where future work builds on unreachable code (receipt_inbound, Stripe files); also removes unauthenticated dead routes from the tree.
4. **Live bank feeds (Plaid)** — code done; only needs Mercury account + keys. Highest user value per effort once unblocked.
5. **SMTP config + collections delivery** — one config change (`SMTP_HOST` etc.) plus wiring `mailer` into collections/reminders turns "automation theater" into real outreach; unblocks portal link delivery too.
6. **Magic-link portal completion** — link-management UI + delivery (rides on #5).
7. **Time → payroll/jobs wiring** — small, makes two complete features compose.
8. **AI copilot actions expansion** — builds on #5's delivery channel; needs role gating.
9. **Payroll-lite polish** — TEAM_ROLES fix, employer taxes; already 90% there.
10. **Tax/1099 live verification** — keys + sandbox test; tiny.
11. **Niche packs 20→33 + market skins** — content-heavy; do after core loop is solid.
12. **Security hardening batch** — CSP, Redis rate limit, webhook verification, PII masking; much already exists, so this is polish not foundation.
13. **Stripe (portal checkout)** — decide: add `stripe` to requirements + test the flow, or remove the endpoint. Currently the only broken-when-enabled path.

---

## Appendix: counts

- Backend routers: 70 files, 54 mounted (16 dead). ~387 routes extracted.
- Frontend pages: 55. 250 unique API calls; **0 calls to non-existent endpoints**.
- 134 backend routes with no frontend caller (CSV exports, legacy `/books/*`, `/stock/*`, admin/ops).
- TODO/STUB markers: 46 files contain the strings, but in mounted code they are comments/aspirations, not fake implementations.
- No `NotImplementedError` anywhere in mounted code.
