import { Fragment } from 'preact'
import { useEffect } from 'preact/hooks'
import { marked } from 'marked'
import { me, site } from '../lib/content'
import { buildMeJsonLd } from '../lib/jsonLd.ts'
import { setPageMeta } from '../lib/pageMeta'
import { MarkdownViewer } from './MarkdownViewer'
import { SECTION_ICONS } from './SectionIcons'

type MePageProps = {
  onNavigate: (path: string) => void
}

function writeHref(write: string): string {
  if (!write) return '#'
  if (write.startsWith('mailto:') || write.startsWith('http')) return write
  return `mailto:${write}`
}

function writeLabel(write: string): string {
  if (!write) return 'email'
  return write.replace(/^mailto:/i, '') || 'email'
}

export function MePage({ onNavigate }: MePageProps) {
  useEffect(() => {
    setPageMeta({
      title: `${me.name} · me`,
      description: me.headline,
      canonical: 'https://alesanchezr.com/me',
      jsonLd: buildMeJsonLd({ site, me }),
    })
  }, [])

  const bioHtml = me.bio ? String(marked(me.bio)) : ''
  const facts = [
    { label: 'now', value: me.now },
    { label: 'based', value: me.based },
    { label: 'ask me', value: me.ask },
    { label: 'skip', value: me.skip },
  ].filter((fact) => fact.value)

  const handleBack = (e: Event) => {
    e.preventDefault()
    onNavigate('/')
  }

  return (
    <article class="me">
      <div class="me__top">
        <a class="me__back" href="/" onClick={handleBack}>
          ← back to home
        </a>
        <p class="me__mark" aria-hidden="true">
          {SECTION_ICONS.me}
          <span>me</span>
        </p>
      </div>

      <div class="me__inner">
        {me.photo ? (
          <img class="me__photo" src={me.photo} alt={me.name} />
        ) : (
          <div class="me__photo me__photo--empty" aria-hidden="true">
            photo
          </div>
        )}
        <h1 class="me__name">{me.name}</h1>
        <p class="me__headline">{me.headline}</p>
        {me.bio ? (
          <div class="me__bio">
            <MarkdownViewer html={bioHtml} />
          </div>
        ) : null}
        {facts.length > 0 || me.write ? (
          <dl class="me__facts">
            {facts.map((fact) => (
              <Fragment key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </Fragment>
            ))}
            {me.write ? (
              <Fragment key="write">
                <dt>write</dt>
                <dd>
                  <a href={writeHref(me.write)}>{writeLabel(me.write)}</a>
                </dd>
              </Fragment>
            ) : null}
          </dl>
        ) : null}
      </div>

      <footer class="me__footer">
        {site.footer.map((link) => (
          <a key={link.label} href={link.url}>
            {link.label}
          </a>
        ))}
      </footer>
    </article>
  )
}
