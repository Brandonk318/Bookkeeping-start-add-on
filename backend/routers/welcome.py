"""Welcome banner: public feed + the member's banner consent choice.

Trigger model (owner's final rules, 2026-11-03):
- Consent alone announces NOBODY. An announcement needs BOTH an opt-in on
  file ("named" / "anonymous") AND a trigger event:
  * FREE — onboarding completed while not yet charged
    (``note_onboarding_completed``, hooked from the setup checklist in
    routers/edition.py). Feed items carry "free": true.
  * PAID — the member's first payment actually COLLECTED
    (``note_payment_collected``). Feed items carry "paid": true and no
    free marker. This is a DISTINCT second announcement: a member who
    was free-announced gets the paid one too when they convert.
- Dedupe is per announcement type: max one free + one paid per member.
- Registration creates NO announcement by itself. The default choice is
  "undecided" (private). A registration request MAY carry the choice
  inline (welcome_choice / welcome_display_name) when the signup form
  asked the question first; that is the same consent, given at signup
  time — it still announces nothing until a trigger fires.
- Choosing "opt_out" (at any time, including later in Settings) deletes
  the member's announcements immediately. On this site opt-out = no
  announcement at all (owner's separate open question — unchanged).
- The feed is public (the ticker sits near the top of the site for every
  visitor), capped, cached in-process for a few seconds, and contains only
  sanitized display names or anonymous markers — never emails, legal or
  business names, or user ids.
"""
import logging
import time
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from db import db
from lib.auth import get_current_user
from lib.base import now_iso
from lib.welcome_banner import (
    CACHE_TTL_SECONDS, FEED_LIMIT, HISTORY_CAP,
    build_announcement, normalize_choice, public_item, sanitize_display_name,
)

logger = logging.getLogger("welcome_banner")

router = APIRouter(prefix="/welcome", tags=["welcome"])

# In-process feed cache: the ticker polls this on every page load, and the
# answer changes at most when somebody joins AND consents. {at, items}
_cache = {"at": 0.0, "items": None}


def _invalidate_cache():
    _cache["at"] = 0.0
    _cache["items"] = None


async def _trim_history():
    """Keep only the newest HISTORY_CAP announcements."""
    total = await db.welcome_announcements.count_documents({})
    excess = total - HISTORY_CAP
    if excess <= 0:
        return
    oldest = await (
        db.welcome_announcements.find({}, {"_id": 0, "id": 1})
        .sort("created_at", 1)
        .limit(excess)
        .to_list(excess)
    )
    ids = [d["id"] for d in oldest if d.get("id")]
    if ids:
        await db.welcome_announcements.delete_many({"id": {"$in": ids}})


async def record_announcement(user_id: str, choice, display_name,
                              announcement_type: str = "free",
                              created_at: str = None):
    """Create/refresh the announcement of ONE type for a consenting member.

    Deduped per type by construction: the doc id and the lookup both key
    on (user, type), so a member holds at most one free and one paid
    announcement. Returns the stored doc or None (opt-out / undecided /
    named-without-a-usable-name)."""
    doc = build_announcement(user_id, choice, display_name,
                             created_at or now_iso(), announcement_type)
    if doc is None:
        # "named" with an unusable nickname at signup time falls back to an
        # anonymous celebration rather than failing or leaking the raw value.
        if normalize_choice(choice) == "named":
            doc = build_announcement(user_id, "anonymous", None,
                                     created_at or now_iso(), announcement_type)
        if doc is None:
            return None
    await db.welcome_announcements.update_one(
        {"user_id": user_id, "announcement_type": announcement_type},
        {"$set": doc}, upsert=True)
    await _trim_history()
    _invalidate_cache()
    return doc


async def remove_announcement(user_id: str):
    """Remove ALL of a member's announcements (both types)."""
    await db.welcome_announcements.delete_many({"user_id": user_id})
    _invalidate_cache()


