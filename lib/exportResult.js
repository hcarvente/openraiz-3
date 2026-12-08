// Turns an AI result (the Fit Explainer's or the Interview Coach's) into the blocks of a PDF a person can keep, and names
// that file. Plain JavaScript with no imports, so it is easy to test. lib/pdfDocument.js lays the blocks out on pages.
//
// The file holds only what the AI wrote, the listing's title and the date. It never holds what the person typed:
// they may have shared more than they meant to, and OpenRaiz keeps nothing. The file is made in their own browser.

const clean = (value) => (typeof value === "string" ? value.trim() : "");

function lines(value) {
  return Array.isArray(value) ? value.map(clean).filter(Boolean) : [];
}

// sections: [{ heading, items?: string[], text?: string }]. A section with no heading or nothing in it is left out.
export function resultBlocks(input) {
  const { title, subtitle, date, sections, footer } = input && typeof input === "object" ? input : {};
  const out = [];
  const add = (style, value) => {
    if (clean(value)) out.push({ style, text: clean(value) });
  };
  add("title", title);
  add("meta", subtitle);
  add("meta", date);
  for (const section of Array.isArray(sections) ? sections : []) {
    const heading = clean(section?.heading);
    const items = lines(section?.items);
    const text = clean(section?.text);
    if (!heading || (items.length === 0 && !text)) continue;
    add("heading", heading);
    for (const item of items) add("bullet", item);
    add("text", text);
  }
  add("note", footer);
  return out;
}

// "openraiz-fit" + "2026-12-07" -> "openraiz-fit-2026-12-07.pdf". Letters, digits and hyphens only, whatever the prefix.
export function resultFileName(prefix, isoDate) {
  const slug = String(prefix ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const base = slug || "openraiz";
  return /^\d{4}-\d{2}-\d{2}$/.test(String(isoDate)) ? `${base}-${isoDate}.pdf` : `${base}.pdf`;
}
