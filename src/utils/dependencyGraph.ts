import type { Task, TaskDependency } from '../models/types'

export function dependencyKey(dependency: Pick<TaskDependency, 'sourceTaskId' | 'targetTaskId' | 'type'>) {
  return `${dependency.sourceTaskId}:${dependency.targetTaskId}:${dependency.type}`
}

export function hasDependencyCycle(tasks: Pick<Task, 'id' | 'dependencies'>[], next: TaskDependency) {
  if (next.sourceTaskId === next.targetTaskId) return true
  const graph = new Map<string, string[]>()
  for (const task of tasks) graph.set(task.id, task.dependencies.map((dependency) => dependency.sourceTaskId))
  graph.set(next.targetTaskId, [...(graph.get(next.targetTaskId) ?? []), next.sourceTaskId])
  const visit = (id: string, path: Set<string>): boolean => {
    if (path.has(id)) return true
    const nextPath = new Set(path).add(id)
    return (graph.get(id) ?? []).some((parent) => visit(parent, nextPath))
  }
  return [...graph.keys()].some((id) => visit(id, new Set()))
}

export function canAddDependency(tasks: Pick<Task, 'id' | 'dependencies'>[], dependency: TaskDependency) {
  const target = tasks.find((task) => task.id === dependency.targetTaskId)
  return Boolean(target && !target.dependencies.some((item) => dependencyKey(item) === dependencyKey(dependency)) && !hasDependencyCycle(tasks, dependency))
}
