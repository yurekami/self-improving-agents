import type { Task } from '../types.js'

/**
 * Use heuristics to plan parallel task execution groups.
 * Tasks in the same group can run in parallel (no dependencies on each other).
 */
export async function planParallelGroups(
  tasks: readonly Task[],
  projectDir: string,
): Promise<readonly (readonly string[])[]> {
  // Simple heuristic: group tasks with no shared dependencies
  // Tasks that don't depend on each other can run in parallel
  const groups: string[][] = []
  const assigned = new Set<string>()
  const taskMap = new Map(tasks.map(t => [t.id, t]))

  // Process tasks in dependency order
  const remaining = tasks.filter(t => t.status === 'pending')

  while (remaining.length > assigned.size) {
    const group: string[] = []

    for (const task of remaining) {
      if (assigned.has(task.id)) continue

      // Check if all deps are satisfied (done or in current batch)
      const depsReady = task.dependencies.every(depId => {
        const dep = taskMap.get(depId)
        return dep && (dep.status === 'done' || assigned.has(depId))
      })

      if (!depsReady) continue

      // Check if this task conflicts with any in the current group
      // (simple check: tasks in same group shouldn't depend on each other)
      const conflictsWithGroup = group.some(gId => {
        const gTask = taskMap.get(gId)
        return gTask?.dependencies.includes(task.id) || task.dependencies.includes(gId)
      })

      if (!conflictsWithGroup) {
        group.push(task.id)
      }
    }

    if (group.length === 0) break // No progress possible

    groups.push(group)
    for (const id of group) {
      assigned.add(id)
    }
  }

  return groups
}
