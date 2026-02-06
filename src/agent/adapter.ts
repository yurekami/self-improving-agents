import { execa } from 'execa'
import type { AgentRequest, AgentResponse, TokenUsage } from '../types.js'

export class AgentAdapter {
  // Invoke Claude Code CLI and return the response
  async invoke(request: AgentRequest): Promise<AgentResponse> {
    const args = this.buildArgs(request)
    const startTime = Date.now()

    try {
      const result = await execa('claude', args, {
        cwd: request.workingDirectory,
        timeout: request.timeoutMs ?? 300_000, // 5 min default
        reject: false, // Don't throw on non-zero exit
      })

      const durationMs = Date.now() - startTime
      const tokenUsage = this.parseTokenUsage(result.stdout, request.model ?? 'sonnet')

      return {
        output: result.stdout,
        exitCode: result.exitCode ?? -1,
        durationMs,
        tokenUsage,
      }
    } catch (error) {
      return {
        output: error instanceof Error ? error.message : String(error),
        exitCode: -1,
        durationMs: Date.now() - startTime,
      }
    }
  }

  private buildArgs(request: AgentRequest): string[] {
    const args: string[] = ['--print']

    if (request.model) {
      args.push('--model', request.model)
    }

    if (request.outputFormat) {
      args.push('--output-format', request.outputFormat)
    }

    if (request.permissionMode) {
      args.push('--permission-mode', request.permissionMode)
    }

    args.push('--no-session-persistence')

    if (request.maxBudgetUsd) {
      args.push('--max-budget-usd', request.maxBudgetUsd.toString())
    }

    if (request.systemPrompt) {
      args.push('--system-prompt', request.systemPrompt)
    }

    if (request.flags) {
      args.push(...request.flags)
    }

    // The prompt itself is the last positional argument
    args.push(request.prompt)

    return args
  }

  // Parse token usage from stream-json output
  private parseTokenUsage(output: string, model: string): TokenUsage | undefined {
    try {
      // Try to find usage info in stream-json output
      const lines = output.split('\n')
      let inputTokens = 0
      let outputTokens = 0

      for (const line of lines) {
        try {
          const parsed = JSON.parse(line)
          if (parsed.type === 'result' && parsed.usage) {
            inputTokens = parsed.usage.input_tokens ?? 0
            outputTokens = parsed.usage.output_tokens ?? 0
          }
        } catch { /* not JSON line */ }
      }

      if (inputTokens === 0 && outputTokens === 0) return undefined

      // Import estimateCost dynamically to avoid circular deps
      const costUsd = this.calculateCost(inputTokens, outputTokens, model)

      return {
        inputTokens,
        outputTokens,
        cacheReadTokens: 0,
        cacheWriteTokens: 0,
        costUsd,
      }
    } catch {
      return undefined
    }
  }

  private calculateCost(input: number, output: number, model: string): number {
    const pricing: Record<string, { input: number; output: number }> = {
      sonnet: { input: 3 / 1_000_000, output: 15 / 1_000_000 },
      opus: { input: 15 / 1_000_000, output: 75 / 1_000_000 },
      haiku: { input: 0.25 / 1_000_000, output: 1.25 / 1_000_000 },
    }
    const p = pricing[model] ?? pricing.sonnet
    return input * p.input + output * p.output
  }
}
