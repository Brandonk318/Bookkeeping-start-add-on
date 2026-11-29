#!/usr/bin/env python3
"""Headless proof for the postDraft per-page adoption (2026-11-27).

The adopted page is Journal Entries: JournalEntries.jsx save(false) now
calls postDraft("/ledger/journal-entries", {..., post:false,
status:"draft"}) — the app's one genuine draft create (backend
routers/ledger.py EntryBody: post:false => status "draft").

Serves the REAL public/service-worker.js byte-for-byte and the REAL
src/lib/offlineBooks.js source (only `export` keywords stripped), plus a
mocked /api. Verifies, with the adopted page's EXACT payload shape:
  adopted call present in the page source -> SW controlling -> draft
  queues offline -> posting shape / post sub-action / bill-pay all
  refused offline -> offline flush sends nothing -> reconnect flush
  delivers exactly once with the matching client_action_id.
Run: ~/workspace/.bk-proof-venv/bin/python proof/proof_postdraft_adopt.py
"""
import json
import re
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

FRONTEND = Path(__file__).resolve().parent.parent
PUBLIC = FRONTEND / "public"
SHOTS = Path(__file__).resolve().parent / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)

RECEIVED = []  # POSTs the mock API received

PROOF_PAGE = """<!DOCTYPE html><html><head><meta charset="utf-8">
<title>Books postDraft adoption proof</title></head><body>
<h1>Books postDraft adoption proof</h1><pre id="log">starting</pre>
<script>
const lines = [];
function log(s){ lines.push(s); document.getElementById('log').textContent = lines.join('\\n'); }
window.__log = log;
fetch('/offlineBooks.js').then(r=>r.text()).then(src=>{
  const s=document.createElement('script'); s.textContent=src; document.body.appendChild(s);
  log('module loaded');
});
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js').then(()=>log('sw registered'));
}
</script></body></html>"""

# The adopted page's exact draft-save payload shape (JournalEntries.jsx
# save(false) after adoption; test data only).
ADOPTED_JS = """() => { const R = {};
  const payload = { entry_date: '2026-11-27', memo: 'proof draft entry',
    lines: [{account_code: '5700', debit: 10, credit: 0},
            {account_code: '2010', debit: 0, credit: 10}],
    post: false, status: 'draft' };
  const e = OfflineBooks.enqueueDraft({path: '/ledger/journal-entries', payload});
  R.queued_id = e.client_action_id;
  R.outbox = OfflineBooks.listOutbox().length;
  const refuse = (path, pl) => { try {
      OfflineBooks.enqueueDraft({path, payload: pl}); return 'QUEUED'; }
    catch (err) { return err.message; } };
  R.posting_shape = refuse('/ledger/journal-entries', {post: true});
  R.post_subaction = refuse('/ledger/journal-entries/9/post', {status: 'draft'});
  R.bill_pay = refuse('/bills/3/pay', {draft: true});
  R.outbox_after_refusals = OfflineBooks.listOutbox().length;
  __log('offline: adopted journal draft queued id=' + R.queued_id +
        ' outbox=' + R.outbox_after_refusals);
  return R; }"""


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype="application/json"):
        data = body if isinstance(body, bytes) else body.encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/offlineBooks.js":
            src = (FRONTEND / "src/lib/offlineBooks.js").read_text()
            src = re.sub(r"^export ", "", src, flags=re.M)
            src += ("\nwindow.OfflineBooks = { classifyWrite, enqueueDraft,"
                    " listOutbox, listConflicts, flushOutbox, isOnline };\n")
            return self._send(200, src, "text/javascript")
        if path == "/service-worker.js":
            return self._send(200, (PUBLIC / "service-worker.js").read_bytes(),
                              "text/javascript")
        if path in ("/", "/index.html"):
            return self._send(200, PROOF_PAGE, "text/html")
        if path == "/manifest.json":
            return self._send(200, (PUBLIC / "manifest.json").read_bytes())
        return self._send(404, "{}")

    def do_POST(self):
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length).decode() if length else ""
        RECEIVED.append({"path": self.path, "body": body,
                         "action_id": self.headers.get("X-Client-Action-Id")})
        if self.path.startswith("/api/ledger/journal-entries"):
            return self._send(201, json.dumps({"ok": True, "status": "draft"}))
        return self._send(404, "{}")


