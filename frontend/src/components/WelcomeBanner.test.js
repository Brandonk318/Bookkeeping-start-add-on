/**
 * Welcome banner frontend tests. FIXTURE names below are test fixtures only.
 * Run: yarn test --watchAll=false src/components/WelcomeBanner.test.js
 */
import { messagesFromItems, messageForItem, PARADE_SITES } from "./WelcomeBanner";
import { welcomeT } from "@/lib/welcomeI18n";

describe("welcome ticker messages", () => {
  test("empty feed -> only the generic line, nobody fabricated", () => {
    expect(messagesFromItems([])).toEqual(["We're happy you're here!"]);
    expect(messagesFromItems(null)).toEqual(["We're happy you're here!"]);
  });

  test("named fixture is celebrated by chosen display name", () => {
    const msgs = messagesFromItems([
      { kind: "named", display_name: "FixtureFan", created_at: "2026-11-02T00:00:00Z" },
    ]);
    expect(msgs[0]).toBe("Welcome to Bookkeeping, FixtureFan!");
  });

  test("anonymous fixture shows generically as a new customer, no name", () => {
    const msgs = messagesFromItems([{ kind: "anonymous", created_at: "2026-11-02T00:00:00Z" }]);
    expect(msgs[0]).toContain("A new customer");
    expect(msgs.join(" ")).not.toContain("FixtureFan");
  });

  test("named and anonymous items get identical generic interleaves", () => {
    const named = messagesFromItems([{ kind: "named", display_name: "A" }]);
    const anon = messagesFromItems([{ kind: "anonymous" }]);
    expect(named[1]).toBe(anon[1]); // same generic interleave for every type
  });
});

describe("free tag + paid template (owner's final trigger rules)", () => {
  test("free named fixture renders the Free member tag next to the name", () => {
    const msg = messageForItem({ kind: "named", display_name: "FixtureFan", free: true });
    expect(msg).toBe("Welcome to Bookkeeping, FixtureFan (Free member)!");
  });

  test("free anonymous fixture renders the Free member tag, no name", () => {
    const msg = messageForItem({ kind: "anonymous", free: true });
    expect(msg).toContain("A new customer");
    expect(msg).toContain("(Free member)");
  });

  test("paid named fixture renders the paid template and NO free tag", () => {
    const msg = messageForItem({ kind: "named", display_name: "FixtureFan", paid: true });
    expect(msg).toBe(
      "FixtureFan just started their paid membership — welcome to the paid circle, referral ready now!"
    );
    expect(msg).not.toContain("Free member");
  });

  test("paid anonymous fixture slots the generic name into the paid template", () => {
    const msg = messageForItem({ kind: "anonymous", paid: true });
    expect(msg).toBe(
      "a new customer just started their paid membership — welcome to the paid circle, referral ready now!"
    );
    expect(msg).not.toContain("Free member");
  });

  test("freeMember / genericName / paidWelcome strings exist", () => {
    expect(welcomeT("freeMember")).toBe("Free member");
    expect(welcomeT("genericName")).toBe("a new customer");
    expect(welcomeT("paidWelcome", { name: "X" })).toContain("paid membership");
  });
});

describe("parade", () => {
  test("all seven empire sites ride, as name-in-badge marks", () => {
    const names = PARADE_SITES.map((s) => s.name);
    expect(names).toEqual([
      "Trade Circle", "Bookkeeping", "AI Office", "Academy",
      "Groundwork", "Groundwork-YEE", "Compliance Finder",
    ]);
    for (const s of PARADE_SITES) expect(s.monogram.length).toBeGreaterThan(0);
  });
});

describe("i18n", () => {
  test("welcomeNamed interpolates and falls back to English", () => {
    expect(welcomeT("welcomeNamed", { name: "FixtureFan" })).toContain("FixtureFan");
    expect(welcomeT("missing-key")).toBe("missing-key");
  });
});
