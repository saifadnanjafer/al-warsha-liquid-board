import { differenceInHours, formatDistanceToNowStrict, isAfter, isBefore } from 'date-fns'
import { arSA } from 'date-fns/locale'
import type { Task } from '../models/types'

export type TimingState = 'scheduled-far' | 'approaching' | 'imminent' | 'active' | 'due-soon' | 'overdue' | 'completed' | 'archived'
export interface TaskTiming { state: TimingState; label: string; baseColor: string; accentColor: string; glowStrength: number; timeProgress: number; isOverdue: boolean; overdueDuration?: string }

export function getTaskTiming(task: Task, now = new Date()): TaskTiming {
  const start = new Date(task.startAt); const end = new Date(task.endAt)
  if (task.status === 'done') return { state: 'completed', label: 'منجزة', baseColor: '#4aa77a', accentColor: '#8de0b7', glowStrength: .16, timeProgress: 1, isOverdue: false }
  if (task.status === 'archived' || task.isArchived) return { state: 'archived', label: 'مؤرشفة', baseColor: '#84919b', accentColor: '#c3ccd1', glowStrength: 0, timeProgress: 1, isOverdue: false }
  const span = Math.max(1, end.getTime() - start.getTime()); const progress = Math.max(0, Math.min(1, (now.getTime() - start.getTime()) / span))
  if (isAfter(now, end)) return { state: 'overdue', label: 'متأخرة', baseColor: '#d7545f', accentColor: '#ff9d8f', glowStrength: .34, timeProgress: 1, isOverdue: true, overdueDuration: formatDistanceToNowStrict(end, { addSuffix: false, locale: arSA }) }
  if (!isBefore(now, start) && !isAfter(now, end)) {
    if (1 - progress < .2) return { state: 'due-soon', label: 'تنتهي قريباً', baseColor: '#e78239', accentColor: '#ffd07b', glowStrength: .29, timeProgress: progress, isOverdue: false }
    return { state: 'active', label: 'قيد التنفيذ', baseColor: '#626ed2', accentColor: '#6fd6e6', glowStrength: .25, timeProgress: progress, isOverdue: false }
  }
  const hours = differenceInHours(start, now)
  if (hours <= 24) return { state: 'imminent', label: 'قريبة جداً', baseColor: '#d69a32', accentColor: '#ffe081', glowStrength: .22, timeProgress: 0, isOverdue: false }
  if (hours <= 72) return { state: 'approaching', label: 'تقترب', baseColor: '#b9a147', accentColor: '#f3dd7f', glowStrength: .14, timeProgress: 0, isOverdue: false }
  return { state: 'scheduled-far', label: 'مجدولة', baseColor: '#419ec2', accentColor: '#74d6e3', glowStrength: .1, timeProgress: 0, isOverdue: false }
}
