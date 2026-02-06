import React from 'react'
import { Box, Text } from 'ink'

interface Props {
  completed: number
  total: number
  failed: number
  active: number
}

export function ProgressBar({ completed, total, failed, active }: Props) {
  const percent = total > 0 ? (completed / total) * 100 : 0
  const barWidth = 40
  const filled = Math.round((percent / 100) * barWidth)
  const bar = '█'.repeat(filled) + '░'.repeat(barWidth - filled)
  const pending = total - completed - failed - active

  return (
    <Box>
      <Text color="green">{bar}</Text>
      <Text> {percent.toFixed(1)}% | {completed} done | {active} active | {pending} pending | {failed} failed</Text>
    </Box>
  )
}
