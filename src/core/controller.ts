import type { ControllerState, LoopState } from '../types.js'
import type { FileSystem } from '../fs/types.js'
import { sleep } from './retry.js'

const DEFAULT_STATE: ControllerState = {
  status: 'idle',
}

/**
 * Manages loop state via a state file on disk.
 * External tools can pause/resume/stop the loop by writing to this file.
 */
export class LoopController {
  constructor(
    private readonly statePath: string,
    private readonly fs: FileSystem,
  ) {}

  /**
   * Read current state from file.
   * Returns default idle state if file does not exist.
   */
  async getState(): Promise<ControllerState> {
    try {
      const content = await this.fs.readFile(this.statePath)
      return JSON.parse(content) as ControllerState
    } catch {
      return DEFAULT_STATE
    }
  }

  /**
   * Write state to file, ensuring parent directory exists.
   */
  async setState(state: ControllerState): Promise<void> {
    const dir = this.fs.dirname(this.statePath)
    try {
      await this.fs.mkdir(dir, { recursive: true })
    } catch {
      // Directory may already exist
    }
    await this.fs.writeFile(this.statePath, JSON.stringify(state, null, 2))
  }

  /**
   * Check if loop should be paused.
   */
  async isPaused(): Promise<boolean> {
    const state = await this.getState()
    return state.status === 'paused'
  }

  /**
   * Check if stop was requested externally.
   */
  async isStopRequested(): Promise<boolean> {
    const state = await this.getState()
    return state.status === 'stopping' || state.status === 'stopped'
  }

  /**
   * Block while paused, polling the state file every 1 second.
   * Returns once state is no longer 'paused'.
   */
  async waitWhilePaused(): Promise<void> {
    while (await this.isPaused()) {
      await sleep(1000)
    }
  }
}
