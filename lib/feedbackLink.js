// The address of the feedback form shown in the footer, read from the FEEDBACK_URL setting (so it can be added or changed in
// Vercel without editing code). Returns the address, or null when it is missing or not a plain https web address, in which case
// the footer simply shows no feedback link. Plain JavaScript, no imports.
export function feedbackUrl(env = {}) {
  const raw = String(env?.FEEDBACK_URL ?? "").trim();
  if (raw === "" || !/^https:\/\/[^\s/]+/i.test(raw) || /\s/.test(raw)) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && url.hostname.includes(".") ? raw : null;
  } catch {
    return null;
  }
}
