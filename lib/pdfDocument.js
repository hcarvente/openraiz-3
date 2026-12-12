// Lays blocks of text out on the pages of a PDF. The jsPDF document is passed in, so the library is only loaded in the
// browser when someone asks for a PDF (see lib/downloadPdf.js).
//
// A block is { style: "title" | "meta" | "heading" | "text" | "bullet" | "note", text, link? }.

const STYLES = {
  title: { size: 16, weight: "bold", before: 0 },
  meta: { size: 10, weight: "normal", before: 2 },
  heading: { size: 13, weight: "bold", before: 14 },
  text: { size: 11, weight: "normal", before: 4 },
  bullet: { size: 11, weight: "normal", before: 4, indent: 14 },
  note: { size: 9, weight: "normal", before: 18 },
};
const MARGIN = 56;
const LINE = 1.35;

// The PDF's built-in font only covers Western European characters (enough for English and Spanish). Common symbols are
// spelled out, emoji are dropped, and any other letter it cannot draw becomes "?" instead of garbled text.
const SPELLED = { "→": "->", "←": "<-", "≥": ">=", "≤": "<=", "−": "-", "‑": "-", "✓": "-", "✔": "-" };
const EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";

export function pdfSafe(value) {
  let out = "";
  for (const char of String(value ?? "").normalize("NFC")) {
    const code = char.codePointAt(0);
    if (char === "\n" || (code >= 0x20 && code <= 0x7e) || (code >= 0xa1 && code <= 0xff) || EXTRA.includes(char)) out += char;
    else if (SPELLED[char]) out += SPELLED[char];
    else if (/\s/.test(char)) out += " ";
    else if (/\p{L}|\p{N}/u.test(char)) out += "?";
  }
  return out.replace(/ {2,}/g, " ").trim();
}

export function renderPdf(doc, blocks) {
  const width = doc.internal.pageSize.getWidth() - MARGIN * 2;
  const bottom = doc.internal.pageSize.getHeight() - MARGIN;
  let y = MARGIN;
  for (const block of blocks) {
    const style = STYLES[block.style] ?? STYLES.text;
    const text = pdfSafe(block.text);
    if (!text) continue;
    const indent = style.indent ?? 0;
    const height = style.size * LINE;
    doc.setFont("helvetica", style.weight);
    doc.setFontSize(style.size);
    const wrapped = doc.splitTextToSize(text, width - indent);
    if (y > MARGIN) y += style.before;
    // A heading is not left alone at the foot of a page.
    if (block.style === "heading" && y + height * 3 > bottom) {
      doc.addPage();
      y = MARGIN;
    }
    wrapped.forEach((line, index) => {
      if (y + height > bottom) {
        doc.addPage();
        y = MARGIN;
      }
      if (block.style === "bullet" && index === 0) doc.text("•", MARGIN, y + style.size);
      doc.text(line, MARGIN + indent, y + style.size);
      if (block.link) doc.link(MARGIN + indent, y, doc.getTextWidth(line), height, { url: block.link });
      y += height;
    });
  }
  return doc;
}
