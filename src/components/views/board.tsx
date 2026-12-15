"use client";

import { useRef, useState } from "react";
import { useToday } from "@/lib/clock";
import { moveTask, useAppState } from "@/lib/store";
import type { Status, Task } from "@/lib/types";
import { showTask } from "@/lib/ui";
import { PageHeader, PageSkeleton } from "../page";
import { QuickAdd } from "../quick-add";
import { TaskMeta } from "../task-meta";
import { TaskCheck } from "../task-row";

const COLUMNS: { status: Status; title: string; empty: string }[] = [
  { status: "todo", title: "To do", empty: "Nothing waiting" },
  { status: "doing", title: "In progress", empty: "Drag a task here when you start it" },
  { status: "done", title: "Done", empty: "Completed tasks appear here" },
];
const DONE_LIMIT = 12;

export function BoardView() {
  const state = useAppState();
  const today = useToday();
  const [filter, setFilter] = useState("");
  const [dragging, setDragging] = useState<string | null>(null);
  // Drag events can arrive before React re-renders, so handlers read this instead of state.
  const held = useRef<string | null>(null);
  const [over, setOver] = useState<{ status: Status; before: string | null } | null>(null);
  const [allDone, setAllDone] = useState(false);
  if (!state) return <PageSkeleton />;

  // A filter left pointing at a deleted project falls back to everything.
  const project = state.projects.find((p) => p.id === filter);
  const visible = project ? state.tasks.filter((t) => t.projectId === project.id) : state.tasks;
  const column = (status: Status): Task[] =>
    visible
      .filter((t) => t.status === status)
      .sort((a, b) => (status === "done" ? b.completedAt!.localeCompare(a.completedAt!) : a.order - b.order));
  const reset = () => {
    held.current = null;
    setDragging(null);
    setOver(null);
  };

  return (
    <>
      <PageHeader title="Board" subtitle="Drag tasks between columns, or open one to change its status">
        <select aria-label="Filter by project" className="field w-auto" value={project ? filter : ""} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All projects</option>
          {state.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </PageHeader>
      <QuickAdd defaults={{ projectId: project?.id }} />
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {COLUMNS.map(({ status, title, empty }) => {
          const tasks = column(status);
          const shown = status === "done" && !allDone ? tasks.slice(0, DONE_LIMIT) : tasks;
          const target = over?.status === status;
          return (
            <section
              key={status}
              aria-label={title}
              className={`flex min-h-40 flex-col rounded-xl p-2 transition-colors ${target ? "bg-accent-soft" : "bg-raised"}`}
              onDragOver={(e) => {
                if (!held.current) return;
                e.preventDefault();
                const card = (e.target as HTMLElement).closest<HTMLElement>("[data-task]");
                const before = status === "done" ? null : (card?.dataset.task ?? null);
                if (!target || over?.before !== before) setOver({ status, before });
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (held.current) moveTask(held.current, status, over?.before ?? null);
                reset();
              }}
            >
              <h2 className="flex items-center gap-2 px-2 pb-2 pt-1 text-sm font-semibold">
                {title} <span className="font-normal tabular-nums text-muted">{tasks.length}</span>
              </h2>
              <ul className="flex flex-col gap-2">
                {shown.map((t) => (
                  <li
                    key={t.id}
                    data-task={t.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", t.title);
                      e.dataTransfer.effectAllowed = "move";
                      held.current = t.id;
                      setDragging(t.id);
                    }}
                    onDragEnd={reset}
                    className={`row-in card flex cursor-grab items-start gap-2.5 p-3 active:cursor-grabbing ${dragging === t.id ? "opacity-40" : ""} ${target && over?.before === t.id && dragging !== t.id ? "border-accent shadow-[0_-3px_0_var(--accent)]" : ""}`}
                  >
                    <TaskCheck task={t} />
                    <button type="button" className="min-w-0 flex-1 rounded text-left text-sm" onClick={() => showTask(t.id)}>
                      <span className={`block break-words ${status === "done" ? "text-faint line-through" : ""}`}>{t.title}</span>
                      <TaskMeta task={t} project={state.projects.find((p) => p.id === t.projectId)} today={today} />
                    </button>
                  </li>
                ))}
              </ul>
              {tasks.length === 0 && <p className="px-2 py-6 text-center text-sm text-muted">{empty}</p>}
              {shown.length < tasks.length && (
                <button type="button" className="mt-2 min-h-9 rounded-lg text-sm text-muted hover:text-ink" onClick={() => setAllDone(true)}>
                  Show all {tasks.length}
                </button>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
