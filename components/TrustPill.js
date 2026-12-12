// One <li> for a listing's pills: says whether it is a demo listing, has been verified (and when), or is not yet verified.
// The meaning is in the words, not only the colour. A Server Component with no state; `today` is passed in ("YYYY-MM-DD").
import { formatDate } from "@/lib/formatDate";
import { fill, getDictionary } from "@/lib/i18n/dictionaries";
import { listingTrustState } from "@/lib/listingTrust";

export default function TrustPill({ listing, today, lang }) {
  const t = getDictionary(lang).trust;
  const trust = listingTrustState(listing, today);
  const text =
    trust.state === "demo"
      ? t.demo
      : trust.state === "verified"
        ? fill(trust.stale ? t.verifiedStale : t.verified, { date: formatDate(trust.verifiedAt, lang) })
        : t.unverified;
  return <li className={`pill pill-trust pill-trust-${trust.state}${trust.stale ? " is-stale" : ""}`}>{text}</li>;
}
