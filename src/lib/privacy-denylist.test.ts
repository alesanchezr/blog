import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { PRIVACY_DENYLIST } from './privacy-denylist'

const ROOT = path.resolve(import.meta.dirname, '../..')

const PUBLIC_SURFACES = [
  'angles.yml',
  'experience.yml',
  'facts.yml',
  'src/content/me/_meta.md',
  'public/llms.txt',
  'public/content/about.md',
  'public/content/mcp.md',
]

describe('privacy denylist', () => {
  it('lists private resume/client strings', () => {
    expect(PRIVACY_DENYLIST.length).toBeGreaterThan(5)
    expect(PRIVACY_DENYLIST).toContain('Subway')
  })

  it('keeps public MCP source files clean', () => {
    for (const rel of PUBLIC_SURFACES) {
      const abs = path.join(ROOT, rel)
      if (!fs.existsSync(abs)) continue
      const text = fs.readFileSync(abs, 'utf8')
      for (const needle of PRIVACY_DENYLIST) {
        expect(text.includes(needle), `${rel} contains ${needle}`).toBe(false)
      }
    }
  })
})
