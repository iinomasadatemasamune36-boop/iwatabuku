import { arrayMove } from "@dnd-kit/sortable";
import { getMondayFirstWeekdayIndex, parseDueDate } from "@/shared/due-date";
import type { Board } from "@/shared/types";

export function findListIdByCardId(board: Board, cardId: string) {
  return board.lists.find((list) => list.cardIds.includes(cardId))?.id ?? null;
}

/** カードをボードから物理削除（リスト参照＋本体を除去。アーカイブしない） */
export function deleteCardFromBoard(board: Board, cardId: string): Board {
  if (!board.cards[cardId] && !board.lists.some((l) => l.cardIds.includes(cardId))) {
    return board;
  }
  const cards = { ...board.cards };
  delete cards[cardId];
  return {
    ...board,
    cards,
    lists: board.lists.map((list) => ({
      ...list,
      cardIds: list.cardIds.filter((id) => id !== cardId),
    })),
  };
}

/** active カードを over 先（カード or リスト）へ移す。変化なければ null */
export function moveCardOnBoard(
  board: Board,
  activeId: string,
  overId: string,
): Board | null {
  if (activeId === overId) return null;

  const fromListId = findListIdByCardId(board, activeId);
  if (!fromListId) return null;

  const toListId =
    findListIdByCardId(board, overId) ??
    (board.lists.some((list) => list.id === overId) ? overId : null);
  if (!toListId) return null;

  const fromList = board.lists.find((list) => list.id === fromListId);
  const toList = board.lists.find((list) => list.id === toListId);
  if (!fromList || !toList) return null;

  const fromIndex = fromList.cardIds.indexOf(activeId);
  if (fromIndex < 0) return null;

  // 同一リスト内の並べ替え
  if (fromListId === toListId) {
    const toIndex =
      overId === toListId
        ? toList.cardIds.length - 1
        : toList.cardIds.indexOf(overId);
    if (toIndex < 0 || fromIndex === toIndex) return null;

    return {
      ...board,
      lists: board.lists.map((list) =>
        list.id === fromListId
          ? { ...list, cardIds: arrayMove(list.cardIds, fromIndex, toIndex) }
          : list,
      ),
    };
  }

  // 別リストへ移動
  const withoutActive = fromList.cardIds.filter((id) => id !== activeId);
  const overIndex = toList.cardIds.indexOf(overId);
  const insertIndex = overIndex >= 0 ? overIndex : toList.cardIds.length;
  const nextTarget = [...toList.cardIds];
  // すでに入っている場合は一度外す（二重挿入防止）
  const existing = nextTarget.indexOf(activeId);
  if (existing >= 0) nextTarget.splice(existing, 1);
  const adjustedIndex =
    existing >= 0 && existing < insertIndex ? insertIndex - 1 : insertIndex;
  nextTarget.splice(Math.max(0, adjustedIndex), 0, activeId);

  return {
    ...board,
    lists: board.lists.map((list) => {
      if (list.id === fromListId) return { ...list, cardIds: withoutActive };
      if (list.id === toListId) return { ...list, cardIds: nextTarget };
      return list;
    }),
  };
}

/** 各リスト内を「月曜始まりの曜日順 → 同じ曜日なら日付順」で並べ替え。期日なしは末尾 */
export function sortBoardByWeekday(board: Board): Board {
  return {
    ...board,
    lists: board.lists.map((list) => {
      const sorted = [...list.cardIds].sort((aId, bId) => {
        const a = board.cards[aId];
        const b = board.cards[bId];
        const aWeek = getMondayFirstWeekdayIndex(a?.dueDate);
        const bWeek = getMondayFirstWeekdayIndex(b?.dueDate);

        if (aWeek === null && bWeek === null) return 0;
        if (aWeek === null) return 1;
        if (bWeek === null) return -1;
        if (aWeek !== bWeek) return aWeek - bWeek;

        const aDate = parseDueDate(a?.dueDate)?.getTime() ?? 0;
        const bDate = parseDueDate(b?.dueDate)?.getTime() ?? 0;
        return aDate - bDate;
      });

      return { ...list, cardIds: sorted };
    }),
  };
}
