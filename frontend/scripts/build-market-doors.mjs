// Build the static market doors — Route 1 of the marketing routes
// playbook (owner-stamped 2026-11-19): subdirectory + hreflang structure
// on the Bookkeeping doors, one static page per market face, in the
// playbook's queue order (US default → GB → CA en/fr → IE → AU → NZ).
//
// Why static doors: search engines need crawlable HTML carrying the
// market signals (hreflang, local tax vocabulary, currency) on the page
// itself — Search Console has no manual country dial anymore, so the
// signals live here, not in a settings page. The app keeps its own
// market-face resolver law (stored choice > detected > US default,
// visible switcher); the doors honor the same law in static form: every
// door names the face it wears and links, with real crawlable anchors,
// to every sibling face.
//
// Outputs (into frontend/public/, copied verbatim by the CRA build):
//   public/<slug>/index.html   one per face (en-us, en-gb, en-ca,
//                              fr-ca, en-ie, en-au, en-nz)
//   public/markets/index.html  the "Where are you located?" selector
//   public/doors.css           shared door stylesheet
//   public/sitemap.xml         doors + selector, with xhtml hreflang
//                              alternates on every URL
//
// Signups: each door's gate posts {name, email, magnet, source} to the
// endpoint named in its <meta name="mae-signup-endpoint"> — the ONE
// pre-launch list (bookkeeping-prelaunch store). See market-doors/README.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FACES, DEFAULT_FACE } from '../market-doors/content.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const FRONTEND = join(HERE, '..');
const PUBLIC = join(FRONTEND, 'public');
const SRC = join(FRONTEND, 'market-doors');

// The production base for canonical + hreflang URLs. One-line change if
// the doors ever deploy on their own domain instead of the company one.
export const BASE_URL = 'https://mindateasesolutions.com';

// The one list. Same-origin in production (the store is proxied under
// /api on the bookkeeping domain — see market-doors/README.md).
export const SIGNUP_ENDPOINT = '/api/signup';

const doorUrl = (face) => `${BASE_URL}/${face.slug}/`;

function hreflangLinks(current) {
  const lines = FACES.map(
    (f) => `  <link rel="alternate" hreflang="${f.hreflang}" href="${doorUrl(f)}">`,
  );
  lines.push(`  <link rel="alternate" hreflang="x-default" href="${doorUrl(DEFAULT_FACE)}">`);
  return lines.join('\n');
}

function switcher(current) {
  const links = FACES.map((f) => {
    const cur = f.slug === current.slug ? ' aria-current="page"' : '';
    return `      <a href="/${f.slug}/"${cur}>${f.flag} ${f.switcherLabel}</a>`;
  }).join('\n');
  return `    <nav class="faces" aria-label="Choose your market">\n${links}\n    </nav>`;
}

function gateScript(face) {
  const g = face.gate;
  const strings = JSON.stringify({
    magnet: face.magnet,
    err: g.errMsg, ok: g.okMsg, dup: g.dupMsg, fail: g.failMsg,
  });
  return `<script type="module">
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
</script>`;
}

function doorHtml(face) {
  const g = face.gate;
  const cards = face.cards.map((c) => `    <article class="card">
      <div class="type">${c.type}</div>
      <h3>${c.h}</h3>
      <p>${c.p}</p>
    </article>`).join('\n');
  return `<!doctype html>
<html lang="${face.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${face.title}</title>
<meta name="description" content="${face.description}">
<meta name="mae-signup-endpoint" content="${SIGNUP_ENDPOINT}">
<link rel="canonical" href="${doorUrl(face)}">
${hreflangLinks(face)}
<link rel="stylesheet" href="/doors.css">
</head>
<body style="--accent:${face.accent}">
<div class="faces-bar">
  <div class="wrap"><span class="faces-label">Market</span>
${switcher(face)}
  </div>
</div>

<header class="hero">
  <div class="hero-inner">
    <div class="brand"><span class="mark">✓</span> Mind At Ease Solutions · ${face.brandSuffix}</div>
    <span class="coming-soon">${face.pill}</span>
    <h1>${face.h1}</h1>
    <p class="lede">${face.lede}</p>
    <p class="face-note">${face.faceNote}</p>
  </div>
</header>

<main class="wrap">
  <div class="grid">
${cards}
  </div>

  <section class="note">
    <h2>${face.noteTitle}</h2>
    <p>${face.noteBody}</p>
  </section>

  <section class="gate">
    <h3>${g.heading}</h3>
    <p>${g.blurb}</p>
    <form novalidate id="gate-form">
      <div>
        <label>${g.nameLabel}
          <input type="text" name="name" autocomplete="name" required placeholder="${g.namePh}">
        </label>
      </div>
      <div>
        <label>${g.emailLabel}
          <input type="email" name="email" autocomplete="email" required placeholder="${g.emailPh}">
        </label>
      </div>
      <input class="hp" type="text" name="company_website" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="cta" type="submit">${g.cta}</button>
    </form>
    <p class="status" id="gate-status" role="status"></p>
    <p class="fineprint">${g.fineprint}</p>
  </section>
</main>

<footer>
  <div class="wrap">${face.footerNote}</div>
</footer>

${gateScript(face)}
</body>
</html>
`;
}

