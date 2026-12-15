import { formatRelative } from "@/lib/dates";
import type { Priority, Project, Task } from "@/lib/types";
import { Icon } from "./icon";

export const PRIORITY: Record<Priority, { label: string; color: string }> = {
  1: { label: "High", color: "var(--danger)" },
  2: { label: "Medium", color: "var(--warn)" },
  3: { label: "Low", color: "var(--accent)" },
  4: { label: "None", color: "var(--faint)" },
};

export function ProjectDot({ color, size = 8 }: { color: string; size?: number }) {
  return <span aria-hidden="true" className="inline-block shrink-0 rounded-full" style={{ background: color, width: size, height: size }} />;
}

export function PriorityFlag({ priority }: { priority: Priority }) {
  if (priority === 4) return null;
  const { label, color } = PRIORITY[priority];
  return (
    <span className="inline-flex items-center gap-1" style={{ color }}>
      <Icon name="flag" size={13} />
      {label}
    </span>
  );
}

export function TaskMeta({
  task,
  project,
  today,
  hideDate,
}: {
  task: Task;
  project?: Project;
  today: string;
  hideDate?: boolean;
}) {
  const late = task.due !== null && task.due < today && task.status !== "done";
  const showDate = task.due && !hideDate;
  const steps = task.subtasks.length;
  if (!showDate && !task.time && !project && !steps && !task.repeat && !task.notes && task.priority === 4) return null;
  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-muted">
      {(showDate || task.time) && (
        <span className={late ? "font-medium text-danger" : ""}>
          {showDate && formatRelative(task.due!, today)}
          {showDate && task.time && ", "}
          {task.time}
        </span>
      )}
      {project && (
        <span className="inline-flex min-w-0 items-center gap-1.5">
          <ProjectDot color={project.color} />
          <span className="truncate">{project.name}</span>
        </span>
      )}
      <PriorityFlag priority={task.priority} />
      {steps > 0 && (
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Icon name="steps" size={13} />
          <span className="sr-only">Steps done: </span>
          {task.subtasks.filter((s) => s.done).length}/{steps}
        </span>
      )}
      {task.repeat && (
        <span title="Repeats">
          <Icon name="repeat" size={13} />
          <span className="sr-only">Repeats</span>
        </span>
      )}
      {task.notes && (
        <span title="Has notes">
          <Icon name="notes" size={13} />
          <span className="sr-only">Has notes</span>
        </span>
      )}
    </div>
  );
}
