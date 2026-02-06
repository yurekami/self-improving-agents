import React from 'react'
import { Box, Text } from 'ink'
import type { LogEntry } from '../store.js'

interface Props {
  logs: readonly LogEntry[]
  maxLines?: number
}

const levelColors: Record<string, string> = {
  info: 'blue',
  pass: 'green',
  fail: 'red',
  warn: 'yellow',
}

export function LogStream({ logs, maxLines = 10 }: Props) {
  const visible = logs.slice(-maxLines)
  return (
    <Box flexDirection="column">
      <Text bold>LOGS</Text>
      {visible.map((log, i) => (
        <Box key={i}>
          <Text dimColor>{log.timestamp.slice(11, 19)}</Text>
          <Text> </Text>
          <Text color={levelColors[log.level] as any}>[{log.level}]</Text>
          <Text> {log.message}</Text>
        </Box>
      ))}
    </Box>
  )
}
