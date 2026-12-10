// The footer shown on every page (placed once, in components/SiteShell.js).
import Link from "next/link";
import { feedbackUrl } from "@/lib/feedbackLink";
import { localePath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default function SiteFooter({ lang = "en" }) {
  const t = getDictionary(lang);
  const feedback = feedbackUrl(process.env);
  return (
    <footer className="site-footer">
      <p>{t.common.footer}</p>
      <p>
        <Link href={localePath(lang, "/accessibility")}>{t.accessibility.link}</Link>
        {feedback ? (
          <>
            {" · "}
            {/* An outside form (not part of OpenRaiz), so it opens in a new tab and says so for screen readers. */}
            <a href={feedback} target="_blank" rel="noopener noreferrer">
              {t.common.feedback}
              <span className="visually-hidden"> {t.common.feedbackNote}</span>
            </a>
          </>
        ) : null}
      </p>
    </footer>
  );
}
