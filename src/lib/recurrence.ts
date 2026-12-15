import { addDays, addMonths, weekday } from "./dates.ts";
import type { Repeat } from "./types.ts";

function step(key: string, repeat: Repeat): string {
  switch (repeat.unit) {
    case "day":
      return addDays(key, 1);
    case "week":
      return addDays(key, 7);
    case "month":
      return addMonths(key, 1, repeat.day);
    case "weekday": {
      let next = addDays(key, 1);
      while (weekday(next) === 0 || weekday(next) === 6) next = addDays(next, 1);
      return next;
    }
  }
}

/** Next occurrence after both the due date and today, so overdue tasks do not pile up. */
export function nextDue(due: string, repeat: Repeat, today: string): string {
  let next = step(due, repeat);
  while (next <= today) next = step(next, repeat);
  return next;
}

export function repeatLabel(repeat: Repeat): string {
  return { day: "Every day", weekday: "Every weekday", week: "Every week", month: "Every month" }[repeat.unit];
}
