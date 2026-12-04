/**
 * Normalize a video URL for iframe embed.
 * YouTube watch / youtu.be / embed / shorts → youtube embed URL.
 * Anything else is returned as-is for generic players (Vimeo, Loom, etc.).
 * Returns null when the value is missing or a placeholder.
 */
export function toEmbedSrc(video: string | undefined | null): string | null {
  if (!video) return null
  const trimmed = video.trim()
  if (!trimmed || trimmed === '#') return null

  const youtubeId = extractYouTubeId(trimmed)
  if (youtubeId) {
    const start = extractYouTubeStartSeconds(trimmed)
    const qs = start != null ? `?start=${start}` : ''
    return `https://www.youtube.com/embed/${youtubeId}${qs}`
  }

  return trimmed
}

/** YouTube watch / youtu.be / embed / shorts / bare id → video id, else null. */
export function extractYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url)
    const host = parsed.hostname.replace(/^www\./, '')

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0]
      return id || null
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        return parsed.searchParams.get('v')
      }
      const parts = parsed.pathname.split('/').filter(Boolean)
      if (
        parts[0] === 'embed' ||
        parts[0] === 'shorts' ||
        parts[0] === 'live' ||
        parts[0] === 'v'
      ) {
        return parts[1] || null
      }
    }
  } catch {
    // bare id
    if (/^[\w-]{11}$/.test(url.trim())) return url.trim()
  }

  return null
}

/** Prefer explicit thumb; otherwise derive from a YouTube URL. */
export function youtubeThumbnailUrl(
  url: string | undefined | null,
  thumbnail?: string | null,
): string | null {
  const explicit = thumbnail?.trim()
  if (explicit) return explicit
  if (!url) return null
  const id = extractYouTubeId(url.trim())
  if (!id) return null
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
}

/** Parse `t=` / `start=` (seconds or 1h2m3s) from a YouTube URL. */
function extractYouTubeStartSeconds(url: string): number | null {
  try {
    const parsed = new URL(url)
    const raw = parsed.searchParams.get('t') ?? parsed.searchParams.get('start')
    if (!raw) return null
    if (/^\d+$/.test(raw)) return Number(raw)
    const match = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/)
    if (!match) return null
    const hours = Number(match[1] ?? 0)
    const minutes = Number(match[2] ?? 0)
    const seconds = Number(match[3] ?? 0)
    const total = hours * 3600 + minutes * 60 + seconds
    return total > 0 ? total : null
  } catch {
    return null
  }
}
