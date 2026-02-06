import type {
  ValidationReport,
  ValidationResult,
  ValidationCommandConfig,
  SiaConfig,
} from '../types.js'
import type { FileSystem } from '../fs/types.js'
import { detectValidationCommands } from './detector.js'
import { runTestValidation } from './runners/test-runner.js'
import { runTypecheckValidation } from './runners/typecheck-runner.js'
import { runLintValidation } from './runners/lint-runner.js'
import { runBuildValidation } from './runners/build-runner.js'
import { runCustomValidation } from './runners/custom-runner.js'

export class ValidationPipeline {
  constructor(
    private readonly config: SiaConfig,
    private readonly projectDir: string,
    private readonly fs: FileSystem,
  ) {}

  async run(): Promise<ValidationReport> {
    const start = Date.now()

    // Use config commands, or auto-detect if none configured
    const commands =
      this.config.validationCommands.length > 0
        ? this.config.validationCommands
        : await detectValidationCommands(this.projectDir, this.fs)

    if (commands.length === 0) {
      return { results: [], passed: true, durationMs: Date.now() - start }
    }

    // Run all validations concurrently
    const results = await Promise.allSettled(commands.map((cmd) => this.runCommand(cmd)))

    const validationResults: ValidationResult[] = results.map((r, i) => {
      if (r.status === 'fulfilled') return r.value
      return {
        name: commands[i].name,
        type: commands[i].type,
        passed: false,
        output: r.reason instanceof Error ? r.reason.message : String(r.reason),
        durationMs: 0,
        optional: commands[i].optional,
      }
    })

    // Passed = all non-optional checks passed
    const passed = validationResults.every((r) => r.passed || r.optional)

    return {
      results: validationResults,
      passed,
      durationMs: Date.now() - start,
    }
  }

  private runCommand(config: ValidationCommandConfig): Promise<ValidationResult> {
    const runnerMap: Record<
      string,
      (c: ValidationCommandConfig, d: string) => Promise<ValidationResult>
    > = {
      test: runTestValidation,
      typecheck: runTypecheckValidation,
      lint: runLintValidation,
      build: runBuildValidation,
      custom: runCustomValidation,
    }
    const runner = runnerMap[config.type] ?? runCustomValidation
    return runner(config, this.projectDir)
  }
}
