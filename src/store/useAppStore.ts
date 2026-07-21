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
  loadDemoData: () => { const now = Date.now(); const make = (title: string, start: number, end: number, assigneeIds: string[], status: Task['status'], progress: number): NewTask => ({ title, description: 'بيانات تجريبية قابلة للحذف من الإعدادات.', quickNote: 'بيانات تجريبية', status, priority: 3, progress, startAt: new Date(now + start).toISOString(), endAt: new Date(now + end).toISOString(), assigneeIds, tagIds: [], isDemo: true }); const old = new Date(now - 18 * 86_400_000).toISOString(); const tasks = [make('طلب مستقبلي هادئ', 96 * 3_600_000, 120 * 3_600_000, ['khidr'], 'incoming', 0), make('اعتماد قريب', 10 * 3_600_000, 30 * 3_600_000, ['haider'], 'approval', 10), make('تنفيذ نشط', -8 * 3_600_000, 10 * 3_600_000, ['khidr', 'haider', 'abood'], 'execution', 45), make('مهمة متأخرة', -48 * 3_600_000, -3 * 3_600_000, ['hussein'], 'blocked', 60), make('تسليم مكتمل', -72 * 3_600_000, -24 * 3_600_000, ['jaafar'], 'done', 100), { ...make('تاسك خامدة', -5 * 3_600_000, 4 * 3_600_000, ['omar'], 'waiting', 15), updatedAt: old }, make('تداخل أول', 2 * 3_600_000, 18 * 3_600_000, ['mohammed'], 'execution', 35), make('تداخل ثانٍ', 7 * 3_600_000, 22 * 3_600_000, ['mohammed'], 'preparation', 25), make('مهمة غير مسندة', 12 * 3_600_000, 36 * 3_600_000, [], 'sorting', 0)]; tasks.forEach((task) => get().addTask(task)) },
  clearDemoData: () => set((state) => ({ tasks: state.tasks.filter((task) => !task.isDemo) })),
}), { name: 'al-warsha-liquid-board-v1', version: 2, migrate: (persisted) => { const state = persisted as Partial<AppState>; return { ...state, nextTaskSequence: nextTaskSequence(state.tasks ?? [], state.nextTaskSequence ?? 1), settings: { ...defaultSettings, ...state.settings } } } }))
