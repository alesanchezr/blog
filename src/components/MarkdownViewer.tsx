import { useEffect, useRef, useState } from 'preact/hooks'
import { bindMermaid } from '../lib/mermaid'

type MarkdownViewerProps = {
  html: string
}

type LightboxState = {
  src: string
  alt: string
}

const GALLERY_GAP_PX = 12
const GALLERY_MOBILE_MAX = 520

function isImageOnlyParagraph(el: Element): boolean {
  if (el.tagName !== 'P') return false
  const meaningful = [...el.childNodes].filter((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return Boolean(node.textContent?.trim())
    }
    return node.nodeType === Node.ELEMENT_NODE
  })
  if (meaningful.length !== 1) return false
  const only = meaningful[0]
  return only.nodeType === Node.ELEMENT_NODE && (only as Element).tagName === 'IMG'
}

function prepareImage(img: HTMLImageElement) {
  img.classList.add('markdown-gallery__img')
  img.setAttribute('tabindex', '0')
  img.setAttribute('role', 'button')
  img.setAttribute(
    'aria-label',
    img.alt?.trim() ? `Enlarge image: ${img.alt.trim()}` : 'Enlarge image'
  )
}

function prepareStandaloneImage(img: HTMLImageElement) {
  img.classList.add('markdown-img')
  img.setAttribute('tabindex', '0')
  img.setAttribute('role', 'button')
  img.setAttribute(
    'aria-label',
    img.alt?.trim() ? `Enlarge image: ${img.alt.trim()}` : 'Enlarge image'
  )
}

/** Place each item into the currently shortest column. */
function layoutMasonry(gallery: HTMLElement) {
  const items = [
    ...gallery.querySelectorAll<HTMLElement>('.markdown-gallery__item'),
  ]
  if (items.length === 0) return

  const width = gallery.clientWidth
  if (width <= 0) return

  const singleColumn = width <= GALLERY_MOBILE_MAX
  const columns = singleColumn ? 1 : 2
  const gap = GALLERY_GAP_PX
  const colWidth = singleColumn ? width : (width - gap) / 2
  const heights = Array.from({ length: columns }, () => 0)

  gallery.classList.add('markdown-gallery--masonry')
  gallery.style.position = 'relative'
  gallery.style.height = 'auto'

  for (const item of items) {
    item.style.position = 'absolute'
    item.style.width = `${colWidth}px`
    item.style.margin = '0'

    const col = heights.indexOf(Math.min(...heights))
    const top = heights[col]
    const left = col * (colWidth + gap)
    item.style.top = `${top}px`
    item.style.left = `${left}px`

    const height = item.offsetHeight
    heights[col] = top + height + gap
  }

  gallery.style.height = `${Math.max(0, Math.max(...heights) - gap)}px`
}

function waitForImages(gallery: HTMLElement): Promise<void> {
  const images = [...gallery.querySelectorAll('img')]
  if (images.length === 0) return Promise.resolve()

  return Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete && img.naturalHeight > 0) {
            resolve()
            return
          }
          const done = () => resolve()
          img.addEventListener('load', done, { once: true })
          img.addEventListener('error', done, { once: true })
        })
    )
  ).then(() => undefined)
}

function bindMasonry(gallery: HTMLElement): () => void {
  let frame = 0

  const relayout = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => layoutMasonry(gallery))
  }

  const onResize = () => relayout()
  window.addEventListener('resize', onResize)

  void waitForImages(gallery).then(relayout)
  relayout()

  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('resize', onResize)
  }
}

/** Group consecutive image-only paragraphs into a 2-column gallery. */
function enhanceImageRuns(root: HTMLElement): HTMLElement[] {
  const galleries: HTMLElement[] = []
  const children = [...root.children]
  let i = 0
  while (i < children.length) {
    const el = children[i]
    if (!isImageOnlyParagraph(el)) {
      i += 1
      continue
    }

    const run: Element[] = [el]
    let j = i + 1
    while (j < children.length && isImageOnlyParagraph(children[j])) {
      run.push(children[j])
      j += 1
    }

    if (run.length >= 2) {
      const gallery = document.createElement('div')
      gallery.className = 'markdown-gallery'
      run[0].before(gallery)

      for (const paragraph of run) {
        const img = paragraph.querySelector('img')
        if (!img) {
          paragraph.remove()
          continue
        }
        prepareImage(img)
        const figure = document.createElement('figure')
        figure.className = 'markdown-gallery__item'
        figure.appendChild(img)
        gallery.appendChild(figure)
        paragraph.remove()
      }
      galleries.push(gallery)
    } else {
      const img = run[0].querySelector('img')
      if (img) prepareStandaloneImage(img)
    }

    i = j
  }

  root
    .querySelectorAll('img:not(.markdown-gallery__img):not(.markdown-img)')
    .forEach((node) => {
      prepareStandaloneImage(node as HTMLImageElement)
    })

  return galleries
}

export function MarkdownViewer({ html }: MarkdownViewerProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [lightbox, setLightbox] = useState<LightboxState | null>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const galleries = enhanceImageRuns(root)
    const cleanups = galleries.map(bindMasonry)
    cleanups.push(bindMermaid(root))
    return () => {
      for (const cleanup of cleanups) cleanup()
    }
  }, [html])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const openFromEvent = (event: Event) => {
      const target = event.target
      if (!(target instanceof HTMLImageElement)) return
      if (
        !target.classList.contains('markdown-gallery__img') &&
        !target.classList.contains('markdown-img')
      ) {
        return
      }
      event.preventDefault()
      setLightbox({ src: target.currentSrc || target.src, alt: target.alt || '' })
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      const target = event.target
      if (!(target instanceof HTMLImageElement)) return
      if (
        !target.classList.contains('markdown-gallery__img') &&
        !target.classList.contains('markdown-img')
      ) {
        return
      }
      event.preventDefault()
      setLightbox({ src: target.currentSrc || target.src, alt: target.alt || '' })
    }

    root.addEventListener('click', openFromEvent)
    root.addEventListener('keydown', onKeyDown)
    return () => {
      root.removeEventListener('click', openFromEvent)
      root.removeEventListener('keydown', onKeyDown)
    }
  }, [html])

  useEffect(() => {
    if (!lightbox) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(null)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [lightbox])

  return (
    <>
      <div
        ref={rootRef}
        class="markdown-body"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {lightbox ? (
        <div
          class="markdown-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.alt || 'Enlarged image'}
        >
          <button
            type="button"
            class="markdown-lightbox__backdrop"
            aria-label="Close image"
            onClick={() => setLightbox(null)}
          />
          <button
            type="button"
            class="markdown-lightbox__close"
            aria-label="Close image"
            onClick={() => setLightbox(null)}
          >
            ×
          </button>
          <img
            class="markdown-lightbox__img"
            src={lightbox.src}
            alt={lightbox.alt}
          />
        </div>
      ) : null}
    </>
  )
}
