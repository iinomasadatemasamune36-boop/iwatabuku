import { arrayMove } from "@dnd-kit/sortable";
import type { Board } from "@/shared/types";

export function findListIdByCardId(board: Board, cardId: string) {
  return board.lists.find((list) => list.cardIds.includes(cardId))?.id ?? null;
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
