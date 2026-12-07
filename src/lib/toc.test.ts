import { describe, expect, it } from 'vitest'
import {
  TOC_MIN_HEADINGS,
  TOC_MIN_MINUTES,
  addHeadingIds,
  extractToc,
  preparePostHtml,
  shouldShowToc,
  slugifyHeading,
} from './toc'

describe('toc', () => {
  it('slugifies headings', () => {
    expect(slugifyHeading('What we mean by an artifact')).toBe(
      'what-we-mean-by-an-artifact',
    )
    expect(slugifyHeading('1. Capability-filtered catalogs')).toBe(
      '1-capability-filtered-catalogs',
    )
  })

  it('adds unique ids to h2/h3 and extracts toc entries', () => {
    const html =
      '<h2>Hello World</h2><p>x</p><h3>Nested</h3><h2>Hello World</h2>'
    const withIds = addHeadingIds(html)
    expect(withIds).toContain('id="hello-world"')
    expect(withIds).toContain('id="nested"')
    expect(withIds).toContain('id="hello-world-2"')
    expect(extractToc(withIds)).toEqual([
      { id: 'hello-world', text: 'Hello World', depth: 2 },
      { id: 'nested', text: 'Nested', depth: 3 },
      { id: 'hello-world-2', text: 'Hello World', depth: 2 },
    ])
  })

  it('leaves existing ids alone', () => {
    const html = '<h2 id="custom">Keep</h2>'
    expect(addHeadingIds(html)).toBe(html)
  })

  it('gates TOC on minutes and heading count', () => {
    const entries = [
      { id: 'a', text: 'A', depth: 2 as const },
      { id: 'b', text: 'B', depth: 2 as const },
    ]
    expect(shouldShowToc(TOC_MIN_MINUTES, entries)).toBe(true)
    expect(shouldShowToc(TOC_MIN_MINUTES - 1, entries)).toBe(false)
    expect(shouldShowToc(18, entries.slice(0, TOC_MIN_HEADINGS - 1))).toBe(false)
  })

  it('preparePostHtml returns html + toc together', () => {
    const { html, toc } = preparePostHtml('<h2>One</h2><h2>Two</h2>')
    expect(html).toContain('id="one"')
    expect(toc).toHaveLength(2)
  })
})
