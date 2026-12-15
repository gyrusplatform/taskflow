"use client";

import { useId, useState, type ReactNode } from "react";
import { useMinute } from "@/lib/clock";
import { formatRelative, toKey } from "@/lib/dates";
import { matchProject, parseTask } from "@/lib/parse-task";
import { repeatLabel } from "@/lib/recurrence";
import { addTask, useAppState, type TaskDefaults } from "@/lib/store";
import { Icon } from "./icon";
import { PriorityFlag, ProjectDot } from "./task-meta";

const Chip = ({ children }: { children: ReactNode }) => (
  <span className="row-in inline-flex items-center gap-1.5 rounded-md bg-raised px-2 py-0.5">{children}</span>
);

export function QuickAdd({ defaults = {}, autoFocus, onAdded }: { defaults?: TaskDefaults; autoFocus?: boolean; onAdded?: () => void }) {
  const [text, setText] = useState("");
  const [needsTitle, setNeedsTitle] = useState(false);
  const hintId = useId();
  const state = useAppState();
  const now = new Date(useMinute());
  const today = toKey(now);

  const parsed = parseTask(text, now);
  const projects = state?.projects ?? [];
  const typed = parsed.project ? matchProject(parsed.project, projects) : undefined;
  const project = typed ?? (parsed.project ? undefined : projects.find((p) => p.id === defaults.projectId));
  const due = parsed.due ?? defaults.due ?? null;

  return (
    <form
      className="card px-3 py-1.5 focus-within:border-accent"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        const fresh = parseTask(text, new Date());
        if (!fresh.title) return setNeedsTitle(true);
        addTask(fresh, defaults);
        setText("");
        onAdded?.();
      }}
    >
      <div className="flex items-center gap-2">
        <span className="text-accent">
          <Icon name="plus" />
        </span>
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setNeedsTitle(false);
          }}
          autoFocus={autoFocus}
          aria-label="Add a task"
          aria-describedby={hintId}
          placeholder="Add a task, e.g. Call Sara friday 3pm #home"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={300}
          className="min-h-9 min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint max-md:text-base"
        />
        {text.trim() && (
          <button type="submit" className="btn btn-primary min-h-8 px-3">
            Add
          </button>
        )}
      </div>
      <div id={hintId} className={text.trim() ? "flex flex-wrap items-center gap-1.5 pb-1.5 pl-[26px] text-[13px] text-muted" : "hidden"}>
        {needsTitle ? (
          <span className="text-danger">Add a few words to say what the task is.</span>
        ) : (
          <>
            {due && (
              <Chip>
                {formatRelative(due, today)}
                {parsed.time && `, ${parsed.time}`}
              </Chip>
            )}
            {project && (
              <Chip>
                <ProjectDot color={project.color} />
                {project.name}
              </Chip>
            )}
            {parsed.project && !typed && <Chip>New project: {parsed.project.replace(/[_-]+/g, " ")}</Chip>}
            {parsed.priority !== 4 && (
              <Chip>
                <PriorityFlag priority={parsed.priority} />
              </Chip>
            )}
            {parsed.repeat && <Chip>{repeatLabel(parsed.repeat)}</Chip>}
            {!due && !parsed.project && !project && parsed.priority === 4 && (
              <span>Try a date, a time, #project, p1 to p3, or &ldquo;every week&rdquo;</span>
            )}
          </>
        )}
      </div>
    </form>
  );
}
