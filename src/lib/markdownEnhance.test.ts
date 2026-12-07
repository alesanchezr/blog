import { describe, expect, it } from 'vitest'
import { marked } from 'marked'
import { enhanceMarkdownHtml } from './markdownEnhance'

async function fromMarkdown(md: string): Promise<string> {
  const result = marked(md)
  const html = result instanceof Promise ? await result : result
  return enhanceMarkdownHtml(typeof html === 'string' ? html : '')
}

describe('enhanceMarkdownHtml', () => {
  it('rewrites [!lesson] blockquotes into labeled asides', async () => {
    const html = await fromMarkdown('> [!lesson]\n> Test your safety rules against the owner.')
    expect(html).toContain('class="md-callout md-callout--lesson"')
    expect(html).toContain('class="md-callout__label">Lesson</p>')
    expect(html).toContain('Test your safety rules against the owner.')
    expect(html).not.toContain('<blockquote>')
    expect(html).not.toContain('[!lesson]')
  })

  it('supports [!note] and [!warn] on the same line as the tag', async () => {
    const note = await fromMarkdown('> [!note] A proposal is a hidden draft.')
    expect(note).toContain('md-callout--note')
    expect(note).toContain('>Note</p>')
    expect(note).toContain('A proposal is a hidden draft.')

    const warn = await fromMarkdown('> [!warn] Missing data is an alarm.')
    expect(warn).toContain('md-callout--warn')
    expect(warn).toContain('>Warn</p>')
    expect(warn).toContain('Missing data is an alarm.')
  })

  it('keeps multi-paragraph callout bodies', async () => {
    const html = await fromMarkdown(
      '> [!lesson]\n> First line.\n>\n> Second paragraph.',
    )
    expect(html).toContain('md-callout--lesson')
    expect(html).toContain('<p>First line.</p>')
    expect(html).toContain('<p>Second paragraph.</p>')
  })

  it('leaves plain blockquotes unchanged', async () => {
    const html = await fromMarkdown('> A regular quote')
    expect(html).toContain('<blockquote>')
    expect(html).toContain('A regular quote')
    expect(html).not.toContain('md-callout')
  })

  it('passes <mark> through unmarked', async () => {
    const html = await fromMarkdown('Agents shared <mark>one login</mark>.')
    expect(html).toContain('<mark>one login</mark>')
    expect(html).toBe(enhanceMarkdownHtml(html))
  })

  it('is a no-op when there is no callout marker', () => {
    const input = '<p>Hello</p><blockquote><p>quote</p></blockquote>'
    expect(enhanceMarkdownHtml(input)).toBe(input)
  })
})
