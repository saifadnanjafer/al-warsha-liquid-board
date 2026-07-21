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
  onlyHasIncompleteSubtasks: boolean
  onlyHasDependencies: boolean
  onlyDueSoon: boolean
  onlyCompleted: boolean
  onlyActive: boolean
  onlyBlocked: boolean
  onlyWaiting: boolean
  onlyDemo: boolean
  excludeDemo: boolean
  startDateFrom: string
  startDateTo: string
  endDateFrom: string
  endDateTo: string
}

export const emptyTaskFilters: TaskFilters = { statuses: [], employeeIds: [], tagIds: [], priorities: [], onlyOverdue: false, onlyIdle: false, onlyUnassigned: false, onlyWithSubtasks: false, onlyHasIncompleteSubtasks: false, onlyHasDependencies: false, onlyDueSoon: false, onlyCompleted: false, onlyActive: false, onlyBlocked: false, onlyWaiting: false, onlyDemo: false, excludeDemo: false, startDateFrom: '', startDateTo: '', endDateFrom: '', endDateTo: '' }

export function filterTasks(tasks: Task[], employees: Employee[], tags: Tag[], query: string, filters: TaskFilters, now = new Date()) {
  const normalized = query.trim().toLocaleLowerCase('ar')
  return tasks.filter((task) => {
    const names = task.assigneeIds.map((id) => employees.find((employee) => employee.id === id)).filter(Boolean).map((employee) => `${employee!.name} ${employee!.shortName}`).join(' ')
    const tagNames = task.tagIds.map((id) => tags.find((tag) => tag.id === id)?.name ?? '').join(' ')
    const subtaskText = task.subtaskIds.map((id) => tasks.find((item) => item.id === id)?.title ?? '').join(' ')
    const haystack = `${task.code} ${task.title} ${task.description} ${task.quickNote ?? ''} ${names} ${tagNames} ${subtaskText}`.toLocaleLowerCase('ar')
    const end = new Date(task.endAt).getTime()
    const start = new Date(task.startAt).getTime(); const overdue = task.status !== 'done' && end < now.getTime(); const dueSoon = !overdue && task.status !== 'done' && end >= now.getTime() && end - now.getTime() <= 24 * 3_600_000; const children = task.subtaskIds.map((id) => tasks.find((item) => item.id === id)).filter(Boolean) as Task[]
    const idle = now.getTime() - new Date(task.updatedAt).getTime() >= 7 * 86_400_000
    const dateCheck = (value: number, from: string, to: string) => (!from || value >= new Date(from).getTime()) && (!to || value <= new Date(`${to}T23:59:59`).getTime())
    return (!normalized || haystack.includes(normalized)) && (!filters.statuses.length || filters.statuses.includes(task.status)) && (!filters.employeeIds.length || filters.employeeIds.some((id) => task.assigneeIds.includes(id))) && (!filters.tagIds.length || filters.tagIds.some((id) => task.tagIds.includes(id))) && (!filters.priorities.length || filters.priorities.includes(task.priority)) && (!filters.onlyOverdue || overdue) && (!filters.onlyIdle || idle) && (!filters.onlyUnassigned || task.assigneeIds.length === 0) && (!filters.onlyWithSubtasks || task.subtaskIds.length > 0) && (!filters.onlyHasIncompleteSubtasks || children.some((child) => child.status !== 'done' && child.progress < 100)) && (!filters.onlyHasDependencies || task.dependencies.length > 0) && (!filters.onlyDueSoon || dueSoon) && (!filters.onlyCompleted || task.status === 'done') && (!filters.onlyActive || (task.status !== 'done' && task.status !== 'archived')) && (!filters.onlyBlocked || task.status === 'blocked') && (!filters.onlyWaiting || task.status === 'waiting') && (!filters.onlyDemo || task.isDemo === true) && (!filters.excludeDemo || task.isDemo !== true) && dateCheck(start, filters.startDateFrom, filters.startDateTo) && dateCheck(end, filters.endDateFrom, filters.endDateTo)
  })
}

export function hasActiveFilters(filters: TaskFilters) { return filters.statuses.length > 0 || filters.employeeIds.length > 0 || filters.tagIds.length > 0 || filters.priorities.length > 0 || Object.entries(filters).some(([key, value]) => key.startsWith('only') && value === true) || Boolean(filters.startDateFrom || filters.startDateTo || filters.endDateFrom || filters.endDateTo) }
