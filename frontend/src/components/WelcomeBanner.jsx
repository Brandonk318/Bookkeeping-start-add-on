import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { api } from "@/lib/api";
import { welcomeT } from "@/lib/welcomeI18n";
import "./WelcomeBanner.css";

/**
 * Welcome banner: a slim dark ticker with yellow lettering that gently
 * scrolls celebrations of REAL new members who consented to be announced
 * AND hit a trigger (backend: GET /welcome/feed — named with their chosen
 * display name, or anonymous as "a new customer"). Per the owner's final
 * rules, feed items are typed: FREE entries (onboarding completed while
 * uncharged) render with a "Free member" tag next to the name; PAID
 * entries (first payment collected — a distinct conversion celebration,
 * also for members previously free-announced) render the paid-membership
 * template and carry NO free tag. When nobody qualifies yet the ticker
 * shows one generic line only — members are never fabricated.
 *
 * Underneath rides the parade: the empire sites' logos as simple
 * name-in-badge floats (inline SVG monogram badges, no invented artwork).
 *
 * Accessibility: a real pause button (keyboard focusable), animation pauses
 * on hover/focus, prefers-reduced-motion renders a static line, and screen
 * readers get the messages as a plain static list — never the moving track.
 */

export const PARADE_SITES = [
  { name: "Trade Circle", monogram: "TC" },
  { name: "Bookkeeping", sub: "Mind At Ease", monogram: "BK" },
  { name: "AI Office", monogram: "AI" },
  { name: "Academy", monogram: "AC" },
  { name: "Groundwork", monogram: "GW" },
  { name: "Groundwork-YEE", monogram: "YEE" },
  { name: "Compliance Finder", monogram: "CF" },
];

function ParadeBadge({ site, index }) {
  return (
    <figure
      className="wb-float"
      style={{ animationDelay: `${index * 0.45}s` }}
      data-testid={`welcome-parade-${site.monogram.toLowerCase()}`}
    >
      <svg width="46" height="46" viewBox="0 0 46 46" role="img" aria-label={site.name}>
        <circle cx="23" cy="23" r="21" fill="#14171e" stroke="#facc15" strokeWidth="1.6" />
        <circle cx="23" cy="23" r="16.5" fill="none" stroke="#facc15" strokeWidth="0.7" opacity="0.55" />
        <text
          x="23" y="27.5" textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700"
          fontSize={site.monogram.length > 2 ? 10 : 12.5} fill="#facc15"
        >
          {site.monogram}
        </text>
      </svg>
      <figcaption className="wb-float-name">
        {site.name}
        {site.sub ? <span className="wb-float-sub">{site.sub}</span> : null}
      </figcaption>
    </figure>
  );
}

export function messageForItem(item) {
  const named = item.kind === "named" && item.display_name;
  if (item.paid) {
    // Paid conversion celebration: the paid template, with the generic
    // name slotted in for anonymous members. Never a free tag.
    return welcomeT("paidWelcome", {
      name: named ? item.display_name : welcomeT("genericName"),
    });
  }
  if (named) {
    // Free members are tagged right next to their display name.
    return item.free
      ? welcomeT("welcomeNamed", {
          name: `${item.display_name} (${welcomeT("freeMember")})`,
        })
      : welcomeT("welcomeNamed", { name: item.display_name });
  }
  const joined = welcomeT("newCustomer");
  return item.free ? `${joined} (${welcomeT("freeMember")})` : joined;
}

export function messagesFromItems(items) {
  const generic = [welcomeT("happyHere"), welcomeT("everyoneWelcome"), welcomeT("gladHere")];
  if (!items || items.length === 0) return [welcomeT("happyHere")];
  const out = [];
  items.forEach((item, i) => {
    out.push(messageForItem(item));
    out.push(generic[i % generic.length]);
  });
  return out;
}

export default function WelcomeBanner() {
  const [items, setItems] = useState(null);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const trackRef = useRef(null);

  useEffect(() => {
    let live = true;
    api
      .get("/welcome/feed")
      .then((d) => { if (live) setItems(d.items || []); })
      .catch(() => { if (live) setItems([]); });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener?.("change", apply);
    return () => mq.removeEventListener?.("change", apply);
  }, []);

  const messages = useMemo(() => messagesFromItems(items), [items]);
  const scrolling = !reducedMotion && !paused && messages.length > 0;
  // One pass of the track must be wide enough to loop seamlessly; repeat
  // the message set so short lists still fill wide screens.
  const loopSet = useMemo(() => {
    const reps = Math.max(2, Math.ceil(8 / Math.max(1, messages.length)));
    return Array.from({ length: reps }, () => messages).flat();
  }, [messages]);

  return (
    <div className="wb-root" data-testid="welcome-banner">
      <section className="wb-ticker" aria-label={welcomeT("region")}>
        {/* Screen readers: the welcomes as a plain, static list. */}
        <ul className="wb-sr-only">
          {messages.map((m, i) => <li key={i}>{m}</li>)}
        </ul>

        <div className="wb-viewport" aria-hidden="true">
          {reducedMotion ? (
            <div className="wb-static">
              <span className="wb-msg">{messages[0]}</span>
            </div>
          ) : (
            <div
              ref={trackRef}
              className={`wb-track ${scrolling ? "wb-track-moving" : "wb-track-paused"}`}
            >
              {[0, 1].map((half) => (
                <span className="wb-half" key={half}>
                  {loopSet.map((m, i) => (
                    <span className="wb-msg" key={`${half}-${i}`}>
                      <span className="wb-star">★</span> {m}
                    </span>
                  ))}
                </span>
              ))}
            </div>
          )}
        </div>

        {!reducedMotion && (
          <button
            type="button"
            className="wb-pause"
            data-testid="welcome-banner-pause"
            aria-pressed={paused}
            aria-label={paused ? welcomeT("resume") : welcomeT("pause")}
            title={paused ? welcomeT("resume") : welcomeT("pause")}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? <Play size={12} /> : <Pause size={12} />}
          </button>
        )}
      </section>

      <div className="wb-parade" role="group" aria-label={welcomeT("parade")}>
        <span className="wb-parade-label">{welcomeT("parade")}</span>
        <div className="wb-floats">
          {PARADE_SITES.map((s, i) => <ParadeBadge key={s.name} site={s} index={i} />)}
        </div>
      </div>
    </div>
  );
}
