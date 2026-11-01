export type DueStatus = "none" | "upcoming" | "today" | "overdue";

export function toDateInputValue(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDueDate(dueDate?: string): Date | null {
  if (!dueDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dueDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function getDueStatus(dueDate?: string, now = new Date()): DueStatus {
  const due = parseDueDate(dueDate);
  if (!due) return "none";
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(due.getFullYear(), due.getMonth(), due.getDate());
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
  );
  if (diffDays < 0) return "overdue";
  if (diffDays === 0) return "today";
  return "upcoming";
}

export function formatDueDateLabel(dueDate?: string): string | null {
  const due = parseDueDate(dueDate);
  if (!due) return null;
  return new Intl.DateTimeFormat("ja-JP", {
    month: "short",
    day: "numeric",
    weekday: "short",
  }).format(due);
}

/** 月曜始まり: 月=0 … 日=6。期日なしは null */
export function getMondayFirstWeekdayIndex(dueDate?: string): number | null {
  const due = parseDueDate(dueDate);
  if (!due) return null;
  // JS: 日=0 … 土=6 → 月=0 … 日=6
  return (due.getDay() + 6) % 7;
}

export const WEEKDAY_LABELS_MON_FIRST = [
  "月",
  "火",
  "水",
  "木",
  "金",
  "土",
  "日",
] as const;
