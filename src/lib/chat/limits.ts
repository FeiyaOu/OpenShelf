type LimitState = {
  usedTokens: number
  resetAt: number
}

type RateState = {
  count: number
  resetAt: number
}

const tokenBudgets = new Map<string, LimitState>()
const rateBudgets = new Map<string, RateState>()

function getOrInitTokenState(key: string, resetAt: number): LimitState {
  const existing = tokenBudgets.get(key)
  if (existing && existing.resetAt === resetAt) return existing
  const next = { usedTokens: 0, resetAt }
  tokenBudgets.set(key, next)
  return next
}

function getOrInitRateState(key: string, resetAt: number): RateState {
  const existing = rateBudgets.get(key)
  if (existing && existing.resetAt === resetAt) return existing
  const next = { count: 0, resetAt }
  rateBudgets.set(key, next)
  return next
}

export type LimitResult =
  | {
      ok: true
      remainingTokens: number
      resetAt: number
    }
  | {
      ok: false
      status: 429
      error: string
      remainingTokens: number
      resetAt: number
    }

export function enforceChatLimits(options: {
  key: string
  nowMs?: number
  tokensToConsume: number
  maxTokensPerDay: number
  maxRequestsPerMinute: number
}): LimitResult {
  const now = options.nowMs ?? Date.now()

  const dayMs = 24 * 60 * 60 * 1000
  const minuteMs = 60 * 1000

  const dayResetAt = Math.floor(now / dayMs) * dayMs + dayMs
  const minuteResetAt = Math.floor(now / minuteMs) * minuteMs + minuteMs

  const tokenState = getOrInitTokenState(`day:${options.key}`, dayResetAt)
  const rateState = getOrInitRateState(`min:${options.key}`, minuteResetAt)

  if (rateState.count + 1 > options.maxRequestsPerMinute) {
    const remainingTokens = Math.max(0, options.maxTokensPerDay - tokenState.usedTokens)
    return {
      ok: false,
      status: 429,
      error: 'Too many requests. Please wait and try again.',
      remainingTokens,
      resetAt: tokenState.resetAt,
    }
  }

  if (tokenState.usedTokens + options.tokensToConsume > options.maxTokensPerDay) {
    const remainingTokens = Math.max(0, options.maxTokensPerDay - tokenState.usedTokens)
    return {
      ok: false,
      status: 429,
      error: 'Chat limit reached for today. Please come back later.',
      remainingTokens,
      resetAt: tokenState.resetAt,
    }
  }

  rateState.count += 1
  tokenState.usedTokens += options.tokensToConsume

  const remainingTokens = Math.max(0, options.maxTokensPerDay - tokenState.usedTokens)
  return { ok: true, remainingTokens, resetAt: tokenState.resetAt }
}

export function estimateTokensFromText(text: string): number {
  // Rough heuristic: ~4 chars per token in English.
  const chars = text?.length ?? 0
  return Math.max(1, Math.ceil(chars / 4))
}

export function estimateTokensFromMessages(messages: Array<{ role: string; content: string }>): number {
  return messages.reduce((sum, m) => sum + estimateTokensFromText(m.content), 0)
}

export function __resetChatLimitsForTests() {
  tokenBudgets.clear()
  rateBudgets.clear()
}
