import { parseFrontmatter } from './parseFrontmatter'

/** Not shown on the homepage yet — content kept in src/content/{id}/ */
export const DEFERRED_SECTIONS = ['bets', 'causes'] as const

export const SECTION_ORDER = [
  'me',
  'papers',
  'writing',
  'tools',
  'podcasts',
  'talks',
  'community',
  'awards',
] as const

export type SectionId = (typeof SECTION_ORDER)[number]
export type DeferredSectionId = (typeof DEFERRED_SECTIONS)[number]

export type ContentItem = {
  slug: string
  year: string
  title: string
  venue: string
  url: string
  blurb?: string
}

export type Section = {
  id: SectionId
  label: string
  hover: string
  intro?: string
  items: ContentItem[]
}

export type SiteFeatured = {
  tag: string
  title: string
  url: string
}

export type SiteFooterLink = {
  label: string
  url: string
}

export type SiteMeta = {
  name: string
  headline: string
  oneliner: string
  featured?: SiteFeatured | null
  footer: SiteFooterLink[]
}

export type MeProfile = {
  label: string
  hover: string
  photo?: string
  name: string
  headline: string
  bio: string
  now: string
  based: string
  ask: string
  skip: string
  write: string
}

type ItemFrontmatter = {
  year?: string | number
  title?: string
  venue?: string
  url?: string
  blurb?: string
}

type MetaFrontmatter = {
  label?: string
  hover?: string
  intro?: string
}

type MeFrontmatter = MetaFrontmatter & {
  photo?: string
  name?: string
  headline?: string
  now?: string
  based?: string
  ask?: string
  skip?: string
  write?: string
}

type SiteFrontmatter = {
  name?: string
  headline?: string
  oneliner?: string
  featured?: SiteFeatured | null
  footer?: SiteFooterLink[]
}

const modules = import.meta.glob('../content/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

function pathParts(path: string): { folder: string | null; filename: string } {
  // e.g. ../content/papers/do-ai-tutors-help.md or ../content/site.md
  const normalized = path.replace(/\\/g, '/')
  const after = normalized.split('/content/')[1] ?? ''
  const segments = after.split('/')
  if (segments.length === 1) {
    return { folder: null, filename: segments[0] ?? '' }
  }
  return {
    folder: segments[0] ?? null,
    filename: segments[segments.length - 1] ?? '',
  }
}

function loadSite(): SiteMeta {
  const raw = modules['../content/site.md']
  if (!raw) {
    throw new Error('Missing src/content/site.md')
  }
  const { data } = parseFrontmatter<SiteFrontmatter>(raw)
  return {
    name: data.name ?? 'Alejandro Sánchez',
    headline: data.headline ?? '',
    oneliner: data.oneliner ?? '',
    featured: data.featured ?? null,
    footer: Array.isArray(data.footer) ? data.footer : [],
  }
}

function loadMe(siteMeta: SiteMeta): MeProfile {
  const raw = modules['../content/me/_meta.md']
  if (!raw) {
    throw new Error('Missing src/content/me/_meta.md')
  }
  const { data, body } = parseFrontmatter<MeFrontmatter>(raw)
  const photo = data.photo?.trim()
  return {
    label: data.label ?? 'me',
    hover: data.hover ?? 'me · [n] · [one candid line about who I am]',
    photo: photo || undefined,
    name: data.name?.trim() || siteMeta.name,
    headline: data.headline?.trim() || siteMeta.headline,
    bio: body.trim(),
    now: data.now?.trim() || '',
    based: data.based?.trim() || '',
    ask: data.ask?.trim() || '',
    skip: data.skip?.trim() || '',
    write: data.write?.trim() || '',
  }
}

function loadSections(meProfile: MeProfile): Section[] {
  const byFolder = new Map<
    string,
    { meta?: MetaFrontmatter; items: { slug: string; data: ItemFrontmatter }[] }
  >()

  for (const [path, raw] of Object.entries(modules)) {
    const { folder, filename } = pathParts(path)
    if (!folder || !SECTION_ORDER.includes(folder as SectionId)) continue
    // Me is a single profile panel, not a year/title/venue list.
    if (folder === 'me') continue

    let bucket = byFolder.get(folder)
    if (!bucket) {
      bucket = { items: [] }
      byFolder.set(folder, bucket)
    }

    const { data } = parseFrontmatter(raw)
    if (filename === '_meta.md') {
      bucket.meta = data as MetaFrontmatter
      continue
    }

    const slug = filename.replace(/\.md$/, '')
    bucket.items.push({ slug, data: data as ItemFrontmatter })
  }

  return SECTION_ORDER.map((id) => {
    if (id === 'me') {
      return {
        id,
        label: meProfile.label,
        hover: meProfile.hover,
        items: [],
      }
    }

    const bucket = byFolder.get(id)
    const items: ContentItem[] = (bucket?.items ?? [])
      .map(({ slug, data }) => ({
        slug,
        year: String(data.year ?? ''),
        title: data.title ?? slug,
        venue: data.venue ?? '',
        url: data.url ?? '#',
        blurb: data.blurb?.trim() ? data.blurb.trim() : undefined,
      }))
      .sort((a, b) => {
        const yearDiff = Number(b.year) - Number(a.year)
        if (yearDiff !== 0) return yearDiff
        return a.slug.localeCompare(b.slug)
      })

    const intro = bucket?.meta?.intro?.trim()
    return {
      id,
      label: bucket?.meta?.label ?? id,
      hover: bucket?.meta?.hover ?? `${id} · [n] · [one candid line about my ${id}]`,
      intro: intro || undefined,
      items,
    }
  })
}

export const site = loadSite()
export const me = loadMe(site)
export const sections = loadSections(me)

export function getSection(id: string | null): Section | undefined {
  if (!id) return undefined
  return sections.find((s) => s.id === id)
}
