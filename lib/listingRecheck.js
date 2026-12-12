// Which listings an admin should check again. Worked out from the listings already loaded, so it can be tested without a database.
// A listing is "due" when it is public right now (approved, not archived, deadline not passed), is a real listing (the fictional demo
// ones never need checking), and either nobody has ever marked it as checked or the last check was more than STALE_AFTER_DAYS ago
// (the same limit the public "may be out of date" label uses). Plain JavaScript, relative imports only.
import { listingTrustState, STALE_AFTER_DAYS } from "./listingTrust.js";
import { isPublicOpportunity } from "./opportunityVisibility.js";

const DAY_MS = 24 * 60 * 60 * 1000;

// "YYYY-MM-DD" from a Date or from text; null when there is none.
function dayOf(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  return typeof value === "string" && value.trim() !== "" ? value.trim().slice(0, 10) : null;
}

// `listings`: rows with id, title, organization, isDemo, verifiedAt, approvalStatus, status and deadline. `today`: "YYYY-MM-DD".
// Returns [{ id, title, organization, reason: "never" | "stale", daysSince }], never-checked first, then the longest-unchecked.
export function listingsDueForRecheck(listings, today) {
  if (!Array.isArray(listings) || typeof today !== "string" || Number.isNaN(Date.parse(`${today}T00:00:00Z`))) return [];
  const due = [];
  for (const listing of listings) {
    if (!listing || typeof listing !== "object" || !isPublicOpportunity(listing, today)) continue;
    const trust = listingTrustState({ isDemo: listing.isDemo, verifiedAt: dayOf(listing.verifiedAt) }, today);
    if (trust.state === "demo") continue;
    const base = { id: listing.id, title: listing.title, organization: listing.organization };
    if (trust.state === "unverified") due.push({ ...base, reason: "never", daysSince: null });
    else if (trust.stale) due.push({ ...base, reason: "stale", daysSince: Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${trust.verifiedAt}T00:00:00Z`)) / DAY_MS) });
  }
  return due.sort((a, b) => (a.reason === b.reason ? 0 : a.reason === "never" ? -1 : 1) || (b.daysSince ?? 0) - (a.daysSince ?? 0) || String(a.id).localeCompare(String(b.id)));
}

export { STALE_AFTER_DAYS };
