"""Welcome banner: pure helpers for the public new-member welcome ticker.

Privacy law (owner spec, 2026-11-02; trigger rules finalized 2026-11-03):
- Consent alone announces NOBODY. An announcement fires only when a member
  has a banner opt-in on file ("named" / "anonymous") AND a trigger event:
  * FREE announcement — onboarding completed while not yet charged. The
    feed item is tagged ("free": true; the banner shows a "Free member"
    tag next to the display name).
  * PAID announcement — the member's first payment actually COLLECTED.
    A DISTINCT, second announcement (a conversion celebration), tagged
    ("paid": true, never a free tag) — including for members who were
    already free-announced. Direct-paid members get just this one.
- Dedupe is PER ANNOUNCEMENT TYPE: at most one free + one paid
  announcement per member, ever. Repeat events never duplicate a type.
- The default choice is "undecided" = silence.
- "named"     -> celebrate the member's chosen, sanitized display name.
- "anonymous" -> celebrate generically ("a new customer"); nothing identifying.
- "opt_out"   -> no announcement at all. Any existing ones are removed at
  once (owner's ruling for this site; opt-out display is a separate open
  question and is NOT changed here).
- Never expose legal names, emails, phone numbers, or business names. The only
  name that can ever appear is the display name the member typed for this
  purpose, after sanitizing.
- Nothing here reads a plan, tier, or subscription field to decide anything:
  the free/paid distinction comes ONLY from which trigger fired.

No AI calls, no external services: plain string handling only ($0 to run).
"""

# Announcement types (the dedupe key is user + type).
ANNOUNCEMENT_TYPES = ("free", "paid")
import re
import unicodedata

# The only choices a member can make. "undecided" is the pre-choice default.
CHOICES = ("named", "anonymous", "opt_out", "undecided")
DEFAULT_CHOICE = "undecided"

MAX_DISPLAY_NAME = 24          # hard cap: ticker stays slim, abuse stays small
FEED_LIMIT = 20                # announcements returned by the public feed
HISTORY_CAP = 50               # announcements kept in the collection, newest win
CACHE_TTL_SECONDS = 30         # public feed cache lifetime

_TAG_RE = re.compile(r"<[^>]*>")
_EMAILISH_RE = re.compile(r"\S+@\S+\.\S+")
# Mostly-digits strings (phone numbers, account numbers) are not nicknames.
_PHONEISH_RE = re.compile(r"^\+?[\d\s().-]{7,}$")


def sanitize_display_name(raw) -> str:
    """Make a member-chosen display name safe for a public ticker.

    Strips HTML tags and angle brackets, drops control / format characters,
    collapses whitespace, caps the length, and rejects values that look like
    an email address or phone number (returns "" for those and for empties).
    """
    if raw is None:
        return ""
    name = str(raw)
    name = _TAG_RE.sub("", name)
    name = name.replace("<", "").replace(">", "")
    # Drop control (Cc), format (Cf, e.g. zero-width / bidi overrides) and
    # unassigned chars; keep letters, marks, numbers, punctuation, spaces.
    name = "".join(
        ch for ch in name if unicodedata.category(ch) not in ("Cc", "Cf", "Cs")
    )
    name = " ".join(name.split())
    name = name[:MAX_DISPLAY_NAME].strip()
    if not name:
        return ""
    if _EMAILISH_RE.search(name) or _PHONEISH_RE.match(name):
        return ""
    return name


def normalize_choice(raw) -> str:
    """Unknown / missing choices fall back to the private default."""
    choice = str(raw or "").strip().lower()
    return choice if choice in CHOICES else DEFAULT_CHOICE


def build_announcement(user_id: str, choice, display_name, created_at: str,
                       announcement_type: str = "free"):
    """The stored announcement doc for a consenting member, or None.

    Returns None for "opt_out" / "undecided" and for "named" without a
    sanitizable display name (the caller decides: the consent endpoint
    rejects that with a 400; the registration hook falls back to anonymous
    so a signup can never fail over a banner nickname).

    ``announcement_type`` is "free" (onboarding-completed trigger) or
    "paid" (first-payment-collected trigger). ``id`` is derived from the
    user id + type, so a member occupies at most one ticker slot PER
    TYPE — one free + one paid, never two of the same kind.
    """
    if announcement_type not in ANNOUNCEMENT_TYPES:
        announcement_type = "free"
    choice = normalize_choice(choice)
    if choice == "named":
        name = sanitize_display_name(display_name)
        if not name:
            return None
        return {
            "id": f"welcome-{user_id}-{announcement_type}",
            "user_id": user_id,
            "announcement_type": announcement_type,
            "kind": "named",
            "display_name": name,
            "created_at": created_at,
        }
    if choice == "anonymous":
        return {
            "id": f"welcome-{user_id}-{announcement_type}",
            "user_id": user_id,
            "announcement_type": announcement_type,
            "kind": "anonymous",
            "display_name": None,
            "created_at": created_at,
        }
    return None


def public_item(doc: dict) -> dict:
    """What the public feed may show. Deliberately rebuilt field-by-field:
    user_id, and anything else that ever lands on the stored doc, stays
    server-side. Exactly one type marker is exposed: "free": true on
    free-trigger entries, "paid": true on paid-trigger entries (a paid
    item NEVER carries the free marker)."""
    item = {"kind": doc.get("kind"), "created_at": doc.get("created_at")}
    if doc.get("kind") == "named":
        item["display_name"] = doc.get("display_name")
    if doc.get("announcement_type") == "paid":
        item["paid"] = True
    elif doc.get("announcement_type") == "free":
        item["free"] = True
    return item
