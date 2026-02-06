import React from 'react'
import { Box } from 'ink'
import type { Task } from '../types.js'
import type { SiaEventEmitter } from '../core/events.js'
import { useLoopEvents } from './hooks/useLoopEvents.js'
import { MetricsBar } from './components/MetricsBar.js'
import { TaskList } from './components/TaskList.js'
import { CurrentTask } from './components/CurrentTask.js'
import { LogStream } from './components/LogStream.js'
import { ProgressBar } from './components/ProgressBar.js'

interface Props {
  events: SiaEventEmitter
  initialTasks: readonly Task[]
}

export function App({ events, initialTasks }: Props) {
  const state = useLoopEvents(events, initialTasks)
  const currentTask = state.tasks.find(t => t.id === state.currentTaskId)
  const active = state.tasks.filter(t => t.status === 'in_progress').length

  return (
    <Box flexDirection="column">
      <MetricsBar metrics={state.metrics} isRunning={state.isRunning} />
      <Box>
        <TaskList tasks={state.tasks} currentTaskId={state.currentTaskId} />
        <CurrentTask task={currentTask} iteration={state.currentIteration} />
      </Box>
      <LogStream logs={state.logs} />
      <ProgressBar
        completed={state.metrics.completedTasks}
        total={state.metrics.totalTasks}
        failed={state.metrics.failedTasks}
        active={active}
      />
    </Box>
  )
}