def main():
    checks = []

    def check(name, ok, detail=""):
        checks.append((name, bool(ok), detail))
        print(f"{'PROOF-OK ' if ok else 'PROOF-FAIL'} {name} {detail}")

    page_src = (FRONTEND / "src/pages/JournalEntries.jsx").read_text()
    check("adopted call present in JournalEntries.jsx source",
          'postDraft("/ledger/journal-entries"' in page_src
          and 'status: "draft"' in page_src
          and 'await api.post("/ledger/journal-entries"' in page_src,
          "postDraft draft branch + direct api.post posting branch both present")
    check("money/destructive sites NOT converted (source scan)",
          "postDraft(" not in (FRONTEND / "src/pages/Bills.jsx").read_text()
          and "postDraft(" not in (FRONTEND / "src/pages/Invoices.jsx").read_text()
          and "postDraft(" not in (FRONTEND / "src/pages/Banking.jsx").read_text()
          and "postDraft(" not in (FRONTEND / "src/pages/Payroll.jsx").read_text()
          and "postDraft(" not in (FRONTEND / "src/pages/Receipts.jsx").read_text()
          and "postDraft(" not in (FRONTEND / "src/pages/Expenses.jsx").read_text()
          and "postDraft(" not in (FRONTEND / "src/pages/Aging.jsx").read_text())

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"

    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844})
        page = ctx.new_page()
        page.goto(base + "/", wait_until="load")
        page.wait_for_function(
            "() => navigator.serviceWorker && navigator.serviceWorker.controller",
            timeout=15000)
        check("sw controlling after first load", True)
        page.wait_for_function("() => !!window.OfflineBooks", timeout=15000)
        check("offlineBooks module loaded", True)

        ctx.set_offline(True)
        out = page.evaluate(ADOPTED_JS)
        check("adopted page's draft queues offline", out["outbox"] == 1, str(out))
        check("posting shape (post:true, no marker) refused offline",
              out["posting_shape"] == "offline-queue-refused:missing-draft-marker",
              out["posting_shape"])
        check("journal /post sub-action refused even when marked draft",
              out["post_subaction"].startswith("offline-queue-refused:"),
              out["post_subaction"])
        check("bill pay refused offline",
              out["bill_pay"].startswith("offline-queue-refused:"),
              out["bill_pay"])
        check("refusals queued nothing extra", out["outbox_after_refusals"] == 1)

        sender = ("async (entry) => { const res = await fetch('/api' + entry.path, {"
                  "method: entry.method, headers: {'Content-Type':"
                  "'application/json','X-Client-Action-Id':"
                  "entry.client_action_id}, body: JSON.stringify({"
                  "...entry.payload, client_action_id:"
                  "entry.client_action_id})}); if (!res.ok) { const e ="
                  " new Error('http'); e.status = res.status; throw e; } }")
        r = json.loads(page.evaluate(
            f"OfflineBooks.flushOutbox({sender}).then(x=>JSON.stringify(x))"))
        check("offline flush keeps queue, sends nothing",
              r["remaining"] == 1 and len(RECEIVED) == 0, str(r))
        page.screenshot(path=str(SHOTS / "04-adopt-offline-queued.png"))

        ctx.set_offline(False)
        r = json.loads(page.evaluate(
            f"OfflineBooks.flushOutbox({sender}).then(x=>JSON.stringify(x))"))
        check("reconnect flush drains queue", r["sent"] == 1 and r["remaining"] == 0,
              str(r))
        page.evaluate("__log('back online: adopted draft synced, outbox empty')")
        got = [x for x in RECEIVED if x["path"].startswith("/api/ledger/journal-entries")]
        body = json.loads(got[0]["body"]) if got else {}
        check("server received exactly the one adopted draft, exactly once",
              len(got) == 1 and got[0]["action_id"] == out["queued_id"]
              and body.get("client_action_id") == out["queued_id"]
              and body.get("post") is False and body.get("status") == "draft",
              str(got))
        n = page.evaluate("OfflineBooks.listOutbox().length")
        check("outbox empty after sync", n == 0)
        page.screenshot(path=str(SHOTS / "05-adopt-back-online-synced.png"))
        browser.close()

    server.shutdown()
    failed = [c for c in checks if not c[1]]
    print(f"\n{len(checks) - len(failed)}/{len(checks)} checks PROOF-OK")
    raise SystemExit(1 if failed else 0)


if __name__ == "__main__":
    main()
