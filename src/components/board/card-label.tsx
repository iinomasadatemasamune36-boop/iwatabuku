import type { LabelColor } from "@/shared/types";
import { cn } from "@/lib/utils";

const LABEL_STYLES: Record<LabelColor, string> = {
  sky: "bg-sky-400",
  mint: "bg-emerald-400",
  amber: "bg-amber-400",
  rose: "bg-rose-400",
  slate: "bg-slate-400",
};

export function CardLabel({
  color,
  className,
}: {
  color: LabelColor;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-block h-1.5 w-10 rounded-full",
        LABEL_STYLES[color],
        className,
      )}
      aria-hidden
    />
  );
}
