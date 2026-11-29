// Zero-dependency runner for the offlineBooks safety assertions — the same
// cases as src/lib/offlineBooks.test.js (the project's Jest suite), run
// directly against the real module file for environments where the CRA
// dependency install is unavailable. The Jest file remains the in-suite
// test of record; this is the executable evidence harness.
// Run: node proof/run_offline_tests.mjs

// --- Browser shims (module expects window.localStorage / navigator) ---
const backing = new Map();
const localStorageShim = {
  getItem: (k) => (backing.has(k) ? backing.get(k) : null),
  setItem: (k, v) => backing.set(k, String(v)),
  removeItem: (k) => backing.delete(k),
};
globalThis.window = { localStorage: localStorageShim, addEventListener: () => {} };
Object.defineProperty(globalThis, "navigator", {
  value: { onLine: true }, configurable: true,
});

const M = await import("../src/lib/offlineBooks.js");
const { classifyWrite, enqueueDraft, listOutbox, listConflicts, flushOutbox,
        OUTBOX_KEY, CONFLICTS_KEY } = M;

let pass = 0, fail = 0;
function check(name, cond, detail = "") {
  if (cond) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
}
function reset() { backing.delete(OUTBOX_KEY); backing.delete(CONFLICTS_KEY); }

// classifyWrite
reset();
check("draft on allowlisted path queueable",
  classifyWrite("POST", "/receipts", { draft: true, total: 12.5 }).queueable === true);
check("status:draft journal entry queueable",
  classifyWrite("POST", "/journal-entries", { status: "draft" }).queueable === true);
check("ledger journal-entry draft create queueable (adopted page shape)",
  classifyWrite("POST", "/ledger/journal-entries", { post: false, status: "draft" }).queueable === true);
check("ledger journal-entry posting shape refused (no draft marker)",
  classifyWrite("POST", "/ledger/journal-entries", { post: true }).queueable === false);
check("ledger journal-entry /post and /reverse sub-actions refused even marked",
  classifyWrite("POST", "/ledger/journal-entries/9/post", { status: "draft" }).queueable === false &&
  classifyWrite("POST", "/ledger/journal-entries/9/reverse", { status: "draft" }).queueable === false);
check("unmarked write refused (missing-draft-marker)",
  classifyWrite("POST", "/receipts", { total: 12.5 }).reason === "missing-draft-marker");
let moneyOk = true;
for (const p of ["/bills/9/pay", "/banking/transfer", "/banking/transactions",
                 "/payroll/runs", "/bankfeed/exchange", "/banking/reconciliations"]) {
  if (classifyWrite("POST", p, { draft: true }).queueable) moneyOk = false;
}
check("money-moving writes refused even when marked draft", moneyOk);
check("non-allowlisted write refused",
  classifyWrite("POST", "/cleanup/apply", { draft: true }).queueable === false);
check("DELETE refused",
  classifyWrite("DELETE", "/receipts/1", {}).queueable === false);

// outbox
reset();
const e = enqueueDraft({ path: "/receipts", payload: { draft: true, total: 42 } });
check("enqueueDraft assigns bk- client_action_id", /^bk-/.test(e.client_action_id));
check("entry state is 'queued' (not received)", e.state === "queued");
check("outbox holds the entry", listOutbox().length === 1);

reset();
let threw = false;
try { enqueueDraft({ path: "/bills/3/pay", payload: { draft: true } }); }
catch (err) { threw = /offline-queue-refused/.test(err.message); }
check("enqueueDraft throws for a payment, queues nothing",
  threw && listOutbox().length === 0);

reset();
enqueueDraft({ path: "/receipts", payload: { draft: true, n: 1 } });
enqueueDraft({ path: "/receipts", payload: { draft: true, n: 2 } });
const seen = [];
let r = await flushOutbox(async (entry) => { seen.push(entry.payload.n); });
check("flush sends in order and drains",
  JSON.stringify(seen) === "[1,2]" && r.sent === 2 && r.remaining === 0 && listOutbox().length === 0,
  JSON.stringify({ seen, r }));

reset();
enqueueDraft({ path: "/receipts", payload: { draft: true, n: 1 } });
enqueueDraft({ path: "/receipts", payload: { draft: true, n: 2 } });
r = await flushOutbox(async () => { throw new Error("Failed to fetch"); });
check("network failure keeps queue in order",
  r.sent === 0 && r.remaining === 2 && listOutbox().length === 2, JSON.stringify(r));

reset();
enqueueDraft({ path: "/journal-entries", payload: { status: "draft" } });
const err409 = new Error("conflict"); err409.status = 409; err409.detail = "entry changed on server";
r = await flushOutbox(async () => { throw err409; });
const conf = listConflicts();
check("409 parks as conflict for a human",
  r.parked === 1 && r.remaining === 0 && conf.length === 1 &&
  conf[0].state === "conflict" && conf[0].server_status === 409,
  JSON.stringify({ r, conf }));

reset();
backing.set(OUTBOX_KEY, JSON.stringify([{
  client_action_id: "bk-planted", method: "POST", path: "/banking/transfer",
  payload: { draft: true, amount: 100 },
  queued_at: new Date().toISOString(), state: "queued",
}]));
let sentCount = 0;
r = await flushOutbox(async () => { sentCount++; });
check("planted money-moving entry parked BLOCKED, never sent",
  sentCount === 0 && r.parked === 1 && listConflicts()[0].state === "blocked" &&
  listOutbox().length === 0, JSON.stringify(r));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
