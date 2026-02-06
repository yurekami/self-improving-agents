import { describe, it, expect } from 'vitest'
import { parseStreamJsonOutput, parsePlainTextOutput } from '../../../src/agent/response-parser.js'

describe('parseStreamJsonOutput', () => {
  it('extracts text from stream-json', () => {
    const output = `{"type":"assistant","message":{"content":[{"type":"text","text":"Hello world"}]}}`

    const result = parseStreamJsonOutput(output)

    expect(result.text).toContain('Hello world')
    expect(result.status).toBe('success')
  })

  it('tracks file changes from Write tool_use', () => {
    const output = `{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Write","input":{"file_path":"/project/src/main.ts","content":"code"}}]}}`

    const result = parseStreamJsonOutput(output)

    expect(result.filesChanged).toContain('/project/src/main.ts')
  })

  it('tracks file changes from Edit tool_use', () => {
    const output = `{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Edit","input":{"file_path":"/project/src/utils.ts","old_string":"old","new_string":"new"}}]}}`

    const result = parseStreamJsonOutput(output)

    expect(result.filesChanged).toContain('/project/src/utils.ts')
  })

  it('extracts learnings from markers', () => {
    const output = `{"type":"assistant","message":{"content":[{"type":"text","text":"- Learned: Use immutability\\n- Note: Check types\\n- Important: Add tests"}]}}`

    const result = parseStreamJsonOutput(output)

    expect(result.learnings).toHaveLength(3)
    expect(result.learnings[0]).toContain('Use immutability')
    expect(result.learnings[1]).toContain('Check types')
    expect(result.learnings[2]).toContain('Add tests')
  })

  it('handles plain text fallback', () => {
    const output = `Not a JSON line\n{"type":"assistant","message":{"content":[{"type":"text","text":"Valid JSON"}]}}`

    const result = parseStreamJsonOutput(output)

    expect(result.text).toContain('Not a JSON line')
    expect(result.text).toContain('Valid JSON')
  })

  it('handles result type', () => {
    const output = `{"type":"result","text":"Operation complete"}`

    const result = parseStreamJsonOutput(output)

    expect(result.text).toContain('Operation complete')
    expect(result.status).toBe('success')
  })

  it('extracts multiple files from multiple tool_use blocks', () => {
    const output = `{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Write","input":{"file_path":"/project/a.ts"}},{"type":"tool_use","name":"Edit","input":{"file_path":"/project/b.ts"}}]}}`

    const result = parseStreamJsonOutput(output)

    expect(result.filesChanged).toHaveLength(2)
    expect(result.filesChanged).toContain('/project/a.ts')
    expect(result.filesChanged).toContain('/project/b.ts')
  })
})

describe('parsePlainTextOutput', () => {
  it('extracts learnings', () => {
    const output = `Some text
- Learned: First learning
More text
- Note: Second learning
- Important: Third learning`

    const result = parsePlainTextOutput(output)

    expect(result.learnings).toHaveLength(3)
    expect(result.learnings[0]).toContain('First learning')
    expect(result.learnings[1]).toContain('Second learning')
    expect(result.learnings[2]).toContain('Third learning')
  })

  it('returns raw text', () => {
    const output = `This is plain text output
With multiple lines
And no special markers`

    const result = parsePlainTextOutput(output)

    expect(result.text).toContain('This is plain text output')
    expect(result.text).toContain('With multiple lines')
    expect(result.text).toContain('And no special markers')
    expect(result.status).toBe('success')
  })

  it('returns empty learnings when no markers found', () => {
    const output = `Just regular text without any learning markers`

    const result = parsePlainTextOutput(output)

    expect(result.learnings).toHaveLength(0)
    expect(result.text).toContain('Just regular text')
  })
})
