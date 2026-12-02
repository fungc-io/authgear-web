import { localizedPath } from '@/lib/i18n';
import {
  GUIDES,
  RELATED_GUIDES_HEADING,
  RELATED_GUIDES_LOCALES,
  relatedGuidesFor,
} from '@/lib/tools/related-guides';
import './relatedGuides.css';

type Props = { locale: string; slug: string };

/**
 * "Related guides": 2–3 text links from a tool page to posts on the same
 * subject. Server-rendered with the rest of the tool island, so the links are
 * in the HTML. English and zh-Hant only; see src/lib/tools/related-guides.ts.
 */
export default function RelatedGuides({ locale, slug }: Props) {
  const lang = RELATED_GUIDES_LOCALES.find((l) => l === locale);
  if (!lang) return null;
  const ids = relatedGuidesFor(slug).filter((id) => lang === 'en' || !GUIDES[id].enOnly);
  if (!ids.length) return null;

  // Inline styles: the Webflow stylesheet is unlayered, so it beats Tailwind's
  // layered utilities on h2 and a (size, colour, margins). The link styles
  // live in relatedGuides.css instead — an inline text-decoration would also
  // override the :hover underline.
  return (
    <section data-testid="tool-related-guides" style={{ padding: '8px 16px 0' }}>
      <div style={{ maxWidth: 1224, margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ fontSize: 18, lineHeight: 1.4, fontWeight: 600, color: '#2e2e2e', margin: '0 0 12px' }}>
          {RELATED_GUIDES_HEADING[lang]}
        </h2>
        <ul
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: '8px 32px',
          }}
        >
          {ids.map((id) => {
            const guide = GUIDES[id];
            return (
              <li key={id} style={{ margin: 0 }}>
                <a
                  href={localizedPath(locale, guide.path)}
                  className={[
                    'tool-related-guide-link',
                    'plausible-event-name--tool-related-guide-click',
                    `plausible-event-tool--${slug}`,
                    `plausible-event-guide--${id}`,
                    `plausible-event-locale--${locale}`,
                  ].join(' ')}
                >
                  {guide.label[lang]} →
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
