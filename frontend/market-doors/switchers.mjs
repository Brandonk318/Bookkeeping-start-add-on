// Switcher-intent pages — playbook §5.2 (domestic). The price gate was
// lifted by the owner 2026-11-19: Bookkeeping standalone prices are SET
// (finalized 2026-10-15/16; Heavy stamped 2026-11-19): Light $18.99/mo,
// Medium $39.99/mo, Heavy $99/mo covering up to 3 shops, plus $21 per
// extra shop/month. These are PRODUCT pages, not lead magnets, so
// they carry prices; the lead magnets still show none.
//
// Competitor prices used here:
// - QuickBooks Online US list (checked November 2026, multiple published
//   sources): Simple Start $38, Essentials $85, Plus $140, Advanced $340
//   per month per company; project profitability sits in Plus and up;
//   payroll is a separate paid add-on.
// - Xero (owner-verified 2026-11-19): Starter $32, Standard $54,
//   Premium $82 per month after the 1 November 2026 rise; Projects and
//   expenses are paid extras, while our job costing is built in.
//
// The product is still pre-launch, so every page's CTA is the pre-launch
// signup into the ONE list (magnets switcher-quickbooks / switcher-xero).
//
// Layout (owner, 2026-11-19): job costing is our edge and is in EVERY
// plan, so it LEADS each price table as the first row ("Built into every
// plan") against the rivals' add-on/top-tier treatment — never buried
// mid-table paired with "project profitability."

