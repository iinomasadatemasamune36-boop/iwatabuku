import { z } from "zod";
import { LIMITS } from "@/shared/limits";

const labelSchema = z.enum(["sky", "mint", "amber", "rose", "slate"]);

const dueDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "期日は YYYY-MM-DD 形式です")
  .optional();

export const taskCardSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().trim().min(1).max(LIMITS.cardTitle),
  description: z.string().max(LIMITS.cardDescription),
  label: labelSchema.optional(),
  dueDate: dueDateSchema,
});

export const taskListSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().trim().min(1).max(LIMITS.listTitle),
  cardIds: z.array(z.string().min(1).max(64)).max(LIMITS.maxCardsPerList),
});

export const boardSchema = z
  .object({
    id: z.string().min(1).max(64),
    title: z.string().trim().min(1).max(LIMITS.boardTitle),
    lists: z.array(taskListSchema).max(LIMITS.maxLists),
    cards: z.record(z.string(), taskCardSchema),
    updatedAt: z.string().min(1),
  })
  .superRefine((board, ctx) => {
    const cardCount = Object.keys(board.cards).length;
    if (cardCount > LIMITS.maxCards) {
      ctx.addIssue({
        code: "custom",
        message: `カードは最大 ${LIMITS.maxCards} 枚までです`,
        path: ["cards"],
      });
    }

    for (const [key, card] of Object.entries(board.cards)) {
      if (card.id !== key) {
        ctx.addIssue({
          code: "custom",
          message: `カードキー ${key} と id ${card.id} が一致しません`,
          path: ["cards", key, "id"],
        });
      }
    }

    const referenced = new Set<string>();
    for (const list of board.lists) {
      for (const id of list.cardIds) {
        if (!board.cards[id]) {
          ctx.addIssue({
            code: "custom",
            message: `リスト「${list.title}」が存在しないカード ${id} を参照しています`,
            path: ["lists"],
          });
        }
        if (referenced.has(id)) {
          ctx.addIssue({
            code: "custom",
            message: `カード ${id} が複数リストに重複しています`,
            path: ["lists"],
          });
        }
        referenced.add(id);
      }
    }
  });

export type BoardInput = z.infer<typeof boardSchema>;

export function formatZodError(error: z.ZodError): string {
  return error.issues
    .slice(0, 3)
    .map((issue) => issue.message)
    .join(" / ");
}
