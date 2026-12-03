export type EchoKind = 'face' | 'email' | 'phone' | 'qr' | 'location' | 'metadata' | 'secret' | 'custom'
export type RiskLevel = 'low' | 'medium' | 'high'
export type EchoStatus = 'found' | 'marked' | 'cleared'

export interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

export interface Echo {
  id: string
  kind: EchoKind
  label: string
  detail: string
  risk: RiskLevel
  status: EchoStatus
  bounds?: Bounds
  source: 'vision' | 'text' | 'qr' | 'metadata' | 'manual'
}

export interface ScanProgress {
  stage: 'idle' | 'loading' | 'vision' | 'text' | 'codes' | 'metadata' | 'complete' | 'error'
  value: number
  message: string
}

export interface ImageDocument {
  file: File
  sourceUrl: string
  width: number
  height: number
  name: string
}

export interface Redaction {
  echoId: string
  bounds: Bounds
  mode: 'solid' | 'blur' | 'pixelate'
}

export interface ScanResult {
  echoes: Echo[]
  scannedAt: number
  localOnly: true
}
