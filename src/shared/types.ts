export type LabelColor = "sky" | "mint" | "amber" | "rose" | "slate";

export type TaskCard = {
  id: string;
  title: string;
  description: string;
  label?: LabelColor;
  /** YYYY-MM-DD */
  dueDate?: string;
};

export type TaskList = {
  id: string;
  title: string;
  cardIds: string[];
};

export type Board = {
  id: string;
  title: string;
  lists: TaskList[];
  cards: Record<string, TaskCard>;
  updatedAt: string;
};

export const LABEL_OPTIONS: { value: LabelColor; label: string }[] = [
  { value: "sky", label: "スカイ" },
  { value: "mint", label: "ミント" },
  { value: "amber", label: "アンバー" },
  { value: "rose", label: "ローズ" },
  { value: "slate", label: "スレート" },
];
