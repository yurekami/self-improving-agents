import type { AgentResponse, TokenUsage } from '../../src/types.js'

const DEFAULT_TOKEN_USAGE: TokenUsage = {
  inputTokens: 1000,
  outputTokens: 500,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  costUsd: 0.01,
}

/**
 * Create a mock agent response for testing
 */
export function createMockAgentResponse(overrides: Partial<AgentResponse> = {}): AgentResponse {
  return {
    output: 'Task completed successfully.\n- Learned: Test-driven development improves code quality',
    exitCode: 0,
    durationMs: 5000,
    tokenUsage: DEFAULT_TOKEN_USAGE,
    ...overrides,
  }
}

/**
 * Create a mock stream-json response
 */
export function createMockStreamJsonResponse(text: string, filesChanged: string[] = []): string {
  const contentBlocks: Array<Record<string, unknown>> = [{ type: 'text', text }]

  for (const file of filesChanged) {
    contentBlocks.push({
      type: 'tool_use',
      name: 'Write',
      input: { file_path: file },
    })
  }

  return JSON.stringify({
    type: 'assistant',
    message: { content: contentBlocks },
  })
}

/**
 * Create a failing mock response
 */
export function createMockFailedResponse(): AgentResponse {
  return {
    output: 'Error: something went wrong',
    exitCode: 1,
    durationMs: 1000,
    tokenUsage: DEFAULT_TOKEN_USAGE,
  }
}
