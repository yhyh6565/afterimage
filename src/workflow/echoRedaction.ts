/**
 * Echo redaction: convert detected echoes to redaction instructions.
 * Provides basic redaction mode selection based on echo kind.
 */

import type { Echo, Redaction, Bounds } from '../types/scan'

export type RedactionMode = 'solid' | 'blur' | 'pixelate'

/**
 * Get the default redaction mode for a detected echo kind.
 * - Faces: blur (preserves shape, removes identity)
 * - Text: solid (complete removal)
 * - QR/metadata: solid (complete removal)
 * - Custom: solid (user-drawn areas)
 */
export function getDefaultRedactionMode(kind: Echo['kind']): RedactionMode {
  if (kind === 'face') return 'blur'
  if (kind === 'custom') return 'solid'
  return 'solid'
}

/**
 * Validate that bounds are within image dimensions.
 */
export function validateBounds(bounds: Bounds, imageWidth: number, imageHeight: number): boolean {
  // Normalized coordinates: 0 to 1
  return (
    bounds.x >= 0
    && bounds.y >= 0
    && bounds.x <= 1
    && bounds.y <= 1
    && bounds.width > 0
    && bounds.height > 0
    && bounds.x + bounds.width <= 1
    && bounds.y + bounds.height <= 1
  )
}

/**
 * Create a redaction instruction from a detected echo.
 * Returns null if the echo has no bounds or they are invalid.
 */
export function echoToRedaction(
  echo: Echo,
  imageWidth: number,
  imageHeight: number,
): Redaction | null {
  if (!echo.bounds) return null

  // Validate bounds are within image
  if (!validateBounds(echo.bounds, imageWidth, imageHeight)) {
    return null
  }

  return {
    echoId: echo.id,
    bounds: echo.bounds,
    mode: getDefaultRedactionMode(echo.kind),
  }
}

/**
 * Convert all echoes with bounds to redactions.
 */
export function echosToRedactions(
  echoes: Echo[],
  imageWidth: number,
  imageHeight: number,
): Redaction[] {
  return echoes
    .map((echo) => echoToRedaction(echo, imageWidth, imageHeight))
    .filter((r): r is Redaction => r !== null)
}
