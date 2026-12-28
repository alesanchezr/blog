import { describe, expect, it } from 'vitest'
import {
  buildPaperCitationTags,
  derivePaperDescription,
  formatAuthorLastFirst,
  isPlaceholderDoi,
  truncateAtWordBoundary,
} from './paperMeta'

describe('truncateAtWordBoundary', () => {
  it('leaves short text alone', () => {
    expect(truncateAtWordBoundary('hello world', 160)).toBe('hello world')
  })

  it('cuts at a word boundary under the max', () => {
    const long =
      'Four measurable levers for a coding classroom: how long knowledge sticks, how clear and frequent feedback is, whether learners reach mastery before advancing, and whether they stay motivated enough to continue.'
    const out = truncateAtWordBoundary(long, 160)
    expect(out.length).toBeLessThanOrEqual(160)
    expect(out.endsWith(' ')).toBe(false)
    expect(out.includes('motivated enough to continue')).toBe(false)
  })
})

describe('derivePaperDescription', () => {
  it('prefers plainWords over abstract', () => {
    expect(
      derivePaperDescription({
        plainWords: 'Short take.',
        abstract: 'Longer abstract paragraph.\n\nSecond.',
        subtitle: 'A subtitle',
      })
    ).toBe('Short take.')
  })

  it('falls back to first abstract paragraph', () => {
    expect(
      derivePaperDescription({
        abstract: 'First para stays.\n\nSecond is ignored.',
        subtitle: 'Sub',
      })
    ).toBe('First para stays.')
  })
})

describe('formatAuthorLastFirst', () => {
  it('reorders a normal name', () => {
    expect(formatAuthorLastFirst('Alejandro Sánchez')).toBe('Sánchez, Alejandro')
  })

  it('leaves bracket placeholders alone', () => {
    expect(formatAuthorLastFirst('[Co-author]')).toBe('[Co-author]')
  })
})

describe('isPlaceholderDoi', () => {
  it('flags bracket templates', () => {
    expect(isPlaceholderDoi('10.1145/[DOI]')).toBe(true)
    expect(isPlaceholderDoi('arXiv:[ID]')).toBe(true)
  })

  it('keeps real DOIs', () => {
    expect(isPlaceholderDoi('10.1145/1234567.1234568')).toBe(false)
  })
})

describe('buildPaperCitationTags', () => {
  it('builds publisher tags for non-peer-reviewed papers', () => {
    const tags = buildPaperCitationTags({
      title: 'Mastering Technical Knowledge',
      subtitle: 'A science-based framework for technical education',
      authors: [{ name: 'Alejandro Sánchez' }],
      affiliations: [{ id: 1, name: '4Geeks Academy, Miami' }],
      status: 'published framework',
      date: '2026-08-22',
      resources: [
        {
          kind: 'web',
          url: 'https://4geeks.com/en/blog/ai-powered-learning/mastering-technical-knowledge',
        },
      ],
    })
    const byName = Object.fromEntries(
      tags.filter((t) => t.name !== 'citation_author').map((t) => [t.name, t.content])
    )
    expect(byName.citation_title).toBe(
      'Mastering Technical Knowledge: A science-based framework for technical education'
    )
    expect(byName.citation_publication_date).toBe('2026/08/22')
    expect(byName.citation_publisher).toBe('4Geeks Academy, Miami')
    expect(byName.citation_public_url).toContain('4geeks.com')
    expect(tags.filter((t) => t.name === 'citation_author').map((t) => t.content)).toEqual([
      'Sánchez, Alejandro',
    ])
  })

  it('skips placeholder DOIs and prefers pdf url', () => {
    const tags = buildPaperCitationTags({
      title: 'Do AI tutors help?',
      authors: [{ name: 'Alejandro Sánchez' }],
      status: 'peer reviewed',
      venue: 'Proceedings of L@S',
      doi: '10.1145/[DOI]',
      year: 2026,
      resources: [
        { kind: 'pdf', url: '/papers/example.pdf' },
        { kind: 'web', url: 'https://example.com' },
      ],
    })
    const names = tags.map((t) => t.name)
    expect(names).toContain('citation_conference_title')
    expect(names).not.toContain('citation_doi')
    expect(names).toContain('citation_pdf_url')
    expect(names).not.toContain('citation_public_url')
  })
})

describe('paper revisions', () => {
  it('parses latest and archived paths', async () => {
    const { parsePaperPath } = await import('./paperMeta')
    expect(parsePaperPath('/papers/foo')).toEqual({ slug: 'foo' })
    expect(parsePaperPath('/papers/foo/v1')).toEqual({ slug: 'foo', version: 1 })
    expect(parsePaperPath('/papers/foo/')).toEqual({ slug: 'foo' })
    expect(parsePaperPath('/posts/foo')).toBeNull()
  })

  it('formats revision dates', async () => {
    const { formatRevisionDate } = await import('./paperMeta')
    expect(formatRevisionDate('2026-12-18')).toBe('Dec 18, 2026')
    expect(formatRevisionDate('2026-03')).toBe('Mar 2026')
    expect(formatRevisionDate(2021)).toBe('2021')
    expect(formatRevisionDate(undefined)).toBeUndefined()
  })

  it('lists the current version first, then older ones', async () => {
    const { buildPaperRevisions } = await import('./paperMeta')
    const list = buildPaperRevisions('foo', {
      version: 2,
      date: '2026-12-18',
      changes: 'Rewrite.',
      revisions: [{ version: 1, date: 2021, summary: 'Draft.' }],
    })
    expect(list.map((r) => [r.version, r.url, r.current])).toEqual([
      [2, '/papers/foo', true],
      [1, '/papers/foo/v1', false],
    ])
    expect(list[1].date).toBe('2021')
  })

  it('is empty when there are no earlier versions', async () => {
    const { buildPaperRevisions } = await import('./paperMeta')
    expect(buildPaperRevisions('foo', { version: 1 })).toEqual([])
  })
})
