import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { PublicNav, PublicFooter } from "@/components/PublicChrome";
import "@/styles/night-ledger.css";

/** PUBLIC subscription pricing — Design-Pass Batch 2, Pass 3.
 *  This is NOT src/pages/Pricing.jsx (the logged-in quoting tool at /pricing).
 *  Public surface lives at /plans per PASS-PLAN Pass 3 + BUILDER-PUBLIC §2 trap.
 *  STAMPED prices, verbatim: Light $18.99/mo · Medium $39.99/mo · Heavy $99/mo.
 *  No toggle, no discount, no renamed plans (PASS-PLAN hard stop). */

const PLANS = [
  {
    name: "Light", price: "$18.99/mo", featured: false,
    blurb: "For a solo owner getting the books awake.",
    features: ["Invoicing and expenses", "Bank connections", "Profit pulse dashboard", "Tax forecast"],
  },
  {
    name: "Medium", price: "$39.99/mo", featured: true,
    blurb: "For a growing crew that lives in its numbers.",
    features: ["Everything in Light", "Job costing and payroll", "Receipts and mileage", "Collections tools", "CPA package export"],
  },
  {
    name: "Heavy", price: "$99/mo", featured: false,
    blurb: "For multi-crew operations and firm oversight.",
    features: ["Everything in Medium", "Multiple entities", "Inventory and purchase orders", "Benchmarks and KPI studio", "Priority support"],
  },
];

const COMPARE = [
  ["Invoicing", "Included", "Included", "Included"],
  ["Job costing", "—", "Included", "Included"],
  ["Payroll", "—", "Included", "Included"],
  ["Multiple entities", "—", "—", "Included"],
  ["CPA package", "—", "Included", "Included"],
];

const FAQS = [
  { q: "Are these the real prices?", a: "Yes. Light $18.99/mo, Medium $39.99/mo (featured), Heavy $99/mo — the same prices on every page of this site." },
  { q: "How do I start?", a: "Choose a plan above and sign in — the plan you pick is the one your account opens on." },
  { q: "Can I change plans later?", a: "Yes — manage your plan from Settings inside the app after you sign in." },
];

export default function PublicPricing() {
  useEffect(() => { document.title = "Pricing — Mind at Ease Solutions"; }, []);
  return (
    <div className="nl-page">
      <PublicNav />
      <section className="nl-aurora">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6 pt-12 pb-14 text-center">
          <div className="nl-eyebrow mb-4">Pricing · The Night Ledger</div>
          <h1 className="nl-display text-[40px] sm:text-[56px] mb-4">Awake books, plain prices.</h1>
          <p className="text-lg max-w-[640px] mx-auto" style={{ color: "var(--nl-fog)" }}>
            Three plans. No grey-table fog. Every figure below is the stamped price.
          </p>
        </div>
      </section>

      <section className="nl-light-band">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6 py-14">
          <div className="grid gap-5 lg:grid-cols-3 items-stretch">
            {PLANS.map((p) => (
              <article
                key={p.name}
                data-testid={`plan-${p.name.toLowerCase()}`}
                className={p.featured ? "rounded-[20px] p-7 flex flex-col nl-rise" : "nl-desk-card flex flex-col nl-rise"}
                style={p.featured ? { background: "var(--nl-night-raised)", color: "var(--nl-on-dark)", boxShadow: "0 18px 40px rgba(22,22,36,.35)" } : undefined}
              >
                {p.featured && <div className="nl-eyebrow mb-3" style={{ color: "var(--nl-fog)" }}>Featured</div>}
                <h2 className="nl-h text-xl mb-1">{p.name}</h2>
                <div className="nl-figure nl-display text-[40px] my-3">{p.price}</div>
                <p className="text-sm leading-relaxed mb-6" style={{ color: p.featured ? "var(--nl-fog)" : "var(--nl-ink-secondary)" }}>{p.blurb}</p>
                <ul className="space-y-2.5 text-sm flex-1 mb-8">
                  {p.features.map((f) => (
                    <li key={f} className="flex gap-2"><Check size={16} style={{ color: "var(--nl-mint)" }} className="shrink-0 mt-0.5" />{f}</li>
                  ))}
                </ul>
                <Link
                  to="/login"
                  className={p.featured ? "nl-btn-primary w-full" : "nl-btn-ghost nl-btn-ghost-dark w-full"}
                  aria-label={`Start with ${p.name} at ${p.price}`}
                >
                  Start with {p.name} <ArrowRight size={15} />
                </Link>
              </article>
            ))}
          </div>

          {/* Comparison — hairline table on desktop, stacked rows on mobile */}
          <div className="mt-16 overflow-x-auto">
            <h2 className="nl-display text-[26px] sm:text-[32px] mb-6" style={{ color: "var(--nl-ink)" }}>Compare plans</h2>
            <table className="w-full text-sm min-w-[520px]">
              <thead>
                <tr className="text-left" style={{ color: "var(--nl-ink-secondary)" }}>
                  <th className="py-3 pr-4 font-bold uppercase text-xs tracking-[.08em]">Feature</th>
                  <th className="py-3 pr-4 font-bold">Light $18.99/mo</th>
                  <th className="py-3 pr-4 font-bold">Medium $39.99/mo</th>
                  <th className="py-3 font-bold">Heavy $99/mo</th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((row) => (
                  <tr key={row[0]} style={{ borderTop: "1px solid var(--nl-hairline)" }}>
                    <td className="py-3 pr-4 font-semibold">{row[0]}</td>
                    {row.slice(1).map((cell, i) => <td key={i} className="py-3 pr-4 nl-figure">{cell}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-14 max-w-[760px]">
            <h2 className="nl-display text-[26px] sm:text-[32px] mb-2" style={{ color: "var(--nl-ink)" }}>Pricing questions</h2>
            {FAQS.map((f) => (
              <details key={f.q} className="nl-faq">
                <summary style={{ color: "var(--nl-ink)" }}>{f.q}</summary>
                <p className="pb-4 text-sm leading-relaxed" style={{ color: "var(--nl-ink-secondary)" }}>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="nl-aurora">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6 py-16 text-center">
          <h2 className="nl-display text-[26px] sm:text-[32px] mb-4">Pick a plan. Sleep on it — literally.</h2>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/login" className="nl-btn-primary">Get started <ArrowRight size={15} /></Link>
            <Link to="/industries" className="nl-btn-ghost">Find your trade edition</Link>
          </div>
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
