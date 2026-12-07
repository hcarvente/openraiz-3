"use client";

// "Save" on a card or a listing page: adds or removes this listing on the visitor's private shortlist, which lives only
// in their browser. It is a toggle button (aria-pressed). The words come in as `copy`.
import { useState } from "react";
import { fill } from "@/lib/i18n/dictionaries";
import { useShortlist } from "./useShortlist";

export default function SaveButton({ listingId, title, copy }) {
  const { ready, ids, toggle } = useShortlist();
  const [full, setFull] = useState(false);
  const saved = ready && ids.includes(listingId);

  function onClick() {
    const result = toggle(listingId);
    setFull(result.full);
  }

  return (
    <span className="save-wrap">
      <button
        type="button"
        className={`button button-secondary button-small save-button${saved ? " is-saved" : ""}`}
        aria-pressed={saved}
        aria-label={fill(saved ? copy.savedLabel : copy.saveLabel, { title })}
        onClick={onClick}
        disabled={!ready}
      >
        <svg className="icon" width="16" height="16" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
        {saved ? copy.saved : copy.save}
      </button>
      <span className="save-note" aria-live="polite">
        {full ? copy.full : ""}
      </span>
    </span>
  );
}
