import { describe, expect, it } from 'vitest'
import { clampBounds, dragToNormalizedBounds, normalizedToPixels } from './geometry'

describe('geometry', () => {
  it('clamps bounds inside the picture', () => {
    expect(clampBounds({ x: -1, y: .9, width: 3, height: .5 })).toEqual({ x: 0, y: .9, width: 1, height: .09999999999999998 })
  })

  it('maps normalized bounds to pixels', () => {
    expect(normalizedToPixels({ x: .25, y: .1, width: .5, height: .4 }, 1000, 500)).toEqual({ x: 250, y: 50, width: 500, height: 200 })
  })

  it('accounts for letterboxing during manual drag', () => {
    const bounds = dragToNormalizedBounds({ x: 250, y: 100 }, { x: 750, y: 400 }, { width: 1000, height: 500 }, { width: 1000, height: 1000 })
    expect(bounds?.x).toBe(0)
    expect(bounds?.y).toBeCloseTo(.2)
    expect(bounds?.width).toBe(1)
    expect(bounds?.height).toBeCloseTo(.6)
  })
})
