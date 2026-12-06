import { useEffect, useRef, useState } from 'preact/hooks'
import { me, sections, site, getSection, type SectionId } from '../lib/content'
import {
  PREVIEW_LIMIT,
  PREVIEW_SECTIONS,
  formatPreviewMeta,
  isPreviewSection,
} from '../lib/previewMeta'
import { buildHomeJsonLd } from '../lib/jsonLd.ts'
import { setPageMeta } from '../lib/pageMeta'
import {
  CONTACT_DISPLAY_LABELS,
  CONTACT_ICON_LABELS,
  CONTACT_ICONS,
} from './ContactIcons'
import { SECTION_ICONS } from './SectionIcons'

const PAGE_SECTIONS: Partial<Record<SectionId, string>> = {
  me: '/me',
  awards: '/awards',
}

/** First accordion section shown when `/` has no hash. */
const DEFAULT_OPEN: SectionId = PREVIEW_SECTIONS[0]

function navigateInternal(
  e: Event,
  url: string,
  onNavigate: (path: string) => void
) {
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

function readHash(): SectionId | null {
  if (typeof window === 'undefined') return null
  const id = window.location.hash.slice(1)
  if (!id) return null
  if (id in PAGE_SECTIONS) return null
  return getSection(id) ? (id as SectionId) : null
}

/** Hash wins; otherwise open the default preview so `/` is never blank. */
function initialOpen(): SectionId {
  return readHash() ?? DEFAULT_OPEN
}

type HomePageProps = {
  onNavigate: (path: string) => void
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [open, setOpen] = useState<SectionId | null>(initialOpen)
  const [hoverId, setHoverId] = useState<SectionId | null>(null)
  const listRef = useRef<HTMLElement>(null)

  useEffect(() => {
    setPageMeta({
      title: site.name,
      description: [site.headline, site.oneliner].filter(Boolean).join('. '),
      canonical: 'https://alesanchezr.com/',
      jsonLd: buildHomeJsonLd({ site, me }),
    })
  }, [])

  useEffect(() => {
    const hash = window.location.hash.slice(1)
    const pagePath = PAGE_SECTIONS[hash as SectionId]
    if (pagePath) {
      onNavigate(pagePath)
      return
    }
    const onHash = () => setOpen(readHash() ?? DEFAULT_OPEN)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [onNavigate])

  useEffect(() => {
    if (!open || !isPreviewSection(open)) return
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const frame = requestAnimationFrame(() => {
      const el = listRef.current
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({
          behavior: reduceMotion ? 'auto' : 'smooth',
          block: 'nearest',
        })
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [open])

  const setOpenSection = (id: SectionId | null) => {
    setOpen(id)
    const next = id ? `#${id}` : window.location.pathname
    window.history.replaceState(null, '', next)
  }

  const handleSectionClick = (id: SectionId) => {
    const pagePath = PAGE_SECTIONS[id]
    if (pagePath) {
      onNavigate(pagePath)
      return
    }
    setOpenSection(open === id ? null : id)
  }

  const shownHover = hoverId ?? open
  const hoverSection = shownHover ? getSection(shownHover) : undefined
  const openSection = open ? getSection(open) : undefined
  const previewItems = openSection
    ? openSection.items.slice(0, PREVIEW_LIMIT)
    : []
  const contactLinks = site.footer.filter((link) =>
    CONTACT_ICON_LABELS.has(link.label.toLowerCase())
  )
  const footerLinks = site.footer.filter(
    (link) => !CONTACT_ICON_LABELS.has(link.label.toLowerCase())
  )

  return (
    <div class="home">
      <header class="home__header">
        {me.photo ? (
          <img class="home__photo" src={me.photo} alt="" />
        ) : null}
        <h1>{site.name}</h1>
        <p class="home__headline">{site.headline}</p>
        {contactLinks.length > 0 ? (
          <nav class="home__contacts" aria-label="Contact">
            {contactLinks.map((link) => {
              const key = link.label.toLowerCase()
              const icon = CONTACT_ICONS[key]
              const name = CONTACT_DISPLAY_LABELS[key] ?? link.label
              const external = link.url.startsWith('http')
              return (
                <a
                  key={link.label}
                  href={link.url}
                  aria-label={name}
                  title={name}
                  {...(external
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                >
                  {icon}
                  <span class="home__contact-label">{name}</span>
                </a>
              )
            })}
          </nav>
        ) : null}
        <p class="home__oneliner">{site.oneliner}</p>
      </header>

      <nav
        class="home__nav"
        aria-label="Sections"
        onMouseLeave={() => setHoverId(null)}
      >
        {sections.map((section) => {
          const isPage = Boolean(PAGE_SECTIONS[section.id])
          return (
            <button
              key={section.id}
              type="button"
              class="home__ico"
              data-id={section.id}
              aria-expanded={isPage ? undefined : open === section.id}
              aria-controls={isPage ? undefined : 'home-list'}
              onClick={() => handleSectionClick(section.id)}
              onMouseEnter={() => setHoverId(section.id)}
              onFocus={() => setHoverId(section.id)}
            >
              {SECTION_ICONS[section.id]}
              <span>{section.label}</span>
            </button>
          )
        })}
      </nav>

      <p class="home__hoverline" aria-live="polite">
        {hoverSection ? hoverSection.hover : '\u00A0'}
      </p>

      <section
        ref={listRef}
        id="home-list"
        class="home__preview"
        hidden={!openSection || !isPreviewSection(openSection.id)}
      >
        {openSection && isPreviewSection(openSection.id)
          ? previewItems.map((item, i) => {
              const meta = formatPreviewMeta(openSection.id, item)
              return (
                <a
                  key={item.slug}
                  class="home__preview-item"
                  href={item.url}
                  style={{ animationDelay: `${i * 70}ms` }}
                  onClick={(e) => navigateInternal(e, item.url, onNavigate)}
                  {...(item.url.startsWith('http')
                    ? { target: '_blank', rel: 'noopener noreferrer' }
                    : {})}
                >
                  <span class="home__preview-title">{item.title}</span>
                  {meta ? (
                    <span class="home__preview-meta">{meta}</span>
                  ) : null}
                </a>
              )
            })
          : null}
        {openSection &&
        isPreviewSection(openSection.id) &&
        openSection.items.length > PREVIEW_LIMIT ? (
          <button
            type="button"
            class="home__preview-more"
            style={{ animationDelay: `${PREVIEW_LIMIT * 70}ms` }}
            onClick={() => onNavigate(`/${openSection.id}`)}
          >
            see the rest →
          </button>
        ) : null}
      </section>

      {site.featured && (
        <p class="home__featured">
          <span class="home__tag">{site.featured.tag}</span>
          <a href={site.featured.url}>{site.featured.title} →</a>
        </p>
      )}

      <footer class="home__footer">
        {footerLinks.map((link) => (
          <a key={link.label} href={link.url}>
            {link.label}
          </a>
        ))}
      </footer>
    </div>
  )
}
