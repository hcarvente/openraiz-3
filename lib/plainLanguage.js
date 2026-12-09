// What a listing page can say plainly, and what it must admit it does not know. Plain JavaScript, relative imports only.
//
// Every detail comes back as { provided, text }: the listing's own words when it has some, or { provided: false } when the
// field is empty or only spaces. The page then shows "Not provided". Nothing is ever worked out or guessed from another
// field (for example, "unpaid" is not assumed because isPaid is false), and the application link is exactly what the safe-
// link rule in opportunityDetail.js allows.
import { safeApplyLink } from "./opportunityDetail.js";

function detail(value) {
  const text = typeof value === "string" ? value.trim() : "";
  return text === "" ? { provided: false, text: null } : { provided: true, text };
}

export function plainLanguageDetails(opportunity) {
  const o = opportunity !== null && typeof opportunity === "object" ? opportunity : {};
  const place = [o.city, o.state].filter((part) => typeof part === "string" && part.trim() !== "").map((part) => part.trim()).join(", ");
  const apply = o.applyMethodType === "platform" ? { provided: true, kind: "platform", href: null, display: null } : safeApplyLink(o.applyMethodType, o.applyMethodValue);
  return {
    pay: detail(o.compensation),
    commitment: detail(o.commitment),
    requirements: detail(o.requirements),
    location: { provided: typeof o.locationType === "string" && o.locationType !== "", place },
    apply: apply ? { provided: true, kind: apply.kind, href: apply.href, display: apply.display } : { provided: false, kind: null, href: null, display: null },
  };
}
