import { NextResponse } from "next/server";
import { getBoard, resetBoard, saveBoard } from "@/server/board-store";
import type { Board } from "@/shared/types";

export const dynamic = "force-dynamic";

/** GET /api/board — ボード取得（バックエンド） */
export async function GET() {
  return NextResponse.json(getBoard());
}

/** PUT /api/board — ボード全体を保存 */
export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Board;
    if (!body?.lists || !body?.cards || !body?.title) {
      return NextResponse.json(
        { error: "Invalid board payload" },
        { status: 400 },
      );
    }
    const saved = saveBoard(body);
    return NextResponse.json(saved);
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
}

/** POST /api/board — サンプルにリセット */
export async function POST(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("action") === "reset") {
    return NextResponse.json(resetBoard());
  }
  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
