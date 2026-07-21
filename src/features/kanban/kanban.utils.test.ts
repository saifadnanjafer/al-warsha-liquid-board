import { describe, expect, it } from 'vitest'
import type { Employee, Tag, Task } from '../../models/types'
import { createBackup, parseBackup } from '../backup/backup.utils'
import { filterTasks, emptyTaskFilters } from './taskFilters'
import { canAddDependency, dependencyKey, hasDependencyCycle } from '../../utils/dependencyGraph'

const employee: Employee = { id: 'e1', name: 'خضر', shortName: 'خ', color: '#000', isActive: true, order: 0 }
const tag: Tag = { id: 'tag-1', name: 'عاجل', color: '#f00' }
const task = (id: string, title: string, extra: Partial<Task> = {}): Task => ({ id, code: `TSK-${id}`, title, description: 'وصف', status: 'execution', priority: 3, progress: 20, progressMode: 'manual', startAt: '2026-07-21T10:00:00Z', endAt: '2026-07-22T10:00:00Z', assigneeIds: ['e1'], tagIds: [], subtaskIds: [], createdAt: '2026-07-21T00:00:00Z', updatedAt: '2026-07-21T00:00:00Z', dependencies: [], isArchived: false, order: 0, ...extra })

describe('Kanban pure workflows', () => {
  it('searches descriptions, employees, tags, and subtasks and combines filters', () => {
    const child = task('2', 'قص حروف'); const parent = task('1', 'تصميم الواجهة', { subtaskIds: ['2'], tagIds: ['tag-1'] })
    expect(filterTasks([parent, child], [employee], [tag], 'قص حروف', emptyTaskFilters)).toHaveLength(2)
    expect(filterTasks([parent], [employee], [tag], '', { ...emptyTaskFilters, tagIds: ['tag-1'], onlyWithSubtasks: true })).toHaveLength(1)
  })
  it('prevents duplicate and cyclic dependencies', () => {
    const a = task('a', 'A'); const b = task('b', 'B', { dependencies: [{ id: 'd', sourceTaskId: 'a', sourcePoint: 'finish', targetTaskId: 'b', targetPoint: 'start', type: 'finish_to_start' }] }); const duplicate = b.dependencies[0]
    expect(dependencyKey(duplicate)).toBe('a:b:finish_to_start'); expect(canAddDependency([a, b], duplicate)).toBe(false); expect(hasDependencyCycle([a, b], { ...duplicate, id: 'cycle', sourceTaskId: 'b', targetTaskId: 'a' })).toBe(true)
  })
  it('exports and rejects invalid backups', () => {
    const backup = createBackup({ tasks: [task('1', 'A')], employees: [employee], tags: [tag], nextTaskSequence: 2, settings: { language: 'ar', timeScale: 'hours', liquidEffectLevel: 'medium', showDependencies: true, showArchived: false, showInactiveEmployees: false, showTodayLine: true, rowDensity: 'comfortable', cardDensity: 'comfortable' } })
    expect(parseBackup(JSON.parse(JSON.stringify(backup))).tasks).toHaveLength(1); expect(() => parseBackup({})).toThrow()
  })
  it('combines due-soon, date, and dependency filters', () => {
    const due = task('due', 'Due', { endAt: '2026-07-21T13:00:00Z', dependencies: [{ id: 'd', sourceTaskId: 'x', sourcePoint: 'finish', targetTaskId: 'due', targetPoint: 'start', type: 'finish_to_start' }] })
    const filters = { ...emptyTaskFilters, onlyDueSoon: true, onlyHasDependencies: true, startDateFrom: '2026-07-21' }
    expect(filterTasks([due], [employee], [tag], '', filters, new Date('2026-07-21T12:00:00Z'))).toHaveLength(1)
  })
})
