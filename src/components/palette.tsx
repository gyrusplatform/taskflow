"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { useMinute } from "@/lib/clock";
import { formatRelative, toKey } from "@/lib/dates";
import { parseTask } from "@/lib/parse-task";
import { compareTasks } from "@/lib/stats";
import { addTask, startTimer, useAppState } from "@/lib/store";
import { setTheme } from "@/lib/theme";
import { showOverlay, showProjectForm, showTask, showToast } from "@/lib/ui";
import { Icon, type IconName } from "./icon";
import { Modal } from "./modal";
import { PAGES } from "./sidebar";
import { ProjectDot } from "./task-meta";

interface Item {
  id: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  run: () => void;
}

export function Palette() {
  const router = useRouter();
  const state = useAppState();
  const now = useMinute();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const close = () => showOverlay(null);

  const icon = (name: IconName) => <Icon name={name} size={17} />;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (text: string) => words.every((w) => text.toLowerCase().includes(w));
  const today = toKey(new Date(now));

  const commands: Item[] = [
    { id: "add", label: "Add a task", hint: "N", icon: icon("plus"), run: () => showOverlay("add") },
    ...PAGES.map((p) => ({ id: p.href, label: `Go to ${p.label}`, hint: `G then ${p.key.toUpperCase()}`, icon: icon(p.icon), run: () => router.push(p.href) })),
    ...(state?.projects ?? []).map((p) => ({ id: p.id, label: `Open ${p.name}`, hint: "Project", icon: <ProjectDot color={p.color} size={9} />, run: () => router.push(`/projects/${p.id}`) })),
    { id: "project", label: "New project", icon: icon("plus"), run: () => showProjectForm() },
    { id: "focus", label: "Start a focus session", icon: icon("focus"), run: () => startTimer(null) },
    { id: "light", label: "Use light theme", icon: icon("settings"), run: () => setTheme("light") },
    { id: "dark", label: "Use dark theme", icon: icon("settings"), run: () => setTheme("dark") },
    { id: "keys", label: "Show keyboard shortcuts", hint: "?", icon: icon("notes"), run: () => showOverlay("shortcuts") },
  ];
  const tasks: Item[] = words.length
    ? (state?.tasks ?? [])
        .filter((t) => matches(`${t.title} ${t.notes}`))
        .sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || compareTasks(a, b))
        .slice(0, 8)
        .map((t) => ({
          id: t.id,
          label: t.title,
          hint: t.status === "done" ? "Done" : t.due ? formatRelative(t.due, today) : "No date",
          icon: icon(t.status === "done" ? "check" : "today"),
          run: () => showTask(t.id),
        }))
    : [];
  const items = [...tasks, ...commands.filter((c) => matches(c.label))];
  if (query.trim()) {
    items.push({
      id: "create",
      label: `Add task: ${query.trim()}`,
      icon: icon("plus"),
      run: () => {
        const parsed = parseTask(query, new Date());
        if (!parsed.title) return showToast("Add a few words to say what the task is.");
        addTask(parsed);
        showToast("Task added");
      },
    });
  }
  const index = Math.min(active, items.length - 1);
  const run = (item: Item | undefined) => {
    if (!item) return;
    close();
    item.run();
  };

  return (
    <Modal label="Search and commands" onClose={close}>
      <div className="flex items-center gap-2.5 border-b border-line px-4">
        <span className="text-faint">
          <Icon name="search" />
        </span>
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={`${listId}-${index}`}
          aria-label="Search tasks or type a command"
          placeholder="Search tasks or type a command"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const next = (index + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
              setActive(next);
              document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
            } else if (e.key === "Enter") {
              e.preventDefault();
              run(items[index]);
            }
          }}
          className="min-h-13 min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint max-md:text-base"
        />
        <span className="kbd">Esc</span>
      </div>
      <ul id={listId} role="listbox" aria-label="Results" className="max-h-[min(420px,56vh)] overflow-y-auto p-1.5">
        {items.map((item, i) => (
          <li
            key={item.id}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === index}
            onMouseMove={() => i !== index && setActive(i)}
            onClick={() => run(item)}
            className={`flex min-h-10 items-center gap-3 rounded-lg px-2.5 text-sm ${i === index ? "bg-accent-soft" : ""}`}
          >
            <span className="grid w-5 place-items-center text-muted">{item.icon}</span>
            <span className="min-w-0 truncate">{item.label}</span>
            {item.hint && <span className="ml-auto shrink-0 text-[13px] text-faint">{item.hint}</span>}
          </li>
        ))}
      </ul>
    </Modal>
  );
}
