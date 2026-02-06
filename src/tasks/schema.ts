import { z } from 'zod'

export const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  acceptanceCriteria: z.array(z.string()).readonly().default([]),
  dependencies: z.array(z.string()).readonly().default([]),
  priority: z.number().int().default(0),
  status: z.enum(['pending', 'in_progress', 'done', 'failed', 'skipped']).default('pending'),
  retries: z.number().int().default(0),
  maxRetries: z.number().int().default(3),
  metadata: z.record(z.string(), z.unknown()).default({}),
})

export const prdSchema = z.object({
  name: z.string(),
  description: z.string(),
  tasks: z.array(taskSchema).readonly(),
  createdAt: z.string(),
  updatedAt: z.string(),
})
