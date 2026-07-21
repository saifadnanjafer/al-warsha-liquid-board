import type { AppSettings, Employee, Tag, Task } from '../../models/types'

export interface BackupPayload { schema: 'al-warsha-liquid-board'; version: 1; exportedAt: string; tasks: Task[]; employees: Employee[]; tags: Tag[]; settings: AppSettings; nextTaskSequence: number }
export function createBackup(data: Omit<BackupPayload, 'schema' | 'version' | 'exportedAt'>): BackupPayload { return { schema: 'al-warsha-liquid-board', version: 1, exportedAt: new Date().toISOString(), ...data } }
export function parseBackup(value: unknown): BackupPayload {
  if (!value || typeof value !== 'object') throw new Error('ملف النسخة الاحتياطية غير صالح.')
  const data = value as Partial<BackupPayload>
  if (data.schema !== 'al-warsha-liquid-board' || data.version !== 1 || !Array.isArray(data.tasks) || !Array.isArray(data.employees) || !Array.isArray(data.tags) || !data.settings) throw new Error('صيغة النسخة الاحتياطية غير مدعومة.')
  return data as BackupPayload
}
