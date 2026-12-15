"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSecond } from "@/lib/clock";
import { createProject, stopTimer, toggleTimer, updateProject, useAppState } from "@/lib/store";
import { PROJECT_COLORS, type Timer } from "@/lib/types";
import { anyOverlayOpen, hideToast, showOverlay, showTask, useEditingProject, useOverlay, useToast } from "@/lib/ui";
import { Icon } from "./icon";
import { Modal } from "./modal";
import { Palette } from "./palette";
import { QuickAdd } from "./quick-add";
import { PAGES, SidebarContent } from "./sidebar";
import { TaskPanel } from "./task-panel";

const close = () => showOverlay(null);

export function Overlays() {
  const overlay = useOverlay();
  useShortcuts();
  return (
    <>
      {overlay === "palette" && <Palette />}
      {overlay === "add" && (
        <Modal label="Add a task" onClose={close}>
          <div className="p-3">
            <QuickAdd autoFocus onAdded={close} />
          </div>
        </Modal>
      )}
      {overlay === "shortcuts" && <Shortcuts />}
      {overlay === "project" && <ProjectForm />}
      {overlay === "menu" && (
        <Modal label="Menu" onClose={close} className="dialog-side">
          <button type="button" className="icon-btn absolute right-3 top-3" aria-label="Close menu" onClick={close}>
            <Icon name="close" />
          </button>
          <SidebarContent onNavigate={close} />
        </Modal>
      )}
      <TaskPanel />
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-30 flex flex-col items-center gap-2 px-3 md:bottom-6">
        <ToastView />
        <FocusBar />
      </div>
    </>
  );
}

function useShortcuts() {
  const router = useRouter();
  useEffect(() => {
    let goAt = 0;
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === "k") {
        e.preventDefault();
        showTask(null);
        showOverlay("palette");
        return;
      }
      const el = e.target as HTMLElement;
      const typing = el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
      if (e.ctrlKey || e.metaKey || e.altKey || typing || anyOverlayOpen()) return;

      if (Date.now() - goAt < 1200) {
        goAt = 0;
        const page = PAGES.find((p) => p.key === key);
        if (page) {
          e.preventDefault();
          router.push(page.href);
        }
        return;
      }
      if (key === "g") goAt = Date.now();
      else if (key === "n" || key === "/" || key === "?") {
        e.preventDefault();
        showOverlay(key === "n" ? "add" : key === "/" ? "palette" : "shortcuts");
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [router]);
}

function Shortcuts() {
  const rows: [string, string][] = [
    ["Add a task", "N"],
    ["Search and commands", "Ctrl K"],
    ...PAGES.map((p): [string, string] => [`Go to ${p.label}`, `G then ${p.key.toUpperCase()}`]),
    ["This list", "?"],
  ];
  return (
    <Modal label="Keyboard shortcuts" onClose={close}>
      <div className="p-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Keyboard shortcuts</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
        </div>
        <dl>
          {rows.map(([name, keys]) => (
            <div key={name} className="flex items-center justify-between border-b border-line py-2 text-sm last:border-0">
              <dt>{name}</dt>
              <dd className="kbd">{keys}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Modal>
  );
}

function ProjectForm() {
  const router = useRouter();
  const id = useEditingProject();
  const existing = useAppState()?.projects.find((p) => p.id === id);
  const [name, setName] = useState(existing?.name ?? "");
  const [color, setColor] = useState(existing?.color ?? PROJECT_COLORS[0]);
  return (
    <Modal label={existing ? "Edit project" : "New project"} onClose={close}>
      <form
        className="space-y-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          close();
          if (existing) updateProject(existing.id, { name: name.trim(), color });
          else router.push(`/projects/${createProject(name.trim(), color)}`);
        }}
      >
        <h2 className="text-lg font-semibold">{existing ? "Edit project" : "New project"}</h2>
        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-muted">Name</span>
          <input autoFocus required maxLength={60} className="field" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <fieldset>
          <legend className="mb-1.5 text-[13px] font-medium text-muted">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {PROJECT_COLORS.map((c, i) => (
              <label key={c} className="grid size-9 cursor-pointer place-items-center rounded-full border-2 border-transparent has-checked:border-ink has-focus-visible:outline-2 has-focus-visible:outline-accent">
                <input type="radio" name="color" className="sr-only" aria-label={`Colour ${i + 1}`} checked={color === c} onChange={() => setColor(c)} />
                <span className="size-6 rounded-full" style={{ background: c }} />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn" onClick={close}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {existing ? "Save changes" : "Create project"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ToastView() {
  const toast = useToast();
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => hideToast(toast.id), 7000);
    return () => clearTimeout(timer);
  }, [toast]);
  return (
    <div role="status">
      {toast && (
        <div key={toast.id} className="row-in pointer-events-auto flex items-center gap-3 rounded-xl bg-ink py-1.5 pl-4 pr-2 text-sm text-canvas shadow-pop">
          <span className="py-1.5">{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              className="min-h-8 rounded-lg px-2.5 font-semibold underline underline-offset-2"
              onClick={() => {
                hideToast(toast.id);
                toast.undo?.();
              }}
            >
              Undo
            </button>
          )}
          <button type="button" className="grid size-8 place-items-center rounded-lg" aria-label="Dismiss" onClick={() => hideToast(toast.id)}>
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
    </div>
  );
}

function FocusBar() {
  const state = useAppState();
  if (!state?.timer) return null;
  const task = state.tasks.find((t) => t.id === state.timer!.taskId);
  return <RunningTimer timer={state.timer} title={task?.title ?? "Focus session"} />;
}

function RunningTimer({ timer, title }: { timer: Timer; title: string }) {
  const now = useSecond();
  const left = Math.max(0, timer.endsAt ? timer.endsAt - now : timer.remainingMs);
  const seconds = Math.min(Math.ceil(left / 1000), timer.totalMs / 1000);
  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  const { endsAt } = timer;
  useEffect(() => {
    if (!endsAt) return;
    const id = setTimeout(stopTimer, Math.max(0, endsAt - Date.now()));
    return () => clearTimeout(id);
  }, [endsAt]);

  const r = 13;
  const length = 2 * Math.PI * r;
  return (
    <section aria-label="Focus timer" className="card pointer-events-auto flex max-w-full items-center gap-2 py-1.5 pl-3 pr-1.5 shadow-pop">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0 -rotate-90">
        <circle cx="16" cy="16" r={r} fill="none" stroke="var(--line)" strokeWidth="3" />
        <circle cx="16" cy="16" r={r} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeDasharray={length} strokeDashoffset={(length * (timer.totalMs / 1000 - seconds)) / (timer.totalMs / 1000)} />
      </svg>
      <span role="timer" className="font-semibold tabular-nums">
        {clock}
      </span>
      <span className="max-w-52 truncate text-sm text-muted">{title}</span>
      <button type="button" className="icon-btn" aria-label={endsAt ? "Pause timer" : "Resume timer"} onClick={toggleTimer}>
        <Icon name={endsAt ? "pause" : "play"} size={16} />
      </button>
      <button type="button" className="icon-btn" aria-label="End session" title="End session" onClick={stopTimer}>
        <Icon name="stop" size={16} />
      </button>
    </section>
  );
}
