"use client";

import { useRef, useState } from "react";
import { useToday } from "@/lib/clock";
import { addMonths, format, formatRelative, monthGrid } from "@/lib/dates";
import { compareTasks } from "@/lib/stats";
import { updateTask, useAppState } from "@/lib/store";
import type { Task } from "@/lib/types";
import { showTask } from "@/lib/ui";
import { Icon } from "../icon";
import { PageHeader, PageSkeleton, Section } from "../page";
import { QuickAdd } from "../quick-add";
import { TaskList } from "../task-row";

const PER_DAY = 3;

export function CalendarView() {
  const state = useAppState();
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const [shownMonth, setShownMonth] = useState<string | null>(null);
  // Drag events can arrive before React re-renders, so handlers read this instead of state.
  const held = useRef<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  if (!state) return <PageSkeleton />;

  const selected = picked ?? today;
  const month = shownMonth ?? today;
  const byDay = new Map<string, Task[]>();
  for (const t of [...state.tasks].sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || compareTasks(a, b))) {
    if (t.due) byDay.set(t.due, [...(byDay.get(t.due) ?? []), t]);
  }
  const grid = monthGrid(month);
  const days = grid[35].slice(0, 7) === month.slice(0, 7) ? grid : grid.slice(0, 35);
  const agenda = byDay.get(selected) ?? [];
  const color = (t: Task) => state.projects.find((p) => p.id === t.projectId)?.color ?? "var(--faint)";

  return (
    <>
      <PageHeader title={format(month, { month: "long", year: "numeric" })} subtitle={<span className="max-md:hidden">Drag a task to another day to reschedule it</span>}>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setShownMonth(null);
            setPicked(null);
          }}
        >
          Today
        </button>
        <button type="button" className="icon-btn" aria-label="Previous month" onClick={() => setShownMonth(addMonths(month, -1, 1))}>
          <Icon name="left" />
        </button>
        <button type="button" className="icon-btn" aria-label="Next month" onClick={() => setShownMonth(addMonths(month, 1, 1))}>
          <Icon name="right" />
        </button>
      </PageHeader>

      <div className="card overflow-hidden">
        <div className="grid grid-cols-7 border-b border-line text-center text-[13px] text-muted" aria-hidden="true">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="py-2">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px bg-line">
          {days.map((day) => {
            const tasks = byDay.get(day) ?? [];
            const outside = day.slice(0, 7) !== month.slice(0, 7);
            return (
              <div
                key={day}
                data-day={day}
                className={`relative min-h-14 p-1 md:min-h-28 ${over === day ? "bg-accent-soft" : outside ? "bg-canvas" : "bg-surface"} ${day === selected ? "shadow-[inset_0_0_0_2px_var(--accent)]" : ""}`}
                onDragOver={(e) => {
                  if (!held.current) return;
                  e.preventDefault();
                  if (over !== day) setOver(day);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (held.current) {
                    updateTask(held.current, { due: day });
                    setPicked(day);
                  }
                  held.current = null;
                  setOver(null);
                }}
              >
                <button
                  type="button"
                  aria-pressed={day === selected}
                  aria-label={`${format(day, { weekday: "long", day: "numeric", month: "long" })}, ${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`}
                  className="absolute inset-0 -outline-offset-2"
                  onClick={() => setPicked(day)}
                />
                <span
                  className={`pointer-events-none relative grid size-6 place-items-center rounded-full text-[13px] tabular-nums ${day === today ? "bg-accent font-semibold text-accent-ink" : outside ? "text-faint" : ""}`}
                >
                  {Number(day.slice(8))}
                </span>
                <div className="pointer-events-none relative flex flex-wrap gap-1 px-1 pt-1 md:hidden">
                  {tasks.slice(0, 4).map((t) => (
                    <span key={t.id} className={`size-1.5 rounded-full ${t.status === "done" ? "opacity-40" : ""}`} style={{ background: color(t) }} />
                  ))}
                </div>
                <div className="pointer-events-none relative mt-1 hidden flex-col gap-0.5 md:flex">
                  {tasks.slice(0, PER_DAY).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      draggable={t.status !== "done"}
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", t.title);
                        e.dataTransfer.effectAllowed = "move";
                        held.current = t.id;
                      }}
                      onDragEnd={() => {
                        held.current = null;
                        setOver(null);
                      }}
                      onClick={() => showTask(t.id)}
                      title={t.title}
                      className={`pointer-events-auto flex min-h-6 items-center gap-1.5 rounded px-1.5 text-left text-xs hover:bg-raised ${t.status === "done" ? "text-faint line-through" : ""}`}
                    >
                      <span className="size-1.5 shrink-0 rounded-full" style={{ background: color(t) }} />
                      <span className="truncate">{t.title}</span>
                    </button>
                  ))}
                  {tasks.length > PER_DAY && <span className="px-1.5 text-xs text-muted">{tasks.length - PER_DAY} more</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Section title={`${formatRelative(selected, today)}, ${format(selected, { weekday: "short", day: "numeric", month: "short" })}`} count={agenda.length}>
        <div className="pt-3">
          <QuickAdd defaults={{ due: selected }} />
        </div>
        <TaskList tasks={agenda} projects={state.projects} today={today} hideDate />
      </Section>
    </>
  );
}
