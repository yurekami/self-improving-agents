import type { SiaErrorCode } from '../types.js'

/**
 * Custom error class for SIA-specific errors with error codes
 */
export class SiaError extends Error {
  constructor(
    readonly code: SiaErrorCode,
    message: string,
    readonly recoverable: boolean = false,
    readonly cause?: Error
  ) {
    super(message)
    this.name = 'SiaError'

    // Maintain proper stack trace
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, SiaError)
    }
  }
}
