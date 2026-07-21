import { useState } from 'react'
import { CalendarRange, ChevronLeft, Droplets, LayoutGrid, Plus, Search, Settings, X } from 'lucide-react'
import type { NewTask, Task, TaskStatus } from './models/types'
import { KanbanBoard } from './features/kanban/KanbanBoard'
import { TaskEditorModal } from './features/kanban/TaskEditorModal'
import { useAppStore } from './store/useAppStore'
import './styles/liquid.css'

type View = 'kanban' | 'gantt'

export default function App() {
  const [activeView, setActiveView] = useState<View>('kanban')
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task>()
  const [query, setQuery] = useState('')
  const settings = useAppStore((state) => state.settings)
  const employees = useAppStore((state) => state.employees)
  const tasks = useAppStore((state) => state.tasks)
  const setSettings = useAppStore((state) => state.setSettings)
  const updateEmployee = useAppStore((state) => state.updateEmployee)
  const addTask = useAppStore((state) => state.addTask)
  const updateTask = useAppStore((state) => state.updateTask)
  const deleteTask = useAppStore((state) => state.deleteTask)
  const openNewTask = () => { setEditingTask(undefined); setIsEditorOpen(true) }
  const openTask = (task: Task) => { setEditingTask(task); setIsEditorOpen(true) }
  const saveTask = (task: Task | NewTask) => {
    if ('id' in task && task.id) updateTask(task.id, task)
    else addTask(task)
    setIsEditorOpen(false)
  }
  const moveTask = (task: Task, status: TaskStatus) => updateTask(task.id, { status, isArchived: status === 'archived', completedAt: status === 'done' ? (task.completedAt ?? new Date().toISOString()) : undefined })

  return <div className={`app-shell liquid-effect-${settings.liquidEffectLevel}`} dir="rtl">
    <header className="topbar">
      <div className="brand-area"><div className="brand-mark" aria-hidden="true"><Droplets size={21} /></div><div><h1>الورشة <span>Liquid</span></h1><p>مساحة عمل مرئية</p></div><div className="divider" />
        <nav className="view-switcher" aria-label="عرض اللوحة"><button className={activeView === 'kanban' ? 'selected' : ''} onClick={() => setActiveView('kanban')}><LayoutGrid size={17} /> لوحة المهام</button><button className={activeView === 'gantt' ? 'selected' : ''} onClick={() => setActiveView('gantt')}><CalendarRange size={17} /> المخطط السائل</button></nav>
      </div>
      <div className="topbar-actions"><label className="search-field"><Search size={17} aria-hidden="true" /><input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="ابحث عن مهمة..." aria-label="ابحث عن مهمة" /></label><button className="icon-button" onClick={() => setIsSettingsOpen(true)} aria-label="الإعدادات"><Settings size={20} /></button><button className="primary-button" type="button" onClick={openNewTask}><Plus size={18} /> إضافة مهمة</button></div>
    </header>
    <main className="app-main">{activeView === 'kanban' ? <KanbanBoard tasks={tasks} employees={employees} showArchived={settings.showArchived} query={query} onOpenTask={openTask} onCreate={openNewTask} onMoveTask={moveTask} /> : <section className="foundation-stage paper-grid gantt-stage"><div className="stage-copy"><span className="eyebrow">المرحلة التالية</span><h2>المخطط الزمني السائل</h2><p>أصبحت بيانات المهام جاهزة ومشتركة. ستعرض المرحلة القادمة المهام نفسها على خطوط الموظفين مع القطرات والعلاقات الزمنية.</p></div><div className="liquid-preview"><div className="timeline-labels"><span>09:00</span><span>12:00</span><span>15:00</span></div><div className="liquid-row"><span>خضر</span><div className="liquid-task-bar bar-one">مهمة الورشة</div></div><div className="liquid-row"><span>حيدر</span><div className="liquid-task-bar bar-two">مراجعة التصميم</div></div></div></section>}</main>
    {isSettingsOpen && <aside className="settings-drawer" aria-label="إعدادات اللوحة"><div className="drawer-header"><div><span className="eyebrow">إعدادات</span><h2>تفضيلات اللوحة</h2></div><button className="icon-button" onClick={() => setIsSettingsOpen(false)} aria-label="إغلاق"><X size={20} /></button></div><label className="setting-field">مقياس الوقت<select value={settings.timeScale} onChange={(event) => setSettings({ timeScale: event.target.value as typeof settings.timeScale })}><option value="hours">ساعات</option><option value="days">أيام</option><option value="weeks">أسابيع</option><option value="months">أشهر</option></select></label><label className="setting-field">كثافة التأثير السائل<select value={settings.liquidEffectLevel} onChange={(event) => setSettings({ liquidEffectLevel: event.target.value as typeof settings.liquidEffectLevel })}><option value="low">هادئ</option><option value="medium">متوسط</option><option value="high">واضح</option></select></label><label className="toggle-field"><span><strong>إظهار العلاقات</strong><small>أسهم ربط المهام في Gantt</small></span><input type="checkbox" checked={settings.showDependencies} onChange={(event) => setSettings({ showDependencies: event.target.checked })} /></label><label className="toggle-field"><span><strong>إظهار المؤرشف</strong><small>يضيف عمود الملغي / المؤرشف للوحة</small></span><input type="checkbox" checked={settings.showArchived} onChange={(event) => setSettings({ showArchived: event.target.checked })} /></label><div className="employee-settings"><h3>الموظفون</h3>{[...employees].sort((a, b) => a.order - b.order).map((employee) => <div className="employee-row" key={employee.id}><span className="employee-avatar" style={{ backgroundColor: employee.color }}>{employee.shortName.slice(0, 1)}</span><span>{employee.name}</span><button className={employee.isActive ? 'status-active' : 'status-inactive'} onClick={() => updateEmployee(employee.id, { isActive: !employee.isActive })}>{employee.isActive ? 'نشط' : 'معطّل'} <ChevronLeft size={14} /></button></div>)}</div></aside>}
    {isEditorOpen && <TaskEditorModal task={editingTask} employees={employees} onClose={() => setIsEditorOpen(false)} onSave={saveTask} onDelete={(id) => { deleteTask(id); setIsEditorOpen(false) }} />}
  </div>
}
