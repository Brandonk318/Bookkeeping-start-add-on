"""Welcome banner tests: privacy, consent, triggers, per-type dedupe, feed
shape (owner's final trigger rules, 2026-11-03: consent alone announces
nobody; FREE fires on onboarding-completed-while-uncharged and is tagged
free; PAID fires on first collected payment, is a distinct second
announcement tagged paid, max one of each type per member).

Self-contained unit tests — an in-memory fake stands in for Mongo, so these
run without a server or database. Fixture members below are TEST FIXTURES,
clearly labeled; production code never invents members.
Run: python -m pytest tests/test_welcome_banner.py -n 0
"""
import asyncio
import os
import sys

os.environ.setdefault("MONGO_URL", "mongodb://localhost:27017")
os.environ.setdefault("DB_NAME", "welcome_banner_test")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from lib.welcome_banner import (  # noqa: E402
    FEED_LIMIT, HISTORY_CAP, build_announcement, normalize_choice,
    public_item, sanitize_display_name,
)
from routers import welcome  # noqa: E402


# ---------------- tiny async fake for the two collections we touch ----------
def _matches(doc, filt):
    for k, v in (filt or {}).items():
        if isinstance(v, dict) and "$in" in v:
            if doc.get(k) not in v["$in"]:
                return False
        elif doc.get(k) != v:
            return False
    return True


class _Cursor:
    def __init__(self, docs):
        self._docs = list(docs)

    def sort(self, key, direction=1):
        self._docs.sort(key=lambda d: d.get(key) or "", reverse=direction < 0)
        return self

    def limit(self, n):
        self._docs = self._docs[:n]
        return self

    async def to_list(self, n=None):
        return [dict(d) for d in self._docs[: n if n else len(self._docs)]]


class FakeCollection:
    def __init__(self):
        self.docs = []

    def find(self, filt=None, projection=None):
        return _Cursor([d for d in self.docs if _matches(d, filt)])

    async def find_one(self, filt=None, projection=None):
        for d in self.docs:
            if _matches(d, filt):
                return dict(d)
        return None

    async def insert_one(self, doc):
        self.docs.append(dict(doc))

    async def update_one(self, filt, update, upsert=False):
        for d in self.docs:
            if _matches(d, filt):
                d.update(update.get("$set", {}))
                return type("R", (), {"matched_count": 1})()
        if upsert:
            self.docs.append(dict(update.get("$set", {})))
            return type("R", (), {"matched_count": 0})()
        return type("R", (), {"matched_count": 0})()

    async def delete_many(self, filt):
        self.docs = [d for d in self.docs if not _matches(d, filt)]

    async def count_documents(self, filt):
        return len([d for d in self.docs if _matches(d, filt)])


class FakeDB:
    def __init__(self):
        self.welcome_announcements = FakeCollection()
        self.users = FakeCollection()
        self.audit_log = FakeCollection()


def run(coro):
    return asyncio.new_event_loop().run_until_complete(coro)


def fresh_db(monkeypatch):
    fake = FakeDB()
    monkeypatch.setattr(welcome, "db", fake)
    welcome._invalidate_cache()
    return fake


# FIXTURE members (test data only — not real people, never shipped as content)
FIXTURE_FREE = {"id": "fixture-free-1", "tenant_id": "t1", "name": "Fixture Free",
                "email": "fixture-free@example.invalid", "role": "owner"}
FIXTURE_PAID = {"id": "fixture-paid-1", "tenant_id": "t1", "name": "Fixture Paid",
                "email": "fixture-paid@example.invalid", "role": "owner",
                "plan": "paid", "subscription_status": "active"}


# ---------------- sanitizing / nickname safety ------------------------------
class TestSanitize:
    def test_strips_html_and_controls(self):
        assert sanitize_display_name("<b>Bold</b>\x00Name") == "BoldName"
        assert sanitize_display_name("<script>alert(1)</script>") == "alert(1)"

    def test_length_cap(self):
        assert len(sanitize_display_name("x" * 100)) == 24

    def test_rejects_email_and_phone(self):
        assert sanitize_display_name("me@example.com") == ""
        assert sanitize_display_name("+1 (555) 123-4567") == ""
        assert sanitize_display_name("5551234567") == ""

    def test_plain_nickname_survives(self):
        assert sanitize_display_name("  Builder   Mike ") == "Builder Mike"
        assert sanitize_display_name("") == ""
        assert sanitize_display_name(None) == ""


