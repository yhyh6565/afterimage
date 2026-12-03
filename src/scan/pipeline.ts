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

export interface ScanWarning { detectorId: string; message: string }
export interface PipelineResult { result: ScanResult; warnings: ScanWarning[] }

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
  const outcomes = await Promise.all(detectors.map(async (detector) => {
    try {
      return { detectorId: detector.id, echoes: await detector.run(context) }
    } catch {
      return { detectorId: detector.id, echoes: [] as Echo[], failed: true }
    }
  }))

  return {
    result: {
      echoes: stableEchoes(outcomes.flatMap((outcome) => outcome.echoes)),
      scannedAt: Date.now(),
      localOnly: true,
    },
    warnings: outcomes.flatMap((outcome) => outcome.failed
      ? [{ detectorId: outcome.detectorId, message: 'This check could not finish.' }]
      : []),
  }
}
