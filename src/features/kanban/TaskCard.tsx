import { CSS } from '@dnd-kit/utilities'
import { useSortable } from '@dnd-kit/sortable'
import { CalendarClock, Copy, GripVertical, MoreHorizontal, Users } from 'lucide-react'
import { format } from 'date-fns'
import type { Employee, Task, TaskStatus } from '../../models/types'
import { getTaskInactivity } from '../../utils/taskInactivity'
import { getTaskTiming } from '../../utils/taskTiming'

interface TaskCardProps { task: Task; employees: Employee[]; density: 'compact' | 'comfortable'; onOpen: (task: Task) => void; onDuplicate: (task: Task) => void; onMove: (task: Task, status: TaskStatus) => void; onArchive: (task: Task) => void; onDelete: (task: Task) => void }
const priorityColor = (priority: Task['priority']) => ['#94a3b8', '#3b82f6', '#eab308', '#f97316', '#ef4444'][priority - 1]

export function TaskCard({ task, employees, density, onOpen, onDuplicate, onMove, onArchive, onDelete }: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id, data: { type: 'task', status: task.status } })
  const assignees = task.assigneeIds.map((id) => employees.find((employee) => employee.id === id)).filter((employee): employee is Employee => Boolean(employee)); const timing = getTaskTiming(task); const idle = getTaskInactivity(task)
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? .42 : idle.opacity, '--timing-color': timing.baseColor } as React.CSSProperties
  return <article ref={setNodeRef} style={style} className={`task-card task-time-${timing.state} ${idle.isIdle ? 'task-idle' : ''} density-${density}`} onClick={() => onOpen(task)} {...attributes}>
    <div className="task-card-top"><button className="drag-handle" aria-label="اسحب المهمة" {...listeners}><GripVertical size={17} /></button><span className="task-code">{task.code}</span><button className="task-menu" aria-label="نسخ المهمة" onClick={(event) => { event.stopPropagation(); onDuplicate(task) }}><Copy size={14} /></button><details className="task-action-menu" onClick={(event) => event.stopPropagation()}><summary aria-label="قائمة المهمة"><MoreHorizontal size={17} /></summary><div><button onClick={() => onOpen(task)}>فتح / تعديل</button><button onClick={() => onDuplicate(task)}>نسخ المهمة</button><button onClick={() => onMove(task, 'done')}>وضع علامة منجزة</button><button onClick={() => onArchive(task)}>{task.isArchived ? 'استعادة من الأرشيف' : 'أرشفة'}</button><button className="danger-action" onClick={() => onDelete(task)}>حذف</button></div></details></div>
    <h3>{task.title}</h3>{task.quickNote && <p className="quick-note">{task.quickNote}</p>}
    <div className="priority-dots" style={{ '--priority-color': priorityColor(task.priority) } as React.CSSProperties} aria-label={`الأولوية ${task.priority} من 5`}>{[1, 2, 3, 4, 5].map((level) => <i className={level <= task.priority ? 'filled' : ''} key={level} />)}</div>
    <div className="card-progress"><span style={{ width: `${task.progress}%` }} /></div><div className="task-state-summary"><span>{timing.isOverdue ? `متأخرة ${timing.overdueDuration}` : timing.label}</span>{idle.label && <b>خاملة</b>}</div>
    <div className="task-card-footer"><span className="due-label"><CalendarClock size={13} /> {format(new Date(task.startAt), 'd/M HH:mm')} — {format(new Date(task.endAt), 'd/M HH:mm')}</span>{assignees.length > 0 ? <span className="avatars" title={assignees.map((employee) => employee.name).join('، ')}>{assignees.slice(0, 3).map((employee) => <i key={employee.id} style={{ backgroundColor: employee.color }}>{employee.shortName.slice(0, 1)}</i>)}{assignees.length > 3 && <b>+{assignees.length - 3}</b>}</span> : <span className="unassigned"><Users size={14} /> غير مسندة</span>}</div>
    {task.blockedReason && (task.status === 'waiting' || task.status === 'blocked') && <div className="card-reason">{task.blockedReason}</div>}{(task.subtaskIds.length > 0 || task.dependencies.length > 0) && <div className="card-meta">{task.subtaskIds.length > 0 && <span>فرع {task.subtaskIds.length} · {task.progress}%</span>}{task.dependencies.length > 0 && <span>رابط {task.dependencies.length}</span>}</div>}
  </article>
}
