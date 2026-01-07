import { fetchWikipediaEvidence, type WikipediaEvidence } from '@/lib/wiki/wikipedia'

type CacheEntry = {
  value: WikipediaEvidence | null
  expiresAtMs: number
}

const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000 // 1 day

const wikiEvidenceCache = new Map<string, CacheEntry>()

function cacheKeyFromTitle(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, ' ')
}

export async function getWikipediaEvidenceCached(options: {
  title: string
  ttlMs?: number
  maxChars?: number
}): Promise<WikipediaEvidence | null> {
  const ttlMs = options.ttlMs ?? DEFAULT_TTL_MS
  const now = Date.now()

  const key = cacheKeyFromTitle(options.title)
  const existing = wikiEvidenceCache.get(key)
  if (existing && existing.expiresAtMs > now) {
    return existing.value
  }

  const value = await fetchWikipediaEvidence({
    title: options.title,
    maxChars: options.maxChars,
  }).catch(() => null)

  wikiEvidenceCache.set(key, {
    value,
    expiresAtMs: now + ttlMs,
  })

  return value
}

export function __resetWikipediaCacheForTests() {
  wikiEvidenceCache.clear()
}
