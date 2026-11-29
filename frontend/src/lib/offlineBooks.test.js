// Offline outbox safety tests (owner order 2026-11-27). The load-bearing
// claims: drafts queue, money-moving writes never queue and never send,
// conflicts park for a human, network failures keep order.

import {
  classifyWrite,
  enqueueDraft,
  listOutbox,
  listConflicts,
  flushOutbox,
  OUTBOX_KEY,
  CONFLICTS_KEY,
} from "./offlineBooks";

beforeEach(() => {
  window.localStorage.removeItem(OUTBOX_KEY);
  window.localStorage.removeItem(CONFLICTS_KEY);
});

describe("classifyWrite", () => {
  test("allows a marked draft on an allowlisted path", () => {
    expect(
      classifyWrite("POST", "/receipts", { draft: true, total: 12.5 })
        .queueable
    ).toBe(true);
    expect(
      classifyWrite("POST", "/journal-entries", { status: "draft" }).queueable
    ).toBe(true);
  });

  test("allows the Journal Entries page's real draft create (postDraft adoption)", () => {
    // JournalEntries.jsx save(false): POST /ledger/journal-entries with
    // post:false (backend draft) + status:"draft" (outbox marker).
    expect(
      classifyWrite("POST", "/ledger/journal-entries", {
        post: false,
        status: "draft",
      }).queueable
    ).toBe(true);
    // The posting shape (save(true)) carries no draft marker: refused.
    expect(
      classifyWrite("POST", "/ledger/journal-entries", { post: true })
        .queueable
    ).toBe(false);
    // Sub-actions on the same collection can never queue, even marked.
    for (const p of [
      "/ledger/journal-entries/9/post",
      "/ledger/journal-entries/9/reverse",
    ]) {
      expect(
        classifyWrite("POST", p, { status: "draft" }).queueable
      ).toBe(false);
    }
  });

  test("refuses an unmarked write on an allowlisted path", () => {
    const v = classifyWrite("POST", "/receipts", { total: 12.5 });
    expect(v.queueable).toBe(false);
    expect(v.reason).toBe("missing-draft-marker");
  });

  test("refuses money-moving writes even when marked draft", () => {
    for (const p of [
      "/bills/9/pay",
      "/banking/transfer",
      "/banking/transactions",
      "/payroll/runs",
      "/bankfeed/exchange",
      "/banking/reconciliations",
    ]) {
      const v = classifyWrite("POST", p, { draft: true });
      expect(v.queueable).toBe(false);
    }
  });

  test("refuses non-allowlisted writes", () => {
    expect(
      classifyWrite("POST", "/cleanup/apply", { draft: true }).queueable
    ).toBe(false);
    expect(classifyWrite("DELETE", "/receipts/1", {}).queueable).toBe(false);
  });
});

describe("outbox", () => {
  test("enqueueDraft stores a queued entry with a client_action_id", () => {
    const e = enqueueDraft({
      path: "/receipts",
      payload: { draft: true, total: 42 },
    });
    expect(e.client_action_id).toMatch(/^bk-/);
    expect(e.state).toBe("queued");
    expect(listOutbox()).toHaveLength(1);
  });

  test("enqueueDraft throws for a payment", () => {
    expect(() =>
      enqueueDraft({ path: "/bills/3/pay", payload: { draft: true } })
    ).toThrow(/offline-queue-refused/);
    expect(listOutbox()).toHaveLength(0);
  });

  test("flush sends in order and drains on success", async () => {
    enqueueDraft({ path: "/receipts", payload: { draft: true, n: 1 } });
    enqueueDraft({ path: "/receipts", payload: { draft: true, n: 2 } });
    const seen = [];
    const r = await flushOutbox(async (entry) => {
      seen.push(entry.payload.n);
    });
    expect(seen).toEqual([1, 2]);
    expect(r).toEqual({ sent: 2, parked: 0, remaining: 0 });
    expect(listOutbox()).toHaveLength(0);
  });

  test("network failure keeps the entry queued and stops the flush", async () => {
    enqueueDraft({ path: "/receipts", payload: { draft: true, n: 1 } });
    enqueueDraft({ path: "/receipts", payload: { draft: true, n: 2 } });
    const r = await flushOutbox(async () => {
      throw new Error("Failed to fetch"); // no .status => network failure
    });
    expect(r.sent).toBe(0);
    expect(r.remaining).toBe(2);
    expect(listOutbox()).toHaveLength(2);
  });

  test("a 409 parks the entry as a conflict for a human, never retries/drops", async () => {
    enqueueDraft({ path: "/journal-entries", payload: { status: "draft" } });
    const err = new Error("conflict");
    err.status = 409;
    err.detail = "entry changed on server";
    const r = await flushOutbox(async () => {
      throw err;
    });
    expect(r).toEqual({ sent: 0, parked: 1, remaining: 0 });
    const conflicts = listConflicts();
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].state).toBe("conflict");
    expect(conflicts[0].server_status).toBe(409);
  });

  test("a money-moving entry planted in storage is parked BLOCKED, never sent", async () => {
    window.localStorage.setItem(
      OUTBOX_KEY,
      JSON.stringify([
        {
          client_action_id: "bk-planted",
          method: "POST",
          path: "/banking/transfer",
          payload: { draft: true, amount: 100 },
          queued_at: new Date().toISOString(),
          state: "queued",
        },
      ])
    );
    let sentCount = 0;
    const r = await flushOutbox(async () => {
      sentCount += 1;
    });
    expect(sentCount).toBe(0);
    expect(r.parked).toBe(1);
    expect(listConflicts()[0].state).toBe("blocked");
    expect(listOutbox()).toHaveLength(0);
  });
});
