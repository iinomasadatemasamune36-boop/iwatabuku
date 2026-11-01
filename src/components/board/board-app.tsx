"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { Plus, RotateCcw, Server } from "lucide-react";
import { CardDialog } from "@/components/board/card-dialog";
import { ListColumn } from "@/components/board/list-column";
import { TaskCardOverlay } from "@/components/board/task-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchBoard, putBoard, resetBoardApi } from "@/lib/api-client";
import { createEmptyList, createId } from "@/shared/id";
import type { Board, TaskCard } from "@/shared/types";

function findListIdByCardId(board: Board, cardId: string) {
  return board.lists.find((list) => list.cardIds.includes(cardId))?.id ?? null;
}

export function BoardApp() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeCard, setActiveCard] = useState<TaskCard | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddingList, setIsAddingList] = useState(false);
  const [listDraft, setListDraft] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const persist = useCallback(async (next: Board) => {
    setBoard(next);
    setSaving(true);
    setError(null);
    try {
      const saved = await putBoard(next);
      setBoard(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存に失敗しました");
    } finally {
      setSaving(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchBoard()
      .then((data) => {
        if (!cancelled) setBoard(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "読み込みに失敗しました");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!board && !error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0a5c6e] text-white">
        サーバーからボードを読み込み中…
      </div>
    );
  }

  if (!board) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0a5c6e] text-white">
        <p>読み込みエラー: {error}</p>
        <Button onClick={() => window.location.reload()}>再読み込み</Button>
      </div>
    );
  }

  const editing = editingId ? board.cards[editingId] : null;

  function handleDragStart(event: DragStartEvent) {
    setActiveCard(board!.cards[String(event.active.id)] ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over || !board) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId) return;

    const activeListId = findListIdByCardId(board, activeId);
    const overListId =
      findListIdByCardId(board, overId) ??
      (board.lists.some((l) => l.id === overId) ? overId : null);
    if (!activeListId || !overListId || activeListId === overListId) return;

    const source = board.lists.find((l) => l.id === activeListId)!;
    const target = board.lists.find((l) => l.id === overListId)!;
    const overIndex = target.cardIds.indexOf(overId);
    const insertIndex = overIndex >= 0 ? overIndex : target.cardIds.length;

    setBoard({
      ...board,
      lists: board.lists.map((list) => {
        if (list.id === activeListId) {
          return { ...list, cardIds: list.cardIds.filter((id) => id !== activeId) };
        }
        if (list.id === overListId) {
          if (list.cardIds.includes(activeId)) return list;
          const nextIds = [...list.cardIds];
          nextIds.splice(insertIndex, 0, activeId);
          return { ...list, cardIds: nextIds };
        }
        return list;
      }),
    });
    void source;
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveCard(null);
    if (!over || !board) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const activeListId = findListIdByCardId(board, activeId);
    const overListId =
      findListIdByCardId(board, overId) ??
      (board.lists.some((l) => l.id === overId) ? overId : null);
    if (!activeListId || !overListId) {
      await persist(board);
      return;
    }

    let next = board;
    if (activeListId === overListId) {
      const list = board.lists.find((l) => l.id === activeListId)!;
      const oldIndex = list.cardIds.indexOf(activeId);
      const newIndex =
        overId === overListId
          ? list.cardIds.length - 1
          : list.cardIds.indexOf(overId);
      if (oldIndex >= 0 && newIndex >= 0 && oldIndex !== newIndex) {
        next = {
          ...board,
          lists: board.lists.map((item) =>
            item.id === activeListId
              ? { ...item, cardIds: arrayMove(item.cardIds, oldIndex, newIndex) }
              : item,
          ),
        };
      }
    }
    await persist(next);
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(56,189,248,0.35)_0%,transparent_42%),linear-gradient(155deg,#073b4c_0%,#0a5c6e_42%,#0f766e_100%)]"
      />

      <header className="relative z-10 flex flex-col gap-3 border-b border-white/15 bg-black/10 px-4 py-3 backdrop-blur-md sm:flex-row sm:items-center sm:px-6">
        <div className="min-w-0 flex-1">
          <p className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Harbor
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-teal-50/85">
            <span>{board.title}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] text-white">
              <Server className="size-3" />
              FE + BE 同時起動
            </span>
            {saving ? (
              <span className="text-[11px] text-amber-100">保存中…</span>
            ) : null}
            {error ? (
              <span className="text-[11px] text-red-200">エラー: {error}</span>
            ) : null}
          </p>
        </div>
        <Button
          variant="outline"
          className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
          onClick={async () => {
            setSaving(true);
            try {
              setBoard(await resetBoardApi());
            } catch (err) {
              setError(err instanceof Error ? err.message : "リセット失敗");
            } finally {
              setSaving(false);
            }
          }}
        >
          <RotateCcw data-icon="inline-start" />
          サンプルに戻す
        </Button>
      </header>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveCard(null)}
      >
        <main className="relative z-10 flex flex-1 gap-3 overflow-x-auto overflow-y-hidden px-3 py-4 sm:px-6 sm:py-5">
          {board.lists.map((list) => (
            <ListColumn
              key={list.id}
              list={list}
              cards={list.cardIds
                .map((id) => board.cards[id])
                .filter(Boolean)}
              onOpenCard={setEditingId}
              onAddCard={async (listId, title) => {
                const cardId = createId("card");
                await persist({
                  ...board,
                  cards: {
                    ...board.cards,
                    [cardId]: { id: cardId, title, description: "" },
                  },
                  lists: board.lists.map((item) =>
                    item.id === listId
                      ? { ...item, cardIds: [...item.cardIds, cardId] }
                      : item,
                  ),
                });
              }}
            />
          ))}

          <div className="w-[min(85vw,292px)] shrink-0">
            {isAddingList ? (
              <div className="rounded-2xl border border-white/25 bg-white/95 p-3">
                <Input
                  value={listDraft}
                  onChange={(e) => setListDraft(e.target.value)}
                  placeholder="リスト名"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const title = listDraft.trim();
                      if (!title) return;
                      void persist({
                        ...board,
                        lists: [...board.lists, createEmptyList(title)],
                      }).then(() => {
                        setListDraft("");
                        setIsAddingList(false);
                      });
                    }
                    if (e.key === "Escape") setIsAddingList(false);
                  }}
                />
                <div className="mt-2 flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      const title = listDraft.trim();
                      if (!title) return;
                      void persist({
                        ...board,
                        lists: [...board.lists, createEmptyList(title)],
                      }).then(() => {
                        setListDraft("");
                        setIsAddingList(false);
                      });
                    }}
                  >
                    追加
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setIsAddingList(false)}>
                    キャンセル
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant="ghost"
                className="h-12 w-full justify-start rounded-2xl border border-white/25 bg-white/15 text-white hover:bg-white/25"
                onClick={() => setIsAddingList(true)}
              >
                <Plus data-icon="inline-start" />
                リストを追加
              </Button>
            )}
          </div>
        </main>
        <DragOverlay dropAnimation={null}>
          {activeCard ? <TaskCardOverlay card={activeCard} /> : null}
        </DragOverlay>
      </DndContext>

      {editing ? (
        <CardDialog
          key={editing.id}
          card={editing}
          onClose={() => setEditingId(null)}
          onSave={(card) => {
            void persist({
              ...board,
              cards: { ...board.cards, [card.id]: card },
            });
          }}
          onDelete={(cardId) => {
            const nextCards = { ...board.cards };
            delete nextCards[cardId];
            void persist({
              ...board,
              cards: nextCards,
              lists: board.lists.map((list) => ({
                ...list,
                cardIds: list.cardIds.filter((id) => id !== cardId),
              })),
            });
          }}
        />
      ) : null}
    </div>
  );
}
