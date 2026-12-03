import type { Redaction } from '../types/scan'
import { normalizedToPixels } from './geometry'

export function stableRedactions(redactions: Redaction[]): Redaction[] {
  return [...redactions].sort((a, b) => a.echoId.localeCompare(b.echoId) || a.mode.localeCompare(b.mode))
}

export function applyRedactions(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource,
  width: number,
  height: number,
  redactions: Redaction[],
): void {
  context.drawImage(source, 0, 0, width, height)

  for (const redaction of stableRedactions(redactions)) {
    const box = normalizedToPixels(redaction.bounds, width, height)
    if (box.width === 0 || box.height === 0) continue

    if (redaction.mode === 'solid') {
      context.fillStyle = '#071413'
      context.fillRect(box.x, box.y, box.width, box.height)
      continue
    }

    context.save()
    context.beginPath()
    context.rect(box.x, box.y, box.width, box.height)
    context.clip()

    if (redaction.mode === 'blur') {
      context.filter = `blur(${Math.max(8, Math.round(Math.min(box.width, box.height) / 8))}px)`
      context.drawImage(source, 0, 0, width, height)
    } else {
      const sampleWidth = Math.max(1, Math.round(box.width / 12))
      const sampleHeight = Math.max(1, Math.round(box.height / 12))
      const buffer = document.createElement('canvas')
      buffer.width = sampleWidth
      buffer.height = sampleHeight
      const bufferContext = buffer.getContext('2d')
      if (bufferContext) {
        bufferContext.drawImage(source, box.x, box.y, box.width, box.height, 0, 0, sampleWidth, sampleHeight)
        context.imageSmoothingEnabled = false
        context.drawImage(buffer, 0, 0, sampleWidth, sampleHeight, box.x, box.y, box.width, box.height)
        context.imageSmoothingEnabled = true
      }
    }
    context.restore()
  }
}
