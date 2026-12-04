import type { ComponentChildren } from 'preact'
import type { DeferredSectionId, SectionId } from '../lib/content'

type IconProps = { children: ComponentChildren }

function Svg({ children }: IconProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      {children}
    </svg>
  )
}

export const SECTION_ICONS: Record<SectionId | DeferredSectionId, ComponentChildren> = {
  me: (
    <Svg>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5.5 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1" />
    </Svg>
  ),
  papers: (
    <Svg>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6M9 17h6" />
    </Svg>
  ),
  writing: (
    <Svg>
      <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19z" />
      <path d="M14.5 6.5l3 3" />
    </Svg>
  ),
  products: (
    <Svg>
      <rect x="4" y="4" width="7" height="7" rx="1" />
      <rect x="13" y="4" width="7" height="7" rx="1" />
      <rect x="4" y="13" width="7" height="7" rx="1" />
      <rect x="13" y="13" width="7" height="7" rx="1" />
    </Svg>
  ),
  podcasts: (
    <Svg>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </Svg>
  ),
  talks: (
    <Svg>
      <path d="M3 4h18M5 4v10h14V4M12 14v4M8 21l4-3 4 3" />
    </Svg>
  ),
  community: (
    <Svg>
      <circle cx="9" cy="9" r="2.5" />
      <circle cx="15" cy="9" r="2.5" />
      <circle cx="12" cy="14.5" r="2.5" />
      <path d="M6.5 16.5a4 4 0 0 1 5-1.5M17.5 16.5a4 4 0 0 0-5-1.5" />
    </Svg>
  ),
  awards: (
    <Svg>
      <circle cx="12" cy="9" r="5.5" />
      <path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5" />
    </Svg>
  ),
  bets: (
    <Svg>
      <path d="M3 17l6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </Svg>
  ),
  causes: (
    <Svg>
      <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />
    </Svg>
  ),
}
