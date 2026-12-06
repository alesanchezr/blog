import { describe, it, expect, beforeEach } from 'vitest'
import { render, fireEvent } from '@testing-library/preact'
import { HomePage } from './HomePage'
import { PREVIEW_SECTIONS } from '../lib/previewMeta'

const DEFAULT_OPEN = PREVIEW_SECTIONS[0]

describe('HomePage default section', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/')
  })

  it('opens the default preview when `/` has no hash', () => {
    const { container } = render(<HomePage onNavigate={() => {}} />)
    const preview = container.querySelector('#home-list')
    expect(preview).toBeTruthy()
    expect(preview?.hasAttribute('hidden')).toBe(false)
    expect(preview?.querySelectorAll('.home__preview-item').length).toBeGreaterThan(
      0
    )

    const defaultBtn = container.querySelector(
      `button.home__ico[data-id="${DEFAULT_OPEN}"]`
    )
    expect(defaultBtn?.getAttribute('aria-expanded')).toBe('true')
  })

  it('opens the section from the URL hash', () => {
    window.history.pushState({}, '', '/#writing')
    const { container } = render(<HomePage onNavigate={() => {}} />)
    const writingBtn = container.querySelector(
      'button.home__ico[data-id="writing"]'
    )
    expect(writingBtn?.getAttribute('aria-expanded')).toBe('true')
    expect(
      container.querySelector('#home-list')?.hasAttribute('hidden')
    ).toBe(false)
  })

  it('still toggles the open section closed on click', () => {
    const { container } = render(<HomePage onNavigate={() => {}} />)
    const defaultBtn = container.querySelector(
      `button.home__ico[data-id="${DEFAULT_OPEN}"]`
    )
    expect(defaultBtn).toBeTruthy()
    fireEvent.click(defaultBtn!)
    expect(defaultBtn?.getAttribute('aria-expanded')).toBe('false')
    expect(
      container.querySelector('#home-list')?.hasAttribute('hidden')
    ).toBe(true)
  })
})
