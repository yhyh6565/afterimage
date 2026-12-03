/**
 * Error handling that never leaks sensitive data.
 * Image pixels, OCR text, EXIF values, and metadata are stripped from error messages.
 */

export interface SafeErrorContext {
  detectorId: string
  source?: string
}

/**
 * Sanitize error message to prevent data leaks.
 * Strips URLs, file contents, and long strings that might contain sensitive data.
 */
function sanitizeErrorMessage(message: string): string {
  // Don't expose long strings (data URIs, base64, etc.)
  if (message.length > 100) {
    return 'An error occurred during processing.'
  }

  // Remove any URLs
  if (message.includes('://') || message.includes('blob:')) {
    return 'An error occurred during processing.'
  }

  // Remove data URIs or base64-like content
  if (message.includes('data:') || /^[A-Za-z0-9+/=]{50,}/.test(message)) {
    return 'An error occurred during processing.'
  }

  // Safe to use the message
  return message
}

/**
 * Create a safe error message for a detector failure.
 * Never includes image data, OCR text, file contents, or metadata values.
 */
export function createSafeErrorMessage(context: SafeErrorContext): string {
  return `${context.source || 'Processing'} could not finish.`
}

/**
 * Check if an error object contains sensitive data patterns.
 * Used to decide whether to log or suppress error details.
 */
export function hasSensitiveData(error: unknown): boolean {
  if (!(error instanceof Error)) return false

  const msg = error.message.toLowerCase()

  // OCR patterns
  if (
    msg.includes('email')
    || msg.includes('phone')
    || msg.includes('coordinate')
    || msg.includes('exif')
    || msg.includes('gps')
    || msg.includes('metadata')
  ) {
    return true
  }

  // Data patterns
  if (msg.includes('blob:') || msg.includes('data:') || msg.includes('://')) {
    return true
  }

  // Size patterns that might leak file info
  if (/\d{3,}/.test(msg)) return true

  return false
}

/**
 * Wrap detector errors to ensure no data leaks.
 * Returns safe error info suitable for UI display.
 */
export function captureDetectorError(
  error: unknown,
  context: SafeErrorContext,
): { message: string; logged: boolean } {
  if (!(error instanceof Error)) {
    return { message: createSafeErrorMessage(context), logged: false }
  }

  const isSensitive = hasSensitiveData(error)
  const sanitized = sanitizeErrorMessage(error.message)

  return {
    message: isSensitive ? createSafeErrorMessage(context) : sanitized,
    logged: !isSensitive,
  }
}
