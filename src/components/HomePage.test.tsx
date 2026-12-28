import { describe, it, expect, beforeEach } from 'vitest'
import { render, fireEvent } from '@testing-library/preact'
import { HomePage } from './HomePage'

describe('HomePage default section', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/')
  })

  it('opens no preview when `/` has no hash', () => {
    const { container } = render(<HomePage onNavigate={() => {}} />)
    const preview = container.querySelector('#home-list')
    expect(preview).toBeTruthy()
    expect(preview?.hasAttribute('hidden')).toBe(true)
    expect(preview?.querySelectorAll('.home__preview-item').length).toBe(0)

    const expanded = container.querySelectorAll(
      'button.home__ico[aria-expanded="true"]'
    )
    expect(expanded.length).toBe(0)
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

  it('opens a section on click and closes it on second click', () => {
    const { container } = render(<HomePage onNavigate={() => {}} />)
    const papersBtn = container.querySelector(
      'button.home__ico[data-id="papers"]'
    )
    expect(papersBtn).toBeTruthy()
    expect(papersBtn?.getAttribute('aria-expanded')).toBe('false')

    fireEvent.click(papersBtn!)
    expect(papersBtn?.getAttribute('aria-expanded')).toBe('true')
    expect(
      container.querySelector('#home-list')?.hasAttribute('hidden')
    ).toBe(false)

    fireEvent.click(papersBtn!)
    expect(papersBtn?.getAttribute('aria-expanded')).toBe('false')
    expect(
      container.querySelector('#home-list')?.hasAttribute('hidden')
    ).toBe(true)
  })
})
