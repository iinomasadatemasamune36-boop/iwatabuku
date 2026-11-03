/** 入力サイズ上限（DoS・UI破綻防止） */
export const LIMITS = {
  boardTitle: 120,
  listTitle: 80,
  cardTitle: 200,
  cardDescription: 4000,
  maxLists: 40,
  maxCards: 500,
  maxCardsPerList: 200,
} as const;
