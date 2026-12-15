import { addDays, addMonths, isDateKey, toKey, weekday } from "./dates.ts";
import type { Priority, Repeat } from "./types.ts";

export interface ParsedTask {
  title: string;
  due: string | null;
  time: string | null;
  priority: Priority;
  project: string | null;
  repeat: Repeat | null;
}

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DAY_FULL = DAYS.join("|");
const DAY_ANY = `${DAY_FULL}|sun|mon|tues|tue|wed|thurs|thur|thu|fri|sat`;
const MONTH =
  "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";

const dayIndex = (name: string) => DAYS.findIndex((d) => d.startsWith(name.toLowerCase().slice(0, 3)));

/** The next given weekday, strictly after today. */
function upcoming(today: string, day: number): string {
  return addDays(today, (day - weekday(today) + 7) % 7 || 7);
}

/**
 * Reads details out of a typed line, such as
 * "Submit report tomorrow 5pm #FYP p1 every week".
 * Text in "double quotes" is always kept as written.
 */
export function parseTask(input: string, now: Date): ParsedTask {
  const today = toKey(now);
  const quoted: string[] = [];
  let text = ` ${input.replace(/"([^"]+)"/g, (_, q: string) => `\u0000${quoted.push(q) - 1}\u0000`)} `;

  let due: string | null = null;
  let time: string | null = null;
  let priority: Priority = 4;
  let project: string | null = null;
  let repeat: Repeat | null = null;

  /** Applies the first whole-word match; the handler returns false to leave the text alone. */
  const take = (pattern: string, handle: (m: RegExpExecArray) => boolean | void) => {
    const m = new RegExp(`(?<=\\s)(?:${pattern})(?=[\\s,.!?])`, "i").exec(text);
    if (!m || handle(m) === false) return;
    text = text.slice(0, m.index) + text.slice(m.index + m[0].length);
  };
  const takeDate = (pattern: string, handle: (m: RegExpExecArray) => string | null) =>
    take(pattern, (m) => {
      if (due) return false;
      const d = handle(m);
      if (!d) return false;
      due = d;
    });

  take("p([1-4])", (m) => {
    priority = Number(m[1]) as Priority;
  });
  take("#([\\p{L}\\p{N}_-]+)".replace("\\p{L}\\p{N}", "a-z0-9\\u00c0-\\uffff"), (m) => {
    project = m[1];
  });

  take(`every (day|weekday|week|month|${DAY_ANY})`, (m) => {
    const word = m[1].toLowerCase();
    if (word === "day" || word === "weekday" || word === "week" || word === "month") {
      repeat = { unit: word };
    } else {
      repeat = { unit: "week" };
      const day = dayIndex(word);
      due = weekday(today) === day ? today : upcoming(today, day);
    }
  });

  takeDate("(?:by |on |due )?(\\d{4}-\\d{2}-\\d{2})", (m) => (isDateKey(m[1]) ? m[1] : null));
  takeDate("(?:by |due )?(today|tonight)", () => today);
  takeDate("(?:by |due )?(?:tomorrow|tmr|tmrw)", () => addDays(today, 1));
  takeDate("in (\\d{1,3}|an?) (day|week|month)s?", (m) => {
    const n = /^\d/.test(m[1]) ? Number(m[1]) : 1;
    const unit = m[2].toLowerCase();
    return unit === "month" ? addMonths(today, n) : addDays(today, unit === "week" ? n * 7 : n);
  });
  takeDate("next week", () => upcoming(today, 1));
  takeDate("next month", () => addMonths(today.slice(0, 8) + "01", 1));

  const monthDay = (day: string, month: string) => {
    const m = MONTHS.indexOf(month.toLowerCase().slice(0, 3)) + 1;
    const key = (y: number) => `${y}-${String(m).padStart(2, "0")}-${day.padStart(2, "0")}`;
    const year = now.getFullYear();
    const pick = key(year) >= today ? key(year) : key(year + 1);
    return isDateKey(pick) ? pick : null;
  };
  takeDate(`(?:by |on |due )?(\\d{1,2})(?:st|nd|rd|th)? (${MONTH})`, (m) => monthDay(m[1], m[2]));
  takeDate(`(?:by |on |due )?(${MONTH}) (\\d{1,2})(?:st|nd|rd|th)?`, (m) => monthDay(m[2], m[1]));

  // Short names ("sat", "sun") need a lead-in word, so "Buy sun cream" stays intact.
  takeDate(`(?:on|by|due|this|next) (${DAY_ANY})`, (m) => upcoming(today, dayIndex(m[1])));
  takeDate(`(${DAY_FULL})`, (m) => upcoming(today, dayIndex(m[1])));

  take("(?:at |by )?(\\d{1,2})(?::([0-5]\\d))? ?(am|pm)", (m) => {
    const h = Number(m[1]);
    if (h < 1 || h > 12) return false;
    const hour = (h % 12) + (m[3].toLowerCase() === "pm" ? 12 : 0);
    time = `${String(hour).padStart(2, "0")}:${m[2] ?? "00"}`;
  });
  if (!time) {
    take("(?:at |by )?([01]?\\d|2[0-3]):([0-5]\\d)", (m) => {
      time = `${m[1].padStart(2, "0")}:${m[2]}`;
    });
  }

  if (time && !due) {
    const current = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    due = (time as string) > current ? today : addDays(today, 1);
  }
  if (repeat && !due) {
    const unit = (repeat as Repeat).unit;
    const day = weekday(today);
    due = unit === "weekday" && (day === 0 || day === 6) ? upcoming(today, 1) : today;
  }
  if (repeat && due && (repeat as Repeat).unit === "month") {
    repeat = { unit: "month", day: Number((due as string).slice(8)) };
  }

  const title = text
    .replace(/\u0000(\d+)\u0000/g, (_, i: string) => quoted[Number(i)])
    .replace(/\s+/g, " ")
    .replace(/\s+([,.!?])/g, "$1")
    .trim();

  return { title, due, time, priority, project, repeat };
}

/** "#final-year" matches a project called "Final Year". */
export function projectSlug(name: string): string {
  return name.toLowerCase().replace(/[\s_-]+/g, "");
}

/** Matches a typed #tag by full name, then by initials: "#fyp" finds "Final Year Project". */
export function matchProject<T extends { name: string }>(tag: string, projects: T[]): T | undefined {
  const slug = projectSlug(tag);
  const initials = (name: string) =>
    name.split(/[\s_-]+/).map((w) => w[0] ?? "").join("").toLowerCase();
  return (
    projects.find((p) => projectSlug(p.name) === slug) ??
    (slug.length > 1 ? projects.find((p) => initials(p.name) === slug) : undefined)
  );
}
