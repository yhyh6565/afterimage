import { describe, expect, it } from 'vitest'
import { faceBoxesToEchoes } from './face'

describe('faceBoxesToEchoes', () => {
  it('normalizes and clamps face boxes without copying image data', () => {
    const [echo] = faceBoxesToEchoes([{ originX: -10, originY: 20, width: 70, height: 50 }], { width: 100, height: 100 })
    expect(echo.bounds).toEqual({ x: 0, y: .2, width: .6, height: .5 })
    expect(echo.kind).toBe('face')
  })

  it('drops empty boxes and invalid image sizes', () => {
    expect(faceBoxesToEchoes([{ originX: 10, originY: 10, width: 0, height: 20 }], { width: 100, height: 100 })).toEqual([])
    expect(faceBoxesToEchoes([], { width: 0, height: 100 })).toEqual([])
  })
})
