import type { FileSystem } from '../fs/types.js'
import type { IterationResult } from '../types.js'

export class ProgressLog {
  constructor(
    private readonly fs: FileSystem,
    private readonly path: string,
  ) {}

  async write(entry: IterationResult): Promise<void> {
    await this.ensureParentDir()
    const line = JSON.stringify(entry) + '\n'
    try {
      await this.fs.appendFile(this.path, line)
    } catch {
      // File might not exist yet
      await this.fs.writeFile(this.path, line)
    }
  }

  async readAll(): Promise<readonly IterationResult[]> {
    try {
      const content = await this.fs.readFile(this.path)
      return this.parseJsonl(content)
    } catch {
      return []
    }
  }

  async readLast(n: number): Promise<readonly IterationResult[]> {
    const all = await this.readAll()
    return all.slice(-n)
  }

  async getSummary(): Promise<{
    totalIterations: number
    successCount: number
    failureCount: number
    totalCostUsd: number
    totalDurationMs: number
  }> {
    const entries = await this.readAll()

    return {
      totalIterations: entries.length,
      successCount: entries.filter((e) => e.status === 'success').length,
      failureCount: entries.filter((e) => e.status === 'failure').length,
      totalCostUsd: entries.reduce(
        (sum, e) => sum + (e.tokenUsage?.costUsd ?? 0),
        0,
      ),
      totalDurationMs: entries.reduce((sum, e) => sum + e.durationMs, 0),
    }
  }

  private parseJsonl(content: string): readonly IterationResult[] {
    const lines = content.trim().split('\n').filter(Boolean)
    const results: IterationResult[] = []

    for (const line of lines) {
      try {
        results.push(JSON.parse(line) as IterationResult)
      } catch {
        // Skip invalid lines
      }
    }

    return results
  }

  private async ensureParentDir(): Promise<void> {
    const dir = this.fs.dirname(this.path)
    try {
      await this.fs.mkdir(dir, { recursive: true })
    } catch {
      // Directory might already exist
    }
  }
}
