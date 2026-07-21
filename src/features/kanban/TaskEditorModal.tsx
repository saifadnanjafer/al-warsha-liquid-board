import { useEffect, useState } from 'react'
import { CalendarDays, Save, Trash2, X } from 'lucide-react'
import type { Employee, NewTask, Task, TaskStatus } from '../../models/types'
import { workflowStatuses } from '../../models/workflow'

interface TaskEditorModalProps {
  task?: Task
  employees: Employee[]
  onClose: () => void
  onSave: (task: Task | NewTask) => void
  onDelete?: (id: string) => void
}

const toLocalInput = (iso: string) => {
  const date = new Date(iso)
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

const dateHoursFromNow = (hours: number) => toLocalInput(new Date(Date.now() + hours * 3_600_000).toISOString())

export function TaskEditorModal({ task, employees, onClose, onSave, onDelete }: TaskEditorModalProps) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [quickNote, setQuickNote] = useState(task?.quickNote ?? '')
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'incoming')
  const [priority, setPriority] = useState<Task['priority']>(task?.priority ?? 3)
  const [progress, setProgress] = useState(task?.progress ?? 0)
  const [startAt, setStartAt] = useState(task ? toLocalInput(task.startAt) : dateHoursFromNow(0))
  const [endAt, setEndAt] = useState(task ? toLocalInput(task.endAt) : dateHoursFromNow(24))
  const [assigneeIds, setAssigneeIds] = useState<string[]>(task?.assigneeIds ?? [])
  const [errors, setErrors] = useState<string[]>([])

  useEffect(() => {
    const closeWithEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', closeWithEscape)
    return () => window.removeEventListener('keydown', closeWithEscape)
  }, [onClose])

  const toggleAssignee = (id: string) => setAssigneeIds((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id])
  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const nextErrors: string[] = []
    const start = new Date(startAt); const end = new Date(endAt)
    if (!title.trim()) nextErrors.push('عنوان المهمة مطلوب.')
    if (Number.isNaN(start.getTime())) nextErrors.push('وقت البداية غير صالح.')
    if (Number.isNaN(end.getTime())) nextErrors.push('وقت النهاية غير صالح.')
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end <= start) nextErrors.push('يجب أن يكون وقت النهاية بعد وقت البداية.')
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) nextErrors.push('نسبة الإنجاز يجب أن تكون بين 0 و100.')
    setErrors(nextErrors)
    if (nextErrors.length) return
    const payload: NewTask = {
      title: title.trim(), description: description.trim(), quickNote: quickNote.trim() || undefined, status, priority, progress,
      startAt: new Date(startAt).toISOString(), endAt: new Date(endAt).toISOString(), assigneeIds, tagIds: task?.tagIds ?? [],
      parentTaskId: task?.parentTaskId, blockedReason: task?.blockedReason, completedAt: status === 'done' ? (task?.completedAt ?? new Date().toISOString()) : undefined,
      createdBy: task?.createdBy,
    }
    onSave(task ? { ...task, ...payload } : payload)
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
    <form className="task-editor" onSubmit={submit} onMouseDown={(event) => event.stopPropagation()}>
      <header><div><span className="eyebrow">{task ? task.code : 'مهمة جديدة'}</span><h2>{task ? 'تحرير المهمة' : 'إضافة مهمة'}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="إغلاق"><X size={20} /></button></header>
      <div className="editor-scroll">{errors.length > 0 && <div className="editor-errors" role="alert">{errors.map((error) => <p key={error}>{error}</p>)}</div>}
        <label className="editor-field wide">عنوان المهمة<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="مثال: تجهيز واجهة المحل" autoFocus required /></label>
        <label className="editor-field wide">وصف المهمة<textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} placeholder="ما المطلوب تنفيذه؟" /></label>
        <label className="editor-field wide">ملاحظة سريعة<input value={quickNote} onChange={(event) => setQuickNote(event.target.value)} placeholder="تظهر على بطاقة Kanban" /></label>
        <label className="editor-field">الحالة<select value={status} onChange={(event) => setStatus(event.target.value as TaskStatus)}>{workflowStatuses.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label>
        <label className="editor-field">الأولوية<select value={priority} onChange={(event) => setPriority(Number(event.target.value) as Task['priority'])}>{[1, 2, 3, 4, 5].map((level) => <option value={level} key={level}>{level} من 5</option>)}</select></label>
        <label className="editor-field">نسبة الإنجاز <output>{progress}%</output><input type="range" min="0" max="100" value={progress} onChange={(event) => setProgress(Number(event.target.value))} /></label>
        <label className="editor-field"><span><CalendarDays size={14} /> يبدأ</span><input type="datetime-local" value={startAt} onChange={(event) => setStartAt(event.target.value)} required /></label>
        <label className="editor-field"><span><CalendarDays size={14} /> ينتهي</span><input type="datetime-local" value={endAt} onChange={(event) => setEndAt(event.target.value)} required /></label>
        <fieldset className="assignee-picker"><legend>إسناد إلى</legend>{employees.filter((employee) => employee.isActive).map((employee) => <label key={employee.id}><input type="checkbox" checked={assigneeIds.includes(employee.id)} onChange={() => toggleAssignee(employee.id)} /><i style={{ backgroundColor: employee.color }}>{employee.shortName.slice(0, 1)}</i>{employee.name}</label>)}{assigneeIds.length === 0 && <small className="editor-warning">يمكن حفظ المهمة دون موظف؛ ستظهر في صف غير مسندة.</small>}</fieldset>
      </div>
      <footer>{task && onDelete ? <button type="button" className="delete-button" onClick={() => onDelete(task.id)}><Trash2 size={17} /> حذف</button> : <span />}<button type="submit" className="primary-button"><Save size={17} /> حفظ المهمة</button></footer>
    </form>
  </div>
}
