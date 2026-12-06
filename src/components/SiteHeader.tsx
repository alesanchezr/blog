import { sections, type SectionId } from '../lib/content'

const SECTION_HREF: Record<SectionId, string> = {
  me: '/me',
  papers: '/papers',
  writing: '/writing',
  products: '/products',
  podcasts: '/podcasts',
  talks: '/talks',
  community: '/community',
  awards: '/awards',
}

type SiteHeaderProps = {
  pathname: string
  onNavigate: (path: string) => void
}

/** Map a URL path to the section it belongs to (indexes + detail routes). */
export function sectionFromPath(pathname: string): SectionId | null {
  const path = pathname.replace(/^\//, '').trim()
  if (!path || path === 'home') return null
  if (path === 'me' || path.startsWith('me/')) return 'me'
  if (path === 'awards' || path.startsWith('awards/')) return 'awards'
  if (path.startsWith('posts/')) return 'writing'
  for (const section of sections) {
    if (section.id === 'me' || section.id === 'awards') continue
    if (path === section.id || path.startsWith(`${section.id}/`)) {
      return section.id
    }
  }
  return null
}

function isHomePath(pathname: string): boolean {
  const path = pathname.replace(/^\//, '').trim()
  return !path || path === 'home'
}

export function SiteHeader({ pathname, onNavigate }: SiteHeaderProps) {
  // Home already has the section icon grid; keep the first viewport brand-first.
  if (isHomePath(pathname)) return null

  const active = sectionFromPath(pathname)

  const go = (e: Event, href: string) => {
    e.preventDefault()
    onNavigate(href)
  }

  return (
    <header class="site-header">
      <a
        class="site-header__home"
        href="/"
        onClick={(e) => go(e, '/')}
      >
        home
      </a>
      <nav class="site-header__nav" aria-label="Sections">
        {sections.map((section) => {
          const href = SECTION_HREF[section.id]
          const isActive = active === section.id
          return (
            <a
              key={section.id}
              class={
                isActive
                  ? 'site-header__link is-active'
                  : 'site-header__link'
              }
              href={href}
              aria-current={isActive ? 'page' : undefined}
              onClick={(e) => go(e, href)}
            >
              {section.label}
            </a>
          )
        })}
      </nav>
    </header>
  )
}
