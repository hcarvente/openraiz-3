// A cheap, free check that what a visitor typed into an AI box looks like someone writing in their own words, before anything
// is sent to the AI. It catches keyboard mashing ("asdfgh jkl"), one word repeated, strings of symbols and random letters. It does
// NOT judge whether the text is relevant or true (the AI is told to handle that), and it is deliberately loose: when unsure it
// lets the text through, because wrongly refusing a real person is worse than letting some nonsense reach the AI.
// Plain JavaScript, no imports, so `npm test` and the browser can both use it.

// Rows of a keyboard, forwards and backwards. Five in a row is mashing; "liberty" and "property" only contain four ("erty").
const KEYBOARD_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const MASHING = KEYBOARD_ROWS.flatMap((row) => {
  const pieces = [];
  for (let i = 0; i + 5 <= row.length; i += 1) pieces.push(row.slice(i, i + 5));
  return [...pieces, ...pieces.map((piece) => [...piece].reverse().join(""))];
});

const VOWELS = /[aeiouyáéíóúüàèìòùâêîôû]/gi;

// A "word" of 5+ Latin letters that no one would write: keyboard mashing, almost no vowels, or a very long run of consonants.
function isGarbled(word) {
  const lower = word.toLowerCase();
  if (MASHING.some((piece) => lower.includes(piece))) return true;
  const vowels = (lower.match(VOWELS) ?? []).length;
  if (vowels / lower.length < 0.1) return true;
  return /[bcdfghjklmnñpqrstvwxz]{6,}/.test(lower);
}

export function looksLikeRealText(value) {
  if (typeof value !== "string") return false;
  const text = value.trim();
  if (text === "") return false;

  const compact = text.replace(/\s+/g, "");
  const letters = compact.match(/\p{L}/gu) ?? [];
  if (letters.length / compact.length < 0.6) return false; // mostly symbols, digits or punctuation
  if (new Set(letters.map((letter) => letter.toLowerCase())).size < 4) return false; // "aaaaaaa", "hahahaha"

  // Other writing systems (Chinese, Arabic, Korean...) have no spaces or vowels in this sense: the checks above are all we do.
  const latin = text.match(/\p{Script=Latin}/gu) ?? [];
  if (latin.length / letters.length < 0.6) return true;

  const words = text.toLowerCase().split(/[^\p{L}\p{N}']+/u).filter(Boolean);
  if (words.length < 3) return false;
  if (words.length >= 6 && new Set(words).size / words.length < 0.5) return false; // one word, or a few, over and over
  if (words.length >= 8 && words.filter((word) => word.length === 1).length / words.length > 0.5) return false; // "a b c d e f g"

  const garbled = words.filter((word) => word.length >= 5 && isGarbled(word)).length;
  return !(garbled >= 2 && garbled / words.length >= 0.4);
}
