"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  useEffect(() => {
    console.error(
      JSON.stringify({
        ts: new Date().toISOString(),
        level: "error",
        type: "ui_boundary",
        message: error.message,
        digest: error.digest ?? null,
      }),
    );
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0a5c6e] px-6 text-center text-white">
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold">
        表示中に問題が起きました
      </h1>
      <p className="max-w-md text-sm text-teal-50/90">
        一時的な不具合の可能性があります。再試行するか、ページを読み直してください。
      </p>
      {error.digest ? (
        <p className="text-xs text-white/60">参照 ID: {error.digest}</p>
      ) : null}
      <div className="flex gap-2">
        <Button type="button" onClick={reset}>
          再試行
        </Button>
        <Button
          type="button"
          variant="outline"
          className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
          onClick={() => router.push("/")}
        >
          トップへ
        </Button>
      </div>
    </div>
  );
}
