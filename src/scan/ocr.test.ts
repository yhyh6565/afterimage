import { describe, expect, it } from 'vitest'
import { ocrLinesToEchoes } from './ocr'

describe('ocrLinesToEchoes', () => {
  it('normalizes and clamps OCR bounds', () => {
    const [echo] = ocrLinesToEchoes([{ text: 'jamie@example.com', bbox: { x0: -5, y0: 10, x1: 120, y1: 35 } }], 100, 50)
    expect(echo.bounds).toEqual({ x: 0, y: 0.2, width: 1, height: 0.5 })
  })

  it('ignores invalid image sizes', () => {
    expect(ocrLinesToEchoes([], 0, 50)).toEqual([])
  })
})
