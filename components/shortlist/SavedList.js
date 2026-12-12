"use client";

// The Saved page: the listings on this visitor's private shortlist. The ids are read from this browser only. The public
// list of listings (the same /api/opportunities that anyone can read) is fetched and the saved ones are picked out here,
// so the server never learns which listings a visitor saved. It can be printed or downloaded as a PDF; nothing is
// kept anywhere but this browser.
import Link from "next/link";
import { useEffect, useState } from "react";
import { downloadPdf } from "@/lib/downloadPdf";
import { todayLocalDate } from "@/lib/opportunityOptions";
import { shortlistItems } from "@/lib/shortlist";
import { formatDate } from "@/lib/formatDate";
import { localePath } from "@/lib/i18n/config";
import { fill } from "@/lib/i18n/dictionaries";
import { safeApplyLink } from "@/lib/opportunityDetail";
import { translatedView } from "@/lib/translation";
import { useShortlist } from "./useShortlist";

// The PDF copy a visitor can download: only what is already public about each listing.
// "Closed" or "Filled" for a saved listing that is no longer open; nothing for an open one.
const stateLabel = (state, copy, card) => (state === "closed" ? copy.closedLabel : state === "filled" ? card.statuses.filled : "");

function buildBlocks(items, lang, copy, card, origin) {
  const blocks = [
    { style: "title", text: copy.printTitle },
    { style: "meta", text: copy.fileNote },
  ];
  for (const { o, view, state } of items) {
    blocks.push({ style: "heading", text: view.text.title });
    if (stateLabel(state, copy, card)) blocks.push({ style: "text", text: stateLabel(state, copy, card) });
    blocks.push({ style: "text", text: `${copy.fileOrg}: ${o.organization}` });
    blocks.push({ style: "text", text: `${copy.fileDeadline}: ${o.deadline ? formatDate(o.deadline, lang) : card.rolling}` });
    if (o.compensation) blocks.push({ style: "text", text: `${copy.filePay}: ${o.compensation}` });
    const apply = safeApplyLink(o.applyMethodType, o.applyMethodValue);
    if (apply) blocks.push({ style: "text", text: `${copy.fileApply}: ${apply.display}`, link: apply.href });
    const page = `${origin}${localePath(lang, `/opportunities/${o.id}`)}`;
    blocks.push({ style: "text", text: `${copy.fileLink}: ${page}`, link: page });
  }
  return blocks;
}

export default function SavedList({ lang, copy, card }) {
  const { ready, ids, remove, clear } = useShortlist();
  const [all, setAll] = useState(null); // the public listings, once loaded
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState(false);
  const [pdfFailed, setPdfFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/opportunities?includeClosed=1")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("status"))))
      .then((rows) => {
        if (!cancelled) setAll(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) {
    return (
      <p className="state-message state-error" role="alert">
        {copy.loadError}
      </p>
    );
  }
  if (!ready || all === null) return <p className="state-message">{copy.loading}</p>;

  // Saved listings that closed or were filled are still shown, with a label (the list asks for closed ones too).
  const { items: entries, missing } = shortlistItems(ids, all, todayLocalDate());
  const items = entries.map(({ listing, state }) => ({ o: listing, state, view: translatedView(listing, lang) }));

  async function download() {
    setPdfFailed(false);
    try {
      await downloadPdf(buildBlocks(items, lang, copy, card, window.location.origin), "openraiz-shortlist.pdf", lang);
    } catch {
      setPdfFailed(true);
    }
  }

  if (items.length === 0) {
    return (
      <div>
        <p>{copy.empty}</p>
        {missing > 0 ? <p className="page-note">{copy.unavailable}</p> : null}
        <p>
          <Link className="button button-primary" href={localePath(lang, "/opportunities")}>
            {copy.browse}
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="saved-list">
      <p className="saved-count" aria-live="polite">
        {fill(items.length === 1 ? copy.countOne : copy.countMany, { count: items.length })}
      </p>
      <div className="saved-actions no-print">
        <button type="button" className="button button-secondary" onClick={() => window.print()}>
          {copy.print}
        </button>
        <button type="button" className="button button-secondary" onClick={download}>
          {copy.download}
        </button>
        {asking ? (
          <span className="saved-confirm" role="group" aria-label={copy.clearAsk}>
            {copy.clearAsk}{" "}
            <button type="button" className="button button-secondary" onClick={() => { clear(); setAsking(false); }}>
              {copy.clearYes}
            </button>{" "}
            <button type="button" className="button button-secondary" onClick={() => setAsking(false)}>
              {copy.cancel}
            </button>
          </span>
        ) : (
          <button type="button" className="button button-secondary" onClick={() => setAsking(true)}>
            {copy.clear}
          </button>
        )}
      </div>
      {pdfFailed ? (
        <p className="state-message state-error no-print" role="alert">
          {copy.pdfError}
        </p>
      ) : null}
      {missing > 0 ? <p className="page-note">{copy.unavailable}</p> : null}
      <ul className="saved-items">
        {items.map(({ o, view, state }) => {
          const apply = safeApplyLink(o.applyMethodType, o.applyMethodValue);
          return (
            <li key={o.id} className="saved-item">
              {stateLabel(state, copy, card) ? (
                <p>
                  <span className="pill pill-status-filled">{stateLabel(state, copy, card)}</span>
                </p>
              ) : null}
              <h2 lang={view.langs.title}>
                <Link href={localePath(lang, `/opportunities/${o.id}`)}>{view.text.title}</Link>
              </h2>
              <p lang={view.original}>{o.organization}</p>
              <p>
                {card.types[o.type] ?? o.type} · {o.deadline ? `${state === "closed" ? card.deadlinePassed : card.applyBy} ${formatDate(o.deadline, lang)}` : card.rolling}
                {o.compensation ? ` · ${o.compensation}` : ""}
              </p>
              {apply ? <p className="saved-apply">{apply.display}</p> : null}
              <button type="button" className="button button-secondary button-small no-print" aria-label={fill(copy.removeLabel, { title: view.text.title })} onClick={() => remove(o.id)}>
                {copy.remove}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="page-note">{copy.keepNote}</p>
    </div>
  );
}
