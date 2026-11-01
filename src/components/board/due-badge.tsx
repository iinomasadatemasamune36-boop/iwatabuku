import { CalendarClock } from "lucide-react";
import {
  formatDueDateLabel,
  getDueStatus,
  type DueStatus,
} from "@/shared/due-date";
import { cn } from "@/lib/utils";

const STATUS_STYLE: Record<Exclude<DueStatus, "none">, string> = {
  upcoming: "bg-slate-100 text-slate-600",
  today: "bg-slate-100 text-slate-700",
  overdue: "bg-red-100 text-red-700",
};

export function DueBadge({
  dueDate,
  className,
}: {
  dueDate?: string;
  className?: string;
}) {
  const status = getDueStatus(dueDate);
  const label = formatDueDateLabel(dueDate);
  if (status === "none" || !label) return null;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium",
        STATUS_STYLE[status],
        className,
      )}
    >
      <CalendarClock className="size-3 shrink-0" aria-hidden />
      {label}
      {status === "overdue" ? (
        <span className="font-semibold text-red-700">・期限切れ</span>
      ) : null}
      {status === "today" ? <span className="font-medium">・今日</span> : null}
    </span>
  );
}
