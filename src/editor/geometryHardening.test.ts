import { describe, expect, it } from 'vitest'
import { clampBounds, exportFileName, letterboxRect, toPixelRect } from './geometry'

describe('editor hardening', () => {
  it('turns non-finite values into safe empty values', () => {
    expect(clampBounds({ x: Number.NaN, y: 0, width: Number.POSITIVE_INFINITY, height: .5 })).toEqual({ x: 0, y: 0, width: 0, height: .5 })
  })

  it('rounds redaction edges outward', () => {
    const rect = toPixelRect({ x: .333, y: 0, width: .9, height: 1 }, { width: 200, height: 100 })
    expect(rect.x).toBe(66)
    expect(rect.x + rect.width).toBe(200)
  })

  it('reports the fitted image area', () => {
    expect(letterboxRect({ width: 400, height: 400 }, { width: 200, height: 100 })).toEqual({ x: 0, y: 100, width: 400, height: 200 })
  })

  it('uses a neutral export name', () => {
    expect(exportFileName(new Date('2026-10-31T12:34:56Z'))).toBe('afterimage-20261031-123456.png')
  })
})
