import React from 'react'
import { Box, Text } from 'ink'
import type { Task } from '../../types.js'

interface Props {
  tasks: readonly Task[]
  currentTaskId: string | null
}

const statusIcons: Record<string, string> = {
  done: '✓',
  failed: '✗',
  in_progress: '→',
  pending: '○',
  skipped: '—',
}

const statusColors: Record<string, string> = {
  done: 'green',
  failed: 'red',
  in_progress: 'yellow',
  pending: 'gray',
  skipped: 'gray',
}

export function TaskList({ tasks, currentTaskId }: Props) {
  const done = tasks.filter(t => t.status === 'done').length
  return (
    <Box flexDirection="column" width="50%">
      <Text bold>TASKS {done}/{tasks.length} done</Text>
      {tasks.map(task => (
        <Box key={task.id}>
          <Text color={statusColors[task.status] as any}>
            {statusIcons[task.status] ?? '?'} {task.title}
          </Text>
        </Box>
      ))}
    </Box>
  )
}
