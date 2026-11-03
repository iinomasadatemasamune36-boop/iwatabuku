import type { Board } from "@/shared/types";

async function parseJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const data = (await response.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      const text = await response.text().catch(() => "");
      if (text) message = text;
    }
    if (response.status === 429) {
      throw new Error(message || "リクエストが多すぎます");
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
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
