import type { Bounds } from '../types/scan'

export interface PixelBounds {
  x: number
  y: number
  width: number
  height: number
}

const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value))

export function clampBounds(bounds: Bounds): Bounds {
  const x = clamp(bounds.x)
  const y = clamp(bounds.y)
  return {
    x,
    y,
    width: clamp(bounds.width, 0, 1 - x),
    height: clamp(bounds.height, 0, 1 - y),
  }
}

export function normalizedToPixels(bounds: Bounds, imageWidth: number, imageHeight: number): PixelBounds {
  const safe = clampBounds(bounds)
  return {
    x: Math.round(safe.x * imageWidth),
    y: Math.round(safe.y * imageHeight),
    width: Math.round(safe.width * imageWidth),
    height: Math.round(safe.height * imageHeight),
  }
}

export function dragToNormalizedBounds(
  start: { x: number; y: number },
  end: { x: number; y: number },
  viewport: { width: number; height: number },
  image: { width: number; height: number },
): Bounds | null {
  if (viewport.width <= 0 || viewport.height <= 0 || image.width <= 0 || image.height <= 0) return null
  const scale = Math.min(viewport.width / image.width, viewport.height / image.height)
  const shownWidth = image.width * scale
  const shownHeight = image.height * scale
  const offsetX = (viewport.width - shownWidth) / 2
  const offsetY = (viewport.height - shownHeight) / 2
  const x1 = clamp((Math.min(start.x, end.x) - offsetX) / shownWidth)
  const y1 = clamp((Math.min(start.y, end.y) - offsetY) / shownHeight)
  const x2 = clamp((Math.max(start.x, end.x) - offsetX) / shownWidth)
  const y2 = clamp((Math.max(start.y, end.y) - offsetY) / shownHeight)
  if (x2 <= x1 || y2 <= y1) return null
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 }
}
