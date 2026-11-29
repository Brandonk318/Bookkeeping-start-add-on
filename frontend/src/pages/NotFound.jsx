import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PublicNav, PublicFooter } from "@/components/PublicChrome";

/**
 * 404 shell — Pass 2 secondary marketing surface (gap-closure 2026-11-28).
 * Night-Ledger family only: ink-violet canvas, one glass ledger card,
 * ONE solid ledger-violet action (DESIGN.md §4/§6). Every link goes to a
 * real route (click-through standard): /industries, /plans, /login.
 */
export default function NotFound() {
  return (
    <div className="nl-page">
      <PublicNav />
      <main className="nl-aurora">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-6 py-16 sm:py-24">
          <div className="nl-glass p-8 sm:p-10 max-w-[640px] mx-auto text-center nl-rise">
            <div className="nl-eyebrow mb-4">Error 404</div>
            <h1 className="nl-display text-[32px] sm:text-[42px] mb-4">
              This page isn&rsquo;t in the ledger.
            </h1>
            <p className="text-base sm:text-lg leading-relaxed mb-8" style={{ color: "var(--nl-fog)" }}>
              The page you&rsquo;re looking for was moved, renamed, or never
              posted. Your books are still balanced — pick a page that exists.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/industries" className="nl-btn-primary whitespace-nowrap" style={{ minHeight: 44, padding: ".55rem 1.1rem" }}>
                Find your trade edition <ArrowRight size={15} />
              </Link>
              <Link to="/plans" className="nl-btn-ghost" style={{ minHeight: 44, padding: ".5rem 1rem" }}>
                See plans
              </Link>
              <Link to="/login" className="nl-btn-ghost" style={{ minHeight: 44, padding: ".5rem 1rem" }}>
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
