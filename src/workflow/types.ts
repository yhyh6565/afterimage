/**
 * Workflow types for safe scan processing.
 * Defines interfaces for image validation, URL lifecycle, and error handling.
 */

export interface ImageValidationResult {
  valid: boolean
  error?: string
}

export interface ImageSizeInfo {
  width: number
  height: number
}

export interface ObjectUrlRef {
  url: string
  createdAt: number
}

export type BrowserApis = {
  createImageBitmap: typeof createImageBitmap
  URL: typeof URL
}

export interface WorkflowContext {
  file: File
  imageData?: ImageData
  sourceUrl?: string
  width: number
  height: number
  apis: BrowserApis
}

import type { ScanProgress } from '../types/scan'

export interface ScanWorkflowOptions {
  signal?: AbortSignal
  apis?: BrowserApis
  knownSize?: ImageSizeInfo
  onProgress?: (progress: ScanProgress) => void
}
