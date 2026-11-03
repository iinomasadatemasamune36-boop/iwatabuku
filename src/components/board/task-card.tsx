"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CardLabel } from "@/components/board/card-label";
import { DueBadge } from "@/components/board/due-badge";
import type { TaskCard as TaskCardType } from "@/shared/types";
import { cn } from "@/lib/utils";

type TaskCardProps = {
  card: TaskCardType;
  onOpen: (cardId: string) => void;
};

function CardBody({ card }: { card: TaskCardType }) {
  return (
    <>
      {card.label ? <CardLabel color={card.label} className="mb-2" /> : null}
      <p className="text-sm font-medium leading-snug text-slate-800">{card.title}</p>
      {card.description ? (
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {card.description}
        </p>
      ) : null}
      {card.dueDate ? <DueBadge dueDate={card.dueDate} className="mt-2" /> : null}
    </>
  );
}

export function TaskCard({ card, onOpen }: TaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: card.id,
    data: { type: "card", cardId: card.id },
  });

  return (
    <button
      type="button"
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      data-card-open={card.id}
      {...attributes}
      {...listeners}
      onClick={() => {
        if (!isDragging) onOpen(card.id);
      }}
      className={cn(
        "w-full cursor-grab touch-none rounded-xl border border-white/70 bg-white px-3 py-2.5 text-left shadow-sm transition active:cursor-grabbing",
        "motion-safe:hover:-translate-y-0.5 hover:shadow-md",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80",
        isDragging && "z-20 opacity-30 ring-2 ring-amber-300/50",
      )}
      aria-label={`${card.title}（ドラッグで移動、クリックで編集）`}
    >
      <CardBody card={card} />
    </button>
  );
}

export function TaskCardOverlay({ card }: { card: TaskCardType }) {
  return (
    <div className="w-[272px] rotate-2 cursor-grabbing rounded-xl border border-white bg-white px-3 py-2.5 shadow-2xl ring-2 ring-amber-300/70">
      <CardBody card={card} />
    </div>
  );
}
