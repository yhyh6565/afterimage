import { describe, expect, it } from 'vitest'
import {
  getDefaultRedactionMode,
  validateBounds,
  echoToRedaction,
  echosToRedactions,
} from './echoRedaction'
import type { Echo } from '../types/scan'

describe('getDefaultRedactionMode', () => {
  it('uses blur for faces', () => {
    expect(getDefaultRedactionMode('face')).toBe('blur')
  })

  it('uses solid for text-based echoes', () => {
    expect(getDefaultRedactionMode('email')).toBe('solid')
    expect(getDefaultRedactionMode('phone')).toBe('solid')
    expect(getDefaultRedactionMode('secret')).toBe('solid')
  })

  it('uses solid for QR codes', () => {
    expect(getDefaultRedactionMode('qr')).toBe('solid')
  })

  it('uses solid for metadata', () => {
    expect(getDefaultRedactionMode('location')).toBe('solid')
    expect(getDefaultRedactionMode('metadata')).toBe('solid')
  })

  it('uses solid for custom marks', () => {
    expect(getDefaultRedactionMode('custom')).toBe('solid')
  })
})

describe('validateBounds', () => {
  it('accepts valid normalized bounds (0-1)', () => {
    expect(validateBounds({ x: 0, y: 0, width: 0.1, height: 0.1 }, 1000, 1000)).toBe(true)
    expect(validateBounds({ x: 0.5, y: 0.5, width: 0.1, height: 0.1 }, 1000, 1000)).toBe(true)
    expect(validateBounds({ x: 0.9, y: 0.9, width: 0.1, height: 0.1 }, 1000, 1000)).toBe(true)
  })

  it('rejects bounds that exceed normalized range', () => {
    expect(validateBounds({ x: 0.9, y: 0.5, width: 0.5, height: 0.1 }, 1000, 1000)).toBe(false)
    expect(validateBounds({ x: 0.5, y: 0.9, width: 0.1, height: 0.5 }, 1000, 1000)).toBe(false)
  })

  it('rejects negative coordinates', () => {
    expect(validateBounds({ x: -0.1, y: 0, width: 0.1, height: 0.1 }, 1000, 1000)).toBe(false)
    expect(validateBounds({ x: 0, y: -0.1, width: 0.1, height: 0.1 }, 1000, 1000)).toBe(false)
  })

  it('rejects zero or negative dimensions', () => {
    expect(validateBounds({ x: 0, y: 0, width: 0, height: 0.1 }, 1000, 1000)).toBe(false)
    expect(validateBounds({ x: 0, y: 0, width: 0.1, height: 0 }, 1000, 1000)).toBe(false)
    expect(validateBounds({ x: 0, y: 0, width: -0.1, height: 0.1 }, 1000, 1000)).toBe(false)
  })
})

describe('echoToRedaction', () => {
  const baseEcho: Echo = {
    id: 'e1',
    kind: 'face',
    label: 'Face',
    detail: 'Person detected',
    risk: 'high',
    status: 'found',
    source: 'vision',
  }

  it('converts echo with valid bounds to redaction', () => {
    const echo: Echo = {
      ...baseEcho,
      bounds: { x: 0.1, y: 0.2, width: 0.3, height: 0.4 },
    }

    const redaction = echoToRedaction(echo, 1000, 1000)

    expect(redaction).toEqual({
      echoId: 'e1',
      bounds: { x: 0.1, y: 0.2, width: 0.3, height: 0.4 },
      mode: 'blur',
    })
  })

  it('returns null for echo without bounds', () => {
    expect(echoToRedaction(baseEcho, 1000, 1000)).toBeNull()
  })

  it('returns null for invalid bounds', () => {
    const echo: Echo = {
      ...baseEcho,
      bounds: { x: 0.9, y: 0.5, width: 0.5, height: 0.5 },
    }

    expect(echoToRedaction(echo, 1000, 1000)).toBeNull()
  })

  it('applies correct redaction mode per echo kind', () => {
    const faceEcho: Echo = { ...baseEcho, kind: 'face', bounds: { x: 0, y: 0, width: 0.1, height: 0.1 } }
    const emailEcho: Echo = { ...baseEcho, kind: 'email', bounds: { x: 0, y: 0, width: 0.1, height: 0.1 } }

    expect(echoToRedaction(faceEcho, 1000, 1000)?.mode).toBe('blur')
    expect(echoToRedaction(emailEcho, 1000, 1000)?.mode).toBe('solid')
  })
})

describe('echosToRedactions', () => {
  it('converts multiple echoes to redactions', () => {
    const echoes: Echo[] = [
      {
        id: 'e1',
        kind: 'face',
        label: 'Face',
        detail: 'Person',
        risk: 'high',
        status: 'found',
        source: 'vision',
        bounds: { x: 0.1, y: 0.1, width: 0.2, height: 0.2 },
      },
      {
        id: 'e2',
        kind: 'email',
        label: 'Email',
        detail: 'Mail',
        risk: 'high',
        status: 'found',
        source: 'text',
        bounds: { x: 0.5, y: 0.5, width: 0.1, height: 0.05 },
      },
    ]

    const redactions = echosToRedactions(echoes, 1000, 1000)

    expect(redactions).toHaveLength(2)
    expect(redactions[0].mode).toBe('blur')
    expect(redactions[1].mode).toBe('solid')
  })

  it('filters out echoes without bounds', () => {
    const echoes: Echo[] = [
      {
        id: 'e1',
        kind: 'face',
        label: 'Face',
        detail: 'Person',
        risk: 'high',
        status: 'found',
        source: 'vision',
      },
      {
        id: 'e2',
        kind: 'email',
        label: 'Email',
        detail: 'Mail',
        risk: 'high',
        status: 'found',
        source: 'text',
        bounds: { x: 0.5, y: 0.5, width: 0.1, height: 0.05 },
      },
    ]

    const redactions = echosToRedactions(echoes, 1000, 1000)

    expect(redactions).toHaveLength(1)
    expect(redactions[0].echoId).toBe('e2')
  })

  it('filters out echoes with invalid bounds', () => {
    const echoes: Echo[] = [
      {
        id: 'e1',
        kind: 'email',
        label: 'Email',
        detail: 'Mail',
        risk: 'high',
        status: 'found',
        source: 'text',
        bounds: { x: 0.9, y: 0.5, width: 0.5, height: 0.5 },
      },
    ]

    const redactions = echosToRedactions(echoes, 1000, 1000)

    expect(redactions).toHaveLength(0)
  })
})
