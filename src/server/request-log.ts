import { randomUUID } from "crypto";

export function createRequestId(request: Request): string {
  return request.headers.get("x-request-id") ?? randomUUID().slice(0, 8);
}

/** 構造化ログ（Cloud Agent / ローカルの stdout 向け） */
export function logRequest(entry: {
  requestId: string;
  method: string;
  path: string;
  status: number;
  ms: number;
  detail?: string;
}) {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level: entry.status >= 500 ? "error" : entry.status >= 400 ? "warn" : "info",
    type: "http",
    ...entry,
  });
  if (entry.status >= 500) {
    console.error(line);
  } else if (entry.status >= 400) {
    console.warn(line);
  } else {
    console.info(line);
  }
}
