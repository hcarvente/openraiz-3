import test from "node:test";
import assert from "node:assert/strict";
import { looksLikeRealText } from "../lib/textQuality.js";
import { validateJobFitRequest } from "../lib/jobFit/request.js";
import { validateInterviewRequest } from "../lib/interview/request.js";

const REAL = [
  "I volunteered at a food pantry for two years and helped neighbors sign up for benefits.",
  "I am good at listening, I stay calm under pressure, and I explain things simply.",
  "Worked 20 hours a week at McDonald's while finishing school. Learned to train new hires.",
  "I led a youth group of 12 kids. Property and liberty were topics we discussed. Strengths: patience.",
  "Trabajé en una despensa de comida dos años y ayudé a vecinos con trámites de beneficios.",
  "Soy una persona responsable, aprendo rápido y me gusta ayudar a los demás en mi comunidad.",
  "Mi experiencia en el sistema me enseñó a ser paciente. ¿Qué más puedo decir? Mucho.",
  "I taught myself Excel. I use it every Saturday. It helped me budget and help others too.",
  "Przybylski and I coordinated rides to court dates for three families last winter.",
  "我在社区食品库做了两年志愿者，帮助邻居申请福利，并且很会倾听。",
  "Yes, I did. I stayed late to finish the work and my manager noticed.",
];
const FAKE = [
  "asdfgh jkl qwertyuiop zxcvbnm lkjhgf poiuytre mnbvcx asdfgh jkl qwerty",
  "work work work work work work work work work work work work work work",
  "!!!! ???? 12345 67890 ##### @@@@ %%%% ^^^^ &&&& **** (((( ))))",
  "hdsgfjhsd kjhsdfkjh sdfkjhsdf kjhsdfsdf bcdfghjk lkjhsdgf",
  "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "ñlkjhgf sdfghjk qwertyui zxcvbnm asdfghj poiuytr",
  "....................................",
  "test test test test test test test",
  "a b c d e f g h i j k l m n o p q r s t",
];

test("real writing passes, in English, Spanish, with names, numbers and other scripts", () => {
  for (const text of REAL) assert.equal(looksLikeRealText(text), true, text);
});

test("keyboard mashing, repeated words, symbols and random letters are refused", () => {
  for (const text of FAKE) assert.equal(looksLikeRealText(text), false, text);
});

test("it never throws on odd input", () => {
  for (const value of ["", "   ", null, undefined, 42, {}, "\n\n\n", "😀😀😀😀😀😀😀😀"]) assert.equal(typeof looksLikeRealText(value), "boolean");
});

test("the Fit Explainer and Coach requests refuse gibberish with its own code, after the length checks", () => {
  const listing = "11111111-1111-4111-8111-111111111111";
  const fit = validateJobFitRequest({ opportunityId: listing, lang: "en", text: FAKE[0] });
  assert.equal(fit.ok, false);
  assert.deepEqual(fit.errors, [{ field: "text", code: "notReal" }]);
  assert.equal(validateJobFitRequest({ opportunityId: listing, lang: "en", text: "too short" }).errors[0].code, "tooShort");
  assert.equal(validateJobFitRequest({ opportunityId: listing, lang: "en", text: REAL[0] }).ok, true);

  const good = REAL[0], answers = (second) => [good, second, good];
  const coach = validateInterviewRequest({ lang: "en", category: "entry-level", answers: answers(FAKE[1]) });
  assert.equal(coach.ok, false);
  assert.deepEqual(coach.errors, [{ field: "answers.1", code: "notReal" }]);
  assert.equal(validateInterviewRequest({ lang: "en", category: "entry-level", answers: answers(REAL[1]) }).ok, true);
});
