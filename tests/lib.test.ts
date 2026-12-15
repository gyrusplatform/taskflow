import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, addMonths, formatRelative, isDateKey, monthGrid } from "../src/lib/dates.ts";
import { matchProject, parseTask } from "../src/lib/parse-task.ts";
import { nextDue } from "../src/lib/recurrence.ts";
import { completionsByDay, heatmap, streaks } from "../src/lib/stats.ts";
import { readState } from "../src/lib/validate.ts";
import { sampleState } from "../src/lib/sample-data.ts";

const now = new Date(2026, 11, 16, 10, 0); // Wednesday 16 December 2026, 10:00
const parse = (s: string) => parseTask(s, now);

test("parses a full line", () => {
  assert.deepEqual(parse("Submit report tomorrow 5pm #FYP p1 every week"), {
    title: "Submit report",
    due: "2026-12-17",
    time: "17:00",
    priority: 1,
    project: "FYP",
    repeat: { unit: "week" },
  });
});

test("parses dates", () => {
  const cases: [string, string | null][] = [
    ["a today", "2026-12-16"],
    ["a friday", "2026-12-18"],
    ["a on fri", "2026-12-18"],
    ["a wednesday", "2026-12-23"],
    ["a next week", "2026-12-21"],
    ["a next month", "2027-01-01"],
    ["a in 3 days", "2026-12-19"],
    ["a in a week", "2026-12-23"],
    ["a 20 dec", "2026-12-20"],
    ["a January 5th", "2027-01-05"],
    ["a 2027-02-03", "2027-02-03"],
    ["a 31 feb", null],
    ["a 2026-02-31", null],
  ];
  for (const [input, due] of cases) assert.equal(parse(input).due, due, input);
});

test("parses times", () => {
  assert.equal(parse("a 12am").time, "00:00");
  assert.equal(parse("a 12pm").time, "12:00");
  assert.equal(parse("a at 5:30 pm").time, "17:30");
  assert.equal(parse("a 9:05").time, "09:05");
  assert.equal(parse("a 13pm").time, null);
  assert.equal(parse("a 11:00").due, "2026-12-16");
  assert.equal(parse("a 9:00").due, "2026-12-17", "a time already past means tomorrow");
});

test("leaves ordinary words alone", () => {
  for (const s of ["Buy sun cream", "Read chapter 5", "Email p10 team", "May review", "Check every box"]) {
    const p = parse(s);
    assert.equal(p.title, s);
    assert.equal(p.due, null, s);
    assert.equal(p.priority, 4);
  }
  assert.equal(parse('Watch "Friday Night Lights" tomorrow').title, "Watch Friday Night Lights");
  assert.equal(parse('Watch "Friday Night Lights" tomorrow').due, "2026-12-17");
});

test("repeats get a first date", () => {
  assert.equal(parse("Gym every day").due, "2026-12-16");
  assert.equal(parse("Gym every monday").due, "2026-12-21");
  assert.deepEqual(parse("Rent every month 31 dec").repeat, { unit: "month", day: 31 });
});

test("date arithmetic", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(isDateKey("2026-02-30"), false);
  assert.equal(formatRelative("2026-12-17", "2026-12-16"), "Tomorrow");
  const grid = monthGrid("2026-12-16");
  assert.equal(grid.length, 42);
  assert.equal(grid[0], "2026-11-30");
});

test("recurrence", () => {
  assert.equal(nextDue("2026-12-16", { unit: "day" }, "2026-12-16"), "2026-12-17");
  assert.equal(nextDue("2026-12-18", { unit: "weekday" }, "2026-12-18"), "2026-12-21");
  assert.equal(nextDue("2026-11-01", { unit: "week" }, "2026-12-16"), "2026-12-20", "skips missed weeks");
  assert.equal(nextDue("2027-02-28", { unit: "month", day: 31 }, "2027-02-28"), "2027-03-31", "keeps its anchor day");
});

test("streaks", () => {
  const days = new Map(["2026-12-10", "2026-12-11", "2026-12-12", "2026-12-14", "2026-12-15"].map((d) => [d, 1]));
  assert.deepEqual(streaks(days, "2026-12-16"), { current: 2, best: 3 });
  assert.deepEqual(streaks(days, "2026-12-17"), { current: 0, best: 3 });
  assert.deepEqual(streaks(new Map(), "2026-12-17"), { current: 0, best: 0 });
  assert.equal(heatmap(days, "2026-12-16").at(-1)![2].date, "2026-12-16");
});

test("validation repairs or rejects data", () => {
  assert.equal(readState(null), null);
  assert.equal(readState({ hello: 1 }), null);
  const s = readState({
    version: 1,
    tasks: [{ id: "a", title: "  ", due: "nope", priority: 9, projectId: "gone", status: "done" }, { id: "a" }, 5],
  })!;
  assert.equal(s.tasks.length, 1);
  assert.equal(s.tasks[0].title, "Untitled");
  assert.equal(s.tasks[0].due, null);
  assert.equal(s.tasks[0].projectId, null);
  assert.ok(s.tasks[0].completedAt);
});

test("sample data survives an export and import", () => {
  const s = sampleState(now);
  assert.deepEqual(readState(JSON.parse(JSON.stringify(s))), s);
  assert.ok(streaks(completionsByDay(s.tasks), "2026-12-16").current > 3);
});

test("project tags match by name or initials", () => {
  const projects = [{ name: "Final Year Project" }, { name: "Home" }];
  assert.equal(matchProject("FYP", projects), projects[0]);
  assert.equal(matchProject("final-year-project", projects), projects[0]);
  assert.equal(matchProject("h", projects), undefined);
});
