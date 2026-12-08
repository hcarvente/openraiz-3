import test from "node:test";
import assert from "node:assert/strict";
import { buildResultText, resultFileName } from "../lib/exportResult.js";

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

test("the text has the title, subtitle and date, then each section, then the footer", () => {
  const text = buildResultText(base);
  const lines = text.split("\n");
  assert.equal(lines[0], "See how your experience fits");
  assert.equal(lines[1], "Records Expungement Intern");
  assert.equal(lines[2], "Dec 7, 2026");
  assert.ok(text.includes("What’s working\n- Careful with details\n- Lived experience of the process"));
  assert.ok(text.includes("A stronger answer\nI helped neighbors with forms."));
  assert.ok(text.trimEnd().endsWith("An AI wrote this. It can be wrong."));
});

test("a section with nothing in it is left out", () => {
  assert.equal(buildResultText(base).includes("Questions to ask"), false);
});

test("a missing subtitle or footer is simply left out", () => {
  const text = buildResultText({ ...base, subtitle: undefined, footer: undefined });
  assert.equal(text.split("\n")[1], "Dec 7, 2026");
  assert.equal(text.includes("undefined"), false);
});

test("odd input never throws and never prints undefined or null", () => {
  const text = buildResultText({ title: "T", sections: [null, { heading: "H", items: [null, "", "ok", 5] }, { items: ["x"] }, "bad"] });
  assert.equal(/undefined|null/.test(text), false);
  assert.ok(text.includes("- ok"));
  assert.equal(typeof buildResultText(undefined), "string");
});

test("the file name is lower case, safe, and carries the date", () => {
  assert.equal(resultFileName("openraiz-fit", "2026-12-07"), "openraiz-fit-2026-12-07.txt");
  assert.equal(resultFileName("Open Raiz / Fit!", "2026-12-07"), "open-raiz-fit-2026-12-07.txt");
  assert.equal(resultFileName("../../etc", "2026-12-07"), "etc-2026-12-07.txt");
  assert.equal(resultFileName("", "not a date"), "openraiz.txt");
});
