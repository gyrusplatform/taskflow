"use client";

import { useState } from "react";
import { useToday } from "@/lib/clock";
import { format, formatMinutes } from "@/lib/dates";
import { completionsByDay, heatmap, lastDays, projectSplit, streaks, summary } from "@/lib/stats";
import { useAppState } from "@/lib/store";
import { Empty, PageHeader, PageSkeleton } from "../page";
import { ProjectDot } from "../task-meta";

const tasksLabel = (n: number) => `${n} ${n === 1 ? "task" : "tasks"}`;
const longDay = (day: string) => format(day, { weekday: "short", day: "numeric", month: "short" });

export function InsightsView() {
  const state = useAppState();
  const today = useToday();
  if (!state) return <PageSkeleton />;

  const byDay = completionsByDay(state.tasks);
  const { current, best } = streaks(byDay, today);
  const s = summary(state, today);
  const split = projectSplit(state.tasks, state.projects);

  if (byDay.size === 0 && state.sessions.length === 0) {
    return (
      <>
        <PageHeader title="Insights" />
        <Empty icon="insights" title="Your progress will appear here">
          Complete a task or finish a focus session to see your first numbers.
        </Empty>
      </>
    );
  }

  const tiles: [string, string, string][] = [
    ["Completed this week", String(s.doneThisWeek), "since Monday"],
    ["Current streak", `${current} ${current === 1 ? "day" : "days"}`, `best: ${best}`],
    ["Focus this week", formatMinutes(s.focusThisWeek), "in timed sessions"],
    ["Finished on time", s.onTimeRate === null ? "No data" : `${s.onTimeRate}%`, "of tasks with a due date"],
  ];

  return (
    <>
      <PageHeader title="Insights" subtitle="How your work is adding up" />
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(([label, value, note]) => (
          <div key={label} className="card p-4">
            <dt className="text-[13px] text-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight">{value}</dd>
            <dd className="text-[13px] text-faint">{note}</dd>
          </div>
        ))}
      </dl>
      <DailyChart data={lastDays(byDay, today, 14)} />
      <YearMap weeks={heatmap(byDay, today)} total={[...byDay.values()].reduce((a, b) => a + b, 0)} />
      <section className="card mt-4 p-5">
        <h2 className="font-semibold">Projects</h2>
        <p className="text-sm text-muted">Tasks completed out of all tasks</p>
        <ul className="mt-4 space-y-3.5">
          {split.map((p) => (
            <li key={p.id ?? "none"}>
              <div className="mb-1.5 flex items-center gap-2 text-sm">
                <ProjectDot color={p.color} />
                <span className="min-w-0 truncate">{p.name}</span>
                <span className="ml-auto shrink-0 tabular-nums text-muted">
                  {p.done} of {p.total}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-raised" aria-hidden="true">
                <div className="h-full rounded-full bg-accent" style={{ width: `${(p.done / p.total) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function DailyChart({ data }: { data: { date: string; count: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const peak = Math.max(...data.map((d) => d.count));
  const max = Math.max(4, Math.ceil(peak / 2) * 2);
  const shown = hover === null ? null : data[hover];
  return (
    <section className="card mt-4 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-semibold">Tasks completed, last 14 days</h2>
        <p className="text-sm tabular-nums text-muted" aria-hidden="true">
          {shown ? `${longDay(shown.date)}: ${tasksLabel(shown.count)}` : `${tasksLabel(data.reduce((n, d) => n + d.count, 0))} in total`}
        </p>
      </div>
      <div className="mt-4 flex gap-2" aria-hidden="true">
        <div className="flex h-40 flex-col justify-between text-right text-xs tabular-nums text-faint">
          {[max, max / 2, 0].map((v) => (
            <span key={v} className="-my-2">
              {v}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative flex h-40" onMouseLeave={() => setHover(null)}>
            {[0, 50, 100].map((top) => (
              <span key={top} className="absolute inset-x-0 h-px bg-line" style={{ top: `${top}%` }} />
            ))}
            {data.map((d, i) => (
              <div key={d.date} className="relative flex flex-1 items-end justify-center" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
                <div
                  className={`w-full max-w-6 rounded-t bg-accent transition-opacity ${hover !== null && hover !== i ? "opacity-40" : ""}`}
                  style={{ height: `${(d.count / max) * 100}%`, marginInline: 1 }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex text-xs tabular-nums text-faint">
            {data.map((d, i) => (
              <span key={d.date} className={`flex-1 text-center ${i % 2 === 0 ? "max-sm:invisible" : ""}`}>
                {Number(d.date.slice(8))}
              </span>
            ))}
          </div>
        </div>
      </div>
      <DataTable rows={data.map((d) => [longDay(d.date), d.count])} />
    </section>
  );
}

function YearMap({ weeks, total }: { weeks: { date: string; count: number; future: boolean }[][]; total: number }) {
  const [hover, setHover] = useState<{ date: string; count: number } | null>(null);
  const level = (n: number) => (n === 0 ? "var(--raised)" : `color-mix(in oklab, var(--accent) ${[30, 50, 75, 100][Math.min(n, 4) - 1]}%, var(--surface))`);
  const months = new Map<string, number>();
  for (const w of weeks) {
    const key = w[0].date.slice(0, 7);
    months.set(key, (months.get(key) ?? 0) + w.reduce((n, d) => n + d.count, 0));
  }
  return (
    <section className="card mt-4 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="font-semibold">Past year</h2>
        <p className="text-sm tabular-nums text-muted" aria-hidden="true">
          {hover ? `${longDay(hover.date)}: ${tasksLabel(hover.count)}` : `${tasksLabel(total)} completed`}
        </p>
      </div>
      {/* Right-to-left scrolling starts narrow screens at the most recent week. */}
      <div className="mt-4 overflow-x-auto pb-1" dir="rtl" aria-hidden="true">
        <div dir="ltr" className="flex min-w-[640px]" onMouseLeave={() => setHover(null)}>
          {weeks.map((week, i) => {
            const first = week[0].date;
            const newMonth = i > 0 && i < weeks.length - 2 && first.slice(5, 7) !== weeks[i - 1][0].date.slice(5, 7);
            return (
              <div key={first} className="min-w-0 flex-1">
                <div className="h-5 overflow-visible whitespace-nowrap text-xs text-faint">{newMonth && format(first, { month: "short" })}</div>
                {week.map((d) => (
                  <div key={d.date} className="aspect-square p-px" onMouseEnter={() => setHover(d.future ? null : d)}>
                    {!d.future && <div className="size-full rounded-[2px]" style={{ background: level(d.count) }} />}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1 text-xs text-faint" aria-hidden="true">
        <span className="mr-1">0</span>
        {[0, 1, 2, 3, 4].map((n) => (
          <span key={n} className="size-3 rounded-[2px]" style={{ background: level(n) }} />
        ))}
        <span className="ml-1">4 or more a day</span>
      </div>
      <DataTable rows={[...months].reverse().map(([m, n]) => [format(`${m}-01`, { month: "long", year: "numeric" }), n])} />
    </section>
  );
}

function DataTable({ rows }: { rows: [string, number][] }) {
  return (
    <details className="mt-4 text-sm">
      <summary className="w-fit text-muted hover:text-ink">Show as table</summary>
      <table className="mt-2 w-full max-w-xs">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 font-medium">Period</th>
            <th className="py-1 text-right font-medium">Completed</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, n]) => (
            <tr key={name} className="border-t border-line">
              <td className="py-1">{name}</td>
              <td className="py-1 text-right tabular-nums">{n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
