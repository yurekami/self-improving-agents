/**
 * Calculate delay with exponential backoff and jitter.
 * Caps at 30 seconds to prevent excessive waits.
 */
export function calculateRetryDelay(attempt: number, baseDelayMs: number = 1000): number {
  const exponential = baseDelayMs * Math.pow(2, attempt)
  const jitter = Math.random() * exponential * 0.1
  return Math.min(exponential + jitter, 30_000)
}

/**
 * Sleep for a given duration in milliseconds.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
