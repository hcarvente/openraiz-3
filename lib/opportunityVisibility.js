// What the public may see. A listing is public only when an admin approved it and it is not archived. ("Filled"
// listings stay visible, marked as filled.) Use PUBLIC_WHERE in every public database query, and isPubliclyVisible for
// a row already loaded; they say the same thing.
//
// A listing whose deadline has passed is also left out of the directory, the search and the list API (a deadline is
// inclusive: due today is still open; no deadline means rolling, so always open). Use openListingsWhere in the database
// and isPublicOpportunity for a row already loaded. A direct link to an expired listing still opens its page, marked
// "Deadline passed", so a shared or saved link does not lead nowhere.
export const PUBLIC_WHERE = { approvalStatus: "approved", status: { not: "archived" } };

export function isPubliclyVisible(opportunity) {
  return opportunity?.approvalStatus === "approved" && opportunity?.status !== "archived";
}

// "YYYY-MM-DD" from a Date (as Prisma returns it) or from text (as the API sends it); null when there is none.
function dayOf(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  return typeof value === "string" && value.trim() !== "" ? value.trim().slice(0, 10) : null;
}

// True when the listing has a deadline before `today` ("YYYY-MM-DD").
export function isExpired(opportunity, today) {
  const deadline = dayOf(opportunity?.deadline);
  return deadline !== null && deadline < today;
}

export function isPublicOpportunity(opportunity, today) {
  return isPubliclyVisible(opportunity) && !isExpired(opportunity, today);
}

// The database version of isPublicOpportunity.
export function openListingsWhere(today) {
  return { ...PUBLIC_WHERE, OR: [{ deadline: null }, { deadline: { gte: new Date(`${today}T00:00:00.000Z`) } }] };
}
