// Tests for the Route 1 market doors + §5.2 switcher pages.
// Run: node --test scripts/test-market-doors.mjs   (from frontend/)
// Covers: generated files exist; hreflang set complete + identical on
// every door (bidirectional); canonical self-referential; switcher is
// real crawlable anchors; pre-launch framing on every door; NO prices
// on doors (magnets rule) but the SET prices present on switcher pages;
// per-market tax vocabulary; magnet ids match the ONE store's allowlist;
// and a live E2E: one signup per door/switcher magnet into the real
// store (temp DB), read back over HTTP.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FACES, DEFAULT_FACE } from '../market-doors/content.mjs';
import { SWITCHERS } from '../market-doors/switchers.mjs';
import { BASE_URL } from './build-market-doors.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(HERE, '..', 'public');
const STORE_PATH = join(HERE, '..', '..', '..', 'buildout', 'lead-magnets', 'bookkeeping-prelaunch', 'server.mjs');

const read = (rel) => readFileSync(join(PUBLIC, rel), 'utf8');
const doorHtml = (face) => read(join(face.slug, 'index.html'));

function hreflangSet(html) {
  const set = {};
  for (const m of html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)) {
    set[m[1]] = m[2];
  }
  return set;
}

test('all doors, selector, sitemap, and switcher pages are generated', () => {
  for (const f of FACES) assert.ok(existsSync(join(PUBLIC, f.slug, 'index.html')), f.slug);
  for (const s of SWITCHERS) assert.ok(existsSync(join(PUBLIC, s.slug, 'index.html')), s.slug);
  assert.ok(existsSync(join(PUBLIC, 'markets', 'index.html')), 'markets selector');
  assert.ok(existsSync(join(PUBLIC, 'sitemap.xml')), 'sitemap');
  assert.ok(existsSync(join(PUBLIC, 'doors.css')), 'doors.css');
});

test('queue order is US → GB → CA → IE → AU → NZ and en-us is the default face', () => {
  assert.equal(DEFAULT_FACE.slug, 'en-us');
  const queues = FACES.map((f) => f.queue);
  assert.deepEqual(queues, [...queues].sort((a, b) => a - b), 'faces are stored in queue order');
  const markets = [...new Set(FACES.map((f) => f.market))];
  assert.deepEqual(markets, ['US', 'GB', 'CA', 'IE', 'AU', 'NZ']);
});

test('every door carries the complete, identical hreflang set incl. x-default', () => {
  const expected = {};
  for (const f of FACES) expected[f.hreflang] = `${BASE_URL}/${f.slug}/`;
  expected['x-default'] = `${BASE_URL}/${DEFAULT_FACE.slug}/`;
  for (const f of FACES) {
    assert.deepEqual(hreflangSet(doorHtml(f)), expected, `${f.slug} hreflang set`);
  }
});

test('canonical is self-referential and lang matches the face', () => {
  for (const f of FACES) {
    const html = doorHtml(f);
    assert.ok(html.includes(`<link rel="canonical" href="${BASE_URL}/${f.slug}/">`), f.slug);
    assert.ok(html.includes(`<html lang="${f.lang}">`), f.slug);
  }
});

test('the switcher is real crawlable anchors to every sibling face', () => {
  for (const f of FACES) {
    const html = doorHtml(f);
    for (const sib of FACES) {
      assert.ok(html.includes(`<a href="/${sib.slug}/"`), `${f.slug} links to ${sib.slug}`);
    }
    assert.ok(html.includes(`href="/${f.slug}/" aria-current="page"`), `${f.slug} marks itself current`);
  }
});

test('every door carries the pre-launch framing and its own CTA', () => {
  for (const f of FACES) {
    const html = doorHtml(f);
    assert.ok(html.includes(f.pill), `${f.slug} pill`);
    assert.ok(html.includes(f.gate.cta), `${f.slug} CTA`);
    assert.ok(html.includes(`magnet: '${f.magnet}'`) || html.includes(`"magnet":"${f.magnet}"`) || html.includes(f.magnet), `${f.slug} magnet wired`);
  }
});

test('doors show NO prices (lead-magnet rule) and no launch dates', () => {
  const banned = [/per month/i, /\/mo\b/, /free trial/i, /buy now/i, /checkout/i, /\$\d/, /€\s?\d/];
  for (const f of FACES) {
    const html = doorHtml(f);
    for (const re of banned) assert.ok(!re.test(html), `${f.slug} must not match ${re}`);
    // £ amounts may appear ONLY on the UK door, ONLY as MTD thresholds.
    if (f.slug !== 'en-gb') assert.ok(!/£\d/.test(html), `${f.slug} has a £ amount`);
  }
  const gb = doorHtml(FACES.find((f) => f.slug === 'en-gb'));
  assert.ok(gb.includes('£50,000') && gb.includes('£30,000'), 'GB door states the MTD thresholds');
  assert.ok(!/(£\s?\d[\d,]*)\s*\/\s*(mo|month)/.test(gb), 'GB door has no £ price');
});

