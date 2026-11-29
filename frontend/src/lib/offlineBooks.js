// Offline support for Books (owner order 2026-11-27: every site gets the
// mobile-web offline option — open once with signal, work in dead zones,
// sync when signal returns). Pattern mirrors the Empire CRM field app's
// proven offline build (offlineField.js): localStorage queue with an
// in-memory fallback, in-order flush on reconnect.
//
// BOOKKEEPING SAFETY RULES — read before touching this file:
//  1. The outbox holds DRAFTS ONLY. A write may be queued only if its path
//     is on the DRAFT_ALLOWLIST below AND the caller marks the payload as a
//     draft (payload.draft === true or payload.status === "draft").
//  2. Money-moving writes are NEVER queued and NEVER replayed: payments,
//     transfers, payroll runs, tax filings/payments, bank-feed exchanges,
//     reconciliations, imports, merges. classifyWrite() refuses them, and
//     flushOutbox() refuses them a second time (defense in depth) — if one
//     is somehow found in the queue it is parked as BLOCKED for a human,
//     never sent.
//  3. Every queued entry carries a client_action_id so a re-sent flush is
//     exactly-once on a backend that dedupes on that id (the sender must
//     pass it through — see initOfflineBooks).
//  4. A 409/conflict or a validation 4xx does NOT retry and does NOT drop:
//     the entry is parked in the conflicts list for a human to resolve.
//     A network failure keeps the entry queued, in order.
//  5. Queued drafts are labelled drafts everywhere they surface: they are
//     NOT posted entries, NOT balances, and must never be presented as
//     synced until the server accepts them.

export const OUTBOX_KEY = "mae.books.outbox.v1";
export const CONFLICTS_KEY = "mae.books.outbox.conflicts.v1";

// Paths whose POST creates a draft/record that moves no money by itself.
// Deliberately narrow — extend only with a draft-safe endpoint.
const DRAFT_ALLOWLIST = [
  /^\/receipts(\/|$)/, // receipt capture (draft expense evidence)
  /^\/expenses(\/|$)/, // expense drafts
  /^\/journal-entries(\/|$)/, // journal entry drafts (must carry draft marker)
  /^\/ledger\/journal-entries\/?$/, // the Journal Entries page's REAL create path
  // (backend routers/ledger.py, EntryBody.post=false => status "draft").
  // Anchored to the exact create only: /{id}/post and /{id}/reverse can
  // never queue, even if a payload were marked draft.
  /^\/bills(\/|$)/, // bill drafts (creation only — paying a bill is denied below)
  /^\/invoices(\/|$)/, // invoice drafts (creation only — sending/collecting is online-only)
  /^\/notes(\/|$)/, // free-text notes
];

// Anything matching this is money-moving or state-destroying: never queued.
const MONEY_OR_DESTRUCTIVE =
  /(pay|payment|transfer|payroll|tax.*(file|pay|submit)|bankfeed|reconcile|import|merge|delete|void|close|sync)(\/|$|\?)/i;

export function classifyWrite(method, path, payload) {
  const m = String(method || "POST").toUpperCase();
  const p = String(path || "");
  if (m === "GET" || m === "HEAD") return { queueable: false, reason: "read" };
  if (m !== "POST")
    return { queueable: false, reason: "only-draft-creates-queue" };
  if (MONEY_OR_DESTRUCTIVE.test(p)) {
    return { queueable: false, reason: "money-moving-or-destructive" };
  }
  if (!DRAFT_ALLOWLIST.some((re) => re.test(p))) {
    return { queueable: false, reason: "not-draft-allowlisted" };
  }
  const isDraft =
    payload && (payload.draft === true || payload.status === "draft");
  if (!isDraft) {
    return { queueable: false, reason: "missing-draft-marker" };
  }
  // Sub-actions on an otherwise draft-safe collection (e.g. POST
  // /bills/:id/pay) are already refused by MONEY_OR_DESTRUCTIVE above.
  return { queueable: true, reason: "draft" };
}

// --- Storage (localStorage with in-memory fallback, as in offlineField) ---

const memory = new Map();

function store() {
  try {
    const ls = window.localStorage;
    const probe = "__mae_books_probe__";
    ls.setItem(probe, "1");
    ls.removeItem(probe);
    return {
      get: (k) => ls.getItem(k),
      set: (k, v) => ls.setItem(k, v),
      remove: (k) => ls.removeItem(k),
    };
  } catch {
    return {
      get: (k) => (memory.has(k) ? memory.get(k) : null),
      set: (k, v) => memory.set(k, v),
      remove: (k) => memory.delete(k),
    };
  }
}

