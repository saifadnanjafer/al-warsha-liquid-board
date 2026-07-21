import { differenceInHours } from 'date-fns'
import type { Task } from '../models/types'
export interface TaskInactivity { opacity: number; isIdle: boolean; isVeryIdle: boolean; label?: string }
export function getTaskInactivity(task: Task, now = new Date()): TaskInactivity {
  if (task.status === 'done') return { opacity: .82, isIdle: false, isVeryIdle: false }
  if (task.status === 'archived') return { opacity: .55, isIdle: false, isVeryIdle: false }
  const hours = Math.max(0, differenceInHours(now, new Date(task.updatedAt)))
  if (hours < 24) return { opacity: 1, isIdle: false, isVeryIdle: false }
  if (hours < 72) return { opacity: .88, isIdle: false, isVeryIdle: false }
  if (hours < 120) return { opacity: .72, isIdle: false, isVeryIdle: false }
  if (hours < 168) return { opacity: .56, isIdle: false, isVeryIdle: false }
  if (hours < 336) return { opacity: .38, isIdle: true, isVeryIdle: false, label: 'خامدة' }
  return { opacity: .25, isIdle: true, isVeryIdle: true, label: 'خامدة' }
}
