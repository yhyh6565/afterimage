/**
 * Image validation: format, size limits, and dimension checks.
 */

import type { ImageValidationResult, ImageSizeInfo, BrowserApis } from './types'

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_SIZE_BYTES = 20 * 1024 * 1024 // 20MB

export function validateImageFormat(file: File): ImageValidationResult {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { valid: false, error: 'The image format is not supported.' }
  }
  return { valid: true }
}

export function validateImageSize(file: File): ImageValidationResult {
  if (file.size > MAX_SIZE_BYTES) {
    return { valid: false, error: 'The image is too large.' }
  }
  return { valid: true }
}

/**
 * Check image dimensions using createImageBitmap.
 * This validates the image is decodable and measures its size.
 */
export async function getImageSize(
  file: Blob,
  apis: BrowserApis,
): Promise<ImageSizeInfo> {
  const bitmap = await apis.createImageBitmap(file)
  try {
    return { width: bitmap.width, height: bitmap.height }
  } finally {
    bitmap.close()
  }
}

/**
 * Comprehensive image validation: format, size, and dimension check.
 * Returns dimensions on success, error details on failure.
 */
export async function validateImage(
  file: File,
  apis: BrowserApis,
): Promise<ImageSizeInfo | ImageValidationResult> {
  const formatCheck = validateImageFormat(file)
  if (!formatCheck.valid) return formatCheck

  const sizeCheck = validateImageSize(file)
  if (!sizeCheck.valid) return sizeCheck

  try {
    return await getImageSize(file, apis)
  } catch {
    return { valid: false, error: 'The image could not be read.' }
  }
}

export function isValidImageResult(result: unknown): result is ImageSizeInfo {
  return (
    typeof result === 'object'
    && result !== null
    && 'width' in result
    && 'height' in result
    && typeof (result as Record<string, unknown>).width === 'number'
    && typeof (result as Record<string, unknown>).height === 'number'
  )
}
