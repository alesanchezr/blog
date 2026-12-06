import { describe, it, expect, beforeEach } from 'vitest'
import { render } from '@testing-library/preact'
import axe from 'axe-core'
import { App } from './app'

async function runAxe(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      // jsdom lacks full layout/color; keep structural + ARIA checks.
      'color-contrast': { enabled: false },
    },
  })
  return results.violations
}

describe('accessibility', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/')
    document.title = 'alesanchezr'
    document.documentElement.dataset.theme = 'dark'
  })

  it('home route has no serious axe violations', async () => {
    const { container } = render(<App />)
    // Allow home content + page meta effect to settle.
    await new Promise((r) => setTimeout(r, 20))
    const violations = await runAxe(container as HTMLElement)
    expect(violations).toEqual([])
  })

  it('exposes skip link and main landmark', () => {
    const { container } = render(<App />)
    const skip = container.querySelector('a.skip-link')
    const main = container.querySelector('main#main')
    expect(skip?.getAttribute('href')).toBe('#main')
    expect(main).toBeTruthy()
  })

  it('labels header contact icons with name and tooltip', () => {
    const { container } = render(<App />)
    const nav = container.querySelector('nav.home__contacts')
    expect(nav).toBeTruthy()
    const links = Array.from(nav!.querySelectorAll('a'))
    expect(links.length).toBeGreaterThanOrEqual(4)
    for (const link of links) {
      const name = link.getAttribute('aria-label')
      expect(name).toBeTruthy()
      expect(link.getAttribute('title')).toBe(name)
      expect(link.querySelector('.home__contact-label')?.textContent).toBe(name)
      expect(link.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    }
  })
})
