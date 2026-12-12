import test from "node:test";
import assert from "node:assert/strict";
import { LISTINGS } from "../prisma/seed-data.mjs";
import { CATEGORIES } from "../lib/opportunityTaxonomy.js";
import { en } from "../lib/i18n/dictionaries/en.js";
import { es } from "../lib/i18n/dictionaries/es.js";
import {
  MAX_QUERY_LENGTH,
  buildOrderBy,
  filterOpportunities,
  hasActiveFilters,
  matchesQuery,
  normalizeText,
  parseSearchParams,
} from "../lib/opportunitySearch.js";

const search = (q, extra = []) => LISTINGS.filter((row) => matchesQuery(row, q, extra));

test("with nothing in the address there are no filters and the newest listings come first", () => {
  const filters = parseSearchParams({});
  assert.deepEqual(filters, { q: "", type: "", location: "", paid: "", state: "", category: "", relevance: "", open: false, sort: "newest" });
  assert.equal(hasActiveFilters(filters), false);
  assert.equal(hasActiveFilters(parseSearchParams({ sort: "deadline" })), false); // sorting is not filtering
  assert.equal(hasActiveFilters(parseSearchParams({ q: "x" })), true);
});

test("good values are kept and bad or tampered values are ignored", () => {
  const good = parseSearchParams({ q: "  legal   aid ", type: "job", location: "remote", paid: "no", state: "CA", category: "Education", relevance: "required", open: "1", sort: "deadline" });
  assert.deepEqual(good, { q: "legal aid", type: "job", location: "remote", paid: "no", state: "CA", category: "Education", relevance: "required", open: true, sort: "deadline" });
  const bad = parseSearchParams({ type: "mentoring", location: "mars", paid: "maybe", state: "CA; DROP TABLE", category: "Crypto", relevance: "x", open: "true", sort: "random", q: ["a", "b"] });
  assert.deepEqual(bad, { q: "a", type: "", location: "", paid: "", state: "", category: "", relevance: "", open: false, sort: "newest" });
  const odd = parseSearchParams({ type: { $ne: 1 }, q: 5, state: ["CA"], open: ["1"] });
  assert.equal(odd.type, "");
  assert.equal(odd.q, "");
  assert.equal(odd.state, "CA");
  assert.equal(odd.open, true);
});

test("the search words are capped in length", () => {
  assert.equal(parseSearchParams({ q: "x".repeat(500) }).q.length, MAX_QUERY_LENGTH);
});

test("sorting: newest first by default, or nearest deadline first with no-deadline listings last", () => {
  assert.deepEqual(buildOrderBy("newest"), [{ datePosted: "desc" }, { id: "asc" }]);
  assert.deepEqual(buildOrderBy("anything"), [{ datePosted: "desc" }, { id: "asc" }]);
  assert.deepEqual(buildOrderBy("deadline")[0], { deadline: { sort: "asc", nulls: "last" } });
});

test("text is compared without capitals or accents", () => {
  assert.equal(normalizeText("Pasantía EDUCACIÓN ñandú"), "pasantia educacion nandu");
  assert.equal(normalizeText(null), "");
});

test("an empty search matches everything", () => {
  assert.equal(search("").length, 10);
  assert.equal(search("   ").length, 10);
});

test("a search finds words in the title, organization, description, requirements and skills", () => {
  assert.equal(search("legal").length, 2); // Bright Path Legal Aid (organization)
  assert.equal(search("expungement").length, 1); // a title
  assert.equal(search("housing").length, 2); // one description, one title
  assert.equal(search("record sealing").length, 1); // a skill
  assert.equal(search("denver").length, 1); // a city, and the summary
});

test("capitals and accents do not matter, and every word must match", () => {
  assert.equal(search("LEGAL").length, search("legal").length);
  const internships = LISTINGS.filter((row) => row.type === "internship");
  assert.equal(internships.filter((row) => matchesQuery(row, "pasantia", ["Pasantía"])).length, 2);
  assert.equal(search("legal intern").length, 2); // both words, any order
  assert.equal(search("intern legal").length, 2);
  assert.equal(search("legal zebra").length, 0); // one word is missing
});

test("odd input is just text: quotes, percent signs, tags and very long strings find nothing and break nothing", () => {
  for (const q of ["'; DROP TABLE \"Opportunity\"; --", "%", "_", "<script>alert(1)</script>", "\\", "x".repeat(10000)]) {
    assert.doesNotThrow(() => search(q));
    assert.equal(search(q).length, 0, q.slice(0, 20));
  }
});

