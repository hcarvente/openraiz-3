"use client";

// "Print this listing" on a listing page. Printing is done by the browser itself (which can also save it as a PDF). The
// print styles (app/globals.css) hide the header, footer, buttons and forms and keep the listing's details; this adds the
// one line only paper needs: where the page came from and the date, so a printed copy can be traced back to the live page.
// Nothing is sent or stored. The words come in as `copy`.
import { useSyncExternalStore } from "react";
import { formatDate } from "@/lib/formatDate";
import { todayLocalDate } from "@/lib/opportunityOptions";

const never = () => () => {}; // nothing to subscribe to: the address and date do not change while the page is open

export default function PrintListing({ lang, copy }) {
  // The address and date only exist in the browser, so the server (and the first paint) use an empty line.
  const source = useSyncExternalStore(
    never,
    () => `${copy.printedFrom} · ${formatDate(todayLocalDate(), lang)} · ${window.location.origin}${window.location.pathname}`,
    () => "",
  );

  return (
    <>
      <span className="print-only">{source}</span>
      <button type="button" className="button button-secondary button-small no-print" onClick={() => window.print()}>
        {copy.print}
      </button>
    </>
  );
}
