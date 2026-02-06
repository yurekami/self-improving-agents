import React from 'react'
import { Box, Text } from 'ink'
import type { Task } from '../../types.js'

interface Props {
  task: Task | undefined
  iteration: number
}

export function CurrentTask({ task, iteration }: Props) {
  if (!task) {
    return (
      <Box flexDirection="column" width="50%">
        <Text bold>CURRENT TASK</Text>
        <Text dimColor>No task in progress</Text>
      </Box>
    )
  }
  return (
    <Box flexDirection="column" width="50%">
      <Text bold>CURRENT TASK</Text>
      <Text>Task: {task.title}</Text>
      <Text>Status: {task.status}</Text>
      <Text>Iteration: {iteration} (retry {task.retries}/{task.maxRetries})</Text>
      {task.acceptanceCriteria.length > 0 && (
        <>
          <Text bold>Acceptance Criteria:</Text>
          {task.acceptanceCriteria.map((c, i) => (
            <Text key={i} dimColor>  ○ {c}</Text>
          ))}
        </>
      )}
    </Box>
  )
}
