"use client";

import { useSyncExternalStore } from "react";
import { isDateKey, toKey } from "./dates.ts";
import { matchProject, type ParsedTask } from "./parse-task.ts";
import { nextDue } from "./recurrence.ts";
import { EMPTY_STATE, PROJECT_COLORS } from "./types.ts";
import type { Project, State, Status, Task } from "./types.ts";
import { showToast } from "./ui.ts";
import { readState } from "./validate.ts";

const KEY = "taskflow:data";
const BACKUP_KEY = "taskflow:unreadable-backup";

let state: State | null = null;
let saveFailed = false;
const listeners = new Set<() => void>();

const uid = () =>
  // randomUUID only exists on https and localhost; a fresh deployment may be plain http.
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const todayKey = () => toKey(new Date());

function load(): State {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = readState(JSON.parse(raw));
    if (parsed) return parsed;
  } catch {}
  // Keep unreadable data aside instead of overwriting it.
  try {
    if (raw) localStorage.setItem(BACKUP_KEY, raw);
  } catch {}
  return EMPTY_STATE;
}

export function getState(): State {
  return (state ??= load());
}

function commit(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
    saveFailed = false;
  } catch {
    if (!saveFailed) showToast("Your browser could not save this change. Export a backup from Settings.");
    saveFailed = true;
  }
  listeners.forEach((fn) => fn());
}

function onStorage(e: StorageEvent) {
  if (e.key !== KEY && e.key !== null) return;
  state = load();
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  if (listeners.size === 0) addEventListener("storage", onStorage);
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0) removeEventListener("storage", onStorage);
  };
}

/** Null while rendering on the server and during hydration. */
export function useAppState(): State | null {
  return useSyncExternalStore<State | null>(subscribe, getState, () => null);
}

/** Reverts one change to a list while keeping anything edited since. */
function revertList<T extends { id: string }>(before: T[], after: T[], now: T[]): T[] {
  const old = new Map(before.map((x) => [x.id, x]));
  const changed = new Map(after.map((x) => [x.id, x]));
  const out = now.flatMap((x) => {
    const was = old.get(x.id);
    if (!was) return changed.has(x.id) ? [] : [x];
    return [changed.get(x.id) === was ? x : was];
  });
  const present = new Set(out.map((x) => x.id));
  before.forEach((x, i) => {
    if (!changed.has(x.id) && !present.has(x.id)) out.splice(i, 0, x);
  });
  return out;
}

function change(fn: (s: State) => State, undoLabel?: string) {
  const before = getState();
  const after = fn(before);
  commit(after);
  if (undoLabel) {
    showToast(undoLabel, () => {
      const now = getState();
      commit({
        ...now,
        tasks: revertList(before.tasks, after.tasks, now.tasks),
        projects: revertList(before.projects, after.projects, now.projects),
      });
    });
  }
}

const mapTask = (s: State, id: string, fn: (t: Task) => Task): State => ({
  ...s,
  tasks: s.tasks.map((t) => (t.id === id ? fn(t) : t)),
});
const maxOrder = (s: State) => s.tasks.reduce((n, t) => Math.max(n, t.order), 0);

/* ---------- Tasks ---------- */

export interface TaskDefaults {
  due?: string | null;
  projectId?: string | null;
}

export function addTask(parsed: ParsedTask, defaults: TaskDefaults = {}): string {
  const id = uid();
  change((s) => {
    let projects = s.projects;
    let projectId = defaults.projectId ?? null;
    if (parsed.project) {
      let project = matchProject(parsed.project, projects);
      if (!project) {
        project = newProject(s, parsed.project.replace(/[_-]+/g, " "));
        projects = [...projects, project];
      }
      projectId = project.id;
    }
    const task: Task = {
      id,
      title: parsed.title,
      notes: "",
      status: "todo",
      priority: parsed.priority,
      due: parsed.due ?? defaults.due ?? null,
      time: parsed.time,
      projectId,
      repeat: parsed.repeat,
      subtasks: [],
      createdAt: new Date().toISOString(),
      completedAt: null,
      order: maxOrder(s) + 1,
      nextId: null,
    };
    return { ...s, projects, tasks: [...s.tasks, task], welcomed: true };
  });
  return id;
}

export function updateTask(id: string, patch: Partial<Omit<Task, "id" | "status" | "completedAt">>) {
  if (patch.due && !isDateKey(patch.due)) return;
  change((s) =>
    mapTask(s, id, (t) => {
      const next = { ...t, ...patch };
      if (patch.repeat && !next.due) next.due = todayKey();
      if (!next.due) return { ...next, time: null, repeat: null };
      if (next.repeat?.unit === "month" && (patch.due || patch.repeat)) {
        next.repeat = { unit: "month", day: Number(next.due.slice(8)) };
      }
      return next;
    }),
  );
}

function withStatus(s: State, id: string, status: Status): State {
  const task = s.tasks.find((t) => t.id === id);
  if (!task || task.status === status) return s;

  if (status === "done") {
    const done: Task = { ...task, status, completedAt: new Date().toISOString() };
    if (!task.repeat || !task.due) return mapTask(s, id, () => done);
    const next: Task = {
      ...task,
      id: uid(),
      status: "todo",
      due: nextDue(task.due, task.repeat, todayKey()),
      subtasks: task.subtasks.map((x) => ({ ...x, done: false })),
      createdAt: new Date().toISOString(),
      completedAt: null,
      nextId: null,
    };
    const out = mapTask(s, id, () => ({ ...done, nextId: next.id }));
    return { ...out, tasks: [...out.tasks, next] };
  }

  // Reopening a repeating task removes the occurrence that replaced it.
  const tasks = task.nextId ? s.tasks.filter((t) => t.id !== task.nextId || t.status === "done") : s.tasks;
  return mapTask({ ...s, tasks }, id, (t) => ({ ...t, status, completedAt: null, nextId: null }));
}

