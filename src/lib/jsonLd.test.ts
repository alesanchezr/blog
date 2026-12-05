import { describe, expect, it } from 'vitest'
import {
  buildCreativeDetailJsonLd,
  buildPostJsonLd,
  parseLooseDate,
  personNode,
  resolveSchemaType,
  serializeJsonLd,
} from './jsonLd.ts'

describe('parseLooseDate', () => {
  it('parses month day year', () => {
    expect(parseLooseDate('May 13, 2025')).toBe('2025-05-13')
    expect(parseLooseDate('April 12, 2024')).toBe('2024-04-12')
    expect(parseLooseDate('December 1, 2026')).toBe('2026-12-01')
  })

  it('rejects fuzzy dates', () => {
    expect(parseLooseDate('2013–2014 · twelve monthly editions')).toBeNull()
    expect(parseLooseDate('ongoing')).toBeNull()
    expect(parseLooseDate('since 2020')).toBeNull()
    expect(parseLooseDate('Feb 2024')).toBeNull()
  })
})

describe('resolveSchemaType', () => {
  it('requires schemaType for community', () => {
    expect(() => resolveSchemaType({ sectionId: 'community' })).toThrow(
      /requires schemaType/
    )
  })

  it('uses allowlisted override', () => {
    expect(
      resolveSchemaType({ sectionId: 'community', schemaType: 'Event' })
    ).toBe('Event')
  })

  it('defaults papers by kind', () => {
    expect(resolveSchemaType({ sectionId: 'papers', paperKind: 'dataset' })).toBe(
      'Dataset'
    )
    expect(
      resolveSchemaType({ sectionId: 'papers', paperKind: 'publication' })
    ).toBe('Article')
  })

  it('rejects unknown types', () => {
    expect(() =>
      resolveSchemaType({ sectionId: 'talks', schemaType: 'Events' })
    ).toThrow(/allowlist/)
  })
})

describe('builders', () => {
  it('uses external canonical as BlogPosting url', () => {
    const graph = buildPostJsonLd({
      title: 'Mirror',
      description: 'Deck',
      date: 'April 12, 2024',
      canonical: 'https://4geeks.com/en/blog/example',
      path: '/posts/example',
    })
    const article = graph['@graph'].find(
      (n) => (n as { '@type'?: string })['@type'] === 'BlogPosting'
    ) as { url: string }
    expect(article.url).toBe('https://4geeks.com/en/blog/example')
  })

  it('nests VideoObject on CreativeWork', () => {
    const graph = buildCreativeDetailJsonLd({
      schemaType: 'CreativeWork',
      title: 'Talk',
      path: '/talks/demo',
      sectionPath: '/talks',
      sectionLabel: 'Talks',
      video: 'https://www.youtube.com/watch?v=abc',
    })
    const node = graph['@graph'][0] as { video?: { '@type': string } }
    expect(node.video?.['@type']).toBe('VideoObject')
  })

  it('builds Event with startDate', () => {
    const graph = buildCreativeDetailJsonLd({
      schemaType: 'Event',
      title: 'Meetup',
      date: 'May 13, 2025',
      venue: 'Miami',
      path: '/community/windsurf-miami-meetup',
      sectionPath: '/community',
      sectionLabel: 'Community',
    })
    const node = graph['@graph'][0] as {
      '@type': string
      startDate: string
      location: { name: string }
    }
    expect(node['@type']).toBe('Event')
    expect(node.startDate).toBe('2025-05-13')
    expect(node.location.name).toBe('Miami')
  })

  it('throws Event without parseable date', () => {
    expect(() =>
      buildCreativeDetailJsonLd({
        schemaType: 'Event',
        title: 'Series',
        date: '2013–2014',
        path: '/community/x',
        sectionPath: '/community',
        sectionLabel: 'Community',
      })
    ).toThrow(/parseable date/)
  })

  it('filters mailto from sameAs', () => {
    const person = personNode({
      name: 'Alejandro Sánchez',
      write: 'mailto:aalejo@gmail.com',
      footer: [
        { url: 'mailto:aalejo@gmail.com' },
        { url: 'https://github.com/alesanchezr' },
      ],
    }) as { sameAs?: string[]; email?: string }
    expect(person.email).toBe('aalejo@gmail.com')
    expect(person.sameAs).toEqual(['https://github.com/alesanchezr'])
  })

  it('escapes script breakers in serialize', () => {
    expect(serializeJsonLd({ x: '</script>' })).toContain('\\u003c')
  })
})
