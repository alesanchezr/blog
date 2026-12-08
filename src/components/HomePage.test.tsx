import { describe, it, expect, beforeEach } from 'vitest'
import { render, fireEvent } from '@testing-library/preact'
import { HomePage } from './HomePage'
import { PREVIEW_SECTIONS } from '../lib/previewMeta'

describe('HomePage default section', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/')
  })

  it('opens no section when `/` has no hash', () => {
    const { container } = render(<HomePage onNavigate={() => {}} />)
    const preview = container.querySelector('#home-list')
    expect(preview).toBeTruthy()
    expect(preview?.hasAttribute('hidden')).toBe(true)
    expect(container.querySelectorAll('.home__preview-item').length).toBe(0)
    expect(
      container.querySelectorAll('button.home__ico[aria-expanded="true"]').length
    ).toBe(0)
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

  it('opens a section on click and closes it on a second click', () => {
    const { container } = render(<HomePage onNavigate={() => {}} />)
    const btn = container.querySelector(
      `button.home__ico[data-id="${PREVIEW_SECTIONS[0]}"]`
    )
    expect(btn).toBeTruthy()
    fireEvent.click(btn!)
    expect(btn?.getAttribute('aria-expanded')).toBe('true')
    expect(
      container.querySelector('#home-list')?.hasAttribute('hidden')
    ).toBe(false)
    fireEvent.click(btn!)
    expect(btn?.getAttribute('aria-expanded')).toBe('false')
    expect(
      container.querySelector('#home-list')?.hasAttribute('hidden')
    ).toBe(true)
  })
})
