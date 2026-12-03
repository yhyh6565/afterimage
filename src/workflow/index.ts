/**
 * Workflow module: safe scan processing, URL lifecycle, error handling, and redaction.
 * 
 * Public API:
 * - scanWorkflow: Run the full image scan with validation and detector pipeline
 * - UrlManager: Manage object URL lifecycle to prevent memory leaks
 * - validateImage: Check format, size, and dimensions
 * - echoToRedaction: Convert detected echoes to redaction instructions
 * - getDefaultRedactionMode: Determine redaction mode by echo kind
 * - ErrorHandling utilities: Sanitize errors, prevent data leaks
 */

export { scanWorkflow, type ScanWorkflowResult } from './scanWorkflow'
export type { ScanWorkflowOptions, WorkflowContext, BrowserApis } from './types'

export { UrlManager } from './urlLifecycle'
export type { ObjectUrlRef } from './types'

export { validateImage, getImageSize, validateImageFormat, validateImageSize } from './imageValidation'
export type { ImageValidationResult, ImageSizeInfo } from './types'

export { echoToRedaction, echosToRedactions, getDefaultRedactionMode, validateBounds } from './echoRedaction'
export type { RedactionMode } from './echoRedaction'

export { captureDetectorError, createSafeErrorMessage, hasSensitiveData } from './errorHandling'
export type { SafeErrorContext } from './errorHandling'
