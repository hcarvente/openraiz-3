import test from "node:test";
import assert from "node:assert/strict";
import { jsPDF } from "jspdf";
import { resultBlocks, resultFileName } from "../lib/exportResult.js";
import { pdfSafe, renderPdf } from "../lib/pdfDocument.js";

const base = {
  title: "See how your experience fits",
  subtitle: "Records Expungement Intern",
  date: "Dec 7, 2026",
  sections: [
    { heading: "What’s working", items: ["Careful with details", "Lived experience of the process"] },
    { heading: "Questions to ask", items: [] },
    { heading: "A stronger answer", text: "I helped neighbors with forms." },
  ],
  footer: "An AI wrote this. It can be wrong.",
};
const make = () => new jsPDF({ unit: "pt", format: "letter", compress: false });
const texts = (blocks) => blocks.map((b) => b.text);

test("the blocks are the title, subtitle and date, then each section, then the footer", () => {
  assert.deepEqual(texts(resultBlocks(base)), [
    "See how your experience fits",
    "Records Expungement Intern",
    "Dec 7, 2026",
    "What’s working",
    "Careful with details",
    "Lived experience of the process",
    "A stronger answer",
    "I helped neighbors with forms.",
    "An AI wrote this. It can be wrong.",
  ]);
  assert.deepEqual(resultBlocks(base).map((b) => b.style).slice(3, 6), ["heading", "bullet", "bullet"]);
});

test("odd input never throws and never prints undefined or null", () => {
  const blocks = resultBlocks({ title: "T", sections: [null, { heading: "H", items: [null, "", "ok", 5] }, { items: ["x"] }, "bad"] });
  assert.deepEqual(texts(blocks), ["T", "H", "ok"]);
  assert.deepEqual(resultBlocks(undefined), []);
});

test("the file name is lower case, safe, carries the date and ends in .pdf", () => {
  assert.equal(resultFileName("openraiz-fit", "2026-12-07"), "openraiz-fit-2026-12-07.pdf");
  assert.equal(resultFileName("Open Raiz / Fit!", "2026-12-07"), "open-raiz-fit-2026-12-07.pdf");
  assert.equal(resultFileName("../../etc", "2026-12-07"), "etc-2026-12-07.pdf");
  assert.equal(resultFileName("", "not a date"), "openraiz.pdf");
});

test("Spanish and curly punctuation are kept; characters the PDF font lacks are replaced or dropped", () => {
  const spanish = "¿Qué señalas? “Años” de práctica — ¡bien!";
  assert.equal(pdfSafe(spanish), spanish);
  assert.equal(pdfSafe("Plan A → B ✅ 🎉"), "Plan A -> B");
  assert.equal(pdfSafe("año".normalize("NFD")), "año");
  assert.equal(pdfSafe("名"), "?");
});

test("a long result runs onto more pages and keeps its last line", () => {
  const items = Array.from({ length: 120 }, (_, i) => `Point number ${i + 1}`);
  const doc = renderPdf(make(), resultBlocks({ ...base, sections: [{ heading: "Many", items }] }));
  assert.ok(doc.getNumberOfPages() > 1);
  const raw = doc.output();
  assert.ok(raw.startsWith("%PDF-"));
  assert.ok(raw.includes("Point number 120"));
});
