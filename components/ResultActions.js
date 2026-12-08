"use client";

// "Print" and "Download PDF" for one AI result (the Fit Explainer's or the Interview Coach's). Nothing is saved: the
// file is made in this browser from what is already on the screen, and the page is printed by the browser itself.
//
// To print only the result, the container that holds it (`targetRef`) is marked as the print target for the moment the
// print dialog is open; the print styles in globals.css hide everything else. `content` is what goes in the file (see
// lib/exportResult.js: only what the AI wrote, never what the person typed).
import { useEffect, useState } from "react";
import { formatDate } from "@/lib/formatDate";
import { downloadPdf } from "@/lib/downloadPdf";
import { resultBlocks, resultFileName } from "@/lib/exportResult";
import { todayLocalDate } from "@/lib/opportunityOptions";

export default function ResultActions({ targetRef, content, filePrefix, lang, copy }) {
  const iso = todayLocalDate();
  const date = formatDate(iso, lang);
  const [failed, setFailed] = useState(false);

  // If the page is left while the print dialog is open, put things back.
  useEffect(
    () => () => {
      delete document.body.dataset.printing;
    },
    [],
  );

  function print() {
    const target = targetRef.current;
    if (!target) return;
    target.classList.add("print-target");
    document.body.dataset.printing = "result";
    const done = () => {
      target.classList.remove("print-target");
      delete document.body.dataset.printing;
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    window.print();
  }

  async function download() {
    setFailed(false);
    try {
      await downloadPdf(resultBlocks({ ...content, date }), resultFileName(filePrefix, iso), lang);
    } catch {
      setFailed(true);
    }
  }

  return (
    <>
      <p className="print-only result-print-header">
        {[content.title, content.subtitle, date].filter(Boolean).join(" · ")}
      </p>
      <div className="result-actions no-print" role="group" aria-label={copy.actionsLabel}>
        <button type="button" className="button button-secondary button-small" onClick={print}>
          {copy.print}
        </button>
        <button type="button" className="button button-secondary button-small" onClick={download}>
          {copy.download}
        </button>
        <span className="field-hint">{copy.deviceNote}</span>
      </div>
      {failed ? (
        <p className="state-message state-error no-print" role="alert">
          {copy.pdfError}
        </p>
      ) : null}
    </>
  );
}
