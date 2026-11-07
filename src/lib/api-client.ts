import type { Board } from "@/shared/types";

async function parseJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text) as unknown;
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      data &&
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : text || `HTTP ${response.status}`;
    throw new Error(
      response.status === 429
        ? message || "リクエストが多すぎます"
        : message,
    );
  }

  return data as T;
}

async function apiFetch(
  input: string,
  init?: RequestInit,
  options?: { retries?: number },
): Promise<Response> {
  const retries = options?.retries ?? 1;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(input, {
        ...init,
        headers: {
          ...(init?.headers ?? {}),
          Accept: "application/json",
        },
      });
      // 5xx は短い待機後に1回だけ再試行
      if (response.status >= 500 && attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
        continue;
      }
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
        continue;
      }
    }
  }

  void lastError;
  throw new Error(
    "サーバーに接続できません。Cursor の Ports でポートを付け直してください。",
  );
}

/** フロントからバックエンド API を呼ぶ */
export async function fetchBoard(): Promise<Board> {
  const response = await apiFetch("/api/board", { cache: "no-store" });
  return parseJson<Board>(response);
}

export async function putBoard(board: Board): Promise<Board> {
  const response = await apiFetch("/api/board", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(board),
  });
  return parseJson<Board>(response);
}

export async function resetBoardApi(): Promise<Board> {
  const response = await apiFetch("/api/board?action=reset", {
    method: "POST",
  });
  return parseJson<Board>(response);
}

export async function fetchHealth(): Promise<{ status: string }> {
  const response = await apiFetch("/api/health", { cache: "no-store" });
  return parseJson(response);
}
