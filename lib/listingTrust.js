// How far a visitor can trust what a listing says, worked out from two facts: is it a fictional demo listing, and when did
// a person last check it against its source. Plain JavaScript with no imports, so it is easy to test.
//
//   demo        a fictional sample listing (placeholder organization and link), whatever else is set
//   verified    a person checked it on `verifiedAt`; `stale` is true when that was more than STALE_AFTER_DAYS ago
//   unverified  a real listing nobody has marked as checked yet (or its date is missing, unreadable or in the future)
//
// `today` is "YYYY-MM-DD" and is passed in (not read from the clock) so the answer is the same for the same inputs.
export const STALE_AFTER_DAYS = 90;

const DAY_MS = 24 * 60 * 60 * 1000;

function toDay(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time) || new Date(time).toISOString().slice(0, 10) !== value) return null; // rejects 2026-13-40
  return time;
}

export function listingTrustState(listing, today) {
  if (listing?.isDemo === true) return { state: "demo", verifiedAt: null, stale: false };
  const verified = toDay(listing?.verifiedAt);
  const now = toDay(today);
  if (verified === null || now === null || verified > now) return { state: "unverified", verifiedAt: null, stale: false };
  return { state: "verified", verifiedAt: listing.verifiedAt, stale: Math.round((now - verified) / DAY_MS) > STALE_AFTER_DAYS };
}
