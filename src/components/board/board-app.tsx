"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { ArrowDownAZ, Plus, RotateCcw, Sparkles } from "lucide-react";
import { CardDialog } from "@/components/board/card-dialog";
import { ListColumn } from "@/components/board/list-column";
import { TaskCardOverlay } from "@/components/board/task-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchBoard, putBoard, resetBoardApi } from "@/lib/api-client";
import {
  deleteCardFromBoard,
  moveCardOnBoard,
  sortBoardByWeekday,
} from "@/lib/board-dnd";
import { createEmptyList, createId } from "@/shared/id";
import { LIMITS } from "@/shared/limits";
import type { Board, TaskCard } from "@/shared/types";
import { cn } from "@/lib/utils";

const AUTO_WEEKDAY_KEY = "harbor-auto-weekday-sort";

export function BoardApp() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeCard, setActiveCard] = useState<TaskCard | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddingList, setIsAddingList] = useState(false);
  const [listDraft, setListDraft] = useState("");
  const [autoWeekdaySort, setAutoWeekdaySort] = useState(false);
  /** 最後にサーバーと一致したボード（保存失敗時のロールバック用） */
  const committedRef = useRef<Board | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 160, tolerance: 8 },
    }),
  );

  const persist = useCallback(
    async (next: Board, options?: { skipAutoSort?: boolean }) => {
      const payload =
        autoWeekdaySort && !options?.skipAutoSort
          ? sortBoardByWeekday(next)
          : next;
      const rollback = committedRef.current;
      setBoard(payload);
      setSaving(true);
      setError(null);
      try {
        const saved = await putBoard(payload);
        const nextBoard =
          autoWeekdaySort && !options?.skipAutoSort
            ? sortBoardByWeekday(saved)
            : saved;
        committedRef.current = nextBoard;
        setBoard(nextBoard);
      } catch (err) {
        if (rollback) setBoard(rollback);
        setError(err instanceof Error ? err.message : "保存に失敗しました");
      } finally {
        setSaving(false);
      }
    },
    [autoWeekdaySort],
  );

  useEffect(() => {
    try {
      setAutoWeekdaySort(window.localStorage.getItem(AUTO_WEEKDAY_KEY) === "1");
    } catch {
      setAutoWeekdaySort(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchBoard()
      .then(async (data) => {
        if (cancelled) return;
        const preferAuto =
          typeof window !== "undefined" &&
          window.localStorage.getItem(AUTO_WEEKDAY_KEY) === "1";
        if (preferAuto) {
          const sorted = sortBoardByWeekday(data);
          setBoard(sorted);
          try {
            const saved = await putBoard(sorted);
            if (!cancelled) {
              committedRef.current = saved;
              setBoard(saved);
            }
          } catch {
            if (!cancelled) committedRef.current = sorted;
            /* 表示だけ曜日順のまま */
          }
        } else {
          committedRef.current = data;
          setBoard(data);
        }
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
      <div
        className="flex min-h-screen items-center justify-center bg-[#0a5c6e] text-white"
        role="status"
        aria-live="polite"
      >
        サーバーからボードを読み込み中…
      </div>
    );
  }

  if (!board) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#0a5c6e] text-white"
        role="alert"
      >
        <p>読み込みエラー: {error}</p>
        <Button onClick={() => window.location.reload()}>再読み込み</Button>
      </div>
    );
  }

  const editing = editingId ? board.cards[editingId] : null;

  function handleDragStart(event: DragStartEvent) {
    if (!board) return;
    setActiveCard(board.cards[String(event.active.id)] ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);

    setBoard((current) => {
      if (!current) return current;
      return moveCardOnBoard(current, activeId, overId) ?? current;
    });
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveCard(null);

    let snapshot: Board | null = null;
    setBoard((current) => {
      if (!current) return current;
      const next = over
        ? (moveCardOnBoard(current, String(active.id), String(over.id)) ??
          current)
        : current;
      snapshot = next;
      return next;
    });

    if (snapshot) await persist(snapshot);
  }

  function handleDragCancel() {
    setActiveCard(null);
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
            {autoWeekdaySort ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/90 px-2 py-0.5 text-[11px] font-medium text-stone-900">
                <Sparkles className="size-3" />
                自動で曜日順
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] text-white">
                カードをドラッグして移動
              </span>
            )}
            <span className="sr-only" aria-live="polite">
              {saving ? "保存中" : error ? `エラー: ${error}` : "待機中"}
            </span>
            {saving ? (
              <span className="text-[11px] text-amber-100" aria-hidden>
                保存中…
              </span>
            ) : null}
            {error ? (
              <span className="text-[11px] text-red-200" role="alert">
                エラー: {error}
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className={cn(
              "border-white/30 text-white hover:text-white",
              autoWeekdaySort
                ? "bg-amber-400/90 text-stone-900 hover:bg-amber-300 hover:text-stone-900"
                : "bg-white/10 hover:bg-white/20",
            )}
            title="ONにすると、保存・移動のたびに月曜始まりの曜日順へ自動整理します"
            onClick={() => {
              const next = !autoWeekdaySort;
              setAutoWeekdaySort(next);
              try {
                window.localStorage.setItem(AUTO_WEEKDAY_KEY, next ? "1" : "0");
              } catch {
                /* ignore */
              }
              if (next) {
                void persist(sortBoardByWeekday(board));
              }
            }}
          >
            <Sparkles data-icon="inline-start" />
            自動整理 {autoWeekdaySort ? "ON" : "OFF"}
          </Button>
          <Button
            variant="outline"
            className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            title="今すぐ各リスト内を月曜始まりの曜日順に並べ替えます"
            onClick={() => {
              void persist(sortBoardByWeekday(board), { skipAutoSort: false });
            }}
          >
            <ArrowDownAZ data-icon="inline-start" />
            今すぐ曜日順
          </Button>
          <Button
            variant="outline"
            className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
            onClick={async () => {
              setSaving(true);
              try {
                const reset = await resetBoardApi();
                const next =
                  autoWeekdaySort ? sortBoardByWeekday(reset) : reset;
                if (autoWeekdaySort) {
                  const saved = await putBoard(next);
                  committedRef.current = saved;
                  setBoard(saved);
                } else {
                  committedRef.current = next;
                  setBoard(next);
                }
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
        </div>
      </header>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <main
          id="main-board"
          className="relative z-10 flex flex-1 gap-3 overflow-x-auto overflow-y-hidden px-3 py-4 sm:px-6 sm:py-5"
          aria-label="カンバンボード"
        >
          {board.lists.map((list) => (
            <ListColumn
              key={list.id}
              list={list}
              cards={list.cardIds
                .map((id) => board.cards[id])
                .filter(Boolean)}
              onOpenCard={setEditingId}
              onAddCard={async (listId, title) => {
                const trimmed = title.trim().slice(0, LIMITS.cardTitle);
                if (!trimmed) return;
                if (Object.keys(board.cards).length >= LIMITS.maxCards) {
                  setError(`カードは最大 ${LIMITS.maxCards} 枚までです`);
                  return;
                }
                const cardId = createId("card");
                await persist({
                  ...board,
                  cards: {
                    ...board.cards,
                    [cardId]: {
                      id: cardId,
                      title: trimmed,
                      description: "",
                    },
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
                  onChange={(e) =>
                    setListDraft(e.target.value.slice(0, LIMITS.listTitle))
                  }
                  placeholder="リスト名"
                  maxLength={LIMITS.listTitle}
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const title = listDraft.trim();
                      if (!title) return;
                      if (board.lists.length >= LIMITS.maxLists) {
                        setError(`リストは最大 ${LIMITS.maxLists} 個までです`);
                        return;
                      }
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
                      if (board.lists.length >= LIMITS.maxLists) {
                        setError(`リストは最大 ${LIMITS.maxLists} 個までです`);
                        return;
                      }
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
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsAddingList(false)}
                  >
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
            void persist(deleteCardFromBoard(board, cardId));
          }}
        />
      ) : null}
    </div>
  );
}
