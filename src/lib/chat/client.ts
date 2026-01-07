import type { NextRequest } from 'next/server'

function fnv1a(input: string): string {
  // Tiny deterministic hash to avoid pulling Node crypto (Edge-safe).
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    // 32-bit FNV-1a prime multiplication
    hash = (hash * 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

export function getClientKey(request: NextRequest, userId?: string | null): string {
  if (userId) return `user:${userId}`

  const forwardedFor = request.headers.get('x-forwarded-for')
  const ip = (forwardedFor ? forwardedFor.split(',')[0] : null) ?? request.headers.get('x-real-ip') ?? 'unknown'
  const userAgent = request.headers.get('user-agent') ?? ''

  const hash = fnv1a(`${ip}|${userAgent}`)
  return `anon:${hash}`
}
