import type { Bounds, Redaction } from '../types/scan'

export interface Size { width: number; height: number }
export interface Point { x: number; y: number }
export interface PixelBounds { x: number; y: number; width: number; height: number }

const clamp01 = (value: number) => Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0

export function clampBounds(bounds: Bounds): Bounds {
  const x = clamp01(bounds.x)
  const y = clamp01(bounds.y)
  return {
    x,
    y,
    width: Math.min(clamp01(bounds.width), 1 - x),
    height: Math.min(clamp01(bounds.height), 1 - y),
  }
}

export function toPixelRect(bounds: Bounds, image: Size): PixelBounds {
  const safe = clampBounds(bounds)
  const left = Math.floor(safe.x * image.width)
  const top = Math.floor(safe.y * image.height)
  const right = Math.min(image.width, Math.ceil((safe.x + safe.width) * image.width))
  const bottom = Math.min(image.height, Math.ceil((safe.y + safe.height) * image.height))
  return { x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) }
}

export function normalizedToPixels(bounds: Bounds, imageWidth: number, imageHeight: number): PixelBounds {
  return toPixelRect(bounds, { width: imageWidth, height: imageHeight })
}

export function toNormalizedBounds(rect: PixelBounds, image: Size): Bounds {
  if (image.width <= 0 || image.height <= 0) return { x: 0, y: 0, width: 0, height: 0 }
  return clampBounds({ x: rect.x / image.width, y: rect.y / image.height, width: rect.width / image.width, height: rect.height / image.height })
}

export function orderRedactions(redactions: readonly Redaction[]): Redaction[] {
  return [...redactions].sort((a, b) => a.bounds.y - b.bounds.y || a.bounds.x - b.bounds.x || a.echoId.localeCompare(b.echoId))
}

export function letterboxRect(container: Size, image: Size): PixelBounds {
  if (container.width <= 0 || container.height <= 0 || image.width <= 0 || image.height <= 0) return { x: 0, y: 0, width: 0, height: 0 }
  const scale = Math.min(container.width / image.width, container.height / image.height)
  const width = image.width * scale
  const height = image.height * scale
  return { x: (container.width - width) / 2, y: (container.height - height) / 2, width, height }
}

export function dragToBounds(start: Point, end: Point, container: Size, image: Size): Bounds | null {
  const box = letterboxRect(container, image)
  if (box.width === 0 || box.height === 0) return null
  const unit = (point: Point) => ({ x: clamp01((point.x - box.x) / box.width), y: clamp01((point.y - box.y) / box.height) })
  const a = unit(start)
  const b = unit(end)
  const bounds = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) }
  return bounds.width > 0 && bounds.height > 0 ? bounds : null
}

export function dragToNormalizedBounds(start: Point, end: Point, viewport: Size, image: Size): Bounds | null {
  return dragToBounds(start, end, viewport, image)
}

export function exportFileName(date: Date = new Date()): string {
  const stamp = date.toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-')
  return `afterimage-${stamp}.png`
}

export function pixelBlockSize(rect: PixelBounds): number {
  return Math.max(4, Math.round(Math.min(rect.width, rect.height) / 6))
}

export function blurRadius(rect: PixelBounds): number {
  return Math.max(12, Math.round(Math.min(rect.width, rect.height) / 3))
}
