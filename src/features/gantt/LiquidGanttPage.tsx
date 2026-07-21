import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronsLeftRight,
  Eye,
  Plus,
  Users,
} from "lucide-react";
import type { Employee, Task, TimeScale } from "../../models/types";
import { getTaskInactivity } from "../../utils/taskInactivity";
import { getTaskTiming } from "../../utils/taskTiming";
import {
  assignLanes,
  formatTimelineCell,
  getGanttRange,
  GANTT_SCALE,
  MIN_DURATION_MS,
  rangeWidth,
  snapTime,
  timeToPixel,
  timelineCells,
  type GanttRange,
} from "./gantt.utils";

interface Props {
  tasks: Task[];
  employees: Employee[];
  settings: {
    timeScale: TimeScale;
    showArchived: boolean;
    showInactiveEmployees: boolean;
    showTodayLine: boolean;
    rowDensity: "compact" | "comfortable";
  };
  setSettings: (updates: Partial<Props["settings"]>) => void;
  onOpenTask: (task: Task) => void;
  onCreate: () => void;
  onUpdateTask: (id: string, changes: Partial<Task>) => void;
}
type Interaction = {
  mode: "move" | "start" | "end";
  originX: number;
  start: Date;
  end: Date;
};

function TaskBar({
  task,
  lane,
  range,
  scale,
  selected,
  onSelect,
  onOpen,
  onUpdate,
}: {
  task: Task;
  lane: number;
  range: GanttRange;
  scale: TimeScale;
  selected: boolean;
  onSelect: (id?: string) => void;
  onOpen: (task: Task) => void;
  onUpdate: (id: string, changes: Partial<Task>) => void;
}) {
  const [interaction, setInteraction] = useState<Interaction>();
  const [preview, setPreview] = useState<{ start: Date; end: Date }>();
  const now = useMinute();
  const timing = getTaskTiming(task, now);
  const idle = getTaskInactivity(task, now);
  const start = preview?.start ?? new Date(task.startAt);
  const end = preview?.end ?? new Date(task.endAt);
  const left = timeToPixel(start, range, scale);
  const width = Math.max(20, timeToPixel(end, range, scale) - left);
  const compact = width < 95;
  const title = `${task.code} — ${task.title}\n${timing.label}${timing.overdueDuration ? `: ${timing.overdueDuration}` : ""}\nتقدم الوقت: ${Math.round(timing.timeProgress * 100)}% | نسبة الإنجاز: ${task.progress}%`;
  const startAction = (
    event: React.PointerEvent,
    mode: Interaction["mode"],
  ) => {
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    setInteraction({
      mode,
      originX: event.clientX,
      start: new Date(task.startAt),
      end: new Date(task.endAt),
    });
    onSelect(task.id);
  };
  const move = (event: React.PointerEvent) => {
    if (!interaction) return;
    const delta =
      ((event.clientX - interaction.originX) / GANTT_SCALE[scale].width) *
      GANTT_SCALE[scale].unitMs;
    let nextStart = interaction.start;
    let nextEnd = interaction.end;
    if (interaction.mode === "move") {
      nextStart = snapTime(
        new Date(interaction.start.getTime() + delta),
        scale,
      );
      nextEnd = new Date(
        nextStart.getTime() +
          interaction.end.getTime() -
          interaction.start.getTime(),
      );
    }
    if (interaction.mode === "start")
      nextStart = new Date(
        Math.min(
          snapTime(
            new Date(interaction.start.getTime() + delta),
            scale,
          ).getTime(),
          interaction.end.getTime() - MIN_DURATION_MS,
        ),
      );
    if (interaction.mode === "end")
      nextEnd = new Date(
        Math.max(
          snapTime(
            new Date(interaction.end.getTime() + delta),
            scale,
          ).getTime(),
          interaction.start.getTime() + MIN_DURATION_MS,
        ),
      );
    setPreview({ start: nextStart, end: nextEnd });
  };
  const endAction = () => {
    if (interaction && preview)
      onUpdate(task.id, {
        startAt: preview.start.toISOString(),
        endAt: preview.end.toISOString(),
      });
    setInteraction(undefined);
    setPreview(undefined);
  };
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`مهمة ${task.title}`}
      title={title}
      className={`liquid-gantt-task ${selected ? "is-selected" : ""} ${idle.isIdle ? "is-idle" : ""} ${idle.isVeryIdle ? "is-very-idle" : ""}`}
      style={
        {
          right: left,
          width,
          top: 9 + lane * 42,
          "--liquid-base": timing.baseColor,
          "--liquid-accent": timing.accentColor,
          "--liquid-glow": timing.glowStrength,
          "--idle-opacity": idle.opacity,
          "--time-progress": `${timing.timeProgress * 100}%`,
        } as React.CSSProperties
      }
      onPointerDown={(event) => startAction(event, "move")}
      onPointerMove={move}
      onPointerUp={endAction}
      onPointerCancel={endAction}
      onMouseEnter={() => onSelect(task.id)}
      onMouseLeave={() => onSelect(undefined)}
      onDoubleClick={() => onOpen(task)}
      onKeyDown={(event) => {
        if (event.key === "Enter") onOpen(task);
      }}
    >
      <i
        className="resize-handle start"
        aria-label="تغيير وقت البداية"
        onPointerDown={(event) => startAction(event, "start")}
      />
      <span className="time-fill" />
      <strong>{compact ? "" : task.title}</strong>
      {width > 160 && <em>{task.progress}%</em>}
      {idle.label && width > 100 && <b>{idle.label}</b>}
      <i
        className="resize-handle end"
        aria-label="تغيير وقت النهاية"
        onPointerDown={(event) => startAction(event, "end")}
      />
    </div>
  );
}
function useMinute() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}
function EmployeeRow({
  employee,
  tasks,
  range,
  scale,
  density,
  selected,
  onSelect,
  onOpen,
  onUpdate,
}: {
  employee: Employee;
  tasks: Task[];
  range: GanttRange;
  scale: TimeScale;
  density: "compact" | "comfortable";
  selected?: string;
  onSelect: (id?: string) => void;
  onOpen: (task: Task) => void;
  onUpdate: (id: string, changes: Partial<Task>) => void;
}) {
  const lanes = useMemo(() => assignLanes(tasks), [tasks]);
  const height = Math.max(
    density === "compact" ? 58 : 70,
    18 + Math.max(1, ...lanes.map((item) => item.lane + 1)) * 42,
  );
  return (
    <div className="gantt-row" style={{ height }}>
      <div className="employee-sticky">
        <i style={{ backgroundColor: employee.color }}>
          {employee.shortName.slice(0, 1)}
        </i>
        <span>{employee.name}</span>
        {lanes.some((item) => item.overlapCount) && (
          <b title="يوجد تداخل">
            {lanes.filter((item) => item.overlapCount).length}
          </b>
        )}
      </div>
      <div className="gantt-track">
        {lanes.map(({ task, lane }) => (
          <TaskBar
            task={task}
            lane={lane}
            range={range}
            scale={scale}
            selected={selected === task.id}
            onSelect={onSelect}
            onOpen={onOpen}
            onUpdate={onUpdate}
            key={task.id}
          />
        ))}
        {lanes
          .filter((item) => item.overlapCount)
          .map((item) => (
            <span
              className="overlap-badge"
              style={{
                right: timeToPixel(new Date(item.task.startAt), range, scale),
                top: 2 + item.lane * 42,
              }}
              title={`تعارض مع ${item.overlapCount} مهمة`}
              key={`${item.task.id}-overlap`}
            >
              تعارض
            </span>
          ))}
      </div>
    </div>
  );
}
export function LiquidGanttPage({
  tasks,
  employees,
  settings,
  setSettings,
  onOpenTask,
  onCreate,
  onUpdateTask,
}: Props) {
  const now = useMinute();
  const timelineRef = useRef<HTMLDivElement>(null);
  const centeredRangeRef = useRef("");
  const [selected, setSelected] = useState<string>();
  const [overlapOnly, setOverlapOnly] = useState(false);
  const [idleOnly, setIdleOnly] = useState(false);
  const visibleTasks = useMemo(
    () =>
      tasks.filter(
        (task) =>
          (settings.showArchived || !task.isArchived) &&
          (!idleOnly || getTaskInactivity(task, now).isIdle),
      ),
    [tasks, settings.showArchived, idleOnly, now],
  );
  const range = useMemo(
    () => getGanttRange(visibleTasks, settings.timeScale, now),
    [visibleTasks, settings.timeScale, now],
  );
  const cells = useMemo(
    () => timelineCells(range, settings.timeScale),
    [range, settings.timeScale],
  );
  const dayHeaders = useMemo(() => {
    const cellWidth = GANTT_SCALE[settings.timeScale].width;
    return cells.reduce<{ key: string; label: string; width: number }[]>(
      (headers, cell) => {
        const dayKey = `${cell.getFullYear()}-${cell.getMonth()}-${cell.getDate()}`;
        const key = settings.timeScale === "hours" ? `${dayKey}-${Math.floor(cell.getHours() / 6)}` : dayKey;
        const current = headers.at(-1);
        if (current?.key === key) {
          current.width += cellWidth;
          return headers;
        }
        headers.push({
          key,
          label: cell.toLocaleDateString("ar-IQ", {
            weekday: "short",
            day: "numeric",
            month: "short",
          }),
          width: cellWidth,
        });
        return headers;
      },
      [],
    );
  }, [cells, settings.timeScale]);
  const width = rangeWidth(range, settings.timeScale);
  const visibleEmployees = useMemo(
    () =>
      [...employees]
        .filter(
          (employee) => employee.isActive || settings.showInactiveEmployees,
        )
        .sort((a, b) => a.order - b.order),
    [employees, settings.showInactiveEmployees],
  );
  const rows = visibleEmployees
    .map((employee) => ({
      employee,
      tasks: visibleTasks.filter((task) =>
        task.assigneeIds.includes(employee.id),
      ),
    }))
    .filter(
      (row) =>
        !overlapOnly ||
        assignLanes(row.tasks).some((item) => item.overlapCount),
    );
  const unassigned = visibleTasks.filter(
    (task) => task.assigneeIds.length === 0,
  );
  const scrollToday = () => {
    const container = timelineRef.current;
    if (!container) return;
    const line = container.querySelector<HTMLElement>(".today-line");
    if (!line) return;
    const containerRect = container.getBoundingClientRect();
    const lineRect = line.getBoundingClientRect();
    const target = containerRect.left + Math.max(0, container.clientWidth - 190) / 2;
    container.scrollTo({
      left: container.scrollLeft + lineRect.left + lineRect.width / 2 - target,
      behavior: "smooth",
    });
  };
  useEffect(() => {
    const rangeKey = `${settings.timeScale}-${range.start.getTime()}-${range.end.getTime()}`;
    if (centeredRangeRef.current === rangeKey) return;
    const frame = window.requestAnimationFrame(() => {
      const container = timelineRef.current;
      if (!container) return;
      const line = container.querySelector<HTMLElement>(".today-line");
      if (!line) return;
      const containerRect = container.getBoundingClientRect();
      const lineRect = line.getBoundingClientRect();
      const timelineWidth = Math.max(0, container.clientWidth - 190);
      const target = containerRect.left + timelineWidth / 2;
      container.scrollLeft += lineRect.left + lineRect.width / 2 - target;
      centeredRangeRef.current = rangeKey;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [range, settings.timeScale, width]);
  return (
    <section className="liquid-gantt-page">
      <div className="gantt-toolbar">
        <span>
          <Users size={16} /> عرض الموظفين
        </span>
        <select
          value={settings.timeScale}
          onChange={(event) =>
            setSettings({ timeScale: event.target.value as TimeScale })
          }
        >
          <option value="hours">ساعات</option>
          <option value="days">أيام</option>
          <option value="weeks">أسابيع</option>
          <option value="months">أشهر</option>
        </select>
        <button onClick={scrollToday}>
          <CalendarDays size={15} /> اليوم
        </button>
        <button
          onClick={() =>
            timelineRef.current?.scrollTo({ left: 0, behavior: "smooth" })
          }
        >
          <ChevronsLeftRight size={15} /> احتواء الكل
        </button>
        <button
          onClick={() => setSettings({ showArchived: !settings.showArchived })}
        >
          <Eye size={15} />{" "}
          {settings.showArchived ? "إخفاء المؤرشف" : "إظهار المؤرشف"}
        </button>
        <button
          className={overlapOnly ? "active" : ""}
          onClick={() => setOverlapOnly((value) => !value)}
        >
          التعارضات فقط
        </button>
        <button
          className={idleOnly ? "active" : ""}
          onClick={() => setIdleOnly((value) => !value)}
        >
          الخاملة فقط
        </button>
        <small>
          {visibleTasks.length} مهمة · {range.start.toLocaleDateString("ar-IQ")}{" "}
          — {range.end.toLocaleDateString("ar-IQ")}
        </small>
      </div>
      <div className="gantt-scroll" ref={timelineRef}>
        <div className="gantt-canvas" style={{ width: width + 190 }}>
          <div className="gantt-header">
            <div className="employee-sticky">الموظف</div>
            <div className="timeline-header">
              <div className="timeline-days">
                {dayHeaders.map((day) => (
                  <span style={{ width: day.width }} key={day.key}>
                    {day.label}
                  </span>
                ))}
              </div>
              <span className="timeline-current-day">
                {now.toLocaleDateString("ar-IQ", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                })}
              </span>
              <div className="timeline-hours">
                {cells.map((cell) => (
                  <span
                    style={{ width: GANTT_SCALE[settings.timeScale].width }}
                    key={cell.toISOString()}
                  >
                    {formatTimelineCell(cell, settings.timeScale)}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="gantt-rows">
            {rows.map((row) => (
              <EmployeeRow
                {...row}
                range={range}
                scale={settings.timeScale}
                density={settings.rowDensity}
                selected={selected}
                onSelect={setSelected}
                onOpen={onOpenTask}
                onUpdate={onUpdateTask}
                key={row.employee.id}
              />
            ))}
            <EmployeeRow
              employee={{
                id: "unassigned",
                name: "غير مسندة",
                shortName: "—",
                color: "#9aa8b2",
                isActive: true,
                order: 999,
              }}
              tasks={unassigned}
              range={range}
              scale={settings.timeScale}
              density={settings.rowDensity}
              selected={selected}
              onSelect={setSelected}
              onOpen={onOpenTask}
              onUpdate={onUpdateTask}
            />
            {settings.showTodayLine && (
              <div
                className="today-line"
                style={{
                  right: timeToPixel(now, range, settings.timeScale),
                  top: 0,
                  bottom: 0,
                  zIndex: 6,
                }}
              >
                <span>الآن {formatTimelineCell(now, "hours")}</span>
              </div>
            )}
            {!visibleTasks.length && (
              <div className="gantt-empty">
                <p>
                  أضف مهمة وحدد وقت البداية والنهاية والموظف لتظهر هنا كقطرة
                  زمنية.
                </p>
                <button className="primary-button" onClick={onCreate}>
                  <Plus size={16} /> إضافة مهمة
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
