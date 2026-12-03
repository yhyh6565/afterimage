import { describe, expect, it, vi } from 'vitest'
import {
  validateImageFormat,
  validateImageSize,
  getImageSize,
  validateImage,
  isValidImageResult,
} from './imageValidation'
import type { BrowserApis } from './types'

describe('validateImageFormat', () => {
  it('accepts PNG, JPEG, and WebP', () => {
    expect(validateImageFormat(new File([''], 'x.png', { type: 'image/png' }))).toEqual({ valid: true })
    expect(validateImageFormat(new File([''], 'x.jpg', { type: 'image/jpeg' }))).toEqual({ valid: true })
    expect(validateImageFormat(new File([''], 'x.webp', { type: 'image/webp' }))).toEqual({ valid: true })
  })

  it('rejects other formats', () => {
    const result = validateImageFormat(new File([''], 'x.svg', { type: 'image/svg+xml' }))
    expect(result.valid).toBe(false)
    expect(result.error).toBe('The image format is not supported.')
  })
})

describe('validateImageSize', () => {
  it('accepts files under 20MB', () => {
    const file = new File(['x'.repeat(1024)], 'x.png', { type: 'image/png' })
    expect(validateImageSize(file)).toEqual({ valid: true })
  })

  it('rejects files over 20MB', () => {
    const oversized = new File(
      ['x'.repeat(20 * 1024 * 1024 + 1)],
      'x.png',
      { type: 'image/png' },
    )
    const result = validateImageSize(oversized)
    expect(result.valid).toBe(false)
    expect(result.error).toBe('The image is too large.')
  })
})

describe('getImageSize', () => {
  it('returns dimensions using createImageBitmap', async () => {
    const mockBitmap = { width: 640, height: 480, close: vi.fn() }
    const apis: BrowserApis = {
      createImageBitmap: vi.fn().mockResolvedValue(mockBitmap),
      URL,
    }
    const blob = new Blob(['x'], { type: 'image/png' })

    const size = await getImageSize(blob, apis)

    expect(size).toEqual({ width: 640, height: 480 })
    expect(mockBitmap.close).toHaveBeenCalled()
  })

  it('closes bitmap even if it fails', async () => {
    const mockBitmap = { close: vi.fn() }
    const apis: BrowserApis = {
      createImageBitmap: vi.fn().mockResolvedValue(mockBitmap),
      URL,
    }

    try {
      await getImageSize(new Blob(['x']), apis)
    } catch {
      // expected
    }

    expect(mockBitmap.close).toHaveBeenCalled()
  })

  it('returns error if bitmap creation fails', async () => {
    const apis: BrowserApis = {
      createImageBitmap: vi.fn().mockRejectedValue(new Error('Corrupt image')),
      URL,
    }

    const result = await validateImage(new File(['x'], 'x.png', { type: 'image/png' }), apis)
    expect(isValidImageResult(result)).toBe(false)
    if (!isValidImageResult(result)) {
      expect(result.error).toBe('The image could not be read.')
    }
  })
})

describe('validateImage', () => {
  it('runs format, size, and dimension checks', async () => {
    const mockBitmap = { width: 1024, height: 768, close: vi.fn() }
    const apis: BrowserApis = {
      createImageBitmap: vi.fn().mockResolvedValue(mockBitmap),
      URL,
    }

    const result = await validateImage(
      new File(['x'.repeat(1000)], 'x.png', { type: 'image/png' }),
      apis,
    )

    expect(isValidImageResult(result)).toBe(true)
    if (isValidImageResult(result)) {
      expect(result.width).toBe(1024)
      expect(result.height).toBe(768)
    }
  })

  it('returns format error without calling bitmap', async () => {
    const apis: BrowserApis = {
      createImageBitmap: vi.fn(),
      URL,
    }

    const result = await validateImage(
      new File(['x'], 'x.svg', { type: 'image/svg+xml' }),
      apis,
    )

    expect(isValidImageResult(result)).toBe(false)
    expect(apis.createImageBitmap).not.toHaveBeenCalled()
  })
})

describe('isValidImageResult', () => {
  it('returns true for valid size info', () => {
    expect(isValidImageResult({ width: 100, height: 200 })).toBe(true)
  })

  it('returns false for invalid formats', () => {
    expect(isValidImageResult({ valid: false, error: 'x' })).toBe(false)
    expect(isValidImageResult({ width: '100', height: 200 })).toBe(false)
    expect(isValidImageResult(null)).toBe(false)
  })
})