function readJSON(key, fallback) {
  try {
    const raw = store().get(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    store().set(key, JSON.stringify(value));
  } catch {
    // Storage full/blocked: the in-memory queue still works for the session.
  }
}

// --- Outbox ------------------------------------------------------------------

export function listOutbox() {
  const q = readJSON(OUTBOX_KEY, []);
  return Array.isArray(q) ? q : [];
}

function saveOutbox(queue) {
  writeJSON(OUTBOX_KEY, queue);
}

export function listConflicts() {
  const c = readJSON(CONFLICTS_KEY, []);
  return Array.isArray(c) ? c : [];
}

function saveConflicts(list) {
  writeJSON(CONFLICTS_KEY, list);
}

let seq = 0;
export function nextActionId() {
  seq += 1;
  return `bk-${Date.now().toString(36)}-${seq}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

// Queue a draft write for sync on reconnect. Throws for anything that is
// not a draft-safe write — callers must surface that as "needs a
// connection", never silently swallow it.
export function enqueueDraft({ method = "POST", path, payload }) {
  const verdict = classifyWrite(method, path, payload);
  if (!verdict.queueable) {
    throw new Error(`offline-queue-refused:${verdict.reason}`);
  }
  const entry = {
    client_action_id: nextActionId(),
    method: String(method).toUpperCase(),
    path,
    payload,
    queued_at: new Date().toISOString(),
    state: "queued", // queued on this device — NOT received by the server
  };
  const queue = listOutbox();
  queue.push(entry);
  saveOutbox(queue);
  return entry;
}

export function removeQueued(clientActionId) {
  saveOutbox(listOutbox().filter((e) => e.client_action_id !== clientActionId));
}

// --- Sync --------------------------------------------------------------------

// sender(entry) must perform the real request and resolve on success. It
// must send entry.client_action_id (header or body) so the backend can
// dedupe a re-sent flush. It rejects with an error carrying `.status` for
// HTTP failures; no `.status` means a network failure.
// Entries flush in queue order. Outcomes per entry:
//   success            -> removed, counted sent
//   network failure    -> stays queued; flush stops (still offline)
//   409 / other 4xx    -> parked in conflicts for a human, counted parked
//   money-moving entry -> parked BLOCKED, never sent (defense in depth)
export async function flushOutbox(sender) {
  const queue = listOutbox();
  let sent = 0;
  let parked = 0;
  const remaining = [];
  const conflicts = listConflicts();
  let stopped = false;

  for (const entry of queue) {
    if (stopped) {
      remaining.push(entry);
      continue;
    }
    const verdict = classifyWrite(entry.method, entry.path, entry.payload);
    if (!verdict.queueable) {
      conflicts.push({
        ...entry,
        state: "blocked",
        blocked_reason: verdict.reason,
        parked_at: new Date().toISOString(),
      });
      parked += 1;
      continue;
    }
    try {
      await sender(entry);
      sent += 1;
    } catch (err) {
      const status = err && typeof err.status === "number" ? err.status : null;
      if (status !== null && status >= 400 && status < 500) {
        conflicts.push({
          ...entry,
          state: status === 409 ? "conflict" : "rejected",
          server_status: status,
          server_detail: (err && err.detail) || null,
          parked_at: new Date().toISOString(),
        });
        parked += 1;
      } else {
        // Network failure (or 5xx): keep queued, stop the flush in order.
        remaining.push(entry);
        stopped = true;
      }
    }
  }
  saveOutbox(remaining);
  saveConflicts(conflicts);
  return { sent, parked, remaining: remaining.length };
}

export function isOnline() {
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

// Wire the outbox to the app's API sender and flush on reconnect.
// sender defaults to a fetch against the same /api base the app uses;
// index.js passes the axios-based sender so auth/cookies stay identical.
export function initOfflineBooks(sender) {
  const send =
    sender ||
    (async (entry) => {
      const res = await fetch(entry.path, {
        method: entry.method,
        headers: {
          "Content-Type": "application/json",
          "X-Client-Action-Id": entry.client_action_id,
        },
        credentials: "include",
        body: JSON.stringify({
          ...entry.payload,
          client_action_id: entry.client_action_id,
        }),
      });
      if (!res.ok) {
        const err = new Error(`sync failed: ${res.status}`);
        err.status = res.status;
        throw err;
      }
      return res;
    });
  const flush = () => {
    if (isOnline()) flushOutbox(send).catch(() => {});
  };
  if (typeof window !== "undefined") {
    window.addEventListener("online", flush);
    flush(); // drain anything left from a previous session
  }
  return { flush, sender: send };
}
