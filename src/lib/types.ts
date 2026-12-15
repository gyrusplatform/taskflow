export type Status = "todo" | "doing" | "done";
export type Priority = 1 | 2 | 3 | 4; // 4 = none
export type RepeatUnit = "day" | "weekday" | "week" | "month";

export interface Repeat {
  unit: RepeatUnit;
  /** Day of month a monthly task is anchored to, so Jan 31 -> Feb 28 -> Mar 31. */
  day?: number;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes: string;
  status: Status;
  priority: Priority;
  /** Local calendar date, YYYY-MM-DD. */
  due: string | null;
  /** Local time, HH:MM. */
  time: string | null;
  projectId: string | null;
  repeat: Repeat | null;
  subtasks: Subtask[];
  createdAt: string;
  completedAt: string | null;
  /** Manual position on the board. */
  order: number;
  /** The occurrence created when this repeating task was completed. */
  nextId: string | null;
}

export interface Project {
  id: string;
  name: string;
  color: string;
}

export interface FocusSession {
  id: string;
  taskId: string | null;
  date: string;
  minutes: number;
}

export interface Timer {
  taskId: string | null;
  /** Epoch ms when the session ends; null while paused. */
  endsAt: number | null;
  remainingMs: number;
  totalMs: number;
}

export interface State {
  version: 1;
  tasks: Task[];
  projects: Project[];
  sessions: FocusSession[];
  timer: Timer | null;
  welcomed: boolean;
}

export const EMPTY_STATE: State = {
  version: 1,
  tasks: [],
  projects: [],
  sessions: [],
  timer: null,
  welcomed: false,
};

/** Colour-blind safe as a set. Two are pale on white, so a project name always accompanies its colour. */
export const PROJECT_COLORS = [
  "#338ced",
  "#e76624",
  "#00a888",
  "#d28e05",
  "#e24d8b",
  "#0aac23",
  "#9887ef",
  "#eb6263",
];
