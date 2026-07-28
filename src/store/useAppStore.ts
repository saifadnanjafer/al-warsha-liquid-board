import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AppSettings, Employee, NewTask, Task, TaskDependency } from '../models/types'
import { nextTaskSequence } from '../utils/taskSequence'

const employeeSeeds: Employee[] = [
  ['khidr', 'خضر', 'خضر', '#4f8cff'], ['haider', 'حيدر يفوز', 'حيدر', '#ef6b73'],
  ['abood', 'عبدالله هاشم — عبود', 'عبود', '#27af89'], ['hussein', 'حسين سالم', 'حسين', '#8a6bff'],
  ['jaafar', 'جعفر محمد', 'جعفر', '#f09a46'], ['omar', 'عمر — النحات', 'عمر', '#1da9b8'],
  ['mohammed', 'محمد سلام', 'محمد', '#cf699e'], ['abdulzahra', 'عبد الزهرة', 'زهرة', '#768499'],
].map(([id, name, shortName, color], order) => ({ id, name, shortName, color, order, isActive: true }))

const defaultSettings: AppSettings = {
  language: 'ar', timeScale: 'days', liquidEffectLevel: 'medium', showDependencies: true, showArchived: false, showInactiveEmployees: false, showTodayLine: true, rowDensity: 'comfortable',
}

interface AppState {
  tasks: Task[]
  employees: Employee[]
  settings: AppSettings
  nextTaskSequence: number
  addTask: (input: NewTask) => Task
  updateTask: (id: string, updates: Partial<Task>) => void
  deleteTask: (id: string) => void
  addDependency: (dependency: TaskDependency) => void
  removeDependency: (taskId: string, dependencyId: string) => void
  updateEmployee: (id: string, updates: Partial<Employee>) => void
  reorderEmployees: (orderedIds: string[]) => void
  setSettings: (updates: Partial<AppSettings>) => void
  replaceData: (data: Pick<AppState, 'tasks' | 'employees' | 'settings'>) => void
  loadDemoData: () => void
  clearDemoData: () => void
}

const uid = () => globalThis.crypto?.randomUUID?.() ?? `local-${Date.now()}-${Math.random().toString(36).slice(2)}`

