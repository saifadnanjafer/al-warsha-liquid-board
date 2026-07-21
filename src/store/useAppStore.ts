import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AppSettings, Employee, NewTask, Tag, Task, TaskDependency } from '../models/types'
import { canAddDependency } from '../utils/dependencyGraph'
import { nextTaskSequence } from '../utils/taskSequence'

const employeeSeeds: Employee[] = [
  ['khidr', 'خضر', 'خضر', '#4f8cff'], ['haider', 'حيدر يفيز', 'حيدر', '#ef6b73'], ['abood', 'عبدالله هاشم — عبود', 'عبود', '#27af89'], ['hussein', 'حسين سالم', 'حسين', '#8a6bff'],
  ['jaafar', 'جعفر محمد', 'جعفر', '#f09a46'], ['omar', 'عمر — النحات', 'عمر', '#1da9b8'], ['mohammed', 'محمد سلام', 'محمد', '#cf699e'], ['abdulzahra', 'عبد الزهرة', 'زهرة', '#768499'],
].map(([id, name, shortName, color], order) => ({ id, name, shortName, color, order, isActive: true }))
const tagSeeds: Tag[] = [['tag-laser', 'ليزر', '#4f8cff'], ['tag-print', 'طباعة', '#cf699e'], ['tag-weld', 'حدادة', '#f09a46'], ['tag-design', 'تصميم', '#8a6bff'], ['tag-light', 'إضاءة', '#1da9b8'], ['tag-install', 'تركيب', '#27af89'], ['tag-urgent', 'مستعجل', '#d7545f']].map(([id, name, color]) => ({ id, name, color }))

export const defaultSettings: AppSettings = { language: 'ar', timeScale: 'hours', liquidEffectLevel: 'medium', showDependencies: true, showArchived: false, showInactiveEmployees: false, showTodayLine: true, rowDensity: 'comfortable', cardDensity: 'comfortable' }

export interface AppState {
  tasks: Task[]
  employees: Employee[]
  tags: Tag[]
  settings: AppSettings
  nextTaskSequence: number
  addTask: (input: NewTask) => Task
  updateTask: (id: string, updates: Partial<Task>) => void
  deleteTask: (id: string) => void
  duplicateTask: (id: string) => Task | undefined
  reorderTasks: (status: Task['status'], orderedIds: string[]) => void
  addDependency: (dependency: TaskDependency) => boolean
  removeDependency: (taskId: string, dependencyId: string) => void
  updateEmployee: (id: string, updates: Partial<Employee>) => void
  addEmployee: (employee: Omit<Employee, 'id' | 'order'>) => Employee
  deleteEmployee: (id: string) => boolean
  reorderEmployees: (orderedIds: string[]) => void
  addTag: (name: string, color: string) => Tag | undefined
  deleteTag: (id: string) => void
  setSettings: (updates: Partial<AppSettings>) => void
  replaceData: (data: Pick<AppState, 'tasks' | 'employees' | 'tags' | 'settings' | 'nextTaskSequence'>) => void
  loadDemoData: () => void
  clearDemoData: () => void
}

