import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCorners, useDroppable, useSensor, useSensors } from '@dnd-kit/core'
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core'
import { sortableKeyboardCoordinates, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import type { Employee, Task, TaskStatus } from '../../models/types'
import { workflowStatuses } from '../../models/workflow'
import { TaskCard } from './TaskCard'

interface KanbanBoardProps { tasks: Task[]; employees: Employee[]; showArchived: boolean; cardDensity: 'compact' | 'comfortable'; onOpenTask: (task: Task) => void; onCreate: (status?: TaskStatus) => void; onMoveTask: (task: Task, status: TaskStatus) => void; onReorder: (status: TaskStatus, ids: string[]) => void; onDuplicate: (task: Task) => void; onArchive: (task: Task) => void; onDelete: (task: Task) => void }

function KanbanColumn({ status, tasks, employees, cardDensity, onOpenTask, onCreate, onDuplicate, onMoveTask, onArchive, onDelete }: { status: (typeof workflowStatuses)[number]; tasks: Task[]; employees: Employee[]; cardDensity: 'compact' | 'comfortable'; onOpenTask: (task: Task) => void; onCreate: () => void; onDuplicate: (task: Task) => void; onMoveTask: (task: Task, status: TaskStatus) => void; onArchive: (task: Task) => void; onDelete: (task: Task) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: status.id, data: { type: 'column', status: status.id } })
  return <section ref={setNodeRef} data-status={status.id} className={`kanban-column ${isOver ? 'is-over' : ''}`}>
    <header><span className="status-dot" style={{ backgroundColor: status.color }} /><h2>{status.label}</h2><b>{tasks.length}</b><button className="column-add" onClick={onCreate} aria-label={`إضافة مهمة في ${status.label}`}><Plus size={15} /></button></header>
    <div className="kanban-card-list"><SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>{tasks.map((task) => <TaskCard task={task} employees={employees} density={cardDensity} onOpen={onOpenTask} onDuplicate={onDuplicate} onMove={onMoveTask} onArchive={onArchive} onDelete={onDelete} key={task.id} />)}</SortableContext></div>
    {tasks.length === 0 && <button className="empty-column" onClick={onCreate}><Plus size={16} /> إضافة مهمة</button>}
  </section>
}

export function KanbanBoard({ tasks, employees, showArchived, cardDensity, onOpenTask, onCreate, onMoveTask, onReorder, onDuplicate, onArchive, onDelete }: KanbanBoardProps) {
  const [activeTask, setActiveTask] = useState<Task>()
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 7 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }))
  const visibleStatuses = workflowStatuses.filter((status) => showArchived || status.id !== 'archived')
  const ordered = (status: TaskStatus) => tasks.filter((task) => task.status === status).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id))
  const handleDragStart = (event: DragStartEvent) => setActiveTask(tasks.find((task) => task.id === String(event.active.id)))
  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(undefined)
    const active = tasks.find((task) => task.id === String(event.active.id)); if (!active || !event.over) return
    const overTask = tasks.find((task) => task.id === String(event.over!.id)); const status = (overTask?.status ?? event.over.data.current?.status ?? event.over.id) as TaskStatus
    if (!workflowStatuses.some((item) => item.id === status)) return
    const next = ordered(status).filter((task) => task.id !== active.id); const targetIndex = overTask ? Math.max(0, next.findIndex((task) => task.id === overTask.id)) : next.length
    next.splice(targetIndex < 0 ? next.length : targetIndex, 0, active)
    if (active.status !== status) onMoveTask(active, status)
    onReorder(status, next.map((task) => task.id))
  }
  return <DndContext sensors={sensors} collisionDetection={closestCorners} autoScroll onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragCancel={() => setActiveTask(undefined)}>
    <div className="kanban-board">{visibleStatuses.map((status) => <KanbanColumn status={status} tasks={ordered(status.id)} employees={employees} cardDensity={cardDensity} onOpenTask={onOpenTask} onCreate={() => onCreate(status.id)} onDuplicate={onDuplicate} onMoveTask={onMoveTask} onArchive={onArchive} onDelete={onDelete} key={status.id} />)}</div>
    <DragOverlay dropAnimation={null}>{activeTask ? <div className="card-drag-overlay"><span>{activeTask.code}</span><strong>{activeTask.title}</strong></div> : null}</DragOverlay>
  </DndContext>
}
