"use client";

import { useToday } from "@/lib/clock";
import { format, formatRelative } from "@/lib/dates";
import { compareTasks } from "@/lib/stats";
import { useAppState } from "@/lib/store";
import type { Task } from "@/lib/types";
import { Empty, PageHeader, PageSkeleton, Section } from "../page";
import { QuickAdd } from "../quick-add";
import { TaskList } from "../task-row";

export function UpcomingView() {
  const state = useAppState();
  const today = useToday();
  if (!state) return <PageSkeleton />;

  const open = state.tasks.filter((t) => t.status !== "done").sort(compareTasks);
  const undated = open.filter((t) => !t.due);
  const days = new Map<string, Task[]>();
  for (const t of open) {
    if (t.due && t.due >= today) days.set(t.due, [...(days.get(t.due) ?? []), t]);
  }
  const heading = (day: string) => {
    const name = formatRelative(day, today);
    const full = format(day, { weekday: "short", day: "numeric", month: "short" });
    return name === "Today" || name === "Tomorrow" ? `${name}, ${full}` : full;
  };

  return (
    <>
      <PageHeader title="Upcoming" subtitle="Everything ahead, day by day" />
      <QuickAdd />
      {[...days].map(([day, tasks]) => (
        <Section key={day} title={heading(day)} count={tasks.length}>
          <TaskList tasks={tasks} projects={state.projects} today={today} hideDate />
        </Section>
      ))}
      {undated.length > 0 && (
        <Section title="No date" count={undated.length}>
          <TaskList tasks={undated} projects={state.projects} today={today} />
        </Section>
      )}
      {days.size + undated.length === 0 && (
        <Empty icon="upcoming" title="Nothing planned yet">
          Add a task with a date, such as &ldquo;Book tickets next friday&rdquo;.
        </Empty>
      )}
    </>
  );
}
