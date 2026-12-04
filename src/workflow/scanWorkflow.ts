import { runScanPipeline, type Detector } from '../scan/pipeline'
import { readFaceEchoes } from '../scan/face'
import { readMetadataEchoes, readOcrEchoes, readQrEchoes } from '../scan/adapters'
import type { Echo } from '../types/scan'
import { validateImage, validateImageFormat, validateImageSize, isValidImageResult } from './imageValidation'
import { UrlManager } from './urlLifecycle'
import { captureDetectorError } from './errorHandling'
import type { BrowserApis, ScanWorkflowOptions } from './types'

function getDefaultApis(): BrowserApis {
  return { createImageBitmap, URL }
}

export interface ScanWorkflowResult {
  success: boolean
  echoes: Echo[]
  warnings: string[]
  error?: string
  imageUrl?: string
  urlManager?: UrlManager
}

const cancelled = (): ScanWorkflowResult => ({
  success: false,
  echoes: [],
  warnings: [],
  error: 'The scan was cancelled.',
})

async function withDeadline<T>(run: (signal: AbortSignal) => Promise<T>, outerSignal?: AbortSignal, milliseconds = 45_000): Promise<T> {
  const controller = new AbortController()
  const relayAbort = () => controller.abort()
  outerSignal?.addEventListener('abort', relayAbort, { once: true })
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const task = run(controller.signal)
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort()
        reject(new Error('scan_deadline'))
      }, milliseconds)
    })
    return await Promise.race([task, deadline])
  } finally {
    if (timer) clearTimeout(timer)
    outerSignal?.removeEventListener('abort', relayAbort)
  }
}

export async function scanWorkflow(file: File, options: ScanWorkflowOptions = {}): Promise<ScanWorkflowResult> {
  const apis = options.apis ?? getDefaultApis()
  const urlManager = new UrlManager(apis)
  let imageUrl: string | undefined

  try {
    if (options.signal?.aborted) return cancelled()
    options.onProgress?.({ stage: 'loading', value: 0.05, message: 'Opening the picture…' })

    const validation = options.knownSize ?? await validateImage(file, apis)
    if (options.knownSize) {
      const format = validateImageFormat(file)
      if (!format.valid) return { success: false, echoes: [], warnings: [], error: format.error }
      const size = validateImageSize(file)
      if (!size.valid) return { success: false, echoes: [], warnings: [], error: size.error }
      if (options.knownSize.width <= 0 || options.knownSize.height <= 0) return { success: false, echoes: [], warnings: [], error: 'The image has no visible area.' }
      if (options.knownSize.width * options.knownSize.height > 24_000_000) return { success: false, echoes: [], warnings: [], error: 'The image has too many pixels. Choose a smaller copy.' }
    }
    if (!isValidImageResult(validation)) {
      return { success: false, echoes: [], warnings: [], error: validation.error }
    }

    imageUrl = urlManager.create(file)
    if (options.signal?.aborted) {
      urlManager.revokeAll()
      return cancelled()
    }

    const detectors: Detector[] = [
      {
        id: 'vision',
        run: async () => {
          options.onProgress?.({ stage: 'vision', value: 0.18, message: 'Looking for faces…' })
          return withDeadline((signal) => readFaceEchoes(file, signal), options.signal)
        },
      },
      {
        id: 'metadata',
        run: async () => {
          options.onProgress?.({ stage: 'metadata', value: 0.35, message: 'Checking saved file details…' })
          return readMetadataEchoes(file)
        },
      },
      {
        id: 'ocr',
        run: async () => {
          options.onProgress?.({ stage: 'text', value: 0.58, message: 'Reading emails, phone numbers, and keys…' })
          return withDeadline((signal) => readOcrEchoes(file, signal), options.signal)
        },
      },
      {
        id: 'qr',
        run: async () => {
          options.onProgress?.({ stage: 'codes', value: 0.85, message: 'Checking QR codes…' })
          return withDeadline(() => readQrEchoes(file), options.signal, 15_000)
        },
      },
    ]

    const pipelinePromise = runScanPipeline(
      { file, width: validation.width, height: validation.height },
      detectors,
    )

    const outcome = options.signal
      ? await Promise.race([
          pipelinePromise,
          new Promise<never>((_, reject) => {
            options.signal!.addEventListener('abort', () => reject(new Error('scan_cancelled')), { once: true })
          }),
        ])
      : await pipelinePromise

    options.onProgress?.({ stage: 'complete', value: 1, message: 'The picture has been checked.' })
    return {
      success: true,
      echoes: outcome.result.echoes,
      warnings: outcome.warnings.map(() => 'One check could not finish. The other results are still usable.'),
      imageUrl,
      urlManager,
    }
  } catch (error) {
    urlManager.revokeAll()
    if (error instanceof Error && error.message === 'scan_cancelled') return cancelled()
    const { message } = captureDetectorError(error, { detectorId: 'workflow', source: 'Scan' })
    return { success: false, echoes: [], warnings: [], error: message }
  }
}

export { UrlManager } from './urlLifecycle'
export type { ObjectUrlRef, BrowserApis, WorkflowContext, ScanWorkflowOptions } from './types'
export { validateImage, getImageSize } from './imageValidation'
export { captureDetectorError, createSafeErrorMessage } from './errorHandling'
