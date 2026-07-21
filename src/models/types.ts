export const TASK_STATUSES = [
  'incoming', 'sorting', 'pricing', 'design', 'approval', 'preparation', 'execution',
  'waiting', 'blocked', 'inspection', 'delivery', 'done', 'archived',
] as const

export type TaskStatus = (typeof TASK_STATUSES)[number]
export type DependencyType = 'finish_to_start' | 'start_to_start' | 'finish_to_finish' | 'start_to_finish'
export type TimeScale = 'hours' | 'days' | 'weeks' | 'months'
export type LiquidEffectLevel = 'low' | 'medium' | 'high'
export type RowDensity = 'compact' | 'comfortable'
export type ProgressMode = 'manual' | 'subtasks'

export interface TaskDependency {
  id: string
  sourceTaskId: string
  sourcePoint: 'start' | 'finish'
  targetTaskId: string
  targetPoint: 'start' | 'finish'
  type: DependencyType
}

export interface Employee {
  id: string
  name: string
  shortName: string
  color: string
  avatar?: string
  isActive: boolean
  order: number
}

export interface Tag { id: string; name: string; color: string }

export interface Task {
  id: string
  code: string
  title: string
  description: string
  quickNote?: string
  status: TaskStatus
  priority: 1 | 2 | 3 | 4 | 5
  progress: number
  progressMode: ProgressMode
  startAt: string
  endAt: string
  assigneeIds: string[]
  tagIds: string[]
  parentTaskId?: string
  subtaskIds: string[]
  blockedReason?: string
  createdAt: string
  updatedAt: string
  completedAt?: string
  createdBy?: string
  dependencies: TaskDependency[]
  customColor?: string
  isDemo?: boolean
  isArchived: boolean
  order: number
}

export type NewTask = Omit<Task, 'id' | 'code' | 'createdAt' | 'updatedAt' | 'subtaskIds' | 'dependencies' | 'isArchived' | 'order' | 'progressMode'> & {
  id?: string
  code?: string
  subtaskIds?: string[]
  dependencies?: TaskDependency[]
  isArchived?: boolean
  order?: number
  progressMode?: ProgressMode
}

export interface AppSettings {
  language: 'ar' | 'en'
  timeScale: TimeScale
  liquidEffectLevel: LiquidEffectLevel
  showDependencies: boolean
  showArchived: boolean
  showInactiveEmployees: boolean
  showTodayLine: boolean
  rowDensity: RowDensity
  cardDensity: RowDensity
}
