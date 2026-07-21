import type { Employee, Tag, Task, TaskStatus } from '../../models/types'

export interface TaskFilters {
  statuses: TaskStatus[]
  employeeIds: string[]
  tagIds: string[]
  priorities: number[]
  onlyOverdue: boolean
  onlyIdle: boolean
  onlyUnassigned: boolean
  onlyWithSubtasks: boolean
}

export const emptyTaskFilters: TaskFilters = { statuses: [], employeeIds: [], tagIds: [], priorities: [], onlyOverdue: false, onlyIdle: false, onlyUnassigned: false, onlyWithSubtasks: false }

export function filterTasks(tasks: Task[], employees: Employee[], tags: Tag[], query: string, filters: TaskFilters, now = new Date()) {
  const normalized = query.trim().toLocaleLowerCase('ar')
  return tasks.filter((task) => {
    const names = task.assigneeIds.map((id) => employees.find((employee) => employee.id === id)).filter(Boolean).map((employee) => `${employee!.name} ${employee!.shortName}`).join(' ')
    const tagNames = task.tagIds.map((id) => tags.find((tag) => tag.id === id)?.name ?? '').join(' ')
    const subtaskText = task.subtaskIds.map((id) => tasks.find((item) => item.id === id)?.title ?? '').join(' ')
    const haystack = `${task.code} ${task.title} ${task.description} ${task.quickNote ?? ''} ${names} ${tagNames} ${subtaskText}`.toLocaleLowerCase('ar')
    const end = new Date(task.endAt).getTime()
    const overdue = task.status !== 'done' && end < now.getTime()
    const idle = now.getTime() - new Date(task.updatedAt).getTime() >= 7 * 86_400_000
    return (!normalized || haystack.includes(normalized)) && (!filters.statuses.length || filters.statuses.includes(task.status)) && (!filters.employeeIds.length || filters.employeeIds.some((id) => task.assigneeIds.includes(id))) && (!filters.tagIds.length || filters.tagIds.some((id) => task.tagIds.includes(id))) && (!filters.priorities.length || filters.priorities.includes(task.priority)) && (!filters.onlyOverdue || overdue) && (!filters.onlyIdle || idle) && (!filters.onlyUnassigned || task.assigneeIds.length === 0) && (!filters.onlyWithSubtasks || task.subtaskIds.length > 0)
  })
}

export function hasActiveFilters(filters: TaskFilters) { return filters.statuses.length > 0 || filters.employeeIds.length > 0 || filters.tagIds.length > 0 || filters.priorities.length > 0 || filters.onlyOverdue || filters.onlyIdle || filters.onlyUnassigned || filters.onlyWithSubtasks }