export function setStatus(id: string, status: Status) {
  change((s) => withStatus(s, id, status), status === "done" ? "Task completed" : undefined);
}

/** Board drop: changes column and places the task before another card, or last. */
export function moveTask(id: string, status: Status, beforeId: string | null) {
  if (id === beforeId) return;
  const wasDone = getState().tasks.find((t) => t.id === id)?.status === "done";
  change(
    (s) => {
      const column = s.tasks.filter((t) => t.status === status && t.id !== id).sort((a, b) => a.order - b.order);
      const i = beforeId ? column.findIndex((t) => t.id === beforeId) : -1;
      const order =
        i < 0
          ? maxOrder(s) + 1
          : i === 0
            ? column[0].order - 1
            : (column[i - 1].order + column[i].order) / 2;
      return mapTask(withStatus(s, id, status), id, (t) => ({ ...t, order }));
    },
    status === "done" && !wasDone ? "Task completed" : undefined,
  );
}

export function deleteTask(id: string) {
  change((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== id) }), "Task deleted");
}

export function rescheduleAll(ids: string[], due: string) {
  const set = new Set(ids);
  change(
    (s) => ({ ...s, tasks: s.tasks.map((t) => (set.has(t.id) ? { ...t, due } : t)) }),
    `${ids.length} ${ids.length === 1 ? "task" : "tasks"} moved to today`,
  );
}

export function addSubtask(taskId: string, title: string) {
  change((s) =>
    mapTask(s, taskId, (t) => ({ ...t, subtasks: [...t.subtasks, { id: uid(), title, done: false }] })),
  );
}
export function toggleSubtask(taskId: string, id: string) {
  change((s) =>
    mapTask(s, taskId, (t) => ({ ...t, subtasks: t.subtasks.map((x) => (x.id === id ? { ...x, done: !x.done } : x)) })),
  );
}
export function deleteSubtask(taskId: string, id: string) {
  change((s) => mapTask(s, taskId, (t) => ({ ...t, subtasks: t.subtasks.filter((x) => x.id !== id) })));
}

/* ---------- Projects ---------- */

function newProject(s: State, name: string, color?: string): Project {
  const free = PROJECT_COLORS.find((c) => !s.projects.some((p) => p.color === c));
  return { id: uid(), name, color: color ?? free ?? PROJECT_COLORS[s.projects.length % PROJECT_COLORS.length] };
}

export function createProject(name: string, color: string): string {
  const project = newProject(getState(), name, color);
  change((s) => ({ ...s, projects: [...s.projects, project] }));
  return project.id;
}
export function updateProject(id: string, patch: Partial<Omit<Project, "id">>) {
  change((s) => ({ ...s, projects: s.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
}
/** Keeps the project's tasks and only removes the grouping. */
export function deleteProject(id: string) {
  change(
    (s) => ({
      ...s,
      projects: s.projects.filter((p) => p.id !== id),
      tasks: s.tasks.map((t) => (t.projectId === id ? { ...t, projectId: null } : t)),
    }),
    "Project deleted. Its tasks were kept.",
  );
}

/* ---------- Focus timer ---------- */

export const FOCUS_MINUTES = 25;

export function startTimer(taskId: string | null) {
  stopTimer();
  const ms = FOCUS_MINUTES * 60_000;
  change((s) => ({ ...s, timer: { taskId, endsAt: Date.now() + ms, remainingMs: ms, totalMs: ms } }));
}
export function toggleTimer() {
  change((s) => {
    const t = s.timer;
    if (!t) return s;
    return {
      ...s,
      timer: t.endsAt
        ? { ...t, endsAt: null, remainingMs: Math.max(0, t.endsAt - Date.now()) }
        : { ...t, endsAt: Date.now() + t.remainingMs },
    };
  });
}
/** Ends the session and records it when at least a minute was spent. */
export function stopTimer() {
  const t = getState().timer;
  if (!t) return;
  const left = t.endsAt ? Math.max(0, t.endsAt - Date.now()) : t.remainingMs;
  const minutes = Math.floor((t.totalMs - left) / 60_000);
  const date = toKey(new Date(Math.min(Date.now(), t.endsAt ?? Date.now())));
  // Same id in every open tab, so a session finishing in two tabs counts once.
  const id = `focus-${t.endsAt ?? Date.now()}`;
  change((s) => ({
    ...s,
    timer: null,
    sessions:
      minutes < 1 || s.sessions.some((x) => x.id === id)
        ? s.sessions
        : [...s.sessions, { id, taskId: t.taskId, date, minutes }],
  }));
  if (minutes >= 1) showToast(left === 0 ? "Focus session complete. Take a break." : `Focus session saved: ${minutes} min`);
}

/* ---------- Whole state ---------- */

export function replaceState(next: State, label: string) {
  const before = getState();
  commit({ ...next, welcomed: true });
  showToast(label, () => commit(before));
}
export function dismissWelcome() {
  change((s) => ({ ...s, welcomed: true }));
}
