type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 60_000;
/** 同一クライアントの変更系リクエスト上限（分あたり） */
const MUTATION_LIMIT = 90;

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "local";
}

/** true = 許可、false = 制限超過 */
export function allowMutation(request: Request): {
  ok: boolean;
  remaining: number;
  resetAt: number;
} {
  const key = `mut:${clientKey(request)}`;
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || now >= current.resetAt) {
    const resetAt = now + WINDOW_MS;
    buckets.set(key, { count: 1, resetAt });
    return { ok: true, remaining: MUTATION_LIMIT - 1, resetAt };
  }

  if (current.count >= MUTATION_LIMIT) {
    return { ok: false, remaining: 0, resetAt: current.resetAt };
  }

  current.count += 1;
  return {
    ok: true,
    remaining: MUTATION_LIMIT - current.count,
    resetAt: current.resetAt,
  };
}

export function rateLimitHeaders(result: {
  remaining: number;
  resetAt: number;
}): HeadersInit {
  return {
    "X-RateLimit-Limit": String(MUTATION_LIMIT),
    "X-RateLimit-Remaining": String(Math.max(0, result.remaining)),
    "X-RateLimit-Reset": String(Math.ceil(result.resetAt / 1000)),
  };
}
