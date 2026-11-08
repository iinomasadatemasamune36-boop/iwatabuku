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

function readAutoWeekdayPreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(AUTO_WEEKDAY_KEY) === "1";
  } catch {
    return false;
  }
}

export function BoardApp() {
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeCard, setActiveCard] = useState<TaskCard | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isAddingList, setIsAddingList] = useState(false);
  const [listDraft, setListDraft] = useState("");
  const [autoWeekdaySort, setAutoWeekdaySort] = useState(
    readAutoWeekdayPreference,
  );
  /** 最後にサーバーと一致したボード（保存失敗時のロールバック用） */
  const committedRef = useRef<Board | null>(null);
  /** 最新ボード（イベントハンドラの stale closure 回避） */
  const boardRef = useRef<Board | null>(null);
  /** ドラッグ開始時点のボード（キャンセル時に戻す） */
  const dragOriginRef = useRef<Board | null>(null);
  /** 保存を直列化し、同時 PUT のロールバック競合を防ぐ */
  const persistChainRef = useRef(Promise.resolve());
  const autoSortRef = useRef(autoWeekdaySort);

  useEffect(() => {
    boardRef.current = board;
  }, [board]);

  useEffect(() => {
    autoSortRef.current = autoWeekdaySort;
  }, [autoWeekdaySort]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 160, tolerance: 8 },
    }),
  );

  const persist = useCallback((next: Board, options?: { skipAutoSort?: boolean }) => {
    const run = async () => {
      const preferAuto = autoSortRef.current && !options?.skipAutoSort;
      const payload = preferAuto ? sortBoardByWeekday(next) : next;
      const rollback = committedRef.current;
      boardRef.current = payload;
      setBoard(payload);
      setSaving(true);
      setError(null);
      try {
        const saved = await putBoard(payload);
        const nextBoard = preferAuto ? sortBoardByWeekday(saved) : saved;
        committedRef.current = nextBoard;
        boardRef.current = nextBoard;
        setBoard(nextBoard);
      } catch (err) {
        if (rollback) {
          boardRef.current = rollback;
          setBoard(rollback);
        }
        setError(err instanceof Error ? err.message : "保存に失敗しました");
      } finally {
        setSaving(false);
      }
    };

    const queued = persistChainRef.current.then(run, run);
    persistChainRef.current = queued.then(
      () => undefined,
      () => undefined,
    );
    return queued;
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchBoard()
      .then(async (data) => {
        if (cancelled) return;
        const preferAuto = readAutoWeekdayPreference();
        if (preferAuto) {
          const sorted = sortBoardByWeekday(data);
          boardRef.current = sorted;
          setBoard(sorted);
          try {
            const saved = await putBoard(sorted);
            if (!cancelled) {
              committedRef.current = saved;
              boardRef.current = saved;
              setBoard(saved);
            }
          } catch {
            if (!cancelled) committedRef.current = sorted;
            /* 表示だけ曜日順のまま */
          }
        } else {
          committedRef.current = data;
          boardRef.current = data;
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
    const current = boardRef.current;
    if (!current) return;
    dragOriginRef.current = current;
    setActiveCard(current.cards[String(event.active.id)] ?? null);
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);

    setBoard((current) => {
      if (!current) return current;
      const next = moveCardOnBoard(current, activeId, overId) ?? current;
      boardRef.current = next;
      return next;
    });
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveCard(null);
    dragOriginRef.current = null;

    const current = boardRef.current;
    if (!current) return;

    const next = over
      ? (moveCardOnBoard(current, String(active.id), String(over.id)) ?? current)
      : current;
    boardRef.current = next;
    setBoard(next);
    await persist(next);
  }

  function handleDragCancel() {
    setActiveCard(null);
    const origin = dragOriginRef.current;
    dragOriginRef.current = null;
    if (origin) {
      boardRef.current = origin;
      setBoard(origin);
    }
  }

  function applyWithLatest(updater: (current: Board) => Board | null) {
    const current = boardRef.current;
    if (!current) return;
    const next = updater(current);
    if (!next) return;
    void persist(next);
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
            岩田亮　treoil風課題
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-teal-50/85">
            <span>Harbor · {board.title}</span>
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
              autoSortRef.current = next;
              try {
                window.localStorage.setItem(AUTO_WEEKDAY_KEY, next ? "1" : "0");
              } catch {
                /* ignore */
              }
              if (next && boardRef.current) {
                void persist(sortBoardByWeekday(boardRef.current));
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
              if (!boardRef.current) return;
              void persist(sortBoardByWeekday(boardRef.current), {
                skipAutoSort: false,
              });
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
                const next = autoSortRef.current
                  ? sortBoardByWeekday(reset)
                  : reset;
                if (autoSortRef.current) {
                  const saved = await putBoard(next);
                  committedRef.current = saved;
                  boardRef.current = saved;
                  setBoard(saved);
                } else {
                  committedRef.current = next;
                  boardRef.current = next;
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
              onAddCard={(listId, title) => {
                const trimmed = title.trim().slice(0, LIMITS.cardTitle);
                if (!trimmed) return;
                applyWithLatest((current) => {
                  if (Object.keys(current.cards).length >= LIMITS.maxCards) {
                    setError(`カードは最大 ${LIMITS.maxCards} 枚までです`);
                    return null;
                  }
                  const cardId = createId("card");
                  return {
                    ...current,
                    cards: {
                      ...current.cards,
                      [cardId]: {
                        id: cardId,
                        title: trimmed,
                        description: "",
                      },
                    },
                    lists: current.lists.map((item) =>
                      item.id === listId
                        ? { ...item, cardIds: [...item.cardIds, cardId] }
                        : item,
                    ),
                  };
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
                      applyWithLatest((current) => {
                        if (current.lists.length >= LIMITS.maxLists) {
                          setError(
                            `リストは最大 ${LIMITS.maxLists} 個までです`,
                          );
                          return null;
                        }
                        setListDraft("");
                        setIsAddingList(false);
                        return {
                          ...current,
                          lists: [...current.lists, createEmptyList(title)],
                        };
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
                      applyWithLatest((current) => {
                        if (current.lists.length >= LIMITS.maxLists) {
                          setError(
                            `リストは最大 ${LIMITS.maxLists} 個までです`,
                          );
                          return null;
                        }
                        setListDraft("");
                        setIsAddingList(false);
                        return {
                          ...current,
                          lists: [...current.lists, createEmptyList(title)],
                        };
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
            applyWithLatest((current) => ({
              ...current,
              cards: { ...current.cards, [card.id]: card },
            }));
          }}
          onDelete={(cardId) => {
            applyWithLatest((current) => deleteCardFromBoard(current, cardId));
          }}
        />
      ) : null}
    </div>
  );
}
