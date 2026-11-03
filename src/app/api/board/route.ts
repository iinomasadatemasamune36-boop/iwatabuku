import { NextResponse } from "next/server";
import { boardSchema, formatZodError } from "@/shared/board-schema";
import { getBoard, resetBoard, saveBoard } from "@/server/board-store";
import { allowMutation, rateLimitHeaders } from "@/server/rate-limit";
import { createRequestId, logRequest } from "@/server/request-log";

export const dynamic = "force-dynamic";

function json(
  body: unknown,
  init: { status?: number; headers?: HeadersInit; requestId: string },
) {
  const headers = new Headers(init.headers);
  headers.set("X-Request-Id", init.requestId);
  headers.set("Cache-Control", "no-store");
  return NextResponse.json(body, { status: init.status ?? 200, headers });
}

/** GET /api/board — ボード取得（バックエンド） */
export async function GET(request: Request) {
  const requestId = createRequestId(request);
  const started = Date.now();
  const response = json(getBoard(), { requestId });
  logRequest({
    requestId,
    method: "GET",
    path: "/api/board",
    status: 200,
    ms: Date.now() - started,
  });
  return response;
}

/** PUT /api/board — ボード全体を保存 */
export async function PUT(request: Request) {
  const requestId = createRequestId(request);
  const started = Date.now();
  const limit = allowMutation(request);
  if (!limit.ok) {
    const response = json(
      { error: "リクエストが多すぎます。しばらく待ってから再試行してください。" },
      {
        status: 429,
        requestId,
        headers: {
          ...rateLimitHeaders(limit),
          "Retry-After": String(
            Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000)),
          ),
        },
      },
    );
    logRequest({
      requestId,
      method: "PUT",
      path: "/api/board",
      status: 429,
      ms: Date.now() - started,
      detail: "rate_limited",
    });
    return response;
  }

  try {
    const body: unknown = await request.json();
    const parsed = boardSchema.safeParse(body);
    if (!parsed.success) {
      const response = json(
        { error: formatZodError(parsed.error) },
        {
          status: 400,
          requestId,
          headers: rateLimitHeaders(limit),
        },
      );
      logRequest({
        requestId,
        method: "PUT",
        path: "/api/board",
        status: 400,
        ms: Date.now() - started,
        detail: "validation",
      });
      return response;
    }

    const saved = saveBoard(parsed.data);
    const response = json(saved, {
      requestId,
      headers: rateLimitHeaders(limit),
    });
    logRequest({
      requestId,
      method: "PUT",
      path: "/api/board",
      status: 200,
      ms: Date.now() - started,
    });
    return response;
  } catch {
    const response = json(
      { error: "Bad request" },
      { status: 400, requestId, headers: rateLimitHeaders(limit) },
    );
    logRequest({
      requestId,
      method: "PUT",
      path: "/api/board",
      status: 400,
      ms: Date.now() - started,
      detail: "parse_error",
    });
    return response;
  }
}

/** POST /api/board — サンプルにリセット */
export async function POST(request: Request) {
  const requestId = createRequestId(request);
  const started = Date.now();
  const url = new URL(request.url);

  const limit = allowMutation(request);
  if (!limit.ok) {
    const response = json(
      { error: "リクエストが多すぎます。しばらく待ってから再試行してください。" },
      {
        status: 429,
        requestId,
        headers: {
          ...rateLimitHeaders(limit),
          "Retry-After": String(
            Math.max(1, Math.ceil((limit.resetAt - Date.now()) / 1000)),
          ),
        },
      },
    );
    logRequest({
      requestId,
      method: "POST",
      path: "/api/board",
      status: 429,
      ms: Date.now() - started,
      detail: "rate_limited",
    });
    return response;
  }

  if (url.searchParams.get("action") === "reset") {
    const response = json(resetBoard(), {
      requestId,
      headers: rateLimitHeaders(limit),
    });
    logRequest({
      requestId,
      method: "POST",
      path: "/api/board?action=reset",
      status: 200,
      ms: Date.now() - started,
    });
    return response;
  }

  const response = json(
    { error: "Unknown action" },
    { status: 400, requestId, headers: rateLimitHeaders(limit) },
  );
  logRequest({
    requestId,
    method: "POST",
    path: "/api/board",
    status: 400,
    ms: Date.now() - started,
    detail: "unknown_action",
  });
  return response;
}
