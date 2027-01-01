/**
 * Login attempt rate limiting.
 * Uses Redis when available; falls back to in-memory (resets on cold start).
 * Counts failures only; blocks after MAX_FAILURES within WINDOW_SEC.
 */

import { rateLimitIncr, cacheGet, cacheSet } from "./redis";

const WINDOW_SEC = 5 * 60;
const MAX_FAILURES = 5; // tighter than 8 — brute-force resistant on mobile networks

const memoryFails = new Map<string, { count: number; resetAt: number }>();

function failKey(key: string) {
  return `loginfail:${key.toLowerCase().trim()}`;
}

export async function checkLoginAllowed(
  key: string
): Promise<{ ok: boolean; remaining?: number }> {
  const k = failKey(key);
  const now = Date.now();

  // Redis: stored count of failures
  try {
    const raw = await cacheGet(k);
    if (raw) {
      const n = parseInt(raw, 10);
      if (!Number.isNaN(n) && n >= MAX_FAILURES) {
        return { ok: false, remaining: 0 };
      }
      return { ok: true, remaining: Math.max(0, MAX_FAILURES - n) };
    }
  } catch {
    /* fall through to memory */
  }

  const entry = memoryFails.get(k);
  if (entry && entry.resetAt > now && entry.count >= MAX_FAILURES) {
    return { ok: false, remaining: 0 };
  }
  if (entry && entry.resetAt <= now) {
    memoryFails.delete(k);
  }
  const count = entry && entry.resetAt > now ? entry.count : 0;
  return { ok: true, remaining: Math.max(0, MAX_FAILURES - count) };
}

export async function recordLoginFailure(key: string): Promise<void> {
  const k = failKey(key);
  const now = Date.now();

  // Prefer Redis counter with TTL
  try {
    await rateLimitIncr(k, MAX_FAILURES, WINDOW_SEC);
  } catch {
    /* ignore */
  }

  // Also keep a readable count in cache for checkLoginAllowed
  try {
    const raw = await cacheGet(k);
    const n = (raw ? parseInt(raw, 10) : 0) + 1;
    const next = Number.isNaN(n) ? 1 : n;
    await cacheSet(k, String(next), WINDOW_SEC);
  } catch {
    /* ignore */
  }

  const entry = memoryFails.get(k);
  if (!entry || entry.resetAt <= now) {
    memoryFails.set(k, { count: 1, resetAt: now + WINDOW_SEC * 1000 });
    return;
  }
  entry.count += 1;
}

export async function clearLoginFailures(key: string): Promise<void> {
  const k = failKey(key);
  memoryFails.delete(k);
  try {
    // Overwrite with 0 and short TTL so next check is clean
    await cacheSet(k, "0", 1);
  } catch {
    /* ignore */
  }
}
