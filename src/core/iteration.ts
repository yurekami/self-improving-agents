import type { Task, IterationResult, SiaConfig, TokenUsage, ValidationReport } from '../types.js'
import type { FileSystem } from '../fs/types.js'
import type { SiaEventEmitter } from './events.js'
import { AgentAdapter } from '../agent/adapter.js'
import { TemplateEngine } from '../agent/templates.js'
import { parseStreamJsonOutput, parsePlainTextOutput } from '../agent/response-parser.js'
import { ValidationPipeline } from '../validation/pipeline.js'
import { ContextBuilder } from '../memory/context-builder.js'
import { formatTimestamp } from '../utils/time.js'

const EMPTY_TOKEN_USAGE: TokenUsage = {
  inputTokens: 0,
  outputTokens: 0,
  cacheReadTokens: 0,
  cacheWriteTokens: 0,
  costUsd: 0,
}

/**
 * Runs a single iteration of the improvement loop:
 * 1. Build context from memory
 * 2. Render the prompt template
 * 3. Invoke the agent (Claude CLI)
 * 4. Parse the agent's response
 * 5. Run validation checks
 * 6. Return the structured result
 */
export class IterationRunner {
  constructor(
    private readonly config: SiaConfig,
    private readonly projectDir: string,
    private readonly fs: FileSystem,
    private readonly agent: AgentAdapter,
    private readonly templateEngine: TemplateEngine,
    private readonly events: SiaEventEmitter,
  ) {}

  async run(
    task: Task,
    iterationNumber: number,
    previousErrors?: readonly string[],
  ): Promise<IterationResult> {
    const iterationId = `iter-${iterationNumber}`
    const startTime = Date.now()

    // 1. Build context from project memory, progress, and previous errors
    const contextBuilder = new ContextBuilder(this.fs, this.config, this.projectDir)
    const context = await contextBuilder.build(task, previousErrors)

    // 2. Render prompt from template or fallback
    const templatePath = this.fs.resolve(this.projectDir, this.config.promptTemplatePath)
    let prompt: string
    try {
      prompt = await this.templateEngine.render(templatePath, {
        task,
        context,
        previousErrors,
      })
    } catch {
      prompt = this.buildFallbackPrompt(task, context, previousErrors)
    }

    // 3. Invoke the agent
    this.events.emit('task:start', { task })
    const response = await this.agent.invoke({
      prompt,
      model: this.config.claudeModel,
      workingDirectory: this.projectDir,
      outputFormat: 'stream-json',
      permissionMode: 'bypassPermissions',
      maxBudgetUsd: Math.min(this.config.maxBudgetUsd, 5),
      flags: [...this.config.claudeFlags],
    })

    // 4. Parse response based on exit code
    const parsed = response.exitCode === 0
      ? parseStreamJsonOutput(response.output)
      : parsePlainTextOutput(response.output)

    // 5. Run validation pipeline
    this.events.emit('validation:start', { checks: [] })
    const validation = await new ValidationPipeline(this.config, this.projectDir, this.fs).run()
    this.events.emit('validation:end', { report: validation })

    // 6. Build and return structured result
    const result: IterationResult = {
      iterationId,
      taskId: task.id,
      status: validation.passed ? 'success' : 'failure',
      agentOutput: parsed.text,
      learnings: parsed.learnings,
      filesChanged: parsed.filesChanged,
      validation,
      durationMs: Date.now() - startTime,
      tokenUsage: response.tokenUsage ?? { ...EMPTY_TOKEN_USAGE },
      timestamp: formatTimestamp(),
    }

    this.events.emit('iteration:end', { result })
    return result
  }

  /**
   * Build an inline prompt when the template file is not available.
   * Constructs a structured markdown prompt from task data.
   */
  private buildFallbackPrompt(
    task: Task,
    context: string,
    previousErrors?: readonly string[],
  ): string {
    const parts = [
      `# Task: ${task.title}`,
      '',
      task.description,
      '',
      '## Acceptance Criteria',
      ...task.acceptanceCriteria.map(c => `- [ ] ${c}`),
    ]

    if (context) {
      parts.push('', '---', '', context)
    }

    if (previousErrors && previousErrors.length > 0) {
      parts.push(
        '',
        '## Previous Errors',
        ...previousErrors.map(e => `\`\`\`\n${e}\n\`\`\``),
      )
    }

    return parts.join('\n')
  }
}
