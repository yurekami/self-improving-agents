import { describe, it, expect } from 'vitest'
import { LoopController } from '../../src/core/controller.js'
import { createMockFs } from '../../src/fs/mock.js'

describe('LoopController lifecycle', () => {
  it('starts in idle state when no state file exists', async () => {
    const fs = createMockFs()
    const controller = new LoopController('/test-project/.sia/state.json', fs)

    const state = await controller.getState()
    expect(state.status).toBe('idle')
  })

  it('setState and getState round-trip', async () => {
    const fs = createMockFs()
    const controller = new LoopController('/test-project/.sia/state.json', fs)

    await controller.setState({
      status: 'running',
      currentIteration: 5,
      startedAt: new Date().toISOString(),
    })

    const state = await controller.getState()
    expect(state.status).toBe('running')
    expect(state.currentIteration).toBe(5)
  })

  it('isPaused returns true when status is paused', async () => {
    const fs = createMockFs()
    const controller = new LoopController('/test-project/.sia/state.json', fs)

    await controller.setState({
      status: 'paused',
      pausedAt: new Date().toISOString(),
    })

    const paused = await controller.isPaused()
    expect(paused).toBe(true)
  })

  it('isPaused returns false when status is running', async () => {
    const fs = createMockFs()
    const controller = new LoopController('/test-project/.sia/state.json', fs)

    await controller.setState({
      status: 'running',
      startedAt: new Date().toISOString(),
    })

    const paused = await controller.isPaused()
    expect(paused).toBe(false)
  })

  it('isStopRequested returns true for stopping status', async () => {
    const fs = createMockFs()
    const controller = new LoopController('/test-project/.sia/state.json', fs)

    await controller.setState({
      status: 'stopping',
    })

    const stopRequested = await controller.isStopRequested()
    expect(stopRequested).toBe(true)
  })

  it('isStopRequested returns true for stopped status', async () => {
    const fs = createMockFs()
    const controller = new LoopController('/test-project/.sia/state.json', fs)

    await controller.setState({
      status: 'stopped',
    })

    const stopRequested = await controller.isStopRequested()
    expect(stopRequested).toBe(true)
  })

  it('full lifecycle: idle -> running -> paused -> running -> stopped', async () => {
    const fs = createMockFs()
    const controller = new LoopController('/test-project/.sia/state.json', fs)

    let state = await controller.getState()
    expect(state.status).toBe('idle')

    await controller.setState({
      status: 'running',
      currentIteration: 1,
      startedAt: new Date().toISOString(),
    })
    state = await controller.getState()
    expect(state.status).toBe('running')

    await controller.setState({
      ...state,
      status: 'paused',
      pausedAt: new Date().toISOString(),
    })
    state = await controller.getState()
    expect(state.status).toBe('paused')

    await controller.setState({
      ...state,
      status: 'running',
      currentIteration: 2,
    })
    state = await controller.getState()
    expect(state.status).toBe('running')
    expect(state.currentIteration).toBe(2)

    await controller.setState({
      ...state,
      status: 'stopped',
    })
    state = await controller.getState()
    expect(state.status).toBe('stopped')
  })
})
