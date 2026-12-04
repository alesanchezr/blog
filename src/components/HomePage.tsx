import { useEffect, useState } from 'preact/hooks'
import { me, sections, site, getSection, type SectionId } from '../lib/content'
import { SECTION_ICONS } from './SectionIcons'

const PAGE_SECTIONS: Partial<Record<SectionId, string>> = {
  me: '/me',
  awards: '/awards',
}

function readHash(): SectionId | null {
  if (typeof window === 'undefined') return null
  const id = window.location.hash.slice(1)
  if (id in PAGE_SECTIONS) return null
  return getSection(id) ? (id as SectionId) : null
}

type HomePageProps = {
  onNavigate: (path: string) => void
}

export function HomePage({ onNavigate }: HomePageProps) {
  const [open, setOpen] = useState<SectionId | null>(readHash)
  const [hoverId, setHoverId] = useState<SectionId | null>(null)

  useEffect(() => {
    const hash = window.location.hash.slice(1)
    const pagePath = PAGE_SECTIONS[hash as SectionId]
    if (pagePath) {
      onNavigate(pagePath)
      return
    }
    const onHash = () => setOpen(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [onNavigate])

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

  return (
    <div class="home">
      <header class="home__header">
        {me.photo ? (
          <img class="home__photo" src={me.photo} alt="" />
        ) : null}
        <h1>{site.name}</h1>
        <p class="home__headline">{site.headline}</p>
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
        id="home-list"
        class="home__list"
        hidden={!openSection}
      >
        {openSection?.items.map((item, i) => (
          <div
            key={item.slug}
            class="home__row"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <span class="home__year">{item.year}</span>
            <a
              class="home__title"
              href={item.url}
              onClick={(e) => {
                if (
                  item.url.startsWith('http') ||
                  item.url.startsWith('mailto:') ||
                  item.url === '#'
                ) {
                  return
                }
                e.preventDefault()
                onNavigate(item.url)
              }}
              {...(item.url.startsWith('http')
                ? { target: '_blank', rel: 'noopener noreferrer' }
                : {})}
            >
              {item.title}
            </a>
            <span class="home__venue">{item.venue}</span>
          </div>
        ))}
      </section>

      {site.featured && (
        <p class="home__featured">
          <span class="home__tag">{site.featured.tag}</span>
          <a href={site.featured.url}>{site.featured.title} →</a>
        </p>
      )}

      <footer class="home__footer">
        {site.footer.map((link) => (
          <a key={link.label} href={link.url}>
            {link.label}
          </a>
        ))}
      </footer>
    </div>
  )
}
