// Dates are plain local "YYYY-MM-DD" strings. They sort as text and never shift
// with the timezone, unlike Date.toISOString().

export function toKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${String(d.getFullYear()).padStart(4, "0")}-${m}-${day}`;
}

/** Noon avoids landing on the wrong day around daylight-saving changes. */
export function fromKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}

export function isDateKey(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && toKey(fromKey(v)) === v;
}

export function isTime(v: unknown): v is string {
  return typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

export function addDays(key: string, n: number): string {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

/** Moves by whole months, clamping to the last day of shorter months. */
export function addMonths(key: string, n: number, anchorDay?: number): string {
  const d = fromKey(key);
  const day = anchorDay ?? d.getDate();
  const first = new Date(d.getFullYear(), d.getMonth() + n, 1, 12);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0, 12).getDate();
  first.setDate(Math.min(day, last));
  return toKey(first);
}

export function diffDays(a: string, b: string): number {
  return Math.round((fromKey(a).getTime() - fromKey(b).getTime()) / 86_400_000);
}

/** 0 = Sunday. */
export function weekday(key: string): number {
  return fromKey(key).getDay();
}

/** Monday of the week containing the date. */
export function startOfWeek(key: string): string {
  return addDays(key, -((weekday(key) + 6) % 7));
}

/** Six Monday-first weeks covering the month of the given date. */
export function monthGrid(key: string): string[] {
  const start = startOfWeek(key.slice(0, 8) + "01");
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

export function format(key: string, opts: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", opts).format(fromKey(key));
}

export function formatRelative(key: string, today: string): string {
  const n = diffDays(key, today);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  if (n > 1 && n < 7) return format(key, { weekday: "long" });
  const sameYear = key.slice(0, 4) === today.slice(0, 4);
  return format(key, { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
}

export function formatMinutes(min: number): string {
  if (min < 60) return `${min}m`;
  const m = min % 60;
  return m ? `${Math.floor(min / 60)}h ${m}m` : `${min / 60}h`;
}