const uid = () => globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}-${Math.random().toString(36).slice(2)}`
const withParentProgress = (tasks: Task[]) => tasks.map((task) => {
  if (task.progressMode !== 'subtasks' || !task.subtaskIds.length) return task
  const children = task.subtaskIds.map((id) => tasks.find((item) => item.id === id)).filter(Boolean) as Task[]
  if (!children.length) return task
  const progress = Math.round(children.filter((child) => child.status === 'done' || child.progress === 100).length / children.length * 100)
  return { ...task, progress, updatedAt: task.updatedAt }
})

const makeDemoTask = (now: number, title: string, description: string, startHours: number, endHours: number, assigneeIds: string[], status: Task['status'], progress: number, priority: Task['priority']): NewTask => ({ title, description, quickNote: 'مثال تجريبي للورشة', status, priority, progress, startAt: new Date(now + startHours * 3_600_000).toISOString(), endAt: new Date(now + endHours * 3_600_000).toISOString(), assigneeIds, tagIds: [], isDemo: true, createdBy: 'liquid-demo-v2' })

export const useAppStore = create<AppState>()(persist((set, get) => ({
  tasks: [], employees: employeeSeeds, tags: tagSeeds, settings: defaultSettings, nextTaskSequence: 1,
  addTask: (input) => {
    const now = new Date().toISOString(); const state = get(); const statusTasks = state.tasks.filter((task) => task.status === input.status)
    const task: Task = { ...input, id: input.id ?? uid(), code: input.code ?? `TSK-${String(state.nextTaskSequence).padStart(4, '0')}`, createdAt: now, updatedAt: now, progressMode: input.progressMode ?? 'manual', subtaskIds: input.subtaskIds ?? [], dependencies: input.dependencies ?? [], isArchived: input.isArchived ?? input.status === 'archived', order: input.order ?? (Math.max(-1, ...statusTasks.map((item) => item.order ?? 0)) + 1) }
    set((current) => {
      let tasks = [...current.tasks, task].map((item) => item.parentTaskId === task.parentTaskId && item.id !== task.id && item.order >= task.order ? { ...item, order: item.order + 1 } : item)
      if (task.parentTaskId) tasks = tasks.map((item) => item.id === task.parentTaskId && !item.subtaskIds.includes(task.id) ? { ...item, subtaskIds: [...item.subtaskIds, task.id] } : item)
      return { tasks: withParentProgress(tasks), nextTaskSequence: input.code ? current.nextTaskSequence : current.nextTaskSequence + 1 }
    })
    return task
  },
  updateTask: (id, updates) => set((state) => {
    const previous = state.tasks.find((task) => task.id === id)
    let tasks = state.tasks.map((task) => {
      if (task.id !== id) return task
      const nextStatus = updates.status ?? task.status
      return { ...task, ...updates, status: nextStatus, isArchived: updates.isArchived ?? nextStatus === 'archived', completedAt: nextStatus === 'done' ? (updates.completedAt ?? task.completedAt ?? new Date().toISOString()) : undefined, updatedAt: new Date().toISOString() }
    })
    if (updates.subtaskIds) tasks = tasks.map((task) => task.id === id ? task : { ...task, parentTaskId: updates.subtaskIds!.includes(task.id) ? id : (previous?.subtaskIds.includes(task.id) ? undefined : task.parentTaskId) })
    return { tasks: withParentProgress(tasks) }
  }),
  deleteTask: (id) => set((state) => ({ tasks: withParentProgress(state.tasks.filter((task) => task.id !== id).map((task) => ({ ...task, parentTaskId: task.parentTaskId === id ? undefined : task.parentTaskId, subtaskIds: task.subtaskIds.filter((subtaskId) => subtaskId !== id), dependencies: task.dependencies.filter((dependency) => dependency.sourceTaskId !== id && dependency.targetTaskId !== id) }))) })),
  duplicateTask: (id) => { const source = get().tasks.find((task) => task.id === id); if (!source) return undefined; const { id: _id, code: _code, createdAt: _createdAt, updatedAt: _updatedAt, subtaskIds: _subtasks, dependencies: _dependencies, ...copy } = source; return get().addTask({ ...copy, title: `${source.title} — نسخة`, parentTaskId: undefined, tagIds: [...source.tagIds] }) },
  reorderTasks: (status, orderedIds) => set((state) => ({ tasks: state.tasks.map((task) => { const index = task.status === status ? orderedIds.indexOf(task.id) : -1; return index < 0 ? task : { ...task, order: index } }) })),
  addDependency: (dependency) => { if (!canAddDependency(get().tasks, dependency)) return false; set((state) => ({ tasks: state.tasks.map((task) => task.id === dependency.targetTaskId ? { ...task, dependencies: [...task.dependencies, dependency], updatedAt: new Date().toISOString() } : task) })); return true },
  removeDependency: (taskId, dependencyId) => set((state) => ({ tasks: state.tasks.map((task) => task.id === taskId ? { ...task, dependencies: task.dependencies.filter((dependency) => dependency.id !== dependencyId), updatedAt: new Date().toISOString() } : task) })),
  updateEmployee: (id, updates) => set((state) => ({ employees: state.employees.map((employee) => employee.id === id ? { ...employee, ...updates } : employee) })),
  addEmployee: (input) => { const employee = { ...input, id: uid(), order: get().employees.length }; set((state) => ({ employees: [...state.employees, employee] })); return employee },
  deleteEmployee: (id) => { if (get().tasks.some((task) => task.assigneeIds.includes(id))) return false; set((state) => ({ employees: state.employees.filter((employee) => employee.id !== id) })); return true },
  reorderEmployees: (orderedIds) => set((state) => ({ employees: state.employees.map((employee) => ({ ...employee, order: Math.max(0, orderedIds.indexOf(employee.id)) })) })),
  addTag: (name, color) => { const clean = name.trim(); if (!clean || get().tags.some((tag) => tag.name.toLocaleLowerCase('ar') === clean.toLocaleLowerCase('ar'))) return undefined; const tag = { id: uid(), name: clean, color }; set((state) => ({ tags: [...state.tags, tag] })); return tag },
  deleteTag: (id) => set((state) => ({ tags: state.tags.filter((tag) => tag.id !== id), tasks: state.tasks.map((task) => ({ ...task, tagIds: task.tagIds.filter((tagId) => tagId !== id) })) })),
  setSettings: (updates) => set((state) => ({ settings: { ...state.settings, ...updates } })),
  replaceData: (data) => set(data),
  loadDemoData: () => {
    if (get().tasks.some((task) => task.isDemo && task.createdBy === 'liquid-demo-v2')) return
    const now = Date.now(); const h = 3_600_000
    const demos: NewTask[] = [
      makeDemoTask(now, 'تصميم واجهة محل معرض الندى', 'تصميم أولي للواجهة مع القياسات والألوان.', 96, 126, ['khidr'], 'design', 0, 2),
      makeDemoTask(now, 'قص حروف أكريليك بالليزر', 'قص الحروف بعد اعتماد المخطط النهائي.', 12, 27, ['haider'], 'preparation', 10, 4),
      makeDemoTask(now, 'تجهيز خضر الخاص لمدة خمس ساعات', 'عمل فردي لخضر مدته خمس ساعات.', -2.5, 2.5, ['khidr'], 'execution', 42, 3),
      makeDemoTask(now, 'تجهيز حيدر الخاص لمدة خمس ساعات', 'عمل فردي لحيدر مدته خمس ساعات.', -2.5, 2.5, ['haider'], 'execution', 47, 3),
      makeDemoTask(now, 'ضبط مشترك لماكينة الليزر لمدة ساعة', 'ساعة مشتركة واحدة داخل عمل خضر وحيدر لإظهار Liquid Merge.', -.5, .5, ['khidr', 'haider'], 'execution', 55, 5),
      makeDemoTask(now, 'تصنيع هيكل حديد للواجهة', 'مهمة مشتركة لخضر وحيدر وعبود.', -8, 13, ['khidr', 'haider', 'abood'], 'execution', 48, 5),
      makeDemoTask(now, 'طباعة استيكر سيارات متأخرة', 'إعادة جدولة بسبب وصول المادة متأخراً.', -50, -4, ['hussein'], 'blocked', 55, 5),
      makeDemoTask(now, 'فحص وتسليم لوحة مضيئة', 'فحص الجودة ثم التسليم للزبون.', -76, -28, ['jaafar'], 'done', 100, 3),
      makeDemoTask(now, 'انتظار اعتماد الزبون', 'لم يصل اعتماد الزبون منذ أكثر من أسبوعين.', -6, 20, ['omar'], 'waiting', 15, 3),
      makeDemoTask(now, 'تركيب إضاءة LED للواجهة', 'تركيب شرائط LED واختبار المحول.', 2, 18, ['mohammed'], 'execution', 35, 4),
      makeDemoTask(now, 'تجهيز قاعدة لوحة LED', 'عمل متداخل مقصود لإظهار مسارات التعارض.', 7, 23, ['mohammed'], 'preparation', 25, 3),
      makeDemoTask(now, 'فرز طلب لوحة بدون موظف', 'تبقى في صف غير مسندة حتى تحديد المسؤول.', 10, 34, [], 'sorting', 0, 2),
    ]
    const added = demos.map((demo) => get().addTask(demo)); const parent = get().addTask({ ...makeDemoTask(now, 'تجهيز لوحة مشروع المدرسة', 'مهمة رئيسية تحتوي على مراحل تنفيذ مباشرة.', 4, 30, ['abood'], 'execution', 0, 4), progressMode: 'subtasks' }); const childOne = get().addTask({ ...makeDemoTask(now, 'قص قاعدة لوحة المدرسة', 'مهمة فرعية منفذة حالياً.', 4, 10, ['abood'], 'execution', 55, 3), parentTaskId: parent.id }); const childTwo = get().addTask({ ...makeDemoTask(now, 'تركيب إضاءة لوحة المدرسة', 'مهمة فرعية جاهزة للتنفيذ.', 10, 20, ['abood'], 'preparation', 0, 3), parentTaskId: parent.id }); get().updateTask(parent.id, { subtaskIds: [childOne.id, childTwo.id], progressMode: 'subtasks' }); const demoTagIds = get().tags.slice(0, 3).map((tag) => tag.id); set((state) => ({ tasks: state.tasks.map((task, index) => task.createdBy === 'liquid-demo-v2' ? { ...task, tagIds: index % 3 === 0 ? [demoTagIds[0]] : index % 3 === 1 ? [demoTagIds[1]] : [demoTagIds[2]] } : task) })); const idle = added.find((task) => task.title === 'انتظار اعتماد الزبون')
    if (idle) set((state) => ({ tasks: state.tasks.map((task) => task.id === idle.id ? { ...task, updatedAt: new Date(now - 18 * 24 * h).toISOString() } : task) }))
  },
  clearDemoData: () => set((state) => ({ tasks: state.tasks.filter((task) => !task.isDemo) })),
}), { name: 'al-warsha-liquid-board-v1', version: 3, migrate: (persisted) => {
  const old = persisted as Partial<AppState>; const tasks = (old.tasks ?? []).map((task, index) => ({ ...task, progressMode: task.progressMode ?? 'manual', order: typeof task.order === 'number' ? task.order : index, subtaskIds: task.subtaskIds ?? [], dependencies: task.dependencies ?? [], tagIds: task.tagIds ?? [], isArchived: task.isArchived ?? task.status === 'archived' }))
  return { tasks, employees: old.employees ?? employeeSeeds, tags: old.tags?.length ? old.tags : tagSeeds, settings: { ...defaultSettings, ...(old.settings ?? {}) }, nextTaskSequence: nextTaskSequence(tasks, old.nextTaskSequence ?? 1) }
} }))
