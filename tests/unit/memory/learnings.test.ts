import { describe, it, expect } from 'vitest'
import { extractLearningsFromOutput } from '../../../src/memory/learnings.js'

describe('extractLearningsFromOutput', () => {
  it('extracts "- Learned:" markers', () => {
    const output = `
Task completed successfully.
- Learned: Test-driven development improves code quality
- Learned: Immutability prevents bugs
Other output here.
`
    const learnings = extractLearningsFromOutput(output)
    expect(learnings).toHaveLength(2)
    expect(learnings[0]).toBe('Test-driven development improves code quality')
    expect(learnings[1]).toBe('Immutability prevents bugs')
  })

  it('extracts "- Note:" markers', () => {
    const output = `
Some output.
- Note: This is an important observation
- Note: Another key insight
More text.
`
    const learnings = extractLearningsFromOutput(output)
    expect(learnings).toHaveLength(2)
    expect(learnings[0]).toBe('This is an important observation')
    expect(learnings[1]).toBe('Another key insight')
  })

  it('extracts "- Important:" markers', () => {
    const output = `
Results:
- Important: Always validate user input
- Important: Use parameterized queries for SQL
`
    const learnings = extractLearningsFromOutput(output)
    expect(learnings).toHaveLength(2)
    expect(learnings[0]).toBe('Always validate user input')
    expect(learnings[1]).toBe('Use parameterized queries for SQL')
  })

  it('extracts bullet points from ## Learnings section', () => {
    const output = `
Task summary here.

## Learnings

- TypeScript strict mode catches more errors
- File-based state is simpler than database
- Lock files prevent race conditions

## Next Steps

- Deploy to production
`
    const learnings = extractLearningsFromOutput(output)
    expect(learnings).toHaveLength(3)
    expect(learnings[0]).toBe('TypeScript strict mode catches more errors')
    expect(learnings[1]).toBe('File-based state is simpler than database')
    expect(learnings[2]).toBe('Lock files prevent race conditions')
  })

  it('stops at next section heading', () => {
    const output = `
## Learnings

- First learning
- Second learning

## Other Section

- This should not be extracted
`
    const learnings = extractLearningsFromOutput(output)
    expect(learnings).toHaveLength(2)
    expect(learnings[0]).toBe('First learning')
    expect(learnings[1]).toBe('Second learning')
  })

  it('returns empty for output with no learnings', () => {
    const output = `
Just regular output.
Nothing special here.
No learnings at all.
`
    const learnings = extractLearningsFromOutput(output)
    expect(learnings).toHaveLength(0)
  })

  it('handles mixed markers and sections', () => {
    const output = `
Task completed.
- Learned: First inline learning
- Note: Second inline learning

## Learnings

- First section learning
- Second section learning

## Summary

Done.
`
    const learnings = extractLearningsFromOutput(output)
    expect(learnings).toHaveLength(4)
    expect(learnings[0]).toBe('First inline learning')
    expect(learnings[1]).toBe('Second inline learning')
    expect(learnings[2]).toBe('First section learning')
    expect(learnings[3]).toBe('Second section learning')
  })
})
