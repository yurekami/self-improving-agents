import type { FileSystem } from '../fs/types.js'

export class AgentsMd {
  constructor(
    private readonly fs: FileSystem,
    private readonly path: string,
  ) {}

  async read(): Promise<string> {
    if (!(await this.exists())) {
      return ''
    }
    return this.fs.readFile(this.path)
  }

  async write(content: string): Promise<void> {
    await this.ensureParentDir()
    await this.fs.writeFile(this.path, content)
  }

  async appendSection(heading: string, content: string): Promise<void> {
    const existing = await this.read()
    const normalizedHeading = heading.startsWith('#') ? heading : `## ${heading}`
    const newContent = existing
      ? `${existing}\n\n${normalizedHeading}\n\n${content}`
      : `${normalizedHeading}\n\n${content}`
    await this.write(newContent)
  }

  async appendLearnings(learnings: readonly string[]): Promise<void> {
    if (learnings.length === 0) return

    const content = await this.read()
    const lines = content.split('\n')

    // Find "## Learnings" section
    const learningsIdx = lines.findIndex((line) =>
      line.trim().match(/^##\s+Learnings$/i),
    )

    const bulletPoints = learnings.map((l) => `- ${l}`)

    let newLines: readonly string[]
    if (learningsIdx === -1) {
      // Section doesn't exist, append to end
      const separator = content.trim() ? '\n\n' : ''
      newLines = [...lines, separator, '## Learnings', '', ...bulletPoints]
    } else {
      // Find next section or end of file
      let insertIdx = learningsIdx + 1
      while (
        insertIdx < lines.length &&
        !lines[insertIdx].trim().startsWith('##')
      ) {
        insertIdx++
      }
      // Insert before next section or at end
      newLines = [
        ...lines.slice(0, insertIdx),
        ...bulletPoints,
        ...lines.slice(insertIdx),
      ]
    }

    await this.write(newLines.join('\n'))
  }

  search(content: string, query: string): readonly string[] {
    const queryLower = query.toLowerCase()
    const lines = content.split('\n')
    return lines.filter((line) => line.toLowerCase().includes(queryLower))
  }

  async prune(maxEntries: number): Promise<void> {
    const content = await this.read()
    const lines = content.split('\n')

    const sections: Array<{
      heading: string
      startIdx: number
      endIdx: number
    }> = []

    // Find all sections
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim().startsWith('##')) {
        sections.push({ heading: lines[i], startIdx: i, endIdx: lines.length })
      }
    }

    // Set end indices
    for (let i = 0; i < sections.length - 1; i++) {
      sections[i] = { ...sections[i], endIdx: sections[i + 1].startIdx }
    }

    // Prune each section
    const newLines: string[] = []
    let lastIdx = 0

    for (const section of sections) {
      // Add content before section
      newLines.push(...lines.slice(lastIdx, section.startIdx))

      // Add section heading
      newLines.push(section.heading)

      // Get section content (bullet points and text)
      const sectionLines = lines.slice(section.startIdx + 1, section.endIdx)
      const bulletPoints = sectionLines.filter((line) =>
        line.trim().startsWith('-'),
      )
      const otherLines = sectionLines.filter(
        (line) => !line.trim().startsWith('-'),
      )

      // Keep only last N bullet points
      const keptBullets =
        bulletPoints.length > maxEntries
          ? bulletPoints.slice(-maxEntries)
          : bulletPoints

      // Reconstruct section
      newLines.push(...otherLines)
      newLines.push(...keptBullets)

      lastIdx = section.endIdx
    }

    // Add remaining content
    if (lastIdx < lines.length) {
      newLines.push(...lines.slice(lastIdx))
    }

    await this.write(newLines.join('\n'))
  }

  async exists(): Promise<boolean> {
    return this.fs.exists(this.path)
  }

  async initialize(projectName: string): Promise<void> {
    const template = `# ${projectName}

## Overview

This file contains accumulated knowledge about the project, extracted learnings, and guidelines for agents.

## Learnings

(Learnings will be added here automatically)
`
    await this.write(template)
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
