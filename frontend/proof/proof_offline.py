#!/usr/bin/env python3
"""Headless offline proof for the Books offline build (owner order 2026-11-27).

Serves the REAL public/service-worker.js byte-for-byte and the REAL
src/lib/offlineBooks.js source (only the `export` keywords are stripped so
it can run as a classic script), plus a mocked /api. Verifies:
  online load -> SW controlling -> cacheable read cached -> offline reload
  from shell -> cached read served stale-stamped -> never-cache read 503s
  -> draft queues offline, payment refused -> offline flush keeps queue ->
  reconnect flush syncs exactly the queued draft with its client_action_id.
Run: ~/workspace/.bk-proof-venv/bin/python proof/proof_offline.py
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

RECEIVED = []  # POST bodies the mock API received

PROOF_PAGE = """<!DOCTYPE html><html><head><meta charset="utf-8">
<title>Books offline proof</title></head><body>
<h1>Books offline proof</h1><pre id="log">starting</pre>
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
        if path == "/api/ledger/accounts":
            return self._send(200, json.dumps(
                [{"id": "a1", "name": "Operating Checking (reference)"},
                 {"id": "a2", "name": "Sales Income"}]))
        if path == "/api/banking/accounts":
            return self._send(200, json.dumps([{"id": "b1", "balance": 12345}]))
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
        candidate = (PUBLIC / path.lstrip("/")).resolve()
        if candidate.is_file() and str(candidate).startswith(str(PUBLIC.resolve())):
            ctype = "image/svg+xml" if candidate.suffix == ".svg" else "application/octet-stream"
            return self._send(200, candidate.read_bytes(), ctype)
        return self._send(404, "{}")

    def do_POST(self):
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(length).decode() if length else ""
        RECEIVED.append({"path": self.path, "body": body,
                         "action_id": self.headers.get("X-Client-Action-Id")})
        if self.path.startswith("/api/receipts"):
            return self._send(201, json.dumps({"ok": True}))
        return self._send(404, "{}")


def main():
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{port}"
    checks = []

    def check(name, ok, detail=""):
        checks.append((name, bool(ok), detail))
        print(f"{'PROOF-OK ' if ok else 'PROOF-FAIL'} {name} {detail}")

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

        # First visit with signal: the app fetches its JS, which the SW
        # runtime-caches (static handler) — mirror that here for the module.
        page.evaluate("fetch('/offlineBooks.js').then(r=>r.text())")
        r = page.evaluate("fetch('/api/ledger/accounts').then(r=>r.status)")
        check("online cacheable read 200", r == 200, f"status={r}")
        r = page.evaluate("fetch('/api/banking/accounts').then(r=>r.status)")
        check("online never-cache read 200", r == 200, f"status={r}")
        page.wait_for_timeout(500)  # let the SW write the data cache
        page.screenshot(path=str(SHOTS / "01-online.png"))

        ctx.set_offline(True)
        page.reload(wait_until="load")
        check("offline reload: shell served by SW", True)
        page.wait_for_function("() => !!window.OfflineBooks", timeout=15000)

        res = page.evaluate(
            "fetch('/api/ledger/accounts').then(async r=>({status:r.status,"
            "stale:r.headers.get('X-Books-Stale'),"
            "body:await r.text()}))")
        check("offline cacheable read served from cache, stale-stamped",
              res["status"] == 200 and res["stale"] == "1",
              f"status={res['status']} stale={res['stale']}")
        res = page.evaluate(
            "fetch('/api/banking/accounts').then(r=>r.status)"
            ".catch(()=>0)")
        check("offline never-cache read fails honestly (503)", res == 503,
              f"status={res}")

        out = page.evaluate(
            """() => { const R = {};
              const e = OfflineBooks.enqueueDraft({path:'/receipts',
                payload:{draft:true,total:19.99,label:'proof receipt'}});
              R.queued_id = e.client_action_id;
              R.outbox = OfflineBooks.listOutbox().length;
              try { OfflineBooks.enqueueDraft({path:'/bills/3/pay',
                payload:{draft:true}}); R.pay_queued = true; }
              catch (err) { R.pay_queued = false; R.pay_err = err.message; }
              R.outbox_after_pay = OfflineBooks.listOutbox().length;
              __log('offline: draft queued id=' + R.queued_id +
                    ' outbox=' + R.outbox_after_pay +
                    ' payment refused=' + !R.pay_queued);
              return R; }""")
        check("draft queued offline", out["outbox"] == 1, str(out))
        check("payment refused by outbox",
              out["pay_queued"] is False and out["outbox_after_pay"] == 1,
              out.get("pay_err", ""))

        # App paths are relative to the API base (axios baseURL ends /api);
        # the real sender (lib/api.js sendQueuedEntry) inherits that base.
        sender = ("async (entry) => { const res = await fetch('/api' + entry.path, {"
                  "method: entry.method, headers: {'Content-Type':"
                  "'application/json','X-Client-Action-Id':"
                  "entry.client_action_id}, body: JSON.stringify({"
                  "...entry.payload, client_action_id:"
                  "entry.client_action_id})}); if (!res.ok) { const e ="
                  " new Error('http'); e.status = res.status; throw e; } }")
        r = page.evaluate(
            f"OfflineBooks.flushOutbox({sender}).then(x=>JSON.stringify(x))")
        r = json.loads(r)
        check("offline flush keeps queue, sends nothing",
              r["remaining"] == 1 and len(RECEIVED) == 0, str(r))
        page.screenshot(path=str(SHOTS / "02-offline-queued.png"))

        ctx.set_offline(False)
        r = page.evaluate(
            f"OfflineBooks.flushOutbox({sender}).then(x=>JSON.stringify(x))")
        r = json.loads(r)
        check("reconnect flush drains queue", r["sent"] == 1 and r["remaining"] == 0,
              str(r))
        page.evaluate("__log('back online: synced, outbox empty')")
        got = [x for x in RECEIVED if x["path"].startswith("/api/receipts")]
        check("server received exactly the queued draft, exactly-once id",
              len(got) == 1 and got[0]["action_id"] == out["queued_id"]
              and json.loads(got[0]["body"]).get("client_action_id") == out["queued_id"],
              str(got))
        n = page.evaluate("OfflineBooks.listOutbox().length")
        check("outbox empty after sync", n == 0)
        page.screenshot(path=str(SHOTS / "03-back-online-synced.png"))
        browser.close()

    server.shutdown()
    failed = [c for c in checks if not c[1]]
    print(f"\n{len(checks) - len(failed)}/{len(checks)} checks PROOF-OK")
    raise SystemExit(1 if failed else 0)


if __name__ == "__main__":
    main()
