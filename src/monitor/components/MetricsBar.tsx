import React from 'react'
import { Box, Text } from 'ink'
import type { LoopMetrics } from '../../types.js'
import { formatDuration } from '../../utils/time.js'

interface Props {
  metrics: LoopMetrics
  isRunning: boolean
}

export function MetricsBar({ metrics, isRunning }: Props) {
  return (
    <Box borderStyle="single" paddingX={1}>
      <Text bold> SIA Dashboard </Text>
      <Text> | </Text>
      <Text>Iteration {metrics.iteration}/{metrics.totalTasks > 0 ? '~' : ''}{metrics.totalTasks}</Text>
      <Text> | </Text>
      <Text>${metrics.totalCostUsd.toFixed(2)}</Text>
      <Text> | </Text>
      <Text color={isRunning ? 'green' : 'yellow'}>{isRunning ? 'RUNNING' : 'STOPPED'}</Text>
    </Box>
  )
}
