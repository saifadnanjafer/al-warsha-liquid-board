import type { TaskStatus } from './types'

export interface WorkflowStatus {
  id: TaskStatus
  label: string
  group: 'not-started' | 'active' | 'done' | 'archive'
  color: string
}

export const workflowStatuses: WorkflowStatus[] = [
  { id: 'incoming', label: 'وارد', group: 'not-started', color: '#5d86b4' },
  { id: 'sorting', label: 'فرز', group: 'active', color: '#5d86b4' },
  { id: 'pricing', label: 'تسعير', group: 'active', color: '#8d70d0' },
  { id: 'design', label: 'تصميم', group: 'active', color: '#477fd1' },
  { id: 'approval', label: 'اعتماد', group: 'active', color: '#347f92' },
  { id: 'preparation', label: 'تجهيز', group: 'active', color: '#c58b3b' },
  { id: 'execution', label: 'تنفيذ', group: 'active', color: '#d06d4c' },
  { id: 'waiting', label: 'انتظار', group: 'active', color: '#a4773e' },
  { id: 'blocked', label: 'تعثر', group: 'active', color: '#c55257' },
  { id: 'inspection', label: 'فحص', group: 'active', color: '#3d9b83' },
  { id: 'delivery', label: 'تسليم', group: 'active', color: '#4d8eae' },
  { id: 'done', label: 'منجز', group: 'done', color: '#3ca377' },
  { id: 'archived', label: 'ملغي / مؤرشف', group: 'archive', color: '#778592' },
]

export const workflowStatusById = Object.fromEntries(workflowStatuses.map((status) => [status.id, status])) as Record<TaskStatus, WorkflowStatus>
