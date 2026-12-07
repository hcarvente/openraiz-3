// /en/saved and /es/saved: the visitor's private shortlist. The list itself is read from their own browser (see
// components/shortlist/SavedList.js), so this page only draws the frame and the words.
import SavedList from "@/components/shortlist/SavedList";
import { getDictionary } from "@/lib/i18n/dictionaries";

export async function generateMetadata({ params }) {
  const { lang } = await params;
  return { title: getDictionary(lang).meta.titles.saved };
}

export default async function SavedPage({ params }) {
  const { lang } = await params;
  const dictionary = getDictionary(lang);
  const copy = dictionary.saved;
  return (
    <main id="main-content" tabIndex={-1} className="page-main">
      <h1>{copy.heading}</h1>
      <p className="page-intro">{copy.intro}</p>
      <SavedList lang={lang} copy={copy} card={dictionary.card} />
    </main>
  );
}
