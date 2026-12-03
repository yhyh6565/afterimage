import type { Redaction } from '../types/scan'
import { blurRadius, orderRedactions, pixelBlockSize, toPixelRect, type PixelBounds, type Size } from './geometry'

type Source = CanvasImageSource & Size

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function getContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D is not available')
  return context
}

function applySolid(context: CanvasRenderingContext2D, rect: PixelBounds) {
  context.fillStyle = '#071413'
  context.fillRect(rect.x, rect.y, rect.width, rect.height)
}

function applyBlur(context: CanvasRenderingContext2D, rect: PixelBounds) {
  const radius = blurRadius(rect)
  const snapshot = makeCanvas(rect.width + radius * 2, rect.height + radius * 2)
  const snapshotContext = getContext(snapshot)
  snapshotContext.drawImage(
    context.canvas,
    rect.x - radius,
    rect.y - radius,
    rect.width + radius * 2,
    rect.height + radius * 2,
    0,
    0,
    snapshot.width,
    snapshot.height,
  )
  context.save()
  context.beginPath()
  context.rect(rect.x, rect.y, rect.width, rect.height)
  context.clip()
  context.filter = `blur(${radius}px)`
  context.drawImage(snapshot, rect.x - radius, rect.y - radius)
  context.restore()
}

function applyPixelate(context: CanvasRenderingContext2D, rect: PixelBounds) {
  const block = pixelBlockSize(rect)
  const small = makeCanvas(Math.max(1, Math.ceil(rect.width / block)), Math.max(1, Math.ceil(rect.height / block)))
  const smallContext = getContext(small)
  smallContext.drawImage(context.canvas, rect.x, rect.y, rect.width, rect.height, 0, 0, small.width, small.height)
  context.save()
  context.beginPath()
  context.rect(rect.x, rect.y, rect.width, rect.height)
  context.clip()
  context.imageSmoothingEnabled = false
  context.drawImage(small, 0, 0, small.width, small.height, rect.x, rect.y, small.width * block, small.height * block)
  context.restore()
}

export function renderRedacted(source: Source, redactions: readonly Redaction[]): HTMLCanvasElement {
  const canvas = makeCanvas(source.width, source.height)
  const context = getContext(canvas)
  context.drawImage(source, 0, 0, source.width, source.height)
  for (const redaction of orderRedactions(redactions)) {
    const rect = toPixelRect(redaction.bounds, source)
    if (rect.width === 0 || rect.height === 0) continue
    if (redaction.mode === 'solid') applySolid(context, rect)
    else if (redaction.mode === 'blur') applyBlur(context, rect)
    else applyPixelate(context, rect)
  }
  return canvas
}

export function exportRedactedPng(source: Source, redactions: readonly Redaction[]): Promise<Blob> {
  const canvas = renderRedacted(source, redactions)
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('The safe copy could not be made.')), 'image/png')
  })
}
