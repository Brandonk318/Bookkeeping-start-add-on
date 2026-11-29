// Build the switcher-intent pages (playbook §5.2) — product pages that
// carry the SET standalone prices (owner price correction 2026-11-19).
// Run after build-market-doors.mjs (it reuses public/doors.css and the
// doors' gate pattern). Outputs:
//   public/quickbooks-alternative/index.html
//   public/xero-alternative/index.html
// Signups post to the same ONE list via the mae-signup-endpoint meta.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SWITCHERS } from '../market-doors/switchers.mjs';
import { BASE_URL, SIGNUP_ENDPOINT } from './build-market-doors.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(HERE, '..', 'public');

function pageHtml(p) {
  const strings = JSON.stringify({
    magnet: p.magnet,
    err: 'Please add your name and a valid email so we can reach you at launch.',
    ok: 'You are on the list. Watch your inbox when we open.',
    dup: 'You are already on the pre-launch list for this page — we have you.',
    fail: 'Something went wrong saving that. Please try again in a moment.',
  });
  return `<!doctype html>
<html lang="en-US">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p.title}</title>
<meta name="description" content="${p.description}">
<meta name="mae-signup-endpoint" content="${SIGNUP_ENDPOINT}">
<link rel="canonical" href="${BASE_URL}/${p.slug}/">
<link rel="stylesheet" href="/doors.css">
</head>
<body>
<div class="faces-bar">
  <div class="wrap"><span class="faces-label">Compare</span>
    <nav class="faces">
      <a href="/quickbooks-alternative/"${p.slug === 'quickbooks-alternative' ? ' aria-current="page"' : ''}>vs QuickBooks</a>
      <a href="/xero-alternative/"${p.slug === 'xero-alternative' ? ' aria-current="page"' : ''}>vs Xero</a>
      <a href="/markets/">All market faces</a>
      <a href="/en-us/">United States face</a>
    </nav>
  </div>
</div>

<header class="hero">
  <div class="hero-inner">
    <div class="brand"><span class="mark">✓</span> Mind At Ease Solutions · Bookkeeping</div>
    <span class="coming-soon">Coming soon</span>
    <h1>${p.h1}</h1>
    <p class="lede">${p.lede}</p>
  </div>
</header>

<main class="wrap">
${p.body}

  <section class="gate">
    <h3>${p.gateHeading}</h3>
    <p>${p.gateBlurb}</p>
    <form novalidate id="gate-form">
      <div>
        <label>Your name
          <input type="text" name="name" autocomplete="name" required placeholder="Jane Alvarez">
        </label>
      </div>
      <div>
        <label>Email
          <input type="email" name="email" autocomplete="email" required placeholder="jane@yourbusiness.com">
        </label>
      </div>
      <input class="hp" type="text" name="company_website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="cta" type="submit">Sign up now for pre-launch</button>
    </form>
    <p class="status" id="gate-status" role="status"></p>
    <p class="fineprint">Coming soon — no launch date promised and nothing to buy today; the prices on this
    page are the set standalone prices for launch. We will email you once, when it opens. Your email
    stays with Mind At Ease Solutions and is never sold.</p>
  </section>
</main>

<footer>
  <div class="wrap">${p.footerNote}</div>
</footer>

<script type="module">
  const S = ${strings};
  const endpoint = document.querySelector('meta[name="mae-signup-endpoint"]').content;
  const form = document.getElementById('gate-form');
  const status = document.getElementById('gate-status');
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    status.className = 'status';
    const data = new FormData(form);
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    if (!name || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(email)) {
      status.textContent = S.err; status.classList.add('err'); return;
    }
    const btn = form.querySelector('.cta'); btn.disabled = true;
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, email, magnet: S.magnet,
          company_website: data.get('company_website') ?? '',
          source: location.pathname }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok) throw new Error(out.error ?? 'failed');
      status.textContent = out.duplicate ? S.dup : S.ok;
      status.classList.add('ok'); form.reset();
    } catch {
      status.textContent = S.fail; status.classList.add('err');
    } finally { btn.disabled = false; }
  });
</script>
</body>
</html>
`;
}

export function buildSwitchers() {
  const written = [];
  for (const p of SWITCHERS) {
    const dir = join(PUBLIC, p.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), pageHtml(p));
    written.push(`public/${p.slug}/index.html`);
  }
  return written;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const written = buildSwitchers();
  console.log(`switcher pages built: ${written.length} files`);
  for (const w of written) console.log(`  ${w}`);
}
