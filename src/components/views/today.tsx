"use client";

import { useMinute } from "@/lib/clock";
import { format, toKey } from "@/lib/dates";
import { compareTasks, completedOn } from "@/lib/stats";
import { dismissWelcome, replaceState, rescheduleAll, useAppState } from "@/lib/store";
import { sampleState } from "@/lib/sample-data";
import { Empty, PageHeader, PageSkeleton, Section } from "../page";
import { QuickAdd } from "../quick-add";
import { TaskList } from "../task-row";

export function TodayView() {
  const state = useAppState();
  const now = useMinute();
  if (!state) return <PageSkeleton />;

  const today = toKey(new Date(now));
  const open = state.tasks.filter((t) => t.status !== "done" && t.due).sort(compareTasks);
  const overdue = open.filter((t) => t.due! < today);
  const due = open.filter((t) => t.due === today);
  const done = state.tasks
    .filter((t) => completedOn(t) === today)
    .sort((a, b) => b.completedAt!.localeCompare(a.completedAt!));
  const total = overdue.length + due.length + done.length;
  const lists = { projects: state.projects, today };

  return (
    <>
      <PageHeader title="Today" subtitle={format(today, { weekday: "long", day: "numeric", month: "long" })}>
        {total > 0 && (
          <div className="w-44">
            <p className="mb-1.5 text-right text-sm tabular-nums text-muted">
              {done.length} of {total} done
            </p>
            <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
              <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${(done.length / total) * 100}%` }} />
            </div>
          </div>
        )}
      </PageHeader>
      <QuickAdd defaults={{ due: today }} />

      {!state.welcomed && state.tasks.length === 0 && (
        <div className="card mt-6 p-5">
          <h2 className="font-semibold">Welcome to Taskflow</h2>
          <p className="mt-1 text-muted">
            Add your first task above, or load sample data to look around. Everything stays in this browser.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn btn-primary" onClick={() => replaceState(sampleState(new Date()), "Sample data loaded")}>
              Load sample data
            </button>
            <button type="button" className="btn" onClick={dismissWelcome}>
              Start empty
            </button>
          </div>
        </div>
      )}

      {overdue.length > 0 && (
        <Section
          title="Overdue"
          count={overdue.length}
          tone="danger"
          action={
            <button type="button" className="btn min-h-8" onClick={() => rescheduleAll(overdue.map((t) => t.id), today)}>
              Move to today
            </button>
          }
        >
          <TaskList tasks={overdue} {...lists} />
        </Section>
      )}
      {due.length > 0 && (
        <Section title="To do" count={due.length}>
          <TaskList tasks={due} {...lists} hideDate />
        </Section>
      )}
      {overdue.length + due.length === 0 && (state.welcomed || state.tasks.length > 0) && (
        <Empty icon="today" title={done.length ? "All done for today" : "Nothing due today"}>
          {done.length ? "Enjoy the rest of your day." : "Add a task above, or pick something from Upcoming."}
        </Empty>
      )}
      {done.length > 0 && (
        <Section title="Completed" count={done.length}>
          <TaskList tasks={done} {...lists} hideDate />
        </Section>
      )}
    </>
  );
}
