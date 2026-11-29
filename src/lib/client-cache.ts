"use client";

interface CacheEntry<T> {
  data: T;
  updatedAt: number;
}

const dataCache = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

const DEFAULT_TTL_MS = 60_000; // 60 seconds soft freshness

export function getCachedData<T>(key: string, maxAgeMs = 5 * 60_000): T | undefined {
  const entry = dataCache.get(key);
  if (!entry) return undefined;
  if (Date.now() - entry.updatedAt > maxAgeMs) {
    return undefined;
  }
  return entry.data as T;
}

export function setCachedData<T>(key: string, data: T): void {
  dataCache.set(key, { data, updatedAt: Date.now() });
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    dataCache.clear();
    return;
  }
  for (const key of dataCache.keys()) {
    if (key.startsWith(prefix)) {
      dataCache.delete(key);
    }
  }
}

export async function fetchCachedJson<T>(
  url: string,
  options?: { force?: boolean; ttlMs?: number }
): Promise<T> {
  const ttlMs = options?.ttlMs ?? DEFAULT_TTL_MS;
  const force = options?.force ?? false;

  if (!force) {
    const existing = dataCache.get(url);
    if (existing && Date.now() - existing.updatedAt < ttlMs) {
      return existing.data as T;
    }
  }

  const pending = inflight.get(url);
  if (pending) {
    return pending as Promise<T>;
  }

  const promise = (async () => {
    const res = await fetch(url);
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error || `Request failed (${res.status})`);
    }
    setCachedData(url, json);
    return json as T;
  })().finally(() => {
    inflight.delete(url);
  });

  inflight.set(url, promise);
  return promise;
}
