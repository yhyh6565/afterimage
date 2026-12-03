import jsQR from 'jsqr'
import type { Echo } from '../types/scan'

export function detectQrCode(image: ImageData): Echo[] {
  const result = jsQR(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' })
  if (!result) return []

  const points = [result.location.topLeftCorner, result.location.topRightCorner, result.location.bottomLeftCorner, result.location.bottomRightCorner]
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const left = Math.max(0, Math.min(...xs))
  const top = Math.max(0, Math.min(...ys))
  const right = Math.min(image.width, Math.max(...xs))
  const bottom = Math.min(image.height, Math.max(...ys))

  return [{
    id: 'qr-0',
    kind: 'qr',
    label: 'QR code',
    detail: 'A code can hide a private link or account.',
    risk: 'medium',
    status: 'found',
    source: 'qr',
    bounds: {
      x: left / image.width,
      y: top / image.height,
      width: (right - left) / image.width,
      height: (bottom - top) / image.height,
    },
  }]
}
