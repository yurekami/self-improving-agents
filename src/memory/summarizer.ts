import type { FileSystem } from '../fs/types.js'
import { estimateTokens } from '../utils/tokens.js'

/**
 * Summarize old progress entries when file exceeds token budget
 * For now, truncates to keep last N entries
 * Real summarization will need agent adapter
 */
export async function summarizeProgress(
  progressPath: string,
  maxTokens: number,
  fs: FileSystem,
): Promise<void> {
  // Check if file exists
  const exists = await fs.exists(progressPath)
  if (!exists) return

  const content = await fs.readFile(progressPath)
  const lines = content.trim().split('\n').filter(Boolean)

  // If under budget, nothing to do
  if (estimateTokens(content) <= maxTokens) return

  // Keep last 20 entries as-is
  const keepCount = 20
  if (lines.length <= keepCount) return

  const kept = lines.slice(-keepCount)
  await fs.writeFile(progressPath, kept.join('\n') + '\n')
}