test("only the first eight words of a search are used", () => {
  // Sixteen single letters: only a..h count, and every listing contains all of those letters.
  assert.equal(search("a b c d e f g h i j k l m n o p").length, 10);
  assert.equal(search("a b c d e f g h zzzz").length, 10); // the ninth word is ignored
});

test("both languages have a name for every category", () => {
  for (const category of CATEGORIES) {
    assert.ok(en.categories[category], `English is missing ${category}`);
    assert.ok(es.categories[category], `Spanish is missing ${category}`);
  }
  assert.deepEqual(Object.keys(en.categories).sort(), [...CATEGORIES].sort());
});

// ---- filterOpportunities(opportunities, filters): the PRD's floor tests ----
const mk = (id, o) => ({ id, type: "job", locationType: "remote", isPaid: true, state: "", category: "Education", livedExperienceRelevance: "welcomed", status: "active", deadline: null, title: id, ...o });
const ids = (rows) => rows.map((r) => r.id);
const none = parseSearchParams({});

test("returns only paid listings when Paid is selected", () => {
  const rows = [mk("paid", {}), mk("free", { isPaid: false })];
  assert.deepEqual(ids(filterOpportunities(rows, parseSearchParams({ paid: "yes" }))), ["paid"]);
  assert.deepEqual(ids(filterOpportunities(rows, parseSearchParams({ paid: "no" }))), ["free"]);
});

test("combines type, location and pay with AND logic", () => {
  const rows = [
    mk("match", { type: "fellowship" }),
    mk("wrong-type", { type: "job" }),
    mk("wrong-place", { type: "fellowship", locationType: "onsite" }),
    mk("wrong-pay", { type: "fellowship", isPaid: false }),
  ];
  const f = parseSearchParams({ type: "fellowship", location: "remote", paid: "yes" });
  assert.deepEqual(ids(filterOpportunities(rows, f)), ["match"]);
});

test("returns an empty list when nothing matches", () => {
  const rows = [mk("a", { type: "job" }), mk("b", { type: "fellowship" })];
  assert.deepEqual(filterOpportunities(rows, parseSearchParams({ type: "internship", location: "remote" })), []);
});

test("returns every listing, in the same order, when the filters are clear", () => {
  const rows = [mk("c", {}), mk("a", {}), mk("b", {})];
  assert.deepEqual(ids(filterOpportunities(rows, none)), ["c", "a", "b"]);
});

test("state ignores capitals; category and lived-experience level must match exactly", () => {
  const rows = [mk("ca", { state: "CA" }), mk("ny", { state: "NY", category: "Health & Wellness", livedExperienceRelevance: "required" })];
  assert.deepEqual(ids(filterOpportunities(rows, parseSearchParams({ state: "ca" }))), ["ca"]);
  assert.deepEqual(ids(filterOpportunities(rows, parseSearchParams({ category: "Health & Wellness" }))), ["ny"]);
  assert.deepEqual(ids(filterOpportunities(rows, parseSearchParams({ relevance: "required" }))), ["ny"]);
});

test("'only open now' drops filled and expired listings but keeps rolling ones", () => {
  const rows = [mk("open", { deadline: "2026-12-10" }), mk("rolling", {}), mk("filled", { status: "filled" }), mk("late", { deadline: "2026-11-30" })];
  assert.deepEqual(ids(filterOpportunities(rows, parseSearchParams({ open: "1" }), { today: "2026-12-01" })), ["open", "rolling"]);
});

test("the word search runs too, including the extra words given for each listing", () => {
  const rows = [mk("a", { title: "Pasantía de salud" }), mk("b", { title: "Peer Mentor" })];
  assert.deepEqual(ids(filterOpportunities(rows, parseSearchParams({ q: "pasantia" }))), ["a"]);
  const extra = (row) => (row.id === "b" ? ["Internship"] : []);
  assert.deepEqual(ids(filterOpportunities(rows, parseSearchParams({ q: "internship" }), { extraTexts: extra })), ["b"]);
});

test("odd input never throws", () => {
  assert.deepEqual(filterOpportunities(undefined, none), []);
  assert.deepEqual(filterOpportunities([mk("a", {})], undefined).length, 1);
});
