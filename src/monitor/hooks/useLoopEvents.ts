import { useState, useEffect } from 'react'
import type { SiaEvents } from '../../types.js'
import type { SiaEventEmitter } from '../../core/events.js'
import { DashboardState, createInitialState, addLog, type LogEntry } from '../store.js'
import type { Task } from '../../types.js'
import { formatTimestamp } from '../../utils/time.js'

export function useLoopEvents(
  events: SiaEventEmitter,
  initialTasks: readonly Task[],
): DashboardState {
  const [state, setState] = useState<DashboardState>(() => createInitialState(initialTasks))

  useEffect(() => {
    const onIterationStart = (data: SiaEvents['iteration:start']) => {
      setState(s => ({
        ...s,
        currentTaskId: data.taskId,
        currentIteration: data.iteration,
      }))
      setState(s => addLog(s, {
        timestamp: formatTimestamp(),
        level: 'info',
        message: `Starting iteration ${data.iteration} for task: ${data.taskId}`,
      }))
    }

    const onTaskComplete = (data: SiaEvents['task:complete']) => {
      setState(s => ({
        ...s,
        tasks: s.tasks.map(t => t.id === data.task.id ? data.task : t),
      }))
      setState(s => addLog(s, {
        timestamp: formatTimestamp(),
        level: 'pass',
        message: `Task completed: ${data.task.title}`,
      }))
    }

    const onTaskFail = (data: SiaEvents['task:fail']) => {
      setState(s => ({
        ...s,
        tasks: s.tasks.map(t => t.id === data.task.id ? data.task : t),
      }))
      setState(s => addLog(s, {
        timestamp: formatTimestamp(),
        level: 'fail',
        message: `Task failed: ${data.task.title} - ${data.error}`,
      }))
    }

    const onValidationEnd = (data: SiaEvents['validation:end']) => {
      for (const result of data.report.results) {
        setState(s => addLog(s, {
          timestamp: formatTimestamp(),
          level: result.passed ? 'pass' : 'fail',
          message: `${result.name}: ${result.passed ? 'passed' : 'FAILED'} (${(result.durationMs / 1000).toFixed(1)}s)`,
        }))
      }
    }

    const onCommit = (data: SiaEvents['commit']) => {
      setState(s => addLog(s, {
        timestamp: formatTimestamp(),
        level: 'info',
        message: `Committed: ${data.hash.slice(0, 7)} "${data.message.split('\n')[0]}"`,
      }))
    }

    const onMetrics = (data: SiaEvents['metrics:update']) => {
      setState(s => ({ ...s, metrics: data.metrics }))
    }

    const onStop = (data: SiaEvents['loop:stop']) => {
      setState(s => ({ ...s, isRunning: false, stopReason: data.reason }))
    }

    events.on('iteration:start', onIterationStart)
    events.on('task:complete', onTaskComplete)
    events.on('task:fail', onTaskFail)
    events.on('validation:end', onValidationEnd)
    events.on('commit', onCommit)
    events.on('metrics:update', onMetrics)
    events.on('loop:stop', onStop)

    return () => {
      events.off('iteration:start', onIterationStart)
      events.off('task:complete', onTaskComplete)
      events.off('task:fail', onTaskFail)
      events.off('validation:end', onValidationEnd)
      events.off('commit', onCommit)
      events.off('metrics:update', onMetrics)
      events.off('loop:stop', onStop)
    }
  }, [events])

  return state
}
