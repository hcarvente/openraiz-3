import test from "node:test";
import assert from "node:assert/strict";
import { STALE_AFTER_DAYS, listingTrustState } from "../lib/listingTrust.js";
import { serializeOpportunity } from "../lib/serializeOpportunity.js";

const TODAY = "2026-12-07";

test("a demo listing is always labelled demo, even if it has a verified date", () => {
  assert.deepEqual(listingTrustState({ isDemo: true, verifiedAt: null }, TODAY), { state: "demo", verifiedAt: null, stale: false });
  assert.equal(listingTrustState({ isDemo: true, verifiedAt: "2026-12-01" }, TODAY).state, "demo");
});

test("a real listing with a recent verified date is verified and not stale", () => {
  assert.deepEqual(listingTrustState({ isDemo: false, verifiedAt: "2026-12-01" }, TODAY), { state: "verified", verifiedAt: "2026-12-01", stale: false });
  assert.deepEqual(listingTrustState({ isDemo: false, verifiedAt: TODAY }, TODAY), { state: "verified", verifiedAt: TODAY, stale: false });
});

test("a verified date older than the limit is marked stale", () => {
  assert.equal(STALE_AFTER_DAYS, 90);
  assert.equal(listingTrustState({ isDemo: false, verifiedAt: "2026-09-08" }, TODAY).stale, false); // exactly 90 days
  assert.equal(listingTrustState({ isDemo: false, verifiedAt: "2026-09-07" }, TODAY).stale, true); // 91 days
  assert.equal(listingTrustState({ isDemo: false, verifiedAt: "2026-09-07" }, TODAY).state, "verified");
});

test("a real listing with no usable verified date is unverified", () => {
  for (const verifiedAt of [null, undefined, "", "soon", "2026-13-40", "2026-12-08"]) {
    assert.deepEqual(listingTrustState({ isDemo: false, verifiedAt }, TODAY), { state: "unverified", verifiedAt: null, stale: false }, String(verifiedAt));
  }
});

test("a missing listing or a missing today is treated as unverified, never as verified", () => {
  assert.equal(listingTrustState(null, TODAY).state, "unverified");
  assert.equal(listingTrustState({ isDemo: false, verifiedAt: "2026-12-01" }, undefined).state, "unverified");
});

test("the serializer sends the verified date as a plain date, and null when there is none", () => {
  const base = { datePosted: new Date("2026-10-01T00:00:00Z"), deadline: null, eventDate: null, lastUpdated: new Date("2026-10-02T00:00:00Z"), createdAt: new Date("2026-10-01T10:00:00Z") };
  assert.equal(serializeOpportunity({ ...base, verifiedAt: new Date("2026-12-01T00:00:00Z") }).verifiedAt, "2026-12-01");
  assert.equal(serializeOpportunity({ ...base, verifiedAt: null }).verifiedAt, null);
});
