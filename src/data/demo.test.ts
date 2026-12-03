import { describe, expect, it } from 'vitest'
import { DEMO_ECHOES } from './demo'

describe('demo echoes', () => {
  it('uses unique ids and normalized bounds', () => {
    expect(new Set(DEMO_ECHOES.map((echo) => echo.id)).size).toBe(DEMO_ECHOES.length)

    for (const echo of DEMO_ECHOES) {
      expect(echo.bounds).toBeDefined()
      const bounds = echo.bounds!
      expect(bounds.x).toBeGreaterThanOrEqual(0)
      expect(bounds.y).toBeGreaterThanOrEqual(0)
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(1)
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(1)
    }
  })
})
