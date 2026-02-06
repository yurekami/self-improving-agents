import type { Task, IterationResult } from '../types.js'

// Build a structured commit message for a completed task iteration
export function buildCommitMessage(task: Task, result: IterationResult): string {
  const type = inferCommitType(task)
  const subject = `sia(${type}): ${task.title}`

  const body = [
    `Task: ${task.id}`,
    `Iteration: ${result.iterationId}`,
    `Cost: $${result.tokenUsage.costUsd.toFixed(4)}`,
    `Duration: ${(result.durationMs / 1000).toFixed(1)}s`,
    '',
    `Files changed: ${result.filesChanged.join(', ')}`,
  ]

  if (result.learnings.length > 0) {
    body.push('', 'Learnings:')
    for (const learning of result.learnings) {
      body.push(`- ${learning}`)
    }
  }

  return `${subject}\n\n${body.join('\n')}`
}

function inferCommitType(task: Task): string {
  const title = task.title.toLowerCase()
  if (title.includes('test')) return 'test'
  if (title.includes('fix') || title.includes('bug')) return 'fix'
  if (title.includes('refactor')) return 'refactor'
  if (title.includes('doc')) return 'docs'
  if (title.includes('setup') || title.includes('config')) return 'chore'
  return 'feat'
}
