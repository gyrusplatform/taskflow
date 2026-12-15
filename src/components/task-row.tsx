"use client";

import { useState, type CSSProperties } from "react";
import { setStatus, startTimer } from "@/lib/store";
import type { Project, Task } from "@/lib/types";
import { showTask } from "@/lib/ui";
import { Icon } from "./icon";
import { PRIORITY, TaskMeta } from "./task-meta";

export function TaskCheck({ task }: { task: Task }) {
  const [ticking, setTicking] = useState(false);
  const done = task.status === "done";
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done || ticking}
      aria-label={`Complete ${task.title}`}
      className="check"
      style={{ "--check": PRIORITY[task.priority].color } as CSSProperties}
      onClick={() => {
        if (ticking) return;
        if (done) return setStatus(task.id, "todo");
        // Let the tick draw before the row moves away.
        setTicking(true);
        setTimeout(() => {
          setStatus(task.id, "done");
          setTicking(false);
        }, 220);
      }}
    >
      {(done || ticking) && (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m6 12.5 4 4 8-9" />
        </svg>
      )}
    </button>
  );
}

export function TaskRow({ task, project, today, hideDate }: { task: Task; project?: Project; today: string; hideDate?: boolean }) {
  const done = task.status === "done";
  return (
    <li className="row-in group flex items-start gap-3 border-b border-line py-2.5 last:border-0">
      <span className="mt-0.5">
        <TaskCheck task={task} />
      </span>
      <button type="button" className="min-w-0 flex-1 rounded text-left" onClick={() => showTask(task.id)}>
        <span className={`block break-words ${done ? "text-faint line-through" : ""}`}>{task.title}</span>
        <TaskMeta task={task} project={project} today={today} hideDate={hideDate} />
      </button>
      {!done && (
        <button
          type="button"
          className="icon-btn md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100"
          aria-label={`Start a focus session on ${task.title}`}
          title="Start focus session"
          onClick={() => startTimer(task.id)}
        >
          <Icon name="focus" />
        </button>
      )}
    </li>
  );
}

export function TaskList({ tasks, projects, today, hideDate }: { tasks: Task[]; projects: Project[]; today: string; hideDate?: boolean }) {
  return (
    <ul>
      {tasks.map((t) => (
        <TaskRow key={t.id} task={t} project={projects.find((p) => p.id === t.projectId)} today={today} hideDate={hideDate} />
      ))}
    </ul>
  );
}
