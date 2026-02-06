import type { IterationResult, TokenUsage, ValidationReport } from '../types.js'

interface ParsedResponse {
  readonly text: string
  readonly filesChanged: readonly string[]
  readonly learnings: readonly string[]
  readonly status: 'success' | 'failure'
}

// Parse stream-json output from Claude CLI
export function parseStreamJsonOutput(output: string): ParsedResponse {
  const lines = output.split('\n')
  let text = ''
  const filesChanged = new Set<string>()

  for (const line of lines) {
    try {
      const parsed = JSON.parse(line)
      if (parsed.type === 'assistant' && parsed.message?.content) {
        for (const block of parsed.message.content) {
          if (block.type === 'text') {
            text += block.text
          }
          if (block.type === 'tool_use') {
            // Track file operations
            if (block.name === 'Write' || block.name === 'Edit') {
              const filePath = block.input?.file_path ?? block.input?.path
              if (filePath) filesChanged.add(filePath)
            }
          }
        }
      }
      // Also check tool results for file paths
      if (parsed.type === 'result') {
        text = parsed.text ?? text
      }
    } catch {
      // Plain text output
      text += line + '\n'
    }
  }

  // Extract learnings from text
  const learnings: string[] = []
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    if (trimmed.startsWith('- Learned:') || trimmed.startsWith('- Note:') || trimmed.startsWith('- Important:')) {
      learnings.push(trimmed.replace(/^-\s*(Learned|Note|Important):\s*/, ''))
    }
  }

  return {
    text: text.trim(),
    filesChanged: [...filesChanged],
    learnings,
    status: 'success',
  }
}

// Parse plain text output
export function parsePlainTextOutput(output: string): ParsedResponse {
  const learnings: string[] = []
  for (const line of output.split('\n')) {
    const trimmed = line.trim()
    if (trimmed.startsWith('- Learned:') || trimmed.startsWith('- Note:') || trimmed.startsWith('- Important:')) {
      learnings.push(trimmed.replace(/^-\s*(Learned|Note|Important):\s*/, ''))
    }
  }

  return {
    text: output.trim(),
    filesChanged: [],
    learnings,
    status: 'success',
  }
}
