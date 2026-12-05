import type { ContentItem, SectionId } from './content'

export const PREVIEW_SECTIONS = [
  'papers',
  'writing',
  'products',
  'podcasts',
  'talks',
  'community',
] as const satisfies readonly SectionId[]

export type PreviewSectionId = (typeof PREVIEW_SECTIONS)[number]

export const PREVIEW_LIMIT = 3

export function isPreviewSection(id: SectionId): id is PreviewSectionId {
  return (PREVIEW_SECTIONS as readonly string[]).includes(id)
}

function joinMeta(parts: Array<string | number | undefined | null>): string {
  return parts
    .map((p) => (p == null ? '' : String(p).trim()))
    .filter(Boolean)
    .join(' · ')
}

export function formatPreviewMeta(
  sectionId: SectionId,
  item: ContentItem
): string {
  switch (sectionId) {
    case 'products':
      return joinMeta([
        item.kind,
        item.metric,
        item.status && item.status !== 'active' ? item.status : undefined,
      ])
    case 'writing':
      return joinMeta([
        item.topics?.length ? item.topics.join(', ') : undefined,
        item.minutes != null ? `${item.minutes} min` : undefined,
        item.date,
      ])
    case 'papers':
      return joinMeta([item.kind, item.outlet, item.signal])
    case 'talks':
      return joinMeta([item.event, item.reach])
    case 'podcasts':
      return joinMeta([
        item.role,
        item.show,
        item.episode != null && item.episode !== ''
          ? `Ep. ${item.episode}`
          : undefined,
        item.minutes != null ? `${item.minutes} min` : undefined,
      ])
    case 'community':
      return joinMeta([item.impact])
    default:
      return joinMeta([item.venue, item.year])
  }
}
