import { spawn } from 'node:child_process'

export interface ExecResult {
  readonly stdout: string
  readonly stderr: string
  readonly exitCode: number
  readonly durationMs: number
}

/**
 * Spawn a command and capture output with timeout support
 */
export async function exec(
  command: string,
  args: readonly string[],
  options?: { cwd?: string; timeoutMs?: number; env?: Record<string, string> }
): Promise<ExecResult> {
  const startTime = Date.now()

  return new Promise((resolve) => {
    const child = spawn(command, [...args], {
      cwd: options?.cwd,
      env: options?.env ? { ...process.env, ...options.env } : process.env,
      shell: true,
    })

    let stdout = ''
    let stderr = ''
    let killed = false

    // Set up timeout if specified
    const timeoutHandle = options?.timeoutMs
      ? setTimeout(() => {
          killed = true
          child.kill('SIGTERM')
          // Force kill after 2 seconds if still running
          setTimeout(() => child.kill('SIGKILL'), 2000)
        }, options.timeoutMs)
      : undefined

    child.stdout?.on('data', (data) => {
      stdout += data.toString()
    })

    child.stderr?.on('data', (data) => {
      stderr += data.toString()
    })

    child.on('error', (error) => {
      if (timeoutHandle) clearTimeout(timeoutHandle)
      resolve({
        stdout,
        stderr: stderr || error.message,
        exitCode: -1,
        durationMs: Date.now() - startTime,
      })
    })

    child.on('close', (code) => {
      if (timeoutHandle) clearTimeout(timeoutHandle)
      resolve({
        stdout,
        stderr,
        exitCode: killed ? -1 : code ?? -1,
        durationMs: Date.now() - startTime,
      })
    })
  })
}
