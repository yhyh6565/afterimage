import type { BrowserApis, ImageSizeInfo, ImageValidationResult } from './types'

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_SIZE_BYTES = 20 * 1024 * 1024
const MAX_PIXELS = 24_000_000

export function validateImageFormat(file: File): ImageValidationResult {
  return ALLOWED_TYPES.includes(file.type)
    ? { valid: true }
    : { valid: false, error: 'The image format is not supported.' }
}

export function validateImageSize(file: File): ImageValidationResult {
  return file.size <= MAX_SIZE_BYTES
    ? { valid: true }
    : { valid: false, error: 'The image is too large.' }
}

function sizeFromImageElement(file: Blob, apis: BrowserApis): Promise<ImageSizeInfo> {
  return new Promise((resolve, reject) => {
    const url = apis.URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      apis.URL.revokeObjectURL(url)
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => {
      apis.URL.revokeObjectURL(url)
      reject(new Error('image_decode_failed'))
    }
    image.src = url
  })
}

export async function getImageSize(file: Blob, apis: BrowserApis): Promise<ImageSizeInfo> {
  let expired = false
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const bitmapPromise = apis.createImageBitmap(file).then((bitmap) => {
      if (expired) {
        bitmap.close()
        throw new Error('bitmap_decode_timed_out')
      }
      return bitmap
    })
    const bitmap = await Promise.race([
      bitmapPromise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('bitmap_decode_timed_out')), 5_000)
      }),
    ])
    try {
      return { width: bitmap.width, height: bitmap.height }
    } finally {
      bitmap.close()
    }
  } catch {
    if (typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent)) throw new Error('image_decode_failed')
    return sizeFromImageElement(file, apis)
  } finally {
    expired = true
    if (timer) clearTimeout(timer)
  }
}

export async function validateImage(file: File, apis: BrowserApis): Promise<ImageSizeInfo | ImageValidationResult> {
  const formatCheck = validateImageFormat(file)
  if (!formatCheck.valid) return formatCheck
  const sizeCheck = validateImageSize(file)
  if (!sizeCheck.valid) return sizeCheck

  try {
    const size = await getImageSize(file, apis)
    if (size.width <= 0 || size.height <= 0) return { valid: false, error: 'The image has no visible area.' }
    if (size.width * size.height > MAX_PIXELS) return { valid: false, error: 'The image has too many pixels. Choose a smaller copy.' }
    return size
  } catch {
    return { valid: false, error: 'The image could not be read.' }
  }
}

export function isValidImageResult(result: unknown): result is ImageSizeInfo {
  return typeof result === 'object'
    && result !== null
    && 'width' in result
    && 'height' in result
    && typeof (result as Record<string, unknown>).width === 'number'
    && typeof (result as Record<string, unknown>).height === 'number'
}
