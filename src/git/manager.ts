import { exec } from '../utils/process.js'

export class GitManager {
  constructor(private readonly cwd: string) {}

  // Create and checkout a new branch
  async createBranch(name: string): Promise<void> {
    await this.run('git', ['checkout', '-b', name])
  }

  // Checkout existing branch
  async checkout(name: string): Promise<void> {
    await this.run('git', ['checkout', name])
  }

  // Stage specific files
  async add(files: readonly string[]): Promise<void> {
    if (files.length === 0) return
    await this.run('git', ['add', ...files])
  }

  // Stage all changes
  async addAll(): Promise<void> {
    await this.run('git', ['add', '-A'])
  }

  // Commit with message
  async commit(message: string): Promise<string> {
    await this.run('git', ['commit', '-m', message])
    const result = await this.run('git', ['rev-parse', 'HEAD'])
    return result.stdout.trim()
  }

  // Get list of changed files (staged + unstaged)
  async getChangedFiles(): Promise<readonly string[]> {
    const result = await this.run('git', ['diff', '--name-only', 'HEAD'])
    const staged = await this.run('git', ['diff', '--name-only', '--cached'])
    const all = new Set([
      ...result.stdout.trim().split('\n').filter(Boolean),
      ...staged.stdout.trim().split('\n').filter(Boolean),
    ])
    return [...all]
  }

  // Get diff of staged changes
  async getDiff(): Promise<string> {
    const result = await this.run('git', ['diff', '--cached'])
    return result.stdout
  }

  // Get current branch name
  async getCurrentBranch(): Promise<string> {
    const result = await this.run('git', ['branch', '--show-current'])
    return result.stdout.trim()
  }

  // Check if working directory is clean
  async isClean(): Promise<boolean> {
    const result = await this.run('git', ['status', '--porcelain'])
    return result.stdout.trim() === ''
  }

  // Check if we're in a git repo
  async isRepo(): Promise<boolean> {
    try {
      const result = await this.run('git', ['rev-parse', '--is-inside-work-tree'])
      return result.exitCode === 0
    } catch {
      return false
    }
  }

  // Get short log of recent commits
  async getLog(count: number = 10): Promise<string> {
    const result = await this.run('git', ['log', '--oneline', `-${count}`])
    return result.stdout
  }

  private async run(cmd: string, args: readonly string[]) {
    const result = await exec(cmd, args, { cwd: this.cwd })
    if (result.exitCode !== 0 && cmd === 'git') {
      // Don't throw for status checks, just return the result
    }
    return result
  }
}
