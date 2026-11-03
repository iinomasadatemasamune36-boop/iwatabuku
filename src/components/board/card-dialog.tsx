"use client";

import { useState } from "react";
import { Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getDueStatus } from "@/shared/due-date";
import { LIMITS } from "@/shared/limits";
import { LABEL_OPTIONS, type LabelColor, type TaskCard } from "@/shared/types";
import { cn } from "@/lib/utils";

type Props = {
  card: TaskCard;
  onClose: () => void;
  onSave: (card: TaskCard) => void;
  onDelete: (cardId: string) => void;
};

export function CardDialog({ card, onClose, onSave, onDelete }: Props) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description);
  const [label, setLabel] = useState<LabelColor | undefined>(card.label);
  const [dueDate, setDueDate] = useState(card.dueDate ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dueStatus = getDueStatus(dueDate || undefined);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px]"
        aria-label="閉じる"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal
        className="relative z-10 w-full max-w-md rounded-t-2xl bg-white p-4 shadow-2xl sm:rounded-xl"
      >
        <button
          type="button"
          className="absolute top-3 right-3 rounded-md p-1 text-slate-500 hover:bg-slate-100"
          onClick={onClose}
          aria-label="閉じる"
        >
          <X className="size-4" />
        </button>
        <h2 className="pr-8 text-base font-semibold">カードを編集</h2>
        <p className="mt-1 text-sm text-slate-500">保存するとサーバー API に書き込みます。</p>

        <div className="mt-4 grid gap-3">
          <div className="grid gap-1.5">
            <label htmlFor="title" className="text-sm font-medium">
              タイトル
            </label>
            <Input
              id="title"
              value={title}
              maxLength={LIMITS.cardTitle}
              onChange={(e) =>
                setTitle(e.target.value.slice(0, LIMITS.cardTitle))
              }
              autoFocus
            />
            <p className="text-[11px] text-slate-500">
              {title.length}/{LIMITS.cardTitle}
            </p>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="desc" className="text-sm font-medium">
              説明
            </label>
            <textarea
              id="desc"
              value={description}
              maxLength={LIMITS.cardDescription}
              onChange={(e) =>
                setDescription(e.target.value.slice(0, LIMITS.cardDescription))
              }
              rows={3}
              className="w-full rounded-lg border border-input px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <p className="text-[11px] text-slate-500">
              {description.length}/{LIMITS.cardDescription}
            </p>
          </div>
          <div className="grid gap-1.5">
            <label htmlFor="due" className="text-sm font-medium">
              期日
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id="due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="max-w-[11rem]"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!dueDate}
                onClick={() => setDueDate("")}
              >
                クリア
              </Button>
            </div>
            {dueStatus === "overdue" ? (
              <p className="text-xs font-medium text-red-600">この期日は過ぎています</p>
            ) : null}
          </div>
          <div className="grid gap-1.5">
            <p className="text-sm font-medium">ラベル</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLabel(undefined)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs",
                  !label
                    ? "border-slate-800 bg-slate-800 text-white"
                    : "border-slate-200",
                )}
              >
                なし
              </button>
              {LABEL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setLabel(opt.value)}
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-xs",
                    label === opt.value
                      ? "border-slate-800 bg-slate-800 text-white"
                      : "border-slate-200",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {confirmDelete ? (
          <div className="mt-5 grid gap-3 rounded-xl border border-red-200 bg-red-50 p-3">
            <p className="text-sm font-medium text-red-800">
              「{card.title}」を物理削除しますか？
            </p>
            <p className="text-xs text-red-700/90">
              アーカイブせず完全に消えます。元に戻せません。
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmDelete(false)}
              >
                やめる
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  onDelete(card.id);
                  onClose();
                }}
              >
                <Trash2 data-icon="inline-start" />
                完全に削除する
              </Button>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="destructive"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 data-icon="inline-start" />
              物理削除
            </Button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>
                キャンセル
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const next = title.trim();
                  if (!next) return;
                  onSave({
                    ...card,
                    title: next,
                    description: description.trim(),
                    label,
                    dueDate: dueDate || undefined,
                  });
                  onClose();
                }}
              >
                保存
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
