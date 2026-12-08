/**
 * Render ```mermaid code blocks (flowchart, pie, xychart-beta, …) in the browser.
 * Mermaid is loaded only on pages that have a diagram. The source block stays
 * in prerendered HTML, so readers without JS still see the definition.
 */

type MermaidApi = typeof import('mermaid').default

let mermaidPromise: Promise<MermaidApi> | null = null
let renderCount = 0

function loadMermaid(): Promise<MermaidApi> {
  mermaidPromise ??= import('mermaid').then((mod) => mod.default)
  return mermaidPromise
}

function cssVar(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return value || fallback
}

function themeConfig() {
  const dark = document.documentElement.getAttribute('data-theme') !== 'light'
  const paper = cssVar('--paper', dark ? '#171614' : '#faf7f0')
  const ink = cssVar('--ink', dark ? '#ede9e0' : '#1c1b19')
  const muted = cssVar('--muted', dark ? '#a39e94' : '#5c5850')
  const rule = cssVar('--rule', dark ? '#34312c' : '#e4dfd3')
  const accent = cssVar('--accent', dark ? '#f0553a' : '#c8321a')
  const link = cssVar('--link', dark ? '#e09980' : '#b55a42')
  const codeBg = cssVar('--code-bg', dark ? '#24221f' : '#efebe3')

  return {
    startOnLoad: false,
    securityLevel: 'strict' as const,
    theme: 'base' as const,
    fontFamily: cssVar('--mono', 'ui-monospace, monospace'),
    themeVariables: {
      darkMode: dark,
      background: paper,
      primaryColor: codeBg,
      primaryTextColor: ink,
      primaryBorderColor: muted,
      lineColor: muted,
      secondaryColor: codeBg,
      tertiaryColor: paper,
      textColor: ink,
      pie1: accent,
      pie2: link,
      pie3: muted,
      pie4: rule,
      pieStrokeColor: paper,
      pieOpacity: '1',
      pieOuterStrokeColor: rule,
      pieTitleTextColor: ink,
      pieSectionTextColor: paper,
      pieLegendTextColor: ink,
      xyChart: {
        backgroundColor: paper,
        titleColor: ink,
        xAxisLabelColor: muted,
        xAxisTitleColor: ink,
        xAxisTickColor: rule,
        xAxisLineColor: rule,
        yAxisLabelColor: muted,
        yAxisTitleColor: ink,
        yAxisTickColor: rule,
        yAxisLineColor: rule,
        plotColorPalette: `${accent}, ${muted}, ${link}`,
      },
    },
  }
}

type DiagramSlot = { figure: HTMLElement; source: string }

function collectDiagrams(root: HTMLElement): DiagramSlot[] {
  root.querySelectorAll<HTMLElement>('pre > code.language-mermaid').forEach((code) => {
    const pre = code.parentElement!
    if (pre.parentElement?.classList.contains('markdown-mermaid')) return
    const figure = document.createElement('figure')
    figure.className = 'markdown-mermaid'
    figure.dataset.source = code.textContent ?? ''
    pre.replaceWith(figure)
    figure.appendChild(pre)
  })

  return [...root.querySelectorAll<HTMLElement>('figure.markdown-mermaid')].map((figure) => ({
    figure,
    source: figure.dataset.source ?? '',
  }))
}

async function renderSlots(slots: DiagramSlot[], isCancelled: () => boolean) {
  if (slots.length === 0) return
  const mermaid = await loadMermaid()
  if (isCancelled()) return
  mermaid.initialize(themeConfig())

  for (const { figure, source } of slots) {
    if (isCancelled() || !figure.isConnected) return
    try {
      renderCount += 1
      const { svg } = await mermaid.render(`mermaid-${renderCount}`, source)
      if (isCancelled() || !figure.isConnected) return
      figure.innerHTML = svg
      figure.dataset.rendered = 'true'
      const svgEl = figure.querySelector('svg')
      if (svgEl) {
        svgEl.setAttribute('role', 'img')
        const title = source.match(/^\s*(?:title|pie\s+title)\s+"?([^"\n]+)"?/m)?.[1]
        if (title) svgEl.setAttribute('aria-label', title.trim())
      }
    } catch (error) {
      // Leave the source block visible when a diagram fails to parse.
      console.warn('Mermaid render failed', error)
    }
  }
}

/** Render diagrams under root and re-render when the site theme flips. */
export function bindMermaid(root: HTMLElement): () => void {
  let cancelled = false
  const isCancelled = () => cancelled

  if (!root.querySelector('pre > code.language-mermaid')) return () => {}

  void renderSlots(collectDiagrams(root), isCancelled)

  const observer = new MutationObserver(() => {
    void renderSlots(collectDiagrams(root), isCancelled)
  })
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })

  return () => {
    cancelled = true
    observer.disconnect()
  }
}
