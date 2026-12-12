import test from "node:test";
import assert from "node:assert/strict";
import { MAX_SHORTLIST, parseShortlist, serializeShortlist, toggleShortlist } from "../lib/shortlist.js";

test("a missing, empty or broken stored value gives an empty shortlist", () => {
  assert.deepEqual(parseShortlist(null), []);
  assert.deepEqual(parseShortlist(undefined), []);
  assert.deepEqual(parseShortlist(""), []);
  assert.deepEqual(parseShortlist("not json"), []);
  assert.deepEqual(parseShortlist('{"a":1}'), []);
  assert.deepEqual(parseShortlist("42"), []);
});

test("only valid listing ids are kept, once each, in order", () => {
  const raw = JSON.stringify(["abc", "abc", "bad id!", 7, null, "x_y-1", "<script>"]);
  assert.deepEqual(parseShortlist(raw), ["abc", "x_y-1"]);
});

test("a stored list is cut to the maximum", () => {
  const ids = Array.from({ length: MAX_SHORTLIST + 5 }, (_, i) => `id${i}`);
  assert.equal(parseShortlist(JSON.stringify(ids)).length, MAX_SHORTLIST);
});

test("toggling adds an id that is not saved and removes one that is", () => {
  const added = toggleShortlist(["a"], "b");
  assert.deepEqual(added, { ids: ["a", "b"], saved: true, full: false });
  const removed = toggleShortlist(["a", "b"], "a");
  assert.deepEqual(removed, { ids: ["b"], saved: false, full: false });
});

test("an invalid id is never added", () => {
  assert.deepEqual(toggleShortlist(["a"], "bad id"), { ids: ["a"], saved: false, full: false });
  assert.deepEqual(toggleShortlist(["a"], undefined), { ids: ["a"], saved: false, full: false });
});

test("a full shortlist refuses a new id but still lets one be removed", () => {
  const ids = Array.from({ length: MAX_SHORTLIST }, (_, i) => `id${i}`);
  assert.deepEqual(toggleShortlist(ids, "extra"), { ids, saved: false, full: true });
  assert.equal(toggleShortlist(ids, "id0").ids.length, MAX_SHORTLIST - 1);
});

test("what is stored holds ids only, as JSON", () => {
  assert.equal(serializeShortlist(["a", "b"]), '["a","b"]');
  assert.equal(serializeShortlist(["a", { title: "secret" }, "b c"]), '["a"]');
});

// ---- shortlistItems: the Saved page's list, with closed listings labelled ----
import { shortlistItems } from "../lib/shortlist.js";
const L = (id, o = {}) => ({ id, status: "active", deadline: null, ...o });

test("keeps the saved order, drops repeated ids, and counts ids that no longer exist", () => {
  const out = shortlistItems(["b", "a", "a", "gone"], [L("a"), L("b")], "2026-12-01");
  assert.deepEqual(out.items.map((x) => x.listing.id), ["b", "a"]);
  assert.equal(out.missing, 1);
});

test("labels a saved listing that is no longer open", () => {
  const out = shortlistItems(["open", "rolling", "late", "filled"], [L("open", { deadline: "2026-12-10" }), L("rolling"), L("late", { deadline: "2026-11-30" }), L("filled", { status: "filled" })], "2026-12-01");
  assert.deepEqual(out.items.map((x) => x.state), ["open", "open", "closed", "filled"]);
});

test("odd input never throws", () => {
  assert.deepEqual(shortlistItems(undefined, undefined, "2026-12-01"), { items: [], missing: 0 });
});
