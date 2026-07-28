import { DndContext, DragOverlay, PointerSensor, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import type { Employee, Task, TaskStatus } from '../../models/types'
import { workflowStatusById, workflowStatuses } from '../../models/workflow'
import { TaskCard } from './TaskCard'

interface KanbanBoardProps {
  tasks: Task[]
  employees: Employee[]
  showArchived: boolean
  query: string
  onOpenTask: (task: Task) => void
  onCreate: () => void
  onMoveTask: (task: Task, status: TaskStatus) => void
}

function KanbanColumn({ status, tasks, employees, onOpenTask, onCreate }: { status: (typeof workflowStatuses)[number]; tasks: Task[]; employees: Employee[]; onOpenTask: (task: Task) => void; onCreate: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: status.id, data: { type: 'column' } })
  return <section ref={setNodeRef} className={`kanban-column ${isOver ? 'is-over' : ''}`}>
    <header><span className="status-dot" style={{ backgroundColor: status.color }} /><h2>{status.label}</h2><b>{tasks.length}</b></header>
    <div className="kanban-card-list">{tasks.map((task) => <TaskCard task={task} employees={employees} onOpen={onOpenTask} key={task.id} />)}</div>
    {tasks.length === 0 && <button className="empty-column" onClick={onCreate}><Plus size={16} /> إضافة مهمة</button>}
  </section>
}

export function KanbanBoard({ tasks, employees, showArchived, query, onOpenTask, onCreate, onMoveTask }: KanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<Task>()
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 7 } }))
  const searchable = query.trim().toLocaleLowerCase('ar')
  const visibleTasks = tasks.filter((task) => { const assignees = task.assigneeIds.map((id) => employees.find((employee) => employee.id === id)).filter(Boolean).map((employee) => `${employee?.name} ${employee?.shortName}`).join(' '); const haystack = `${task.title} ${task.code} ${task.description} ${task.quickNote ?? ''} ${workflowStatusById[task.status].label} ${assignees}`.toLocaleLowerCase('ar'); return (showArchived || task.status !== 'archived') && (!searchable || haystack.includes(searchable)) })
  const visibleStatuses = workflowStatuses.filter((status) => showArchived || status.id !== 'archived')
  const handleDragStart = (event: DragStartEvent) => setActiveTask(tasks.find((task) => task.id === String(event.active.id)))
  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(undefined)
    if (!event.over) return
    const task = tasks.find((item) => item.id === String(event.active.id))
    const status = event.over.id as TaskStatus
    if (task && workflowStatuses.some((item) => item.id === status) && task.status !== status) onMoveTask(task, status)
  }
  return <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragCancel={() => setActiveTask(undefined)}>
    <div className="kanban-board">{visibleStatuses.map((status) => <KanbanColumn status={status} tasks={visibleTasks.filter((task) => task.status === status.id)} employees={employees} onOpenTask={onOpenTask} onCreate={onCreate} key={status.id} />)}</div>
    <DragOverlay dropAnimation={null}>{activeTask ? <div className="card-drag-overlay"><span>{activeTask.code}</span><strong>{activeTask.title}</strong></div> : null}</DragOverlay>
  </DndContext>
}