# ---------------- choice handling -------------------------------------------
class TestChoices:
    def test_default_is_undecided_and_private(self):
        assert normalize_choice(None) == "undecided"
        assert normalize_choice("garbage") == "undecided"
        assert build_announcement("u1", "undecided", "Name", "2026-11-02") is None

    def test_opt_out_builds_nothing(self):
        assert build_announcement("u1", "opt_out", "Name", "2026-11-02") is None

    def test_anonymous_carries_no_name(self):
        doc = build_announcement("u1", "anonymous", "Real Legal Name", "2026-11-02")
        assert doc["kind"] == "anonymous"
        assert doc["display_name"] is None

    def test_named_carries_only_sanitized_display_name(self):
        doc = build_announcement("u1", "named", "<i>Fixture</i>Fan", "2026-11-02")
        assert doc["display_name"] == "FixtureFan"

    def test_named_without_usable_name_builds_nothing(self):
        assert build_announcement("u1", "named", "a@b.com", "2026-11-02") is None

    def test_public_item_never_leaks_ids_or_contacts(self):
        doc = build_announcement("user-secret-id", "named", "FixtureFan", "2026-11-02")
        item = public_item(doc)
        # Default announcement type is "free", so the free marker is the
        # only type field exposed — no ids, emails, or internals.
        assert set(item) == {"kind", "display_name", "created_at", "free"}
        assert item["free"] is True
        assert "user-secret-id" not in str(item)

    def test_paid_public_item_carries_paid_marker_and_no_free(self):
        doc = build_announcement("u1", "named", "FixtureFan", "2026-11-03",
                                 announcement_type="paid")
        item = public_item(doc)
        assert item["paid"] is True
        assert "free" not in item
        assert doc["id"] != build_announcement(
            "u1", "named", "FixtureFan", "2026-11-03")["id"]  # per-type ids


# ---------------- consent flow against the fake DB ---------------------------
def _register_and_consent(fake, user, choice="named", name="FixtureFan"):
    run(fake.users.insert_one(dict(user)))
    run(welcome.apply_choice(user, choice, name))


