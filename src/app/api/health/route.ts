import { NextResponse } from "next/server";
import { getBoard } from "@/server/board-store";

export const dynamic = "force-dynamic";

/** GET /api/health — 死活監視用 */
export async function GET() {
  const started = Date.now();
  try {
    const board = getBoard();
    return NextResponse.json(
      {
        status: "ok",
        service: "harbor",
        uptimeSec: Math.floor(process.uptime()),
        boardId: board.id,
        lists: board.lists.length,
        cards: Object.keys(board.cards).length,
        checkedAt: new Date().toISOString(),
        latencyMs: Date.now() - started,
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "health failed",
      },
      { status: 503 },
    );
  }
}
