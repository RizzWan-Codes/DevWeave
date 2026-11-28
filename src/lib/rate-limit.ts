import { NextResponse } from "next/server";

interface BucketEntry {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  devweaveRateLimits?: Map<string, BucketEntry>;
  devweaveRateLimitLastPrune?: number;
};

const store =
  globalForRateLimit.devweaveRateLimits ?? new Map<string, BucketEntry>();
if (!globalForRateLimit.devweaveRateLimits) {
  globalForRateLimit.devweaveRateLimits = store;
}

export const RATE_LIMIT_PRESETS = {
  auth: { limit: 20, windowMs: 5 * 60 * 1000 },
  ai: { limit: 20, windowMs: 10 * 60 * 1000 },
  githubDiscover: { limit: 30, windowMs: 60 * 1000 },
  communityWrite: { limit: 25, windowMs: 5 * 60 * 1000 },
} as const;

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

function pruneExpiredBuckets(now: number, maxWindowMs: number) {
  const lastPrune = globalForRateLimit.devweaveRateLimitLastPrune ?? 0;
  if (now - lastPrune < 60_000) return;

  globalForRateLimit.devweaveRateLimitLastPrune = now;
  for (const [key, entry] of store.entries()) {
    const active = entry.timestamps.filter((ts) => now - ts < maxWindowMs);
    if (active.length === 0) {
      store.delete(key);
    } else {
      entry.timestamps = active;
    }
  }
}

export function checkRateLimit(params: {
  key: string;
  limit: number;
  windowMs: number;
}): {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtSeconds: number;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  pruneExpiredBuckets(now, Math.max(params.windowMs, 10 * 60 * 1000));

  const existing = store.get(params.key)?.timestamps ?? [];
  const active = existing.filter((ts) => now - ts < params.windowMs);

  if (active.length >= params.limit) {
    const oldest = active[0] ?? now;
    const retryAfterMs = Math.max(1000, params.windowMs - (now - oldest));
    const retryAfterSeconds = Math.ceil(retryAfterMs / 1000);
    store.set(params.key, { timestamps: active });
    return {
      allowed: false,
      limit: params.limit,
      remaining: 0,
      resetAtSeconds: Math.ceil((oldest + params.windowMs) / 1000),
      retryAfterSeconds,
    };
  }

  active.push(now);
  store.set(params.key, { timestamps: active });
  const oldest = active[0] ?? now;

  return {
    allowed: true,
    limit: params.limit,
    remaining: Math.max(0, params.limit - active.length),
    resetAtSeconds: Math.ceil((oldest + params.windowMs) / 1000),
    retryAfterSeconds: 0,
  };
}

/**
 * Enforces sliding-window rate limiting on API Route Handlers.
 * Returns a 429 NextResponse when exceeded, or null when allowed.
 */
export function enforceRateLimit(
  request: Request,
  options: {
    scope: string;
    limit: number;
    windowMs: number;
    userId?: string | null;
  }
): NextResponse | null {
  const actor = options.userId
    ? `u:${options.userId}`
    : `ip:${getClientIp(request)}`;
  const key = `${options.scope}:${actor}`;
  const result = checkRateLimit({
    key,
    limit: options.limit,
    windowMs: options.windowMs,
  });

  if (result.allowed) {
    return null;
  }

  return NextResponse.json(
    {
      error: `Too many requests. Please wait ${result.retryAfterSeconds}s before trying again.`,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(result.resetAtSeconds),
      },
    }
  );
}
