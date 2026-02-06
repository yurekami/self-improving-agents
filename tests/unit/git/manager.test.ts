import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GitManager } from '../../../src/git/manager.js'

vi.mock('../../../src/utils/process.js', () => ({
  exec: vi.fn(),
}))

import { exec } from '../../../src/utils/process.js'
const mockExec = vi.mocked(exec)

function mockResult(stdout = '', stderr = '', exitCode = 0) {
  return { stdout, stderr, exitCode, durationMs: 100 }
}

describe('GitManager', () => {
  beforeEach(() => {
    mockExec.mockClear()
  })

  it('createBranch calls git checkout -b', async () => {
    mockExec.mockResolvedValue(mockResult())

    const git = new GitManager('/project')
    await git.createBranch('feature-branch')

    expect(mockExec).toHaveBeenCalledWith(
      'git',
      ['checkout', '-b', 'feature-branch'],
      { cwd: '/project' }
    )
  })

  it('addAll calls git add -A', async () => {
    mockExec.mockResolvedValue(mockResult())

    const git = new GitManager('/project')
    await git.addAll()

    expect(mockExec).toHaveBeenCalledWith(
      'git',
      ['add', '-A'],
      { cwd: '/project' }
    )
  })

  it('commit calls git commit -m and returns hash', async () => {
    mockExec
      .mockResolvedValueOnce(mockResult())
      .mockResolvedValueOnce(mockResult('abc123def456\n'))

    const git = new GitManager('/project')
    const hash = await git.commit('feat: add feature')

    expect(mockExec).toHaveBeenNthCalledWith(
      1,
      'git',
      ['commit', '-m', 'feat: add feature'],
      { cwd: '/project' }
    )
    expect(mockExec).toHaveBeenNthCalledWith(
      2,
      'git',
      ['rev-parse', 'HEAD'],
      { cwd: '/project' }
    )
    expect(hash).toBe('abc123def456')
  })

  it('getCurrentBranch returns branch name', async () => {
    mockExec.mockResolvedValue(mockResult('main\n'))

    const git = new GitManager('/project')
    const branch = await git.getCurrentBranch()

    expect(mockExec).toHaveBeenCalledWith(
      'git',
      ['branch', '--show-current'],
      { cwd: '/project' }
    )
    expect(branch).toBe('main')
  })

  it('isClean returns true when status is empty', async () => {
    mockExec.mockResolvedValue(mockResult())

    const git = new GitManager('/project')
    const clean = await git.isClean()

    expect(mockExec).toHaveBeenCalledWith(
      'git',
      ['status', '--porcelain'],
      { cwd: '/project' }
    )
    expect(clean).toBe(true)
  })

  it('isClean returns false when status has output', async () => {
    mockExec.mockResolvedValue(mockResult(' M src/file.ts\n'))

    const git = new GitManager('/project')
    const clean = await git.isClean()

    expect(mockExec).toHaveBeenCalledWith(
      'git',
      ['status', '--porcelain'],
      { cwd: '/project' }
    )
    expect(clean).toBe(false)
  })

  it('isRepo returns true on success', async () => {
    mockExec.mockResolvedValue(mockResult('true\n'))

    const git = new GitManager('/project')
    const isRepo = await git.isRepo()

    expect(mockExec).toHaveBeenCalledWith(
      'git',
      ['rev-parse', '--is-inside-work-tree'],
      { cwd: '/project' }
    )
    expect(isRepo).toBe(true)
  })

  it('isRepo returns false on failure', async () => {
    mockExec.mockRejectedValue(new Error('Not a git repository'))

    const git = new GitManager('/project')
    const isRepo = await git.isRepo()

    expect(mockExec).toHaveBeenCalledWith(
      'git',
      ['rev-parse', '--is-inside-work-tree'],
      { cwd: '/project' }
    )
    expect(isRepo).toBe(false)
  })
})
