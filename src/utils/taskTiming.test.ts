import { describe, expect, it } from 'vitest'
import type { Task } from '../models/types'
import { assignLanes, pixelToTime, snapTime, timeToPixel } from '../features/gantt/gantt.utils'
import { getTaskInactivity } from './taskInactivity'
import { getTaskTiming } from './taskTiming'
import { nextTaskSequence } from './taskSequence'

const makeTask = (id: string, startAt: string, endAt: string): Task => ({
  id, code: `TSK-${id}`, title: id, description: '', status: 'execution', priority: 3, progress: 20,
  startAt, endAt, assigneeIds: [], tagIds: [], subtaskIds: [], createdAt: startAt, updatedAt: startAt, dependencies: [], isArchived: false, order: 0, progressMode: 'manual',
})

describe('time utilities', () => {
  const now = new Date('2026-07-21T12:00:00Z')
  it('recognizes overdue and completed work', () => {
    expect(getTaskTiming(makeTask('a', '2026-07-20T00:00:00Z', '2026-07-21T10:00:00Z'), now).state).toBe('overdue')
    expect(getTaskTiming({ ...makeTask('b', '2026-07-20T00:00:00Z', '2026-07-21T10:00:00Z'), status: 'done' }, now).state).toBe('completed')
  })
  it('assigns separate lanes only for genuine overlap', () => {
    expect(assignLanes([makeTask('a', '2026-07-21T10:00:00Z', '2026-07-21T12:00:00Z'), makeTask('b', '2026-07-21T12:00:00Z', '2026-07-21T14:00:00Z')]).map((item) => item.lane)).toEqual([0, 0])
    expect(assignLanes([makeTask('a', '2026-07-21T10:00:00Z', '2026-07-21T13:00:00Z'), makeTask('b', '2026-07-21T12:00:00Z', '2026-07-21T14:00:00Z')]).map((item) => item.lane)).toEqual([0, 1])
  })
  it('converts pixels and snaps time consistently', () => {
    const range = { start: new Date('2026-07-21T00:00:00Z'), end: new Date('2026-07-25T00:00:00Z') }
    const point = new Date('2026-07-22T00:00:00Z')
    expect(pixelToTime(timeToPixel(point, range, 'days'), range, 'days').toISOString()).toBe(point.toISOString())
    expect(snapTime(new Date('2026-07-21T00:17:00Z'), 'hours').toISOString()).toBe('2026-07-21T00:30:00.000Z')
  })
  it('fades stale work without making it inaccessible', () => {
    const stale = { ...makeTask('a', '2026-07-01T00:00:00Z', '2026-07-22T00:00:00Z'), updatedAt: '2026-07-01T00:00:00Z' }
    expect(getTaskInactivity(stale, now).opacity).toBe(.25)
  })
  it('keeps task codes monotonic after migration and deletion', () => {
    expect(nextTaskSequence([makeTask('a', '2026-07-01T00:00:00Z', '2026-07-02T00:00:00Z'), { ...makeTask('b', '2026-07-01T00:00:00Z', '2026-07-02T00:00:00Z'), code: 'TSK-0042' }], 3)).toBe(43)
  })
})
