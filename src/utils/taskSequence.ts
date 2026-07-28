import type { Task } from '../models/types'
export function nextTaskSequence(tasks: Pick<Task, 'code'>[], persisted = 1) { return Math.max(persisted, ...tasks.map((task) => Number(task.code.match(/(\d+)$/)?.[1]) + 1 || 1)) }