async def _sync_announcements(user_id: str):
    """Make the ticker match the member's consent + trigger state.

    Creates whichever announcements the recorded triggers entitle the
    member to (at most one free + one paid), and refreshes the kind /
    display name on existing ones when the member's choice changed —
    preserving each announcement's type and original created_at, so a
    choice change is never a second announcement. Returns the list of
    announcement docs now live for the member."""
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        return []
    choice = normalize_choice(user.get("welcome_banner_choice"))
    if choice not in ("named", "anonymous"):
        return []
    name = user.get("welcome_display_name")
    onboarded_at = user.get("welcome_onboarding_completed_at")
    paid_at = user.get("welcome_payment_collected_at")
    # Free eligibility (owner rule): onboarding completed WHILE NOT YET
    # CHARGED. Both trigger stamps are ISO strings from now_iso(), so a
    # plain string compare is a time compare.
    free_due = bool(onboarded_at) and (not paid_at or onboarded_at <= paid_at)
    paid_due = bool(paid_at)

    existing = {}
    cursor = db.welcome_announcements.find({"user_id": user_id}, {"_id": 0})
    rows = await cursor.to_list(4) if hasattr(cursor, "to_list") else []
    for row in rows:
        existing[row.get("announcement_type")] = row

    live = []
    for atype, due in (("free", free_due), ("paid", paid_due)):
        prior = existing.get(atype)
        if prior is not None:
            # Refresh kind/name in place if the choice changed; type and
            # created_at are preserved — this is the SAME announcement.
            if prior.get("kind") != choice or (
                    choice == "named"
                    and prior.get("display_name") != sanitize_display_name(name)):
                doc = await record_announcement(
                    user_id, choice, name, atype,
                    created_at=prior.get("created_at"))
                live.append(doc or prior)
            else:
                live.append(prior)
        elif due:
            doc = await record_announcement(user_id, choice, name, atype)
            if doc is not None:
                live.append(doc)
    return live


async def note_onboarding_completed(user: dict):
    """FREE trigger (owner rules, 2026-11-03).

    Hooked from the closest real onboarding-completion signal in this
    codebase: ``routers.edition.setup_checklist`` (GET /edition/checklist)
    returning ``complete=True`` — every niche-pack setup-checklist item's
    live-data check passing. That endpoint computes completion on read
    (there is no persisted onboarding-finished event anywhere in this
    codebase), so this hook is called from there whenever it reports
    complete; the stamp + per-type dedupe make repeat calls no-ops.

    Announces (free-tagged) only if an opt-in is on file AND the member
    has not been charged before completing onboarding."""
    user_id = user["id"]
    if not user.get("welcome_onboarding_completed_at"):
        await db.users.update_one(
            {"id": user_id},
            {"$set": {"welcome_onboarding_completed_at": now_iso()}})
    return await _sync_announcements(user_id)


async def note_payment_collected(user_id: str):
    """PAID trigger (owner rules, 2026-11-03): a member's first payment
    has actually been COLLECTED. Announces (paid-tagged, never
    free-tagged) if an opt-in is on file — including as a distinct second
    announcement for members already free-announced. Repeat calls are
    no-ops (one paid announcement per member, ever).

    ⚠️ HONEST GAP — NOT YET CALLED FROM ANYWHERE: this codebase has NO
    live member-payment-collected event to hook. The member-subscription
    Stripe stack that would provide one — routers/payments.py
    ``stripe_webhook`` routing subscription/invoice events into
    routers/billing.py ``handle_billing_event`` (invoice.payment_succeeded
    / subscription activation) — is ORPHANED code: it is not registered
    in server.py and does not even import in this tree (it references
    lib.db, lib.stripe_resources, a models package and lib.auth.Principal,
    none of which exist here). The only wired Stripe flow,
    routers/portal.py, is members' CUSTOMERS paying the member's
    invoices — not a membership payment, so it must not announce.
    Intended call site, once that billing stack is wired for real:
    payments.stripe_webhook / billing.handle_billing_event, on the
    invoice-paid / first-subscription-payment event, passing the
    workspace owner's user id. Do NOT fake an event before then."""
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if user is not None and not user.get("welcome_payment_collected_at"):
        # Stamp only the FIRST collected payment; repeats keep the
        # original stamp (and the per-type dedupe keeps one paid item).
        await db.users.update_one(
            {"id": user_id},
            {"$set": {"welcome_payment_collected_at": now_iso()}})
    return await _sync_announcements(user_id)


