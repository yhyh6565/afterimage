/**
 * Safe scan workflow: validates image, connects detectors, handles AbortSignal.
 */

import { runScanPipeline, type Detector } from '../scan/pipeline'
import { readImageData, readOcrEchoes, readQrEchoes, readMetadataEchoes } from '../scan/adapters'
import type { Echo, ScanResult } from '../types/scan'
import {
  validateImage,
  isValidImageResult,
} from './imageValidation'
import { UrlManager } from './urlLifecycle'
import { captureDetectorError, createSafeErrorMessage } from './errorHandling'
import type { WorkflowContext, ScanWorkflowOptions, BrowserApis } from './types'

/**
 * Default browser APIs for injection in tests.
 */
function getDefaultApis(): BrowserApis {
  return {
    createImageBitmap,
    URL,
  }
}

/**
 * Result of a complete scan workflow.
 */
export interface ScanWorkflowResult {
  success: boolean
  echoes: Echo[]
  warnings: string[]
  error?: string
  imageUrl?: string
  urlManager?: UrlManager
}

/**
 * Run the full scan workflow:
 * 1. Validate image format and size
 * 2. Load image data
 * 3. Create detector pipeline with built-in detectors
 * 4. Handle AbortSignal
 * 5. Return partial results even if detectors fail
 */
export async function scanWorkflow(
  file: File,
  options: ScanWorkflowOptions = {},
): Promise<ScanWorkflowResult> {
  const apis = options.apis ?? getDefaultApis()
  const urlManager = new UrlManager(apis)
  let imageUrl: string | undefined

  try {
    // Check abort signal early
    if (options.signal?.aborted) {
      return {
        success: false,
        echoes: [],
        warnings: [],
        error: 'The scan was cancelled.',
      }
    }

    // Step 1: Validate image
    const validation = await validateImage(file, apis)
    if (!isValidImageResult(validation)) {
      return {
        success: false,
        echoes: [],
        warnings: [],
        error: validation.error,
      }
    }

    const { width, height } = validation

    // Step 2: Create source URL and image data
    imageUrl = urlManager.create(file)

    // Check abort signal
    if (options.signal?.aborted) {
      return {
        success: false,
        echoes: [],
        warnings: [],
        error: 'The scan was cancelled.',
      }
    }

    let imageData: ImageData | undefined
    try {
      imageData = await readImageData(file)
    } catch {
      // OCR and QR will fail, but metadata scan can continue
    }

    // Step 3: Build detector list
    const detectors: Detector[] = [
      {
        id: 'metadata',
        run: async () => {
          try {
            return await readMetadataEchoes(file)
          } catch (error) {
            const { logged } = captureDetectorError(error, {
              detectorId: 'metadata',
              source: 'Metadata scan',
            })
            if (logged) console.debug('Metadata scan error (safe)')
            return []
          }
        },
      },
      {
        id: 'ocr',
        run: async () => {
          if (!imageData) return []
          try {
            return await readOcrEchoes(file)
          } catch (error) {
            const { logged } = captureDetectorError(error, {
              detectorId: 'ocr',
              source: 'Text scan',
            })
            if (logged) console.debug('Text scan error (safe)')
            return []
          }
        },
      },
      {
        id: 'qr',
        run: async () => {
          if (!imageData) return []
          try {
            return await readQrEchoes(file)
          } catch (error) {
            const { logged } = captureDetectorError(error, {
              detectorId: 'qr',
              source: 'QR scan',
            })
            if (logged) console.debug('QR scan error (safe)')
            return []
          }
        },
      },
    ]

    // Step 4: Create workflow context
    const context = {
      file,
      imageData,
      sourceUrl: imageUrl,
      width,
      height,
      apis,
    }

    // Step 5: Run pipeline with abort support
    const pipelinePromise = runScanPipeline(context, detectors)

    let result: ScanResult
    try {
      const { result: pipelineResult } = await (options.signal
        ? Promise.race([
            pipelinePromise,
            new Promise<never>((_, reject) => {
              options.signal!.addEventListener('abort', () => {
                reject(new Error('The scan was cancelled.'))
              }, { once: true })
            }),
          ])
        : pipelinePromise)
      result = pipelineResult
    } catch (error) {
      if (error instanceof Error && error.message === 'The scan was cancelled.') {
        return {
          success: false,
          echoes: [],
          warnings: [],
          error: 'The scan was cancelled.',
          imageUrl,
          urlManager,
        }
      }
      throw error
    }

    return {
      success: true,
      echoes: result.echoes,
      warnings: [],
      imageUrl,
      urlManager,
    }
  } catch (error) {
    // Revoke URL on error
    if (imageUrl) {
      urlManager.revoke(imageUrl)
    }

    const { message } = captureDetectorError(error, {
      detectorId: 'workflow',
      source: 'Scan',
    })

    return {
      success: false,
      echoes: [],
      warnings: [],
      error: message,
    }
  }
}

export { UrlManager } from './urlLifecycle'
export type { ObjectUrlRef, BrowserApis, WorkflowContext, ScanWorkflowOptions } from './types'
export { validateImage, getImageSize } from './imageValidation'
export { captureDetectorError, createSafeErrorMessage } from './errorHandling'
