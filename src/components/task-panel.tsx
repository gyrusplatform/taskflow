"use client";

import { useState } from "react";
import { useToday } from "@/lib/clock";
import { addDays, format, formatMinutes, startOfWeek, toKey } from "@/lib/dates";
import { repeatLabel } from "@/lib/recurrence";
import { addSubtask, deleteSubtask, deleteTask, setStatus, startTimer, toggleSubtask, updateTask, useAppState } from "@/lib/store";
import type { Priority, RepeatUnit, Status, Task } from "@/lib/types";
import { showTask, useOpenTask } from "@/lib/ui";
import { Icon } from "./icon";
import { Modal } from "./modal";
import { PRIORITY } from "./task-meta";

const STATUSES: [Status, string][] = [
  ["todo", "To do"],
  ["doing", "In progress"],
  ["done", "Done"],
];
const UNITS: RepeatUnit[] = ["day", "weekday", "week", "month"];

export function TaskPanel() {
  const id = useOpenTask();
  const state = useAppState();
  const task = state?.tasks.find((t) => t.id === id);
  if (!state || !task) return null;

  const close = () => {
    if (!task.title.trim()) updateTask(task.id, { title: "Untitled" });
    showTask(null);
  };
  return (
    <Modal label="Task details" onClose={close} className="dialog-side">
      <PanelBody key={task.id} task={task} close={close} focused={state.sessions.filter((s) => s.taskId === task.id).reduce((n, s) => n + s.minutes, 0)} projects={state.projects} />
    </Modal>
  );
}

function PanelBody({ task, close, focused, projects }: { task: Task; close: () => void; focused: number; projects: { id: string; name: string }[] }) {
  const today = useToday();
  const [step, setStep] = useState("");
  const set = (patch: Parameters<typeof updateTask>[1]) => updateTask(task.id, patch);
  const label = "mb-1 block text-[13px] font-medium text-muted";

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-1 border-b border-line px-4 py-2.5">
        <div role="group" aria-label="Status" className="flex rounded-lg bg-raised p-0.5">
          {STATUSES.map(([value, name]) => (
            <button
              key={value}
              type="button"
              aria-pressed={task.status === value}
              className={`min-h-8 rounded-md px-2.5 text-[13px] ${task.status === value ? "bg-surface font-medium shadow-sm" : "text-muted hover:text-ink"}`}
              onClick={() => {
                setStatus(task.id, value);
                if (value === "done") close();
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <button type="button" className="icon-btn ml-auto" aria-label="Close" onClick={close}>
          <Icon name="close" />
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 py-5">
        <textarea
          aria-label="Title"
          value={task.title}
          rows={1}
          maxLength={300}
          onChange={(e) => set({ title: e.target.value.replace(/\n/g, " ") })}
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), e.currentTarget.blur())}
          className="field-sizing-content block w-full resize-none rounded bg-transparent text-xl font-semibold leading-snug outline-offset-4"
        />

        <div>
          <div className="mb-2 flex flex-wrap gap-1.5">
            {(
              [
                ["Today", today],
                ["Tomorrow", addDays(today, 1)],
                ["Next week", addDays(startOfWeek(today), 7)],
                ["No date", null],
              ] as const
            ).map(([name, due]) => (
              <button
                key={name}
                type="button"
                aria-pressed={task.due === due}
                className={`min-h-8 rounded-lg border px-2.5 text-[13px] ${task.due === due ? "border-accent bg-accent-soft font-medium" : "border-line hover:bg-raised"}`}
                onClick={() => set({ due })}
              >
                {name}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className={label}>Due date</span>
              <input type="date" className="field" value={task.due ?? ""} onChange={(e) => set({ due: e.target.value || null })} />
            </label>
            <label>
              <span className={label}>Time</span>
              <input type="time" className="field" value={task.time ?? ""} disabled={!task.due} onChange={(e) => set({ time: e.target.value || null })} />
            </label>
            <label>
              <span className={label}>Priority</span>
              <select className="field" value={task.priority} onChange={(e) => set({ priority: Number(e.target.value) as Priority })}>
                {([1, 2, 3, 4] as const).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY[p].label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={label}>Repeat</span>
              <select
                className="field"
                value={task.repeat?.unit ?? ""}
                onChange={(e) => set({ repeat: e.target.value ? { unit: e.target.value as RepeatUnit } : null })}
              >
                <option value="">Never</option>
                {UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {repeatLabel({ unit })}
                  </option>
                ))}
              </select>
            </label>
            <label className="col-span-2">
              <span className={label}>Project</span>
              <select className="field" value={task.projectId ?? ""} onChange={(e) => set({ projectId: e.target.value || null })}>
                <option value="">No project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div>
          <h3 className={label}>Steps</h3>
          <ul>
            {task.subtasks.map((s) => (
              <li key={s.id} className="flex items-center gap-2 border-b border-line">
                <label className="flex min-h-10 min-w-0 flex-1 cursor-pointer items-center gap-2.5">
                  <input type="checkbox" className="size-4 accent-accent" checked={s.done} onChange={() => toggleSubtask(task.id, s.id)} />
                  <span className={`min-w-0 break-words ${s.done ? "text-faint line-through" : ""}`}>{s.title}</span>
                </label>
                <button type="button" className="icon-btn" aria-label={`Remove step ${s.title}`} onClick={() => deleteSubtask(task.id, s.id)}>
                  <Icon name="close" size={14} />
                </button>
              </li>
            ))}
          </ul>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!step.trim()) return;
              addSubtask(task.id, step.trim());
              setStep("");
            }}
          >
            <input aria-label="Add a step" placeholder="Add a step and press Enter" value={step} maxLength={200} onChange={(e) => setStep(e.target.value)} className="min-h-10 w-full bg-transparent outline-offset-0 placeholder:text-faint" />
          </form>
        </div>

        <label className="block">
          <span className={label}>Notes</span>
          <textarea className="field field-sizing-content min-h-28" value={task.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Links, details, anything useful" />
        </label>

        <p className="text-[13px] text-faint">
          Created {format(toKey(new Date(task.createdAt)), { day: "numeric", month: "long", year: "numeric" })}
          {focused > 0 && `. Focused for ${formatMinutes(focused)}`}
        </p>
      </div>

      <div className="flex justify-between gap-2 border-t border-line px-4 py-3">
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            showTask(null);
            deleteTask(task.id);
          }}
        >
          <Icon name="trash" size={16} /> Delete
        </button>
        {task.status !== "done" && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              close();
              startTimer(task.id);
            }}
          >
            <Icon name="focus" size={16} /> Start focus
          </button>
        )}
      </div>
    </div>
  );
}
