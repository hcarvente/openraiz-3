// Turns an AI result (the Fit Explainer's or the Interview Coach's) into a plain-text file a person can keep, and names
// that file. Plain JavaScript with no imports, so it is easy to test.
//
// The file holds only what the AI wrote, the listing's title and the date. It never holds what the person typed:
// they may have shared more than they meant to, and OpenRaiz keeps nothing. The file is made in their own browser.

function lines(value) {
  return Array.isArray(value) ? value.filter((x) => typeof x === "string" && x.trim() !== "").map((x) => x.trim()) : [];
}

// sections: [{ heading, items?: string[], text?: string }]. A section with no heading or nothing in it is left out.
export function buildResultText(input) {
  const { title, subtitle, date, sections, footer } = input && typeof input === "object" ? input : {};
  const out = [];
  for (const value of [title, subtitle, date]) if (typeof value === "string" && value.trim() !== "") out.push(value.trim());
  out.push("");
  for (const section of Array.isArray(sections) ? sections : []) {
    if (!section || typeof section !== "object" || typeof section.heading !== "string" || section.heading.trim() === "") continue;
    const items = lines(section.items);
    const text = typeof section.text === "string" ? section.text.trim() : "";
    if (items.length === 0 && text === "") continue;
    out.push(section.heading.trim());
    for (const item of items) out.push(`- ${item}`);
    if (text !== "") out.push(text);
    out.push("");
  }
  if (typeof footer === "string" && footer.trim() !== "") out.push(footer.trim(), "");
  return out.join("\n");
}

// "openraiz-fit" + "2026-12-07" -> "openraiz-fit-2026-12-07.txt". Letters, digits and hyphens only, whatever the prefix.
export function resultFileName(prefix, isoDate) {
  const slug = String(prefix ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const base = slug || "openraiz";
  return /^\d{4}-\d{2}-\d{2}$/.test(String(isoDate)) ? `${base}-${isoDate}.txt` : `${base}.txt`;
}