function marketsIndexHtml() {
  const items = FACES.map((f) => `    <article class="card">
      <div class="type">${f.hreflang}</div>
      <h3>${f.flag} ${f.switcherLabel}</h3>
      <p>${f.description}</p>
      <p><a href="/${f.slug}/">Open the ${f.switcherLabel} face →</a></p>
    </article>`).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Where are you located? — Bookkeeping markets | Mind At Ease Solutions</title>
<meta name="description" content="Mind At Ease bookkeeping wears a face per market — local tax wording, local calendar. Pick yours: United States, United Kingdom, Canada (English and French), Ireland, Australia, New Zealand.">
<link rel="canonical" href="${BASE_URL}/markets/">
<link rel="stylesheet" href="/doors.css">
</head>
<body>
<div class="faces-bar">
  <div class="wrap"><span class="faces-label">Market</span>
${switcher(DEFAULT_FACE).replace(' aria-current="page"', '')}
  </div>
</div>

<header class="hero">
  <div class="hero-inner">
    <div class="brand"><span class="mark">✓</span> Mind At Ease Solutions · Bookkeeping</div>
    <span class="coming-soon">Coming soon</span>
    <h1>Where are you <em>located?</em></h1>
    <p class="lede">Bookkeeping speaks the local language of tax — VAT in the UK and Ireland,
    GST/HST in Canada, TPS/TVQ in Québec, GST and BAS in Australia, GST in New Zealand, sales tax
    in the US. Pick your market face below; the United States is the default, and you can switch
    at any time. Every face is in pre-launch: sign up now for pre-launch on the face that fits you.</p>
  </div>
</header>

<main class="wrap">
  <div class="grid">
${items}
  </div>
</main>

<footer>
  <div class="wrap">Mind At Ease Solutions · Bookkeeping is coming soon in every market above. General information only — not tax advice.</div>
</footer>
</body>
</html>
`;
}

function sitemapXml() {
  const alternates = (self) => FACES.map(
    (f) => `    <xhtml:link rel="alternate" hreflang="${f.hreflang}" href="${doorUrl(f)}"/>`,
  ).concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${doorUrl(DEFAULT_FACE)}"/>`).join('\n');
  const urls = FACES.map((f) => `  <url>
    <loc>${doorUrl(f)}</loc>
${alternates(f)}
  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${BASE_URL}/markets/</loc>
  </url>
  <url>
    <loc>${BASE_URL}/quickbooks-alternative/</loc>
  </url>
  <url>
    <loc>${BASE_URL}/xero-alternative/</loc>
  </url>
${urls}
</urlset>
`;
}

export function buildDoors() {
  const written = [];
  const css = readFileSync(join(SRC, 'doors.css'), 'utf8');
  writeFileSync(join(PUBLIC, 'doors.css'), css);
  written.push('public/doors.css');
  for (const face of FACES) {
    const dir = join(PUBLIC, face.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), doorHtml(face));
    written.push(`public/${face.slug}/index.html`);
  }
  mkdirSync(join(PUBLIC, 'markets'), { recursive: true });
  writeFileSync(join(PUBLIC, 'markets', 'index.html'), marketsIndexHtml());
  written.push('public/markets/index.html');
  writeFileSync(join(PUBLIC, 'sitemap.xml'), sitemapXml());
  written.push('public/sitemap.xml');
  return written;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const written = buildDoors();
  console.log(`market doors built: ${written.length} files`);
  for (const w of written) console.log(`  ${w}`);
}