export const SWITCHERS = [
  {
    slug: 'quickbooks-alternative',
    magnet: 'switcher-quickbooks',
    title: 'A QuickBooks alternative built around the job — Mind At Ease Bookkeeping',
    description:
      'Mind at Ease bookkeeping vs QuickBooks Online: job costing built in, Medium at $39.99/mo instead of project profitability locked in a $140/mo plan. Light $18.99/mo. Coming soon — sign up now for pre-launch.',
    h1: 'A QuickBooks alternative built around <em>the job</em>.',
    lede:
      'QuickBooks Online is capable software that has grown expensive at the top: the plan with ' +
      'project profitability — Plus — now lists at $140 a month, user caps push growing shops up a ' +
      'tier, and payroll rides on top as a paid add-on. Mind at Ease bookkeeping is built the other ' +
      'way around: job costing first, at prices a small shop can read at a glance. We are in ' +
      'pre-launch — the prices below are set, and the doors open soon.',
    body: `
  <table class="compare">
    <caption>Monthly list prices, per company (US)</caption>
    <thead><tr><th></th><th>Mind at Ease Bookkeeping</th><th>QuickBooks Online</th></tr></thead>
    <tbody>
      <tr><th>Job costing</th><td class="ours">Built into every plan — Light, Medium, and Heavy</td><td>Project profitability only, and only on Plus ($140/mo) and Advanced ($340/mo)</td></tr>
      <tr><th>Starting plan</th><td class="ours">Light — $18.99/mo</td><td>Simple Start — $38/mo</td></tr>
      <tr><th>Working plan</th><td class="ours">Medium — $39.99/mo</td><td>Essentials — $85/mo</td></tr>
      <tr><th>Top end</th><td class="ours">Heavy — $99/mo<span class="sub">up to 3 shops, +$21 per extra shop/mo</span></td><td>Advanced — $340/mo</td></tr>
    </tbody>
  </table>
  <p style="color:var(--muted);font-size:.9rem;margin-top:10px">QuickBooks prices are Intuit’s published US
  list prices, checked November 2026. Intuit commonly discounts the first three months (50% off is the
  standing offer) — budget for the list price from month four. QuickBooks payroll is a separate add-on
  with its own base fee plus a per-employee charge.</p>

  <table class="compare">
    <caption>What differs in the work itself</caption>
    <thead><tr><th></th><th>Mind at Ease</th><th>QuickBooks Online</th></tr></thead>
    <tbody>
      <tr><th>Job costing</th><td class="ours">Built in — labor, materials, and margin tracked against every job as you go</td><td>Project profitability only, and only on Plus ($140/mo) and Advanced</td></tr>
      <tr><th>Built for</th><td class="ours">Contractors and small shops — the job leads, the books follow</td><td>General small business — projects are a top-tier feature</td></tr>
      <tr><th>Invoicing</th><td class="ours">Invoices clients pay from a link; payments land back on the books</td><td>Invoicing and payments included</td></tr>
      <tr><th>Receipts</th><td class="ours">Snap a receipt; the numbers come off it</td><td>Receipt capture included</td></tr>
      <tr><th>Payroll</th><td class="ours">Payroll-lite built in; full 1099 e-filing is a per-form fee</td><td>Separate paid add-on</td></tr>
      <tr><th>Sales tax</th><td class="ours">Tracked on every invoice and job</td><td>Tracked</td></tr>
    </tbody>
  </table>

  <section class="note">
    <h2>How switching works</h2>
    <p>QuickBooks lets you export your chart of accounts, your lists, and your reports. Download them
    before you cancel anything — your history is yours, and it comes with you. Join the pre-launch list
    below and you will hear from us the moment the doors open, founding prices already set: Light
    $18.99/mo, Medium $39.99/mo, Heavy $99/mo for up to 3 shops (+$21 per extra shop). Comparing against Xero instead?
    See <a href="/xero-alternative/">the Xero comparison</a>.</p>
  </section>`,
    gateHeading: 'Be first in line when it opens',
    gateBlurb:
      'Join the pre-launch list and we will email you once when bookkeeping opens — at the prices on this page.',
    footerNote:
      'Mind At Ease Solutions · Bookkeeping is coming soon. QuickBooks and QuickBooks Online are trademarks of Intuit Inc.; Mind At Ease Solutions is not affiliated with Intuit. Competitor prices checked November 2026 and can change.',
  },
  {
    slug: 'xero-alternative',
    magnet: 'switcher-xero',
    title: 'A Xero alternative with job costing built in — Mind At Ease Bookkeeping',
    description:
      'Mind at Ease bookkeeping vs Xero: job costing built in instead of a paid Projects add-on, Medium at $39.99/mo against Xero Standard at $54 and Premium at $82. Coming soon — sign up now for pre-launch.',
    h1: 'A Xero alternative with job costing <em>built in</em>.',
    lede:
      'Xero is strong software — and its prices rose again on 1 November 2026: Starter $32, Standard ' +
      '$54, Premium $82 a month. For a shop that lives job to job, the catch is what sits outside those ' +
      'prices: Projects and expenses are paid extras. Mind at Ease bookkeeping builds job costing into ' +
      'the product itself, at prices set for small shops. We are in pre-launch — the prices below are ' +
      'set, and the doors open soon.',
    body: `
  <table class="compare">
    <caption>Monthly list prices, per business</caption>
    <thead><tr><th></th><th>Mind at Ease Bookkeeping</th><th>Xero</th></tr></thead>
    <tbody>
      <tr><th>Job costing</th><td class="ours">Built into every plan — no add-on, ever</td><td>Xero Projects — a paid extra on top of any plan</td></tr>
      <tr><th>Starting plan</th><td class="ours">Light — $18.99/mo</td><td>Starter — $32/mo</td></tr>
      <tr><th>Working plan</th><td class="ours">Medium — $39.99/mo</td><td>Standard — $54/mo</td></tr>
      <tr><th>Top standard plan</th><td class="ours">Heavy — $99/mo<span class="sub">up to 3 shops, +$21 per extra shop/mo</span></td><td>Premium — $82/mo</td></tr>
      <tr><th>Expenses</th><td class="ours">Receipt capture built in</td><td>Expense claims — a paid extra</td></tr>
    </tbody>
  </table>
  <p style="color:var(--muted);font-size:.9rem;margin-top:10px">Xero prices verified November 2026, after
  Xero’s 1 November 2026 increase. Xero’s plan prices buy the ledger; Projects and expenses sit outside them.</p>

  <table class="compare">
    <caption>What differs in the work itself</caption>
    <thead><tr><th></th><th>Mind at Ease</th><th>Xero</th></tr></thead>
    <tbody>
      <tr><th>Job costing</th><td class="ours">Built in — labor, materials, and margin tracked against every job as you go</td><td>Available through the Projects add-on, at extra cost</td></tr>
      <tr><th>Built for</th><td class="ours">Owner-led shops and crews — the job leads, the books follow</td><td>Accountant-led small businesses; strongest in Australia and New Zealand</td></tr>
      <tr><th>Invoicing</th><td class="ours">Invoices clients pay from a link; payments land back on the books</td><td>Invoicing included</td></tr>
      <tr><th>Bank feeds</th><td class="ours">Transactions flow in and get categorized as they arrive</td><td>Bank feeds included</td></tr>
      <tr><th>Where it speaks your tax</th><td class="ours">Market faces per country — sales tax, VAT, GST/HST, GST/BAS wording built in</td><td>Strong AU/NZ GST handling</td></tr>
    </tbody>
  </table>

  <section class="note">
    <h2>How switching works</h2>
    <p>Xero lets you export your chart of accounts, contacts, and transaction history. Download them
    before you cancel anything — your history is yours, and it comes with you. Join the pre-launch list
    below and you will hear from us the moment the doors open, founding prices already set: Light
    $18.99/mo, Medium $39.99/mo, Heavy $99/mo for up to 3 shops (+$21 per extra shop). Comparing against QuickBooks instead?
    See <a href="/quickbooks-alternative/">the QuickBooks comparison</a>.</p>
  </section>`,
    gateHeading: 'Be first in line when it opens',
    gateBlurb:
      'Join the pre-launch list and we will email you once when bookkeeping opens — at the prices on this page.',
    footerNote:
      'Mind At Ease Solutions · Bookkeeping is coming soon. Xero is a trademark of Xero Limited; Mind At Ease Solutions is not affiliated with Xero. Competitor prices verified November 2026 and can change.',
  },
];
