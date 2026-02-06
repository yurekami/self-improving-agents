/**
 * Extract learnings from agent output
 * Simple heuristic extraction until agent adapter is ready
 */
export function extractLearningsFromOutput(output: string): readonly string[] {
  const learnings: string[] = []
  const lines = output.split('\n')

  let inLearningsSection = false

  for (const line of lines) {
    const trimmed = line.trim()

    // Check if we're entering a learnings section
    if (trimmed.match(/^##\s+Learnings$/i)) {
      inLearningsSection = true
      continue
    }

    // Check if we're leaving the learnings section (new heading)
    if (inLearningsSection && trimmed.startsWith('##')) {
      inLearningsSection = false
      continue
    }

    // Extract bullet points from learnings section
    if (inLearningsSection && trimmed.startsWith('-')) {
      learnings.push(trimmed.replace(/^-\s*/, ''))
      continue
    }

    // Extract lines with explicit learning markers
    if (
      trimmed.startsWith('- Learned:') ||
      trimmed.startsWith('- Note:') ||
      trimmed.startsWith('- Important:')
    ) {
      const cleaned = trimmed.replace(/^-\s*(Learned|Note|Important):\s*/, '')
      learnings.push(cleaned)
    }
  }

  return learnings
}
