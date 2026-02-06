/**
 * Graceful shutdown handler for SIGINT/SIGTERM signals.
 * Tracks whether shutdown was requested and runs registered
 * cleanup handlers before exit.
 */
export class ShutdownHandler {
  private shutdownRequested = false
  private readonly handlers: Array<() => Promise<void>> = []
  private signalHandler: (() => void) | undefined

  /**
   * Register signal handlers for SIGINT and SIGTERM.
   */
  install(): void {
    this.signalHandler = () => {
      this.shutdownRequested = true
    }
    process.on('SIGINT', this.signalHandler)
    process.on('SIGTERM', this.signalHandler)
  }

  /**
   * Check if shutdown was requested via signal.
   */
  isRequested(): boolean {
    return this.shutdownRequested
  }

  /**
   * Register a cleanup handler to run during shutdown.
   * Handlers execute in registration order.
   */
  onShutdown(handler: () => Promise<void>): void {
    this.handlers.push(handler)
  }

  /**
   * Execute all registered cleanup handlers.
   * Errors during cleanup are silently ignored to ensure
   * all handlers get a chance to run.
   */
  async cleanup(): Promise<void> {
    for (const handler of this.handlers) {
      try {
        await handler()
      } catch {
        // Ignore cleanup errors to ensure all handlers run
      }
    }
  }

  /**
   * Remove signal handlers. Call after loop exits to
   * prevent handler leaks.
   */
  uninstall(): void {
    if (this.signalHandler) {
      process.removeListener('SIGINT', this.signalHandler)
      process.removeListener('SIGTERM', this.signalHandler)
      this.signalHandler = undefined
    }
  }
}
