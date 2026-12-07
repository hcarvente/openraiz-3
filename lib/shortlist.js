// The private shortlist: listing ids a visitor chose to save, kept only in their own browser (localStorage).
// Nothing here talks to a server. The stored value is a JSON list of ids and nothing else: no titles, no text the
// visitor typed, no AI results. Plain JavaScript with no imports, so it is easy to test.
import { isValidListingId } from "./opportunityDetail.js";

export const SHORTLIST_KEY = "openraiz.shortlist.v1";
export const MAX_SHORTLIST = 30;

// Reads what was stored. Anything unexpected (missing, broken, wrong shape) is treated as an empty shortlist, and
// only valid, unique ids are kept, up to the maximum.
export function parseShortlist(raw) {
  if (typeof raw !== "string" || raw === "") return [];
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(value)) return [];
  const ids = [];
  for (const item of value) {
    if (isValidListingId(item) && !ids.includes(item)) ids.push(item);
    if (ids.length === MAX_SHORTLIST) break;
  }
  return ids;
}

// Adds the id when it is not saved, removes it when it is. A full shortlist refuses a new id (full: true) but never
// stops someone from removing one. An invalid id changes nothing.
export function toggleShortlist(ids, id) {
  if (!isValidListingId(id)) return { ids, saved: false, full: false };
  if (ids.includes(id)) return { ids: ids.filter((x) => x !== id), saved: false, full: false };
  if (ids.length >= MAX_SHORTLIST) return { ids, saved: false, full: true };
  return { ids: [...ids, id], saved: true, full: false };
}

// What gets written to the browser: ids only.
export function serializeShortlist(ids) {
  return JSON.stringify(Array.isArray(ids) ? ids.filter((x) => isValidListingId(x)).slice(0, MAX_SHORTLIST) : []);
}