async def apply_choice(user: dict, choice, display_name):
    """Persist a member's banner choice and make the ticker match it NOW.

    Used by the consent endpoint and by the registration hook. Consent
    alone announces nothing: announcements appear only for triggers
    already recorded (or when a trigger fires later). Opt-out /
    back-to-undecided deletes every announcement in the same request.
    Returns the effective (choice, display_name) stored on the user."""
    choice = normalize_choice(choice)
    name = sanitize_display_name(display_name) if choice == "named" else None
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"welcome_banner_choice": choice,
                  "welcome_display_name": name}})
    if choice in ("named", "anonymous"):
        await _sync_announcements(user["id"])
    else:
        # opt_out AND back-to-undecided both mean: nothing public, right now.
        await remove_announcement(user["id"])
    return choice, name


@router.get("/feed")
async def feed():
    """Public welcome ticker feed. Real, consented announcements only —
    when there are none, the list is empty and the frontend shows the
    parade plus a generic "We're happy you're here" line. Nothing is
    ever fabricated here."""
    now = time.monotonic()
    if _cache["items"] is not None and now - _cache["at"] < CACHE_TTL_SECONDS:
        return {"items": _cache["items"], "cached": True}
    rows = await (
        db.welcome_announcements.find({}, {"_id": 0})
        .sort("created_at", -1)
        .limit(FEED_LIMIT)
        .to_list(FEED_LIMIT)
    )
    items = [public_item(r) for r in rows]
    _cache["at"] = now
    _cache["items"] = items
    return {"items": items, "cached": False}


@router.get("/consent")
async def get_consent(user: dict = Depends(get_current_user)):
    choice = normalize_choice(user.get("welcome_banner_choice"))
    announced = await db.welcome_announcements.find_one(
        {"user_id": user["id"]}, {"_id": 0, "id": 1})
    return {
        "choice": choice,
        "display_name": user.get("welcome_display_name"),
        "announced": announced is not None,
    }


class ConsentBody(BaseModel):
    choice: str = Field(..., max_length=16)
    display_name: Optional[str] = Field(default=None, max_length=64)


@router.put("/consent")
async def put_consent(body: ConsentBody, user: dict = Depends(get_current_user)):
    choice = normalize_choice(body.choice)
    if body.choice.strip().lower() not in ("named", "anonymous", "opt_out", "undecided"):
        raise HTTPException(status_code=400, detail="Unknown banner choice")
    if choice == "named" and not sanitize_display_name(body.display_name):
        raise HTTPException(
            status_code=400,
            detail="Please pick a display name without links, emails, or phone numbers.")
    choice, name = await apply_choice(user, choice, body.display_name)
    try:
        await db.audit_log.insert_one({
            "id": f"welcome-consent-{user['id']}-{int(time.time())}",
            "tenant_id": user.get("tenant_id"), "actor_id": user["id"],
            "actor_name": user.get("name"), "actor_role": user.get("role"),
            "action": "welcome_banner.consent", "entity": "user",
            "entity_id": user["id"], "details": {"choice": choice},
            "created_at": now_iso(),
        })
    except Exception as e:  # audit must never block a privacy choice
        logger.warning(f"welcome consent audit skipped: {e}")
    state = await get_consent(user={**user, "welcome_banner_choice": choice,
                                    "welcome_display_name": name})
    return state
