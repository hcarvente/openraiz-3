import test from "node:test";
import assert from "node:assert/strict";
import { plainLanguageDetails } from "../lib/plainLanguage.js";

const full = {
  compensation: "Paid, $20/hr",
  commitment: "4 hours a week",
  requirements: "Attention to detail with forms.",
  locationType: "hybrid",
  city: "Chicago",
  state: "IL",
  address: "50 W Washington St, Chicago, IL 60602",
  applyMethodType: "url",
  applyMethodValue: "https://example.org/apply/intern",
};

test("a complete listing gives every detail as provided, with its own words", () => {
  const d = plainLanguageDetails(full);
  assert.deepEqual(d.pay, { provided: true, text: "Paid, $20/hr" });
  assert.deepEqual(d.commitment, { provided: true, text: "4 hours a week" });
  assert.deepEqual(d.requirements, { provided: true, text: "Attention to detail with forms." });
  assert.equal(d.location.provided, true);
  assert.equal(d.location.place, "Chicago, IL");
});

test("missing optional information is marked not provided", () => {
  const d = plainLanguageDetails({ ...full, compensation: "", commitment: null, requirements: undefined });
  for (const key of ["pay", "commitment", "requirements"]) assert.deepEqual(d[key], { provided: false, text: null }, key);
});

test("blank or whitespace-only text counts as missing, not as an empty answer", () => {
  const d = plainLanguageDetails({ ...full, compensation: "   ", requirements: "\n\t " });
  assert.equal(d.pay.provided, false);
  assert.equal(d.requirements.provided, false);
});

test("a missing detail is never turned into a guess", () => {
  const d = plainLanguageDetails({ ...full, requirements: null, compensation: "", isPaid: false });
  assert.equal(d.requirements.text, null); // no invented degree or experience requirement
  assert.equal(d.pay.text, null); //          "unpaid" is not assumed from isPaid
  assert.equal(plainLanguageDetails({ ...full, city: null, state: null }).location.place, "");
});

test("the application link is kept exactly as the safe-link rule returns it", () => {
  const d = plainLanguageDetails(full);
  assert.deepEqual(d.apply, { provided: true, kind: "url", href: "https://example.org/apply/intern", display: "example.org" });
  const mail = plainLanguageDetails({ ...full, applyMethodType: "email", applyMethodValue: "jobs@example.org" });
  assert.equal(mail.apply.href, "mailto:jobs@example.org");
});

test("applying through OpenRaiz messages is its own kind, and an unsafe or missing link is not provided", () => {
  assert.deepEqual(plainLanguageDetails({ ...full, applyMethodType: "platform", applyMethodValue: "" }).apply, { provided: true, kind: "platform", href: null, display: null });
  for (const value of ["javascript:alert(1)", "", null, "not a link"]) {
    assert.deepEqual(plainLanguageDetails({ ...full, applyMethodValue: value }).apply, { provided: false, kind: null, href: null, display: null }, String(value));
  }
});

test("odd input never throws", () => {
  for (const input of [undefined, null, {}, "x", 5]) {
    const d = plainLanguageDetails(input);
    assert.equal(d.pay.provided, false);
    assert.equal(d.apply.provided, false);
  }
});