test('each face speaks its market’s tax vocabulary', () => {
  const terms = {
    'en-us': ['Sales tax', '1099'],
    'en-gb': ['VAT', 'Making Tax Digital', 'HMRC', 'sole trader'],
    'en-ca': ['GST/HST', 'CRA', 'sole proprietor'],
    'fr-ca': ['TPS', 'TVQ', 'Revenu Québec', 'travailleur autonome'],
    'en-ie': ['VAT', 'Revenue', 'sole trader'],
    'en-au': ['GST', 'BAS', '30 June'],
    'en-nz': ['GST', 'Inland Revenue', '31 March'],
  };
  for (const f of FACES) {
    const html = doorHtml(f);
    for (const t of terms[f.slug]) assert.ok(html.includes(t), `${f.slug} missing “${t}”`);
    assert.ok(!html.includes('sales tax is tracked on every invoice and job, and 1099') || f.slug === 'en-us', `${f.slug} leaked US copy`);
  }
  // The AU/NZ job-costing wedge (playbook: Xero-strong markets, the wedge is the opening).
  for (const slug of ['en-au', 'en-nz']) {
    assert.ok(doorHtml(FACES.find((f) => f.slug === slug)).includes('See what every job actually made'), `${slug} wedge`);
  }
  // The UK door must NOT claim HMRC recognition we do not have.
  const gb = doorHtml(FACES.find((f) => f.slug === 'en-gb'));
  assert.ok(gb.includes('not yet on HMRC'), 'GB door carries the honest HMRC note');
});

test('sitemap lists every door + selector + switcher pages with alternates', () => {
  const xml = read('sitemap.xml');
  for (const f of FACES) assert.ok(xml.includes(`<loc>${BASE_URL}/${f.slug}/</loc>`), f.slug);
  assert.ok(xml.includes(`<loc>${BASE_URL}/markets/</loc>`));
  for (const s of SWITCHERS) assert.ok(xml.includes(`<loc>${BASE_URL}/${s.slug}/</loc>`), s.slug);
  assert.ok(xml.includes('hreflang="x-default"'), 'sitemap x-default');
});

test('switcher pages carry the SET prices and the grounded competitor facts', () => {
  const qb = read('quickbooks-alternative/index.html');
  for (const s of ['$18.99', '$39.99', '$99', '$21', 'up to 3 shops', '$38', '$85', '$140', '$340']) assert.ok(qb.includes(s), `QB page missing ${s}`);
  assert.ok(qb.includes('Sign up now for pre-launch'), 'QB page CTA');
  assert.ok(qb.includes('switcher-quickbooks'), 'QB magnet wired');
  const xero = read('xero-alternative/index.html');
  for (const s of ['$18.99', '$39.99', '$99', '$21', 'up to 3 shops', '$32', '$54', '$82']) assert.ok(xero.includes(s), `Xero page missing ${s}`);
  assert.ok(/paid extra/i.test(xero), 'Xero Projects/expenses extra claim');
  assert.ok(/built in/i.test(xero), 'our job costing built-in claim');
  assert.ok(xero.includes('switcher-xero'), 'Xero magnet wired');
  // The Momo add-on prices ($10/$20) are a different surface — never here.
  for (const html of [qb, xero]) assert.ok(!html.includes('$10/mo') && !html.includes('$20/mo'), 'no Momo add-on prices');
});

test('door + switcher magnet ids all exist in the ONE store allowlist', () => {
  assert.ok(existsSync(STORE_PATH), 'store server present for cross-check');
  const src = readFileSync(STORE_PATH, 'utf8');
  for (const f of FACES) assert.ok(src.includes(`'${f.magnet}'`), `store knows ${f.magnet}`);
  for (const s of SWITCHERS) assert.ok(src.includes(`'${s.magnet}'`), `store knows ${s.magnet}`);
  assert.ok(src.includes("'partner-door'"), 'store knows partner-door');
});

// ---- Live E2E against the real store code (temp DB, ephemeral port) ----
let server, base, dir, storeMod;

before(async () => {
  storeMod = await import(STORE_PATH);
  dir = mkdtempSync(join(tmpdir(), 'bk-doors-e2e-'));
  const store = storeMod.createStore(join(dir, 'e2e.sqlite'));
  server = storeMod.createApp(store);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  rmSync(dir, { recursive: true, force: true });
});

test('E2E: a signup from every door face and switcher page lands in the ONE store', async () => {
  const magnets = [...FACES.map((f) => f.magnet), ...SWITCHERS.map((s) => s.magnet), 'partner-door'];
  for (const magnet of magnets) {
    const res = await fetch(`${base}/api/signup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'E2E Proof', email: `e2e-${magnet}@example.com`, magnet,
        company_website: '', source: '/e2e-proof/',
      }),
    });
    assert.equal(res.status, 200, magnet);
    const out = await res.json();
    assert.equal(out.ok, true, magnet);
  }
  const { signups } = await (await fetch(`${base}/api/signups`)).json();
  assert.equal(signups.length, magnets.length, 'every magnet produced exactly one row');
  for (const magnet of magnets) {
    assert.ok(signups.some((s) => s.magnet === magnet), `row for ${magnet}`);
  }
});
