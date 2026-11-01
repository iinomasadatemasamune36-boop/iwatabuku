"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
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
  } = useSortable({ id: card.id, data: { type: "card", card } });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={cn(
        "group flex w-full items-start gap-1 rounded-xl border border-white/70 bg-white px-1.5 py-2 shadow-sm transition",
        "hover:-translate-y-0.5",
        isDragging && "z-20 scale-[1.02] opacity-90 ring-2 ring-amber-300/70",
      )}
    >
      <button
        type="button"
        className="mt-0.5 shrink-0 cursor-grab rounded-md p-1 text-slate-400 touch-none hover:bg-slate-100"
        aria-label="カードをドラッグ"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>
      <button
        type="button"
        data-card-open={card.id}
        onClick={() => onOpen(card.id)}
        className="min-w-0 flex-1 rounded-lg px-1.5 py-0.5 text-left"
      >
        <CardBody card={card} />
      </button>
    </div>
  );
}

export function TaskCardOverlay({ card }: { card: TaskCardType }) {
  return (
    <div className="flex w-[272px] rotate-2 items-start gap-1 rounded-xl border bg-white px-1.5 py-2 shadow-2xl ring-2 ring-amber-300/60">
      <div className="mt-0.5 p-1 text-slate-400">
        <GripVertical className="size-4" />
      </div>
      <div className="min-w-0 flex-1 px-1.5 py-0.5">
        <CardBody card={card} />
      </div>
    </div>
  );
}
