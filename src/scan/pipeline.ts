import type { Echo, ScanResult } from '../types/scan'

export interface ScanContext {
  file: File
  imageData?: ImageData
  width: number
  height: number
}

export interface Detector {
  id: string
  run(context: ScanContext): Promise<Echo[]> | Echo[]
}

export interface ScanWarning {
  detectorId: string
  message: string
}

export interface PipelineResult {
  result: ScanResult
  warnings: ScanWarning[]
}

const RISK_ORDER = { high: 0, medium: 1, low: 2 } as const

function stableEchoes(echoes: Echo[]): Echo[] {
  return [...echoes].sort((a, b) =>
    RISK_ORDER[a.risk] - RISK_ORDER[b.risk]
    || a.source.localeCompare(b.source)
    || a.kind.localeCompare(b.kind)
    || a.id.localeCompare(b.id),
  )
}

export async function runScanPipeline(context: ScanContext, detectors: Detector[]): Promise<PipelineResult> {
  const echoes: Echo[] = []
  const warnings: ScanWarning[] = []

  for (const detector of detectors) {
    try {
      echoes.push(...await detector.run(context))
    } catch {
      warnings.push({ detectorId: detector.id, message: 'This check could not finish.' })
    }
  }

  return {
    result: { echoes: stableEchoes(echoes), scannedAt: Date.now(), localOnly: true },
    warnings,
  }
}
