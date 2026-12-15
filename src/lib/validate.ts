import { isDateKey, isTime } from "./dates.ts";
import { EMPTY_STATE, PROJECT_COLORS } from "./types.ts";
import type { FocusSession, Priority, Project, Repeat, State, Status, Subtask, Task, Timer } from "./types.ts";

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);
const num = (v: unknown, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const iso = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? v : null);

/** Keeps items that have a unique id and drops everything else. */
function list<T extends { id: string }>(v: unknown, read: (o: Obj, id: string) => T | null): T[] {
  const seen = new Set<string>();
  return (Array.isArray(v) ? v : []).flatMap((item) => {
    if (!isObj(item) || typeof item.id !== "string" || !item.id || seen.has(item.id)) return [];
    const out = read(item, item.id);
    if (!out) return [];
    seen.add(item.id);
    return [out];
  });
}

function readRepeat(v: unknown): Repeat | null {
  if (!isObj(v) || !["day", "weekday", "week", "month"].includes(str(v.unit))) return null;
  const day = num(v.day, 0);
  return { unit: v.unit as Repeat["unit"], ...(day >= 1 && day <= 31 ? { day } : {}) };
}

function readTimer(v: unknown): Timer | null {
  if (!isObj(v) || num(v.totalMs, 0) <= 0) return null;
  return {
    taskId: typeof v.taskId === "string" ? v.taskId : null,
    endsAt: typeof v.endsAt === "number" ? v.endsAt : null,
    remainingMs: num(v.remainingMs, 0),
    totalMs: num(v.totalMs, 0),
  };
}

/**
 * Turns stored or imported JSON into a valid state, repairing what it can.
 * Returns null when the data is not a Taskflow backup at all.
 */
export function readState(v: unknown): State | null {
  if (!isObj(v) || v.version !== 1 || !Array.isArray(v.tasks)) return null;

  const projects = list<Project>(v.projects, (o, id) => ({
    id,
    name: str(o.name).trim() || "Untitled",
    color: /^#[0-9a-f]{6}$/i.test(str(o.color)) ? str(o.color) : PROJECT_COLORS[0],
  }));
  const known = new Set(projects.map((p) => p.id));

  const tasks = list<Task>(v.tasks, (o, id) => {
    const status: Status = o.status === "doing" || o.status === "done" ? o.status : "todo";
    const createdAt = iso(o.createdAt) ?? new Date().toISOString();
    const due = isDateKey(o.due) ? o.due : null;
    return {
      id,
      title: str(o.title).trim() || "Untitled",
      notes: str(o.notes),
      status,
      priority: ([1, 2, 3, 4].includes(o.priority as number) ? o.priority : 4) as Priority,
      due,
      time: due && isTime(o.time) ? o.time : null,
      projectId: typeof o.projectId === "string" && known.has(o.projectId) ? o.projectId : null,
      repeat: due ? readRepeat(o.repeat) : null,
      subtasks: list<Subtask>(o.subtasks, (s, sid) => ({ id: sid, title: str(s.title), done: s.done === true })),
      createdAt,
      completedAt: status === "done" ? (iso(o.completedAt) ?? createdAt) : null,
      order: num(o.order, 0),
      nextId: typeof o.nextId === "string" ? o.nextId : null,
    };
  });

  return {
    ...EMPTY_STATE,
    tasks,
    projects,
    sessions: list<FocusSession>(v.sessions, (o, id) =>
      isDateKey(o.date) && num(o.minutes, 0) > 0
        ? { id, taskId: typeof o.taskId === "string" ? o.taskId : null, date: o.date, minutes: num(o.minutes, 0) }
        : null,
    ),
    timer: readTimer(v.timer),
    welcomed: v.welcomed === true,
  };
}
