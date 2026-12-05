/**
 * Strings that must never appear in public MCP catalog or tool payloads.
 * Keep in sync with api/lib/privacy-denylist.ts and scripts/lib/privacy-denylist.mjs.
 */
export const PRIVACY_DENYLIST = [
  'Subway',
  'Banco de Crédito del Perú',
  'Banco de Credito del Peru',
  'BCP:',
  '$220k',
  '$250k',
  'Job Hunt Tracker',
  '15b3YKuSSm5PeBog-hhr8e6AGLe9sEw27O7W_mlvwQO4',
  'Nestlé',
  'Nestle',
  "L'Oréal",
  'Loreal',
  'Digitel',
  'Guanajuato state prison',
  'TV Azteca',
  'La Trinidad hospital',
] as const
