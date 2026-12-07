import type { ComponentChildren } from 'preact'

/** Labels in site.footer that render as header contact icons, not text links. */
export const CONTACT_ICON_LABELS = new Set([
  'email',
  'linkedin',
  'github',
  'x',
])

/** Visible / tooltip names for header contact icons. */
export const CONTACT_DISPLAY_LABELS: Record<string, string> = {
  email: 'Email',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  x: 'X',
}

function Svg({ children }: { children: ComponentChildren }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24">
      {children}
    </svg>
  )
}

export const CONTACT_ICONS: Record<string, ComponentChildren> = {
  email: (
    <Svg>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 7l9 7 9-7" />
    </Svg>
  ),
  linkedin: (
    <Svg>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </Svg>
  ),
  github: (
    <Svg>
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 17.38 9 18v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </Svg>
  ),
  x: (
    <Svg>
      <path d="M4 4l16 16M20 4 4 20" />
    </Svg>
  ),
}
