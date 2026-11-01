import type { Board } from "@/shared/types";

async function parseJson<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `HTTP ${response.status}`);
  }
  return response.json() as Promise<T>;
}

async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch {
    throw new Error(
      "サーバーに接続できません。Cursor の Ports でポートを付け直してください。",
    );
  }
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
