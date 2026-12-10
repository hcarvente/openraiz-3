import test from "node:test";
import assert from "node:assert/strict";
import { feedbackUrl } from "../lib/feedbackLink.js";

test("no feedback link is shown unless a safe web address is set", () => {
  assert.equal(feedbackUrl({}), null);
  assert.equal(feedbackUrl({ FEEDBACK_URL: "" }), null);
  assert.equal(feedbackUrl({ FEEDBACK_URL: "   " }), null);
  assert.equal(feedbackUrl(undefined), null);
});

test("only https addresses are accepted, so a typo or a trick cannot put a bad link in every footer", () => {
  assert.equal(feedbackUrl({ FEEDBACK_URL: "https://forms.gle/abc123" }), "https://forms.gle/abc123");
  assert.equal(feedbackUrl({ FEEDBACK_URL: "  https://docs.google.com/forms/d/e/xyz/viewform  " }), "https://docs.google.com/forms/d/e/xyz/viewform");
  for (const bad of ["http://forms.gle/abc", "javascript:alert(1)", "data:text/html,hi", "forms.gle/abc", "//evil.example", "https://", "mailto:a@b.co", "not a url", "https://a b.com"]) {
    assert.equal(feedbackUrl({ FEEDBACK_URL: bad }), null, bad);
  }
});
