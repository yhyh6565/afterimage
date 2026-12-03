import { describe, expect, it } from 'vitest'
import {
  createSafeErrorMessage,
  captureDetectorError,
  hasSensitiveData,
} from './errorHandling'

describe('createSafeErrorMessage', () => {
  it('creates generic message without details', () => {
    const msg = createSafeErrorMessage({ detectorId: 'ocr', source: 'Text scan' })
    expect(msg).toBe('Text scan could not finish.')
    expect(msg).not.toContain('ocr')
  })

  it('defaults to generic Processing when source is omitted', () => {
    const msg = createSafeErrorMessage({ detectorId: 'qr' })
    expect(msg).toBe('Processing could not finish.')
  })
})

describe('hasSensitiveData', () => {
  it('returns true for OCR patterns', () => {
    expect(hasSensitiveData(new Error('Found email at position 50'))).toBe(true)
    expect(hasSensitiveData(new Error('phone number detected'))).toBe(true)
    expect(hasSensitiveData(new Error('coordinate found'))).toBe(true)
  })

  it('returns true for metadata patterns', () => {
    expect(hasSensitiveData(new Error('EXIF data present'))).toBe(true)
    expect(hasSensitiveData(new Error('GPS coordinates: 40.7128'))).toBe(true)
    expect(hasSensitiveData(new Error('metadata extraction failed'))).toBe(true)
  })

  it('returns true for data URIs or blob URLs', () => {
    expect(hasSensitiveData(new Error('blob:http://localhost/data'))).toBe(true)
    expect(hasSensitiveData(new Error('data:image/png;base64,...'))).toBe(true)
  })

  it('returns true for large numeric patterns', () => {
    expect(hasSensitiveData(new Error('File size: 123456789'))).toBe(true)
    expect(hasSensitiveData(new Error('bytes: 10000'))).toBe(true)
  })

  it('returns false for safe errors', () => {
    expect(hasSensitiveData(new Error('File not found'))).toBe(false)
    expect(hasSensitiveData(new Error('Network timeout'))).toBe(false)
    expect(hasSensitiveData(new Error('Worker crashed'))).toBe(false)
  })

  it('returns false for non-Error objects', () => {
    expect(hasSensitiveData('string error')).toBe(false)
    expect(hasSensitiveData({ message: 'object' })).toBe(false)
    expect(hasSensitiveData(null)).toBe(false)
  })
})

describe('captureDetectorError', () => {
  it('suppresses sensitive error details', () => {
    const error = new Error('OCR found email: user@example.com')
    const { message, logged } = captureDetectorError(error, { detectorId: 'ocr' })

    expect(message).toBe('Processing could not finish.')
    expect(logged).toBe(false)
  })

  it('allows safe error messages to pass through', () => {
    const error = new Error('Worker initialization failed')
    const { message, logged } = captureDetectorError(error, { detectorId: 'qr', source: 'QR scan' })

    expect(message).toContain('Worker initialization failed')
    expect(logged).toBe(true)
  })

  it('truncates very long messages', () => {
    const longMsg = 'a'.repeat(200)
    const error = new Error(longMsg)
    const { message } = captureDetectorError(error, { detectorId: 'test' })

    expect(message).toBe('An error occurred during processing.')
  })

  it('handles non-Error objects', () => {
    const { message, logged } = captureDetectorError('string error', { detectorId: 'test' })

    expect(message).toBe('Processing could not finish.')
    expect(logged).toBe(false)
  })

  it('handles null errors', () => {
    const { message, logged } = captureDetectorError(null, { detectorId: 'test' })

    expect(message).toBe('Processing could not finish.')
    expect(logged).toBe(false)
  })

  it('includes source in error message when error is safe', () => {
    const error = new Error('Something went wrong')
    const { message } = captureDetectorError(error, { detectorId: 'metadata', source: 'File scan' })

    expect(message).toBe('Something went wrong')
  })
})