class TestConsentFlow:
    def test_no_announcement_until_chosen(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        # Registration alone (no choice made) => the feed stays empty.
        assert run(welcome.feed())["items"] == []
        assert fake.welcome_announcements.docs == []

    def test_named_then_opt_out_removes_immediately(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_FREE)
        run(welcome.note_onboarding_completed(FIXTURE_FREE))
        items = run(welcome.feed())["items"]
        assert items and items[0]["display_name"] == "FixtureFan"
        assert items[0]["free"] is True
        # Later opt-out honored at once.
        run(welcome.apply_choice(FIXTURE_FREE, "opt_out", None))
        welcome._invalidate_cache()
        assert run(welcome.feed())["items"] == []
        user = run(fake.users.find_one({"id": FIXTURE_FREE["id"]}))
        assert user["welcome_banner_choice"] == "opt_out"

    def test_anonymous_shows_no_identifying_fields(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_FREE, choice="anonymous", name=None)
        run(welcome.note_onboarding_completed(FIXTURE_FREE))
        item = run(welcome.feed())["items"][0]
        assert item["kind"] == "anonymous"
        assert item["free"] is True and "paid" not in item
        assert "display_name" not in item
        assert FIXTURE_FREE["email"] not in str(item)
        assert FIXTURE_FREE["name"] not in str(item)

    def test_dedupe_is_per_announcement_type(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_FREE)
        for _ in range(3):  # repeat onboarding completions / choices
            run(welcome.note_onboarding_completed(FIXTURE_FREE))
        assert len(fake.welcome_announcements.docs) == 1  # one free
        for _ in range(3):  # repeat payment events
            run(welcome.note_payment_collected(FIXTURE_FREE["id"]))
        assert len(fake.welcome_announcements.docs) == 2  # + one paid
        assert len(run(welcome.feed())["items"]) == 2

    def test_free_tagged_paid_untagged_same_otherwise(self, monkeypatch):
        # Owner rule (2026-11-03): the free/paid difference in the feed is
        # ONLY the type marker — everything else about the shape is equal,
        # and no plan/tier/card data appears anywhere.
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_FREE, name="FreeFixture")
        run(welcome.note_onboarding_completed(FIXTURE_FREE))
        _register_and_consent(fake, FIXTURE_PAID, name="PaidFixture")
        run(welcome.note_payment_collected(FIXTURE_PAID["id"]))
        items = {i["display_name"]: i for i in run(welcome.feed())["items"]}
        assert len(items) == 2
        free_item, paid_item = items["FreeFixture"], items["PaidFixture"]
        assert free_item["free"] is True and "paid" not in free_item
        assert paid_item["paid"] is True and "free" not in paid_item
        assert set(free_item) - {"free"} == set(paid_item) - {"paid"} \
            == {"kind", "display_name", "created_at"}
        stored = str(items)
        assert "subscription" not in stored and "card" not in stored
        assert "'plan'" not in stored and "tier" not in stored

    def test_feed_capped_and_history_capped(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        for i in range(HISTORY_CAP + 10):
            run(welcome.record_announcement(f"fixture-{i}", "anonymous", None))
        assert len(fake.welcome_announcements.docs) == HISTORY_CAP
        welcome._invalidate_cache()
        assert len(run(welcome.feed())["items"]) == FEED_LIMIT

    def test_feed_is_cached(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_FREE, choice="anonymous", name=None)
        run(welcome.note_onboarding_completed(FIXTURE_FREE))
        first = run(welcome.feed())
        second = run(welcome.feed())
        assert first["cached"] is False and second["cached"] is True
        assert first["items"] == second["items"]


# ---------------- trigger rules (owner's final model, 2026-11-03) -------------
class TestTriggers:
    def test_consent_without_trigger_no_announcement(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_FREE, choice="named")
        _register_and_consent(fake, FIXTURE_PAID, choice="anonymous", name=None)
        assert fake.welcome_announcements.docs == []
        assert run(welcome.feed())["items"] == []

    def test_onboarding_without_consent_then_consent_announces_free(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        run(fake.users.insert_one(dict(FIXTURE_FREE)))
        # Trigger fires first, no opt-in on file yet => still silence.
        run(welcome.note_onboarding_completed(FIXTURE_FREE))
        assert fake.welcome_announcements.docs == []
        # Consent arrives later; the recorded trigger now announces (free).
        run(welcome.apply_choice(FIXTURE_FREE, "named", "FixtureFan"))
        items = run(welcome.feed())["items"]
        assert len(items) == 1 and items[0]["free"] is True

    def test_payment_without_consent_no_announcement_then_consent_paid(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        run(fake.users.insert_one(dict(FIXTURE_FREE)))
        run(welcome.note_payment_collected(FIXTURE_FREE["id"]))
        assert fake.welcome_announcements.docs == []
        run(welcome.apply_choice(FIXTURE_FREE, "anonymous", None))
        items = run(welcome.feed())["items"]
        assert len(items) == 1
        assert items[0]["paid"] is True and "free" not in items[0]
        assert items[0]["kind"] == "anonymous"

    def test_onboarding_completed_uncharged_announced_with_free_tag(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_FREE)
        run(welcome.note_onboarding_completed(FIXTURE_FREE))
        items = run(welcome.feed())["items"]
        assert len(items) == 1
        assert items[0]["free"] is True and "paid" not in items[0]
        assert items[0]["display_name"] == "FixtureFan"

    def test_payment_collected_announced_without_free_tag(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_PAID)
        run(welcome.note_payment_collected(FIXTURE_PAID["id"]))
        items = run(welcome.feed())["items"]
        assert len(items) == 1
        assert items[0]["paid"] is True and "free" not in items[0]

    def test_free_then_pays_two_announcements(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_FREE)
        run(welcome.note_onboarding_completed(FIXTURE_FREE))
        run(welcome.note_payment_collected(FIXTURE_FREE["id"]))
        assert len(fake.welcome_announcements.docs) == 2
        items = run(welcome.feed())["items"]
        assert len(items) == 2
        kinds = sorted("paid" if i.get("paid") else "free" for i in items)
        assert kinds == ["free", "paid"]
        for i in items:  # a paid item never carries the free tag
            assert not (i.get("paid") and i.get("free"))

    def test_repeat_payment_events_still_one_paid(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_PAID)
        for _ in range(3):
            run(welcome.note_payment_collected(FIXTURE_PAID["id"]))
        assert len(fake.welcome_announcements.docs) == 1
        assert run(welcome.feed())["items"][0]["paid"] is True

    def test_direct_paid_one_paid_only(self, monkeypatch):
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_PAID)
        run(welcome.note_payment_collected(FIXTURE_PAID["id"]))
        items = run(welcome.feed())["items"]
        assert len(items) == 1 and items[0]["paid"] is True

    def test_onboarding_after_payment_is_not_free(self, monkeypatch):
        # Onboarding completed only AFTER being charged => no free entry;
        # the paid announcement is the member's only one.
        fake = fresh_db(monkeypatch)
        _register_and_consent(fake, FIXTURE_PAID)
        run(welcome.note_payment_collected(FIXTURE_PAID["id"]))
        run(welcome.note_onboarding_completed(FIXTURE_PAID))
        items = run(welcome.feed())["items"]
        assert len(items) == 1 and items[0]["paid"] is True
