import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import "@/styles/night-ledger.css";

/** Shared public chrome for Night Ledger marketing surfaces (Pass 1):
 *  night nav + night footer bracketing every public page (DESIGN.md §6). */

export function PublicNav() {
  return (
    <header className="nl-nav">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 min-h-16 py-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <Link to="/industries" className="flex items-center gap-3 min-w-0 shrink-0">
          <span className="w-9 h-9 rounded-lg brand-mark shrink-0" aria-hidden="true" />
          <span className="nl-h text-base sm:text-lg truncate max-[480px]:hidden" style={{ color: "var(--nl-on-dark)" }}>
            Mind at Ease Solutions
          </span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-3 flex-nowrap" aria-label="Public">
          <Link to="/industries" className="hidden sm:inline-flex nl-btn-ghost nl-nav-optional" style={{ minHeight: 44, padding: ".5rem 1rem" }}>
            Industries
          </Link>
          <Link to="/plans" className="hidden sm:inline-flex nl-btn-ghost nl-nav-optional" style={{ minHeight: 44, padding: ".5rem 1rem" }}>
            Pricing
          </Link>
          <Link to="/login" className="text-sm font-semibold px-3 py-2 whitespace-nowrap" style={{ color: "var(--nl-fog)" }}>
            Sign in
          </Link>
          <Link to="/plans" className="nl-btn-primary whitespace-nowrap shrink-0" style={{ minHeight: 44, padding: ".55rem 1.1rem" }}>
            Get started <ArrowRight size={15} />
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="nl-footer">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-6 py-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 text-sm">
        <div>
          <div className="nl-h mb-2" style={{ color: "var(--nl-on-dark)" }}>Mind at Ease Solutions</div>
          <p className="leading-relaxed">Books that stay awake, so the owner can sleep. AI-first bookkeeping for small businesses and trades.</p>
        </div>
        <nav aria-label="Product" className="space-y-2">
          <div className="nl-eyebrow mb-3">Product</div>
          <div><Link to="/industries" className="hover:underline">Industries</Link></div>
          <div><Link to="/plans" className="hover:underline">Pricing</Link></div>
          <div><Link to="/login" className="hover:underline">Sign in</Link></div>
        </nav>
        <nav aria-label="Start" className="space-y-2">
          <div className="nl-eyebrow mb-3">Start</div>
          <div><Link to="/plans" className="hover:underline">See plans</Link></div>
          <div><Link to="/industries" className="hover:underline">Find your trade edition</Link></div>
        </nav>
        <nav aria-label="Help" className="space-y-2">
          <div className="nl-eyebrow mb-3">Help</div>
          <div><Link to="/page-not-found" className="hover:underline">Page not found (404)</Link></div>
          <div><Link to="/login" className="hover:underline">Sign in help</Link></div>
        </nav>
      </div>
    </footer>
  );
}

function useCountUp(target, duration = 1200) {
  const [value, setValue] = useState(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches ? target : 0
  );
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setValue(target); return; }
    let raf; const start = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

const money = (n) => "$" + n.toLocaleString("en-US");

/** Living-ledger glass card stack — the Pass 1 hero proof. Figures are
 *  illustrative ledger figures in mono tabular type; they count/reconcile
 *  once on first view and land at final values under reduced motion. */
export function LedgerStack() {
  const cash = useCountUp(48210);
  const inAmt = useCountUp(12940);
  const outAmt = useCountUp(7315);
  const pulse = useCountUp(5625);
  const tax = useCountUp(3210);
  const rows = [
    { label: "Cash position", value: money(cash), tone: "var(--nl-on-dark)" },
    { label: "Money in · this week", value: "+" + money(inAmt), tone: "var(--nl-mint)" },
    { label: "Money out · this week", value: "−" + money(outAmt), tone: "var(--nl-on-dark)" },
    { label: "Profit pulse", value: "+" + money(pulse), tone: "var(--nl-mint)" },
    { label: "Tax forecast · set aside", value: money(tax), tone: "var(--nl-amber)" },
  ];
  return (
    <div className="grid gap-3" aria-label="Ledger preview">
      {rows.map((r, i) => (
        <div key={r.label} className={`nl-glass p-5 flex items-center justify-between gap-4 nl-rise nl-rise-${Math.min(i + 1, 4)}`}>
          <span className="text-sm" style={{ color: "var(--nl-fog)" }}>{r.label}</span>
          <span className="nl-figure text-xl sm:text-2xl font-semibold" style={{ color: r.tone }}>{r.value}</span>
        </div>
      ))}
      <p className="text-xs px-1" style={{ color: "var(--nl-fog)" }}>
        Reconciled tonight · every figure in its ledger column, ready before you are.
      </p>
    </div>
  );
}
