import test from "node:test";
import assert from "node:assert/strict";
import { listingsDueForRecheck } from "../lib/listingRecheck.js";
import { STALE_AFTER_DAYS } from "../lib/listingTrust.js";

const today = "2026-12-10";
const base = { approvalStatus: "approved", status: "active", isDemo: false, deadline: null, verifiedAt: "2026-12-01", organization: "Org" };
const row = (id, extra = {}) => ({ ...base, id, title: `Listing ${id}`, ...extra });
const ids = (rows) => rows.map((r) => r.id);

test("a real, public listing nobody has checked is due, and a recently checked one is not", () => {
  const out = listingsDueForRecheck([row("a", { verifiedAt: null }), row("b", { verifiedAt: "2026-12-01" })], today);
  assert.deepEqual(out, [{ id: "a", title: "Listing a", organization: "Org", reason: "never", daysSince: null }]);
});

test("a listing is due once its last check is more than the stale limit ago, and not before", () => {
  const dayBefore = (n) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 86400000).toISOString().slice(0, 10);
  assert.deepEqual(ids(listingsDueForRecheck([row("x", { verifiedAt: dayBefore(STALE_AFTER_DAYS) })], today)), []);
  const due = listingsDueForRecheck([row("y", { verifiedAt: dayBefore(STALE_AFTER_DAYS + 1) })], today);
  assert.deepEqual(due.map((r) => [r.id, r.reason, r.daysSince]), [["y", "stale", STALE_AFTER_DAYS + 1]]);
});

test("demo listings never need checking, and listings the public cannot see are left out", () => {
  const rows = [
    row("demo", { isDemo: true, verifiedAt: null }),
    row("pending", { approvalStatus: "pending", verifiedAt: null }),
    row("rejected", { approvalStatus: "rejected", verifiedAt: null }),
    row("archived", { status: "archived", verifiedAt: null }),
    row("expired", { deadline: "2026-12-01", verifiedAt: null }),
    row("rolling", { deadline: null, verifiedAt: null }),
    row("filled", { status: "filled", verifiedAt: null }),
    row("today", { deadline: today, verifiedAt: null }),
  ];
  assert.deepEqual(ids(listingsDueForRecheck(rows, today)).sort(), ["filled", "rolling", "today"]);
});

test("never-checked listings come first, then the longest-unchecked; ties keep a steady order", () => {
  const rows = [row("m", { verifiedAt: "2026-08-01" }), row("n", { verifiedAt: "2026-06-01" }), row("p", { verifiedAt: null }), row("o", { verifiedAt: null })];
  assert.deepEqual(ids(listingsDueForRecheck(rows, today)), ["o", "p", "n", "m"]);
});

test("dates can be Dates or text, and bad input never throws", () => {
  assert.deepEqual(ids(listingsDueForRecheck([row("d", { verifiedAt: new Date("2026-01-05T00:00:00Z") })], today)), ["d"]);
  assert.deepEqual(ids(listingsDueForRecheck([row("e", { verifiedAt: "not a date" })], today)), ["e"]); // unreadable counts as never checked
  assert.deepEqual(ids(listingsDueForRecheck([row("f", { verifiedAt: "2027-01-01" })], today)), ["f"]); // a date in the future cannot be trusted
  for (const bad of [undefined, null, [null], [{}], "x"]) assert.ok(Array.isArray(listingsDueForRecheck(bad, today)));
  assert.deepEqual(listingsDueForRecheck([row("g")], "not a date"), []); // no usable "today": say nothing rather than guess
});
