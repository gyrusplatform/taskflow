import { addDays, startOfWeek, toKey } from "./dates.ts";
import type { Project, State, Task } from "./types.ts";

export function completedOn(task: Task): string | null {
  return task.completedAt ? toKey(new Date(task.completedAt)) : null;
}

export function completionsByDay(tasks: Task[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const t of tasks) {
    const day = completedOn(t);
    if (day) map.set(day, (map.get(day) ?? 0) + 1);
  }
  return map;
}

/** A streak stays alive until a full day passes with nothing completed. */
export function streaks(byDay: Map<string, number>, today: string): { current: number; best: number } {
  let current = 0;
  for (let d = byDay.has(today) ? today : addDays(today, -1); byDay.has(d); d = addDays(d, -1)) current++;
  let best = 0;
  for (const day of byDay.keys()) {
    if (byDay.has(addDays(day, -1))) continue;
    let run = 0;
    for (let d = day; byDay.has(d); d = addDays(d, 1)) run++;
    best = Math.max(best, run);
  }
  return { current, best };
}

export function lastDays(byDay: Map<string, number>, today: string, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - n + 1);
    return { date, count: byDay.get(date) ?? 0 };
  });
}

/** Monday-first columns for the past year, ending with the current week. */
export function heatmap(byDay: Map<string, number>, today: string, weeks = 53) {
  const start = addDays(startOfWeek(today), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const date = addDays(start, w * 7 + d);
      return { date, count: byDay.get(date) ?? 0, future: date > today };
    }),
  );
}

export function projectSplit(tasks: Task[], projects: Project[]) {
  const rows = [...projects, { id: null, name: "No project", color: "var(--faint)" }].map((p) => {
    const own = tasks.filter((t) => t.projectId === p.id);
    return { ...p, done: own.filter((t) => t.status === "done").length, total: own.length };
  });
  return rows.filter((r) => r.total > 0).sort((a, b) => b.done - a.done);
}

export function summary(state: State, today: string) {
  const week = startOfWeek(today);
  const done = state.tasks.filter((t) => t.completedAt);
  const dated = done.filter((t) => t.due);
  const onTime = dated.filter((t) => completedOn(t)! <= t.due!);
  return {
    doneThisWeek: done.filter((t) => completedOn(t)! >= week).length,
    focusThisWeek: state.sessions.filter((s) => s.date >= week).reduce((n, s) => n + s.minutes, 0),
    onTimeRate: dated.length ? Math.round((onTime.length / dated.length) * 100) : null,
  };
}

/** Earliest first, then timed before untimed, then by priority. */
export function compareTasks(a: Task, b: Task): number {
  return (
    (a.due ?? "9999").localeCompare(b.due ?? "9999") ||
    (a.time ?? "99").localeCompare(b.time ?? "99") ||
    a.priority - b.priority ||
    a.createdAt.localeCompare(b.createdAt)
  );
}
