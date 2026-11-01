import { toDateInputValue } from "@/shared/due-date";
import type { Board } from "@/shared/types";

function daysFromToday(offset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return toDateInputValue(date);
}

function createStarterBoard(): Board {
  return {
    id: "board_main",
    title: "今週のスプリント",
    updatedAt: new Date().toISOString(),
    lists: [
      {
        id: "list_todo",
        title: "やること",
        cardIds: ["card_welcome", "card_plan"],
      },
      {
        id: "list_doing",
        title: "進行中",
        cardIds: ["card_design"],
      },
      {
        id: "list_done",
        title: "完了",
        cardIds: ["card_ship"],
      },
    ],
    cards: {
      card_welcome: {
        id: "card_welcome",
        title: "Harbor へようこそ",
        description:
          "フロントは React、バックは /api の Route Handlers。同じ next dev で両方動きます。",
        label: "sky",
        dueDate: daysFromToday(3),
      },
      card_plan: {
        id: "card_plan",
        title: "API 経由でカードを保存する",
        description: "変更はサーバーメモリに PUT されます。",
        label: "mint",
        dueDate: daysFromToday(0),
      },
      card_design: {
        id: "card_design",
        title: "期日バッジの確認",
        description: "期限切れだけ赤表示。",
        label: "amber",
        dueDate: daysFromToday(-1),
      },
      card_ship: {
        id: "card_ship",
        title: "レビュー用デモ",
        description: "主要フローを共有する。",
        label: "rose",
        dueDate: daysFromToday(5),
      },
    },
  };
}

/** プロセス内メモリ（サーバー再起動でリセット） */
let board: Board = createStarterBoard();

export function getBoard(): Board {
  return board;
}

export function saveBoard(next: Board): Board {
  board = {
    ...next,
    id: board.id,
    updatedAt: new Date().toISOString(),
  };
  return board;
}

export function resetBoard(): Board {
  board = createStarterBoard();
  return board;
}
