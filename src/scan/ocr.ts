import type { Bounds, Echo } from '../types/scan'
import { detectSensitiveText } from './textPatterns'

export interface OcrLine {
  text: string
  bbox: { x0: number; y0: number; x1: number; y1: number }
}

function normalizeBounds(line: OcrLine, width: number, height: number): Bounds {
  const x0 = Math.max(0, Math.min(width, line.bbox.x0))
  const y0 = Math.max(0, Math.min(height, line.bbox.y0))
  const x1 = Math.max(x0, Math.min(width, line.bbox.x1))
  const y1 = Math.max(y0, Math.min(height, line.bbox.y1))
  return {
    x: x0 / width,
    y: y0 / height,
    width: (x1 - x0) / width,
    height: (y1 - y0) / height,
  }
}

export function ocrLinesToEchoes(lines: OcrLine[], imageWidth: number, imageHeight: number): Echo[] {
  if (imageWidth <= 0 || imageHeight <= 0) return []

  return lines.flatMap((line, lineIndex) =>
    detectSensitiveText(line.text).map((finding, findingIndex) => ({
      id: `text-${lineIndex}-${findingIndex}-${finding.kind}`,
      kind: finding.kind,
      label: finding.label,
      detail: finding.detail,
      risk: finding.risk,
      status: 'found' as const,
      bounds: normalizeBounds(line, imageWidth, imageHeight),
      source: 'text' as const,
    })),
  )
}
