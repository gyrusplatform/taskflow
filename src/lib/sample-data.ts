import { addDays, fromKey, toKey, weekday } from "./dates.ts";
import type { FocusSession, Project, State, Task } from "./types.ts";

const PROJECTS: Project[] = [
  { id: "sample-fyp", name: "Final Year Project", color: "#338ced" },
  { id: "sample-study", name: "Coursework", color: "#e76624" },
  { id: "sample-career", name: "Career", color: "#00a888" },
  { id: "sample-personal", name: "Personal", color: "#e24d8b" },
];

const HISTORY: [string, string][] = [
  ["Read two research papers", "sample-fyp"],
  ["Fix failing deployment test", "sample-fyp"],
  ["Review lecture notes", "sample-study"],
  ["Morning run", "sample-personal"],
  ["Update project log", "sample-fyp"],
  ["Solve practice problems", "sample-study"],
  ["Apply to a graduate role", "sample-career"],
  ["Write unit tests", "sample-fyp"],
  ["Weekly groceries", "sample-personal"],
  ["Practise interview questions", "sample-career"],
];

/** Realistic data placed around today, so every page has something to show. */
export function sampleState(now: Date): State {
  const today = toKey(now);
  const at = (key: string, hour: number) => {
    const d = fromKey(key);
    d.setHours(hour);
    // Nothing may be completed in the future.
    return new Date(Math.min(d.getTime(), now.getTime())).toISOString();
  };
  let n = 0;
  const task = (title: string, dueIn: number | null, extra: Partial<Task> = {}): Task => {
    n++;
    return {
      id: `sample-${n}`,
      title,
      notes: "",
      status: "todo",
      priority: 4,
      due: dueIn === null ? null : addDays(today, dueIn),
      time: null,
      projectId: null,
      repeat: null,
      subtasks: [],
      createdAt: at(addDays(today, -7), 9),
      completedAt: null,
      order: n,
      nextId: null,
      ...extra,
    };
  };
  const steps = (...items: [string, boolean][]) =>
    items.map(([title, done], i) => ({ id: `step-${i + 1}`, title, done }));

  const tasks: Task[] = [
    task("Send progress summary to supervisor", -1, { projectId: "sample-fyp", priority: 1 }),
    task("Finish the evaluation chapter", 0, {
      projectId: "sample-fyp",
      priority: 1,
      status: "doing",
      notes: "Compare deployment times before and after.\nInclude the failure cases, not only the successes.",
      subtasks: steps(["Collect timing results", true], ["Draw the comparison chart", true], ["Write the discussion", false]),
    }),
    task("Team stand-up", 0, { projectId: "sample-fyp", time: "14:00", repeat: { unit: "weekday" } }),
    task("Submit database assignment", 0, { projectId: "sample-study", priority: 2, time: "23:00" }),
    task("Call home", 0, { projectId: "sample-personal", time: "20:30", repeat: { unit: "week" } }),
    task("Prepare demo slides", 1, {
      projectId: "sample-fyp",
      priority: 2,
      status: "doing",
      subtasks: steps(["Outline", true], ["Architecture diagram", false], ["Rehearse with a timer", false]),
    }),
    task("Revise distributed systems", 2, { projectId: "sample-study", priority: 3 }),
    task("Update CV with project results", 3, { projectId: "sample-career", priority: 2 }),
    task("Dentist appointment", 4, { projectId: "sample-personal", time: "11:15" }),
    task("Final project demonstration", 6, { projectId: "sample-fyp", priority: 1, time: "10:00" }),
    task("Mock interview", 8, { projectId: "sample-career", time: "16:00" }),
    task("Operating systems exam", 12, { projectId: "sample-study", priority: 1, time: "09:00" }),
    task("Renew library books", 15, { projectId: "sample-personal", priority: 3 }),
    task("Learn the basics of Kubernetes", null, { projectId: "sample-career", priority: 3 }),
    task("Ideas for a weekend trip", null, { projectId: "sample-personal" }),
  ];

  const sessions: FocusSession[] = [];
  for (let ago = 170; ago >= 0; ago--) {
    const day = addDays(today, -ago);
    const dice = (ago * 7919 + 31) % 97; // fixed pattern, so every demo looks the same
    const quiet = weekday(day) === 0 || weekday(day) === 6;
    let count = dice % (quiet ? 2 : 4) + (ago < 45 && !quiet ? 1 : 0);
    if (ago <= 9) count = Math.max(count, 1);
    if (ago === 0) count = 2;
    for (let i = 0; i < count; i++) {
      const [title, projectId] = HISTORY[(ago * 3 + i * 7) % HISTORY.length];
      tasks.push(
        task(title, -ago + (dice % 9 === 0 ? -1 : 0), {
          projectId,
          status: "done",
          createdAt: at(addDays(day, -2), 9),
          completedAt: at(day, 9 + i * 2),
        }),
      );
    }
    if (!quiet && dice % 3 !== 0) {
      sessions.push({ id: `sample-focus-${ago}`, taskId: null, date: day, minutes: 25 * (1 + (dice % 3)) });
    }
  }

  return { version: 1, tasks, projects: PROJECTS, sessions, timer: null, welcomed: true };
}
