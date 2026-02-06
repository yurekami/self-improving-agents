import { describe, it, expect } from 'vitest'
import { AgentsMd } from '../../../src/memory/agents-md.js'
import { createMockFs } from '../../../src/fs/mock.js'

describe('AgentsMd', () => {
  it('read returns empty string for non-existent file', async () => {
    const fs = createMockFs()
    const agentsMd = new AgentsMd(fs, '/project/AGENTS.md')

    expect(await agentsMd.read()).toBe('')
  })

  it('write and read round-trip', async () => {
    const fs = createMockFs()
    const agentsMd = new AgentsMd(fs, '/project/AGENTS.md')

    const content = '# AGENTS.md\n\nTest content'
    await agentsMd.write(content)

    expect(await agentsMd.read()).toBe(content)
  })

  it('appendSection adds formatted section', async () => {
    const fs = createMockFs()
    const agentsMd = new AgentsMd(fs, '/project/AGENTS.md')

    await agentsMd.write('# AGENTS.md\n')
    await agentsMd.appendSection('New Section', 'Section content here')

    const result = await agentsMd.read()
    expect(result).toContain('## New Section')
    expect(result).toContain('Section content here')
  })

  it('appendLearnings creates Learnings section if missing', async () => {
    const fs = createMockFs()
    const agentsMd = new AgentsMd(fs, '/project/AGENTS.md')

    await agentsMd.write('# AGENTS.md\n')
    await agentsMd.appendLearnings(['First learning', 'Second learning'])

    const result = await agentsMd.read()
    expect(result).toContain('## Learnings')
    expect(result).toContain('- First learning')
    expect(result).toContain('- Second learning')
  })

  it('appendLearnings appends to existing Learnings section', async () => {
    const fs = createMockFs()
    const agentsMd = new AgentsMd(fs, '/project/AGENTS.md')

    await agentsMd.write('# AGENTS.md\n\n## Learnings\n\n- Existing learning\n')
    await agentsMd.appendLearnings(['New learning'])

    const result = await agentsMd.read()
    expect(result).toContain('- Existing learning')
    expect(result).toContain('- New learning')
  })

  it('search returns matching lines (case-insensitive)', async () => {
    const fs = createMockFs()
    const agentsMd = new AgentsMd(fs, '/project/AGENTS.md')

    const content = '# AGENTS.md\n\nFirst line\nSecond LINE\nThird item'
    const results = agentsMd.search(content, 'line')
    expect(results).toHaveLength(2)
    expect(results[0]).toContain('First line')
    expect(results[1]).toContain('Second LINE')
  })

  it('prune keeps only last N entries per section', async () => {
    const fs = createMockFs()
    const agentsMd = new AgentsMd(fs, '/project/AGENTS.md')

    const content = `# AGENTS.md

## Learnings

- Learning 1
- Learning 2
- Learning 3
- Learning 4
- Learning 5

## Notes

- Note 1
- Note 2
- Note 3`

    await agentsMd.write(content)
    await agentsMd.prune(2)

    const result = await agentsMd.read()
    expect(result).toContain('- Learning 4')
    expect(result).toContain('- Learning 5')
    expect(result).not.toContain('- Learning 1')
    expect(result).not.toContain('- Learning 2')
    expect(result).toContain('- Note 2')
    expect(result).toContain('- Note 3')
    expect(result).not.toContain('- Note 1')
  })

  it('initialize creates template with project name', async () => {
    const fs = createMockFs()
    const agentsMd = new AgentsMd(fs, '/project/AGENTS.md')

    await agentsMd.initialize('my-project')

    const result = await agentsMd.read()
    expect(result).toContain('my-project')
    expect(result).toContain('## Learnings')
  })

  it('exists checks if file exists', async () => {
    const fs = createMockFs()
    const agentsMd = new AgentsMd(fs, '/project/AGENTS.md')

    expect(await agentsMd.exists()).toBe(false)

    await agentsMd.write('# AGENTS.md')

    expect(await agentsMd.exists()).toBe(true)
  })
})
