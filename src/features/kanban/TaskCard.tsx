import { CSS } from '@dnd-kit/utilities'
import { useDraggable } from '@dnd-kit/core'
import { CalendarClock, GripVertical, MoreHorizontal, Users } from 'lucide-react'
import { format } from 'date-fns'
import type { Employee, Task } from '../../models/types'
import { getTaskInactivity } from '../../utils/taskInactivity'
import { getTaskTiming } from '../../utils/taskTiming'

interface TaskCardProps {
  task: Task
  employees: Employee[]
  onOpen: (task: Task) => void
}

const priorityColor = (priority: Task['priority']) => ['#94a3b8', '#3b82f6', '#eab308', '#f97316', '#ef4444'][priority - 1]

export function TaskCard({ task, employees, onOpen }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id, data: { type: 'task', task } })
  const assignees = task.assigneeIds.map((id) => employees.find((employee) => employee.id === id)).filter((employee): employee is Employee => Boolean(employee))
  const timing = getTaskTiming(task); const idle = getTaskInactivity(task)
  const style = { transform: CSS.Translate.toString(transform), opacity: isDragging ? 0.42 : idle.opacity, '--timing-color': timing.baseColor } as React.CSSProperties

  return (
    <article ref={setNodeRef} style={style} className={`task-card task-time-${timing.state} ${idle.isIdle ? 'task-idle' : ''}`} onClick={() => onOpen(task)} {...attributes}>
      <div className="task-card-top">
        <button className="drag-handle" aria-label="اسحب المهمة" onClick={(event) => event.stopPropagation()} {...listeners}><GripVertical size={17} /></button>
        <span className="task-code">{task.code}</span>
        <button className="task-menu" aria-label="تحرير المهمة" onClick={(event) => { event.stopPropagation(); onOpen(task) }}><MoreHorizontal size={17} /></button>
      </div>
      <h3>{task.title}</h3>
      {task.quickNote && <p className="quick-note">{task.quickNote}</p>}
      <div className="priority-dots" style={{ '--priority-color': priorityColor(task.priority) } as React.CSSProperties} aria-label={`الأولوية ${task.priority} من 5`}>
        {[1, 2, 3, 4, 5].map((level) => <i className={level <= task.priority ? 'filled' : ''} key={level} />)}
      </div>
      <div className="card-progress"><span style={{ width: `${task.progress}%` }} /></div>
      <div className="task-state-summary"><span>{timing.isOverdue ? `متأخرة ${timing.overdueDuration}` : timing.label}</span>{idle.label && <b>خامدة</b>}</div>
      <div className="task-card-footer">
        <span className="due-label"><CalendarClock size={13} /> {format(new Date(task.startAt), 'd/M HH:mm')} — {format(new Date(task.endAt), 'd/M HH:mm')}</span>
        {assignees.length > 0 ? <span className="avatars" title={assignees.map((employee) => employee.name).join('، ')}>{assignees.slice(0, 3).map((employee) => <i key={employee.id} style={{ backgroundColor: employee.color }}>{employee.shortName.slice(0, 1)}</i>)}{assignees.length > 3 && <b>+{assignees.length - 3}</b>}</span> : <span className="unassigned"><Users size={14} /> غير مسندة</span>}
      </div>
    </article>
  )
}
