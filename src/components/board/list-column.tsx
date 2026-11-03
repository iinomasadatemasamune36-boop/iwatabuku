"use client";

import { useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { TaskCard } from "@/components/board/task-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LIMITS } from "@/shared/limits";
import type { TaskCard as TaskCardType, TaskList } from "@/shared/types";
import { cn } from "@/lib/utils";

type ListColumnProps = {
  list: TaskList;
  cards: TaskCardType[];
  onAddCard: (listId: string, title: string) => void;
  onOpenCard: (cardId: string) => void;
};

export function ListColumn({
  list,
  cards,
  onAddCard,
  onOpenCard,
}: ListColumnProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const { setNodeRef, isOver } = useDroppable({
    id: list.id,
    data: { type: "list", listId: list.id },
  });

  function commit() {
    const title = draft.trim();
    if (title) onAddCard(list.id, title);
    setDraft("");
    setIsAdding(false);
  }

  return (
    <section
      aria-label={`リスト ${list.title}`}
      className={cn(
        "flex w-[min(85vw,292px)] shrink-0 flex-col rounded-2xl border border-white/25 bg-white/18 p-2.5 backdrop-blur-md transition motion-safe:transition",
        isOver && "bg-white/28 ring-2 ring-amber-300/50",
      )}
    >
      <header className="mb-2 px-2 pt-1">
        <h2 className="text-sm font-semibold text-white">{list.title}</h2>
        <p className="text-[11px] text-white/70">{cards.length} 枚</p>
      </header>

      <div
        ref={setNodeRef}
        className="flex max-h-[calc(100vh-14rem)] min-h-16 flex-col gap-2 overflow-y-auto px-0.5 pb-1"
      >
        <SortableContext
          id={list.id}
          items={list.cardIds}
          strategy={verticalListSortingStrategy}
        >
          {cards.map((card) => (
            <TaskCard key={card.id} card={card} onOpen={onOpenCard} />
          ))}
        </SortableContext>
        {cards.length === 0 && !isAdding ? (
          <p className="rounded-xl border border-dashed border-white/30 px-3 py-8 text-center text-xs text-white/65">
            ここにドロップ
          </p>
        ) : null}
      </div>

      <div className="mt-2 px-0.5">
        {isAdding ? (
          <div className="space-y-2 rounded-xl bg-white/95 p-2">
            <Input
              value={draft}
              maxLength={LIMITS.cardTitle}
              onChange={(e) =>
                setDraft(e.target.value.slice(0, LIMITS.cardTitle))
              }
              placeholder="カードのタイトル"
              aria-label={`${list.title} に追加するカード名`}
              onKeyDown={(e) => {
                if (e.key === "Enter") commit();
                if (e.key === "Escape") {
                  setDraft("");
                  setIsAdding(false);
                }
              }}
              autoFocus
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={commit}>
                追加
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsAdding(false)}
              >
                キャンセル
              </Button>
            </div>
          </div>
        ) : (
          <Button
            variant="ghost"
            className="w-full justify-start text-white/85 hover:bg-white/15 hover:text-white"
            onClick={() => setIsAdding(true)}
          >
            <Plus data-icon="inline-start" />
            カードを追加
          </Button>
        )}
      </div>
    </section>
  );
}