export const useAppStore = create<AppState>()(persist((set, get) => ({
  tasks: [],
  employees: employeeSeeds,
  settings: defaultSettings,
  nextTaskSequence: 1,
  addTask: (input) => {
    const now = new Date().toISOString()
    const task: Task = {
      ...input, id: input.id ?? uid(), code: input.code ?? `TSK-${String(get().nextTaskSequence).padStart(4, '0')}`,
      createdAt: now, updatedAt: now, subtaskIds: input.subtaskIds ?? [], dependencies: input.dependencies ?? [], isArchived: input.isArchived ?? false,
    }
    set((state) => ({ tasks: [...state.tasks, task], nextTaskSequence: input.code ? state.nextTaskSequence : state.nextTaskSequence + 1 }))
    return task
  },
  updateTask: (id, updates) => set((state) => ({ tasks: state.tasks.map((task) => task.id === id ? { ...task, ...updates, updatedAt: new Date().toISOString() } : task) })),
  deleteTask: (id) => set((state) => ({ tasks: state.tasks.filter((task) => task.id !== id).map((task) => ({
    ...task,
    parentTaskId: task.parentTaskId === id ? undefined : task.parentTaskId,
    subtaskIds: task.subtaskIds.filter((subtaskId) => subtaskId !== id),
    dependencies: task.dependencies.filter((dependency) => dependency.sourceTaskId !== id && dependency.targetTaskId !== id),
  })) })),
  addDependency: (dependency) => set((state) => ({ tasks: state.tasks.map((task) => task.id === dependency.targetTaskId ? { ...task, dependencies: [...task.dependencies, dependency], updatedAt: new Date().toISOString() } : task) })),
  removeDependency: (taskId, dependencyId) => set((state) => ({ tasks: state.tasks.map((task) => task.id === taskId ? { ...task, dependencies: task.dependencies.filter((dependency) => dependency.id !== dependencyId), updatedAt: new Date().toISOString() } : task) })),
  updateEmployee: (id, updates) => set((state) => ({ employees: state.employees.map((employee) => employee.id === id ? { ...employee, ...updates } : employee) })),
  reorderEmployees: (orderedIds) => set((state) => ({ employees: state.employees.map((employee) => ({ ...employee, order: orderedIds.indexOf(employee.id) })) })),
  setSettings: (updates) => set((state) => ({ settings: { ...state.settings, ...updates } })),
  replaceData: (data) => set({ ...data }),
  loadDemoData: () => {
    if (get().tasks.some((task) => task.isDemo && task.createdBy === 'liquid-demo-v1')) return
    const now = Date.now()
    const hour = 3_600_000
    const make = (title: string, description: string, start: number, end: number, assigneeIds: string[], status: Task['status'], progress: number, priority: Task['priority']): NewTask => ({
      title, description, quickNote: 'مثال تجريبي للورشة', status, priority, progress, startAt: new Date(now + start).toISOString(), endAt: new Date(now + end).toISOString(), assigneeIds, tagIds: [], isDemo: true, createdBy: 'liquid-demo-v1',
    })
    const oldUpdate = new Date(now - 18 * 24 * hour).toISOString()
    const tasks: NewTask[] = [
      make('تصميم واجهة محل معرض الندى', 'تصميم أولي للواجهة مع مقاسات الحروف والألوان.', 96 * hour, 126 * hour, ['khidr'], 'design', 0, 2),
      make('قص حروف أكريليك بالليزر', 'قص الحروف بعد اعتماد المخطط النهائي.', 12 * hour, 27 * hour, ['haider'], 'preparation', 10, 4),
      make('تصنيع هيكل حديد للواجهة', 'هيكل واحد مسند إلى خضر وحيدر وعبود في الوقت نفسه.', -8 * hour, 13 * hour, ['khidr', 'haider', 'abood'], 'execution', 48, 5),
      make('طباعة استيكر سيارات متأخر', 'المادة وصلت متأخرة ويحتاج العمل إعادة جدولة.', -50 * hour, -4 * hour, ['hussein'], 'blocked', 55, 5),
      make('فحص وتسليم لوحة مضيئة', 'فحص الجودة ثم التسليم إلى الزبون.', -76 * hour, -28 * hour, ['jaafar'], 'done', 100, 3),
      make('انتظار اعتماد الزبون', 'لم يصل اعتماد الزبون منذ أكثر من أسبوعين.', -6 * hour, 20 * hour, ['omar'], 'waiting', 15, 3),
      make('تركيب إضاءة LED للواجهة', 'تركيب شرائط LED واختبار المحول.', 2 * hour, 18 * hour, ['mohammed'], 'execution', 35, 4),
      make('تجهيز قاعدة لوحة LED', 'عمل متداخل مقصود لإظهار مسارات التعارض.', 7 * hour, 23 * hour, ['mohammed'], 'preparation', 25, 3),
      make('فرز طلب لوحة بدون موظف', 'تظهر في صف غير مسندة حتى يحدد مسؤول عنها.', 10 * hour, 34 * hour, [], 'sorting', 0, 2),
    ]
    const added = tasks.map((task) => get().addTask(task))
    set((state) => ({ tasks: state.tasks.map((task) => task.id === added[5].id ? { ...task, updatedAt: oldUpdate } : task) }))
  },
  clearDemoData: () => set((state) => ({ tasks: state.tasks.filter((task) => !task.isDemo) })),
}), { name: 'al-warsha-liquid-board-v1', version: 2, migrate: (persisted) => { const state = persisted as Partial<AppState>; return { ...state, nextTaskSequence: nextTaskSequence(state.tasks ?? [], state.nextTaskSequence ?? 1), settings: { ...defaultSettings, ...state.settings } } } }))
