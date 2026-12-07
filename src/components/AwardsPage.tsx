import { useEffect } from 'preact/hooks'
import { getSection, site } from '../lib/content'
import { buildCollectionJsonLd } from '../lib/jsonLd.ts'
import { setPageMeta } from '../lib/pageMeta'
import { SECTION_ICONS } from './SectionIcons'

type AwardsPageProps = {
  onNavigate: (path: string) => void
}

export function AwardsPage({ onNavigate }: AwardsPageProps) {
  const section = getSection('awards')
  const items = section?.items ?? []
  const intro =
    section?.intro ??
    'Seven recognitions that track curriculum, product, and the developer rooms I helped build.'

  useEffect(() => {
    setPageMeta({
      title: 'Awards',
      description: intro,
      canonical: 'https://alesanchezr.com/awards',
      jsonLd: buildCollectionJsonLd({
        path: '/awards',
        title: section?.label ?? 'Awards',
        description: intro,
        items: items.map((item) => ({
          title: item.title,
          url: item.url,
        })),
      }),
    })
  }, [intro, section?.label, items])

  const handleBack = (e: Event) => {
    e.preventDefault()
    onNavigate('/')
  }

  return (
    <article class="awards">
      <div class="awards__top">
        <a class="awards__back" href="/" onClick={handleBack}>
          ← back to home
        </a>
        <p class="awards__mark" aria-hidden="true">
          {SECTION_ICONS.awards}
          <span>awards</span>
        </p>
      </div>

      <h1 class="awards__heading">Awards</h1>

      <p class="awards__intro">{intro}</p>

      <section class="awards__grid" aria-label="Awards">
        {items.map((item, i) => (
          <article
            key={item.slug}
            class="awards__card"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <div class="awards__card-icon" aria-hidden="true">
              {SECTION_ICONS.awards}
            </div>
            <p class="awards__year">{item.year}</p>
            <h2 class="awards__title">{item.title}</h2>
            <p class="awards__venue">{item.venue}</p>
            {item.blurb ? <p class="awards__blurb">{item.blurb}</p> : null}
            <a
              class="awards__link"
              href={item.url}
              aria-label={`Announcement for ${item.title}`}
              {...(item.url.startsWith('http')
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
            >
              announcement →
            </a>
            {item.archiveUrl ? (
              <a
                class="awards__link"
                href={item.archiveUrl}
                aria-label={`Archived copy for ${item.title}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                archived copy →
              </a>
            ) : null}
          </article>
        ))}
      </section>

      <footer class="awards__footer">
        {site.footer.map((link) => (
          <a key={link.label} href={link.url}>
            {link.label}
          </a>
        ))}
      </footer>
    </article>
  )
}
