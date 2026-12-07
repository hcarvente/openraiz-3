"use client";

// The Saved page: the listings on this visitor's private shortlist. The ids are read from this browser only. The public
// list of listings (the same /api/opportunities that anyone can read) is fetched and the saved ones are picked out here,
// so the server never learns which listings a visitor saved. It can be printed or downloaded as a text file; nothing is
// kept anywhere but this browser.
import Link from "next/link";
import { useEffect, useState } from "react";
import { formatDate } from "@/lib/formatDate";
import { localePath } from "@/lib/i18n/config";
import { fill } from "@/lib/i18n/dictionaries";
import { safeApplyLink } from "@/lib/opportunityDetail";
import { translatedView } from "@/lib/translation";
import { useShortlist } from "./useShortlist";

// The plain-text copy a visitor can download: only what is already public about each listing.
function buildText(items, lang, copy, card, origin) {
  const lines = [copy.printTitle, "", copy.fileNote, ""];
  for (const { o, view } of items) {
    lines.push(view.text.title, `${copy.fileOrg}: ${o.organization}`);
    lines.push(`${copy.fileDeadline}: ${o.deadline ? formatDate(o.deadline, lang) : card.rolling}`);
    if (o.compensation) lines.push(`${copy.filePay}: ${o.compensation}`);
    const apply = safeApplyLink(o.applyMethodType, o.applyMethodValue);
    if (apply) lines.push(`${copy.fileApply}: ${apply.display}`);
    lines.push(`${copy.fileLink}: ${origin}${localePath(lang, `/opportunities/${o.id}`)}`, "");
  }
  return lines.join("\n");
}

export default function SavedList({ lang, copy, card }) {
  const { ready, ids, remove, clear } = useShortlist();
  const [all, setAll] = useState(null); // the public listings, once loaded
  const [failed, setFailed] = useState(false);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/opportunities")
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

  const byId = new Map(all.map((o) => [o.id, o]));
  const items = ids.filter((id) => byId.has(id)).map((id) => ({ o: byId.get(id), view: translatedView(byId.get(id), lang) }));
  const missing = ids.length - items.length;

  function download() {
    const text = buildText(items, lang, copy, card, window.location.origin);
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "openraiz-shortlist.txt";
    link.click();
    URL.revokeObjectURL(url);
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
      {missing > 0 ? <p className="page-note">{copy.unavailable}</p> : null}
      <ul className="saved-items">
        {items.map(({ o, view }) => {
          const apply = safeApplyLink(o.applyMethodType, o.applyMethodValue);
          return (
            <li key={o.id} className="saved-item">
              <h2 lang={view.langs.title}>
                <Link href={localePath(lang, `/opportunities/${o.id}`)}>{view.text.title}</Link>
              </h2>
              <p lang={view.original}>{o.organization}</p>
              <p>
                {card.types[o.type] ?? o.type} · {o.deadline ? `${card.applyBy} ${formatDate(o.deadline, lang)}` : card.rolling}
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
