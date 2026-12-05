import { useEffect } from 'preact/hooks'
import {
  getSection,
  site,
  type SectionId,
} from '../lib/content'
import { buildCollectionJsonLd } from '../lib/jsonLd.ts'
import { setPageMeta } from '../lib/pageMeta'
import { formatPreviewMeta, isPreviewSection } from '../lib/previewMeta'
import { SECTION_ICONS } from './SectionIcons'

const DEFAULT_INTROS: Partial<Record<SectionId, string>> = {
  products: 'Products I’ve shipped — strategy, scope, and systems. The full list.',
  papers: 'Formal publications, datasets, and standards work.',
  writing: 'Essays on tech, architecture, and how teams ship with AI.',
  podcasts: 'Conversations with engineers — hosting and guest seats.',
  talks: 'Stages, panels, and workshops — recorded when we can.',
  community: 'Meetups, hackathons, and the rooms I filled.',
}

type SectionIndexPageProps = {
  sectionId: SectionId
  onNavigate: (path: string) => void
}

export function SectionIndexPage({
  sectionId,
  onNavigate,
}: SectionIndexPageProps) {
  if (!isPreviewSection(sectionId)) {
    return null
  }

  const section = getSection(sectionId)
  const items = section?.items ?? []
  const label = section?.label ?? sectionId
  const intro = section?.intro ?? DEFAULT_INTROS[sectionId] ?? ''
  const hashBack = `/#${sectionId}`
  const heading = label.charAt(0).toUpperCase() + label.slice(1)

  useEffect(() => {
    setPageMeta({
      title: heading,
      description: intro || section?.hover || undefined,
      canonical: `https://alesanchezr.com/${sectionId}`,
      jsonLd: buildCollectionJsonLd({
        path: `/${sectionId}`,
        title: label,
        description: intro || section?.hover || undefined,
        items: items.map((item) => ({
          title: item.title,
          url: item.url,
        })),
      }),
    })
  }, [heading, intro, section?.hover, sectionId, label, items])

  const handleBack = (e: Event) => {
    e.preventDefault()
    onNavigate(hashBack)
  }

  const handleItem = (e: Event, url: string) => {
    if (
      url.startsWith('http') ||
      url.startsWith('mailto:') ||
      url === '#'
    ) {
      return
    }
    e.preventDefault()
    onNavigate(url)
  }

  return (
    <article class="section-index">
      <div class="section-index__top">
        <a class="section-index__back" href={hashBack} onClick={handleBack}>
          ← back to home
        </a>
        <p class="section-index__mark" aria-hidden="true">
          {SECTION_ICONS[sectionId]}
          <span>{label}</span>
        </p>
      </div>

      <h1 class="section-index__heading">{heading}</h1>

      {intro ? <p class="section-index__intro">{intro}</p> : null}

      <ul class="section-index__list" aria-label={heading}>
        {items.map((item, i) => {
          const meta = formatPreviewMeta(sectionId, item)
          const role =
            sectionId === 'products' &&
            item.leadership &&
            item.leadership.toLowerCase() !== 'none'
              ? item.leadership
              : null
          return (
            <li
              key={item.slug}
              class="section-index__row"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              {item.year ? (
                <span class="section-index__year">{item.year}</span>
              ) : (
                <span class="section-index__year" aria-hidden="true" />
              )}
              <div class="section-index__body">
                <a
                  class="section-index__title"
                  href={item.url}
                  onClick={(e) => handleItem(e, item.url)}
                  {...(item.url.startsWith('http')
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                >
                  {item.title}
                </a>
                {meta ? (
                  <p class="section-index__meta">{meta}</p>
                ) : null}
                {role ? <p class="section-index__role">{role}</p> : null}
              </div>
            </li>
          )
        })}
      </ul>

      <footer class="section-index__footer">
        {site.footer.map((link) => (
          <a key={link.label} href={link.url}>
            {link.label}
          </a>
        ))}
      </footer>
    </article>
  )
}
