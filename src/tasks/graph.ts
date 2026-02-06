import type { Task } from '../types.js'

interface GraphResult {
  readonly sorted: readonly string[]
  readonly hasCycle: boolean
  readonly cycleNodes: readonly string[]
}

/**
 * Topological sort using Kahn's algorithm (BFS-based)
 * Returns sorted task IDs and cycle detection results
 */
export function topologicalSort(tasks: readonly Task[]): GraphResult {
  const taskMap = new Map(tasks.map(t => [t.id, t]))
  const inDegree = new Map<string, number>()
  const adjacencyList = new Map<string, string[]>()

  // Initialize in-degree and adjacency list
  for (const task of tasks) {
    if (!inDegree.has(task.id)) {
      inDegree.set(task.id, 0)
    }
    if (!adjacencyList.has(task.id)) {
      adjacencyList.set(task.id, [])
    }

    // Build edges from dependencies to dependents
    for (const depId of task.dependencies) {
      if (!taskMap.has(depId)) {
        // Invalid dependency - treat as cycle for safety
        return {
          sorted: [],
          hasCycle: true,
          cycleNodes: [task.id, depId],
        }
      }

      const depList = adjacencyList.get(depId) || []
      adjacencyList.set(depId, [...depList, task.id])
      inDegree.set(task.id, (inDegree.get(task.id) || 0) + 1)
    }
  }

  // Find all nodes with no incoming edges
  const queue: string[] = []
  for (const [taskId, degree] of inDegree.entries()) {
    if (degree === 0) {
      queue.push(taskId)
    }
  }

  const sorted: string[] = []

  while (queue.length > 0) {
    const current = queue.shift()!
    sorted.push(current)

    const neighbors = adjacencyList.get(current) || []
    for (const neighbor of neighbors) {
      const newDegree = (inDegree.get(neighbor) || 0) - 1
      inDegree.set(neighbor, newDegree)

      if (newDegree === 0) {
        queue.push(neighbor)
      }
    }
  }

  // Check for cycle: if not all nodes processed, there's a cycle
  if (sorted.length !== tasks.length) {
    const cycleNodes = Array.from(inDegree.entries())
      .filter(([_, degree]) => degree > 0)
      .map(([id]) => id)

    return {
      sorted: [],
      hasCycle: true,
      cycleNodes,
    }
  }

  return {
    sorted,
    hasCycle: false,
    cycleNodes: [],
  }
}

/**
 * Get tasks that are ready to execute:
 * - status is 'pending'
 * - all dependencies have status 'done'
 * Sorted by priority (desc), then by original order
 */
export function getReadyTasks(tasks: readonly Task[]): readonly Task[] {
  const taskMap = new Map(tasks.map(t => [t.id, t]))
  const taskIndices = new Map(tasks.map((t, i) => [t.id, i]))

  const ready = tasks.filter(task => {
    if (task.status !== 'pending') {
      return false
    }

    // Check all dependencies are done
    return task.dependencies.every(depId => {
      const dep = taskMap.get(depId)
      return dep && dep.status === 'done'
    })
  })

  // Sort by priority descending, then by index ascending
  return ready.slice().sort((a, b) => {
    if (a.priority !== b.priority) {
      return b.priority - a.priority
    }
    const indexA = taskIndices.get(a.id) || 0
    const indexB = taskIndices.get(b.id) || 0
    return indexA - indexB
  })
}
