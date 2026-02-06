import type { ValidationResult, ValidationCommandConfig } from '../../types.js'
import { exec } from '../../utils/process.js'

export async function runTypecheckValidation(
  config: ValidationCommandConfig,
  cwd: string,
): Promise<ValidationResult> {
  const start = Date.now()
  const [cmd, ...args] = config.command.split(' ')
  const result = await exec(cmd, args, { cwd, timeoutMs: 60_000 })
  return {
    name: config.name,
    type: config.type,
    passed: result.exitCode === 0,
    output: result.stdout + (result.stderr ? '\n' + result.stderr : ''),
    durationMs: Date.now() - start,
    optional: config.optional,
  }
}
