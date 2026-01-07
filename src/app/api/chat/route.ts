import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { randomUUID } from 'crypto'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'
import { getClientKey } from '@/lib/chat/client'
import {
  enforceChatLimits,
  estimateTokensFromMessages,
} from '@/lib/chat/limits'
import { getWikipediaEvidenceCached } from '@/lib/wiki/cache'
import {
  getOpenAIClient,
  isOpenAIConfigured,
  OPENAI_MODEL,
} from '@/lib/openai'

export const runtime = 'nodejs'

const CHAT_SID_COOKIE = 'chat_sid'
const CHAT_SID_MAX_AGE_SECONDS = 60 * 60 * 24 * 30

const ANSWER_CACHE_TEMPLATE_BOOK_ABOUT = 'BOOK_ABOUT'
const ANSWER_CACHE_POLICY_VERSION = 1
const ANSWER_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000

const STORE_POLICY_RETURN = 'RETURN_POLICY'
const STORE_POLICY_PAYMENT = 'PAYMENT_METHOD'
const STORE_POLICY_DELIVERY = 'DELIVERY_INFORMATION'

function getOrCreateChatSid(request: NextRequest): {
  sid: string
  shouldSetCookie: boolean
} {
  const existing = request.cookies.get(CHAT_SID_COOKIE)?.value
  if (existing && existing.length >= 10) {
    return { sid: existing, shouldSetCookie: false }
  }

  return { sid: `sid_${randomUUID()}`, shouldSetCookie: true }
}

function formatPublicError(err: unknown): { status?: number; message: string } {
  if (err && typeof err === 'object') {
    const anyErr = err as { status?: number; message?: string; error?: { message?: string } }
    const status = typeof anyErr.status === 'number' ? anyErr.status : undefined
    const message =
      anyErr.error?.message ||
      anyErr.message ||
      'Unexpected error'

    return { status, message }
  }

  return { message: String(err) }
}

const messageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']).optional().default('user'),
  content: z.string().min(1).max(4000),
})

const chatRequestSchema = z.object({
  message: z.string().min(1).max(4000),
  history: z.array(messageSchema).max(20).optional().default([]),
  bookId: z.string().min(1).optional(),
  maxOutputTokens: z.number().int().min(1).max(600).optional(),
})

function buildContextBlock(options: {
  book?: {
    title: string
    author: string
    description: string | null
    category: string
    condition: string
    price: number
    stock: number
  } | null
  wikipedia?: { title: string; url: string; excerpt: string } | null
}): string {
  const parts: string[] = []

  if (options.book) {
    const b = options.book
    parts.push(
      [
        'STORE_LISTING_CONTEXT',
        `Title: ${b.title}`,
        `Author: ${b.author}`,
        `Category: ${b.category}`,
        `Condition: ${b.condition}`,
        `Price: $${b.price.toFixed(2)}`,
        `In stock: ${b.stock}`,
        b.description ? `Description: ${b.description}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    )
  }

  if (options.wikipedia) {
    const w = options.wikipedia
    parts.push(
      [
        'WIKIPEDIA_CONTEXT',
        `Title: ${w.title}`,
        `Excerpt: ${w.excerpt}`,
        `Source: ${w.url}`,
      ].join('\n')
    )
  }

  if (parts.length === 0) return 'NO_ADDITIONAL_CONTEXT'
  return parts.join('\n\n')
}

function looksLikeTitleQuery(message: string): { triggered: boolean; title: string | null } {
  const trimmed = message.trim()
  if (!trimmed) return { triggered: false, title: null }

  const lower = trimmed.toLowerCase()

  const aboutMatch = trimmed.match(
    /^(?:tell me about|summary of|what is|who wrote|who is|plot of)\s+(.+)$/i
  )
  if (aboutMatch?.[1]) {
    const title = aboutMatch[1].trim().replace(/[?!\.]+$/g, '')
    return { triggered: true, title }
  }

  // If user explicitly asks for Wikipedia/wiki, treat the rest as a title.
  const wikiMatch = trimmed.match(/^(?:wikipedia|wiki)\s+(.+)$/i)
  if (wikiMatch?.[1]) {
    const title = wikiMatch[1].trim().replace(/[?!\.]+$/g, '')
    return { triggered: true, title }
  }

  // Heuristic: a short, statement-like message often is a title.
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length
  const hasLetters = /[a-zA-Z]{3}/.test(trimmed)
  const seemsChitChat = /\b(hi|hello|thanks|thank you|ok|okay)\b/i.test(trimmed)

  const titleLike =
    trimmed.length <= 80 &&
    wordCount <= 12 &&
    hasLetters &&
    !seemsChitChat &&
    !trimmed.includes('?')

  if (titleLike) {
    return { triggered: true, title: trimmed.replace(/[?!\.]+$/g, '') }
  }

  return { triggered: false, title: null }
}

function isBookAboutTemplate(message: string): boolean {
  const m = message.trim().toLowerCase()
  if (!m) return false

  return (
    /\btell\s+me\s+about\s+(?:this|the)\s+book\b/.test(m) ||
    /\bwhat(?:'s| is)\s+this\s+book\s+about\b/.test(m) ||
    /\bwhat\s+is\s+it\s+about\b/.test(m) ||
    /\bgive\s+me\s+a\s+summary\b/.test(m) ||
    /\bsummary\s+of\s+this\s+book\b/.test(m)
  )
}

function detectStorePolicyKey(message: string): string | null {
  const m = message.trim().toLowerCase()
  if (!m) return null

  if (/(\breturn\b|\brefund\b|\bexchange\b)/.test(m)) return STORE_POLICY_RETURN
  if (/(\bpayment\b|\bpay\b|\bcard\b|\bdebit\b|\bcredit\b|\bpaypal\b|\bcash\b|\bcod\b)/.test(m)) {
    return STORE_POLICY_PAYMENT
  }
  if (/(\bdelivery\b|\bshipping\b|\bship\b|\barrival\b|\barrive\b|\btracking\b)/.test(m)) {
    return STORE_POLICY_DELIVERY
  }

  return null
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null)
    const parsed = chatRequestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    }

    const { message, history, bookId, maxOutputTokens } = parsed.data

    const authedUser = await verifyAuth(request)
    const clientKey = getClientKey(request, authedUser?.id ?? null)

    const chatMemory = (prisma as unknown as { chatMemory?: any }).chatMemory
    const chatAnswerCache = (prisma as unknown as { chatAnswerCache?: any }).chatAnswerCache
    const storePolicy = (prisma as unknown as { storePolicy?: any }).storePolicy

    const anonSid = authedUser ? null : getOrCreateChatSid(request)

    const memoryRecord = authedUser
      ? await chatMemory?.findUnique({
          where: { userId: authedUser.id },
          select: { summary: true, turnCount: true },
        })
      : anonSid
        ? await chatMemory?.findUnique({
            where: { anonSessionId: anonSid.sid },
            select: { summary: true, turnCount: true },
          })
        : null

    const priorSummary = memoryRecord?.summary?.trim() || ''
    const nextTurnCount = (memoryRecord?.turnCount ?? 0) + 1
    const shouldUpdateSummary = nextTurnCount % 4 === 0

    const dailyTokenBudget = authedUser ? 8000 : 3000
    const maxRequestsPerMinute = 20

    const safeMaxOutputTokens = Math.min(600, maxOutputTokens ?? 120)

    let book: {
      title: string
      author: string
      description: string | null
      category: string
      condition: string
      price: number
      stock: number
    } | null = null

    if (bookId) {
      const found = await prisma.book.findUnique({
        where: { id: bookId },
        select: {
          title: true,
          author: true,
          description: true,
          category: true,
          condition: true,
          price: true,
          stock: true,
        },
      })

      if (found) {
        book = {
          ...found,
          condition: String(found.condition),
        }
      }
    }

    const shouldUseAnswerCache =
      Boolean(bookId && book) && isBookAboutTemplate(message)

    if (shouldUseAnswerCache && chatAnswerCache) {
      const now = new Date()
      const cached = await chatAnswerCache.findFirst({
        where: {
          bookId,
          template: ANSWER_CACHE_TEMPLATE_BOOK_ABOUT,
          model: OPENAI_MODEL,
          policyVersion: ANSWER_CACHE_POLICY_VERSION,
          expiresAt: { gt: now },
        },
        select: { answer: true },
      })

      if (cached?.answer) {
        const limit = enforceChatLimits({
          key: clientKey,
          tokensToConsume: 0,
          maxTokensPerDay: authedUser ? 8000 : 3000,
          maxRequestsPerMinute: 20,
        })

        if (!limit.ok) {
          return NextResponse.json(
            {
              error: limit.error,
              remainingTokens: limit.remainingTokens,
              resetAt: limit.resetAt,
            },
            { status: limit.status }
          )
        }

        if (bookId) {
          const whereUnique = authedUser
            ? ({ userId: authedUser.id } as const)
            : anonSid
              ? ({ anonSessionId: anonSid.sid } as const)
              : null

          if (whereUnique) {
            await chatMemory?.upsert({
              where: whereUnique,
              create: {
                ...(authedUser ? { userId: authedUser.id } : {}),
                ...(anonSid ? { anonSessionId: anonSid.sid } : {}),
                summary: priorSummary || null,
                turnCount: nextTurnCount,
              },
              update: {
                turnCount: nextTurnCount,
              },
              select: { id: true },
            })
          }
        }

        const response = NextResponse.json({
          reply: String(cached.answer),
          cacheHit: true,
          remainingTokens: limit.remainingTokens,
          resetAt: limit.resetAt,
        })

        if (anonSid?.shouldSetCookie) {
          response.cookies.set(CHAT_SID_COOKIE, anonSid.sid, {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            path: '/',
            maxAge: CHAT_SID_MAX_AGE_SECONDS,
          })
        }

        return response
      }
    }

    const wantsThisBook = Boolean(book && /\bthis book\b/i.test(message))
    const titleQuery = looksLikeTitleQuery(message)

    const wikipediaTitle = wantsThisBook
      ? book?.title ?? null
      : titleQuery.triggered
        ? titleQuery.title
        : null

    const wikipedia = wikipediaTitle
      ? await getWikipediaEvidenceCached({
          title: wikipediaTitle,
          // 1 day cache by default
          maxChars: 1200,
        })
      : null

    const storePolicyKey = detectStorePolicyKey(message)
    const storePolicyRow = storePolicyKey && storePolicy
      ? await storePolicy.findUnique({
          where: { key: storePolicyKey },
          select: { title: true, content: true },
        })
      : null

    const storePolicyContext = storePolicyRow
      ? [
          'STORE_POLICY_CONTEXT',
          `Key: ${storePolicyKey}`,
          `Title: ${storePolicyRow.title}`,
          'Content:',
          storePolicyRow.content,
          '',
          'When answering store policy questions, use STORE_POLICY_CONTEXT as the authoritative source and do not contradict it.',
        ].join('\n')
      : null

    const systemPolicy =
      'You are a helpful, friendly bookstore assistant. You can chat naturally and use general knowledge to help the user (recommendations, themes, reading level, similar books, etc). ' +
      'Answer in 60 words or fewer. ' +
      'However, do not invent store-specific facts (price, stock, condition, what we sell) — only state those if they appear in STORE_LISTING_CONTEXT. ' +
      'For Wikipedia-derived facts, only use what appears in WIKIPEDIA_CONTEXT and include the Wikipedia Source URL in a short “Sources” line when you rely on it. ' +
      'If you are unsure or the provided context is missing a specific claim, say so and offer a next-step question.'

    const contextBlock = buildContextBlock({ book, wikipedia })

    const trimmedHistory = history.slice(-4)

    const messagesForModel: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: systemPolicy },
      ...(storePolicyContext ? [{ role: 'system' as const, content: storePolicyContext }] : []),
      ...(priorSummary
        ? [
            {
              role: 'system' as const,
              content:
                'MEMORY_SUMMARY\n' +
                priorSummary +
                '\n\nUse this as background context (may be incomplete).',
            },
          ]
        : []),
      { role: 'system', content: contextBlock },
      ...trimmedHistory.map((m) => ({
        role: (m.role ?? 'user') as 'system' | 'user' | 'assistant',
        content: m.content,
      })),
      { role: 'user', content: message },
    ]

    const estimatedInputTokens = estimateTokensFromMessages(
      messagesForModel.map((m) => ({ role: m.role, content: m.content }))
    )

    // Reserve output tokens up-front to prevent abuse.
    // Also reserve some tokens for periodic summary updates.
    const summaryReserveTokens = shouldUpdateSummary ? 200 : 0
    const estimatedTokensToConsume =
      estimatedInputTokens + safeMaxOutputTokens + summaryReserveTokens

    const limit = enforceChatLimits({
      key: clientKey,
      tokensToConsume: estimatedTokensToConsume,
      maxTokensPerDay: dailyTokenBudget,
      maxRequestsPerMinute,
    })

    if (!limit.ok) {
      return NextResponse.json(
        {
          error: limit.error,
          remainingTokens: limit.remainingTokens,
          resetAt: limit.resetAt,
        },
        { status: limit.status }
      )
    }

    if (!isOpenAIConfigured()) {
      return NextResponse.json(
        { error: 'OpenAI is not configured on the server.' },
        { status: 500 }
      )
    }

    const openai = getOpenAIClient()

    let completion
    try {
      completion = await openai.chat.completions.create({
        model: OPENAI_MODEL,
        messages: messagesForModel,
        max_tokens: safeMaxOutputTokens,
        temperature: 0.7,
      })
    } catch (err) {
      const publicErr = formatPublicError(err)
      const isDev = process.env.NODE_ENV !== 'production'

      console.error('OpenAI chat completion failed', {
        status: publicErr.status,
        message: publicErr.message,
        model: OPENAI_MODEL,
      })

      return NextResponse.json(
        {
          error: 'OpenAI request failed.',
          ...(isDev
            ? {
                detail: publicErr.message,
                status: publicErr.status ?? null,
                model: OPENAI_MODEL,
              }
            : {}),
        },
        { status: publicErr.status && publicErr.status >= 400 ? publicErr.status : 502 }
      )
    }

    const reply =
      completion.choices?.[0]?.message?.content?.trim() ||
      'Sorry — I could not generate a response right now.'

    const whereUnique = authedUser
      ? ({ userId: authedUser.id } as const)
      : anonSid
        ? ({ anonSessionId: anonSid.sid } as const)
        : null

    if (whereUnique) {
      await chatMemory.upsert({
        where: whereUnique,
        create: {
          ...(authedUser ? { userId: authedUser.id } : {}),
          ...(anonSid ? { anonSessionId: anonSid.sid } : {}),
          summary: priorSummary || null,
          turnCount: nextTurnCount,
        },
        update: {
          turnCount: nextTurnCount,
        },
        select: { id: true },
      })

      if (shouldUpdateSummary) {
        try {
          const summaryPrompt =
            'Update the MEMORY_SUMMARY for this user.\n' +
            '- Keep it concise (max ~1200 characters).\n' +
            '- Capture stable preferences and facts the user stated (favorite genres, disliked topics, constraints, goals).\n' +
            '- Do NOT include sensitive personal data.\n' +
            '- Do NOT copy large excerpts.\n' +
            '- Return ONLY the updated summary text (no labels).'

          const transcript = [...trimmedHistory, { role: 'user', content: message }, { role: 'assistant', content: reply }]
            .map((m) => `${(m.role ?? 'user').toUpperCase()}: ${m.content}`)
            .join('\n')

          const summaryCompletion = await openai.chat.completions.create({
            model: OPENAI_MODEL,
            messages: [
              { role: 'system', content: summaryPrompt },
              {
                role: 'user',
                content:
                  `Previous summary (may be empty):\n${priorSummary || '(empty)'}\n\nRecent transcript:\n${transcript}`,
              },
            ],
            max_tokens: 200,
            temperature: 0.2,
          })

          const nextSummary =
            summaryCompletion.choices?.[0]?.message?.content?.trim() || ''

          if (nextSummary) {
            await chatMemory.update({
              where: whereUnique,
              data: { summary: nextSummary },
              select: { id: true },
            })
          }
        } catch (err) {
          const publicErr = formatPublicError(err)
          console.error('OpenAI summary update failed', {
            status: publicErr.status,
            message: publicErr.message,
          })
        }
      }
    }

    const response = NextResponse.json({
      reply,
      cacheHit: false,
      remainingTokens: limit.remainingTokens,
      resetAt: limit.resetAt,
    })

    if (shouldUseAnswerCache && chatAnswerCache && bookId) {
      const nowMs = Date.now()
      const expiresAt = new Date(nowMs + ANSWER_CACHE_TTL_MS)
      const existing = await chatAnswerCache.findFirst({
        where: {
          bookId,
          template: ANSWER_CACHE_TEMPLATE_BOOK_ABOUT,
          model: OPENAI_MODEL,
          policyVersion: ANSWER_CACHE_POLICY_VERSION,
        },
        select: { id: true },
      })

      if (existing?.id) {
        await chatAnswerCache.update({
          where: { id: existing.id },
          data: { answer: reply, expiresAt },
          select: { id: true },
        })
      } else {
        await chatAnswerCache.create({
          data: {
            bookId,
            template: ANSWER_CACHE_TEMPLATE_BOOK_ABOUT,
            model: OPENAI_MODEL,
            policyVersion: ANSWER_CACHE_POLICY_VERSION,
            answer: reply,
            expiresAt,
          },
          select: { id: true },
        })
      }
    }

    if (anonSid?.shouldSetCookie) {
      response.cookies.set(CHAT_SID_COOKIE, anonSid.sid, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: CHAT_SID_MAX_AGE_SECONDS,
      })
    }

    return response
  } catch (error) {
    const isDev = process.env.NODE_ENV !== 'production'
    const publicErr = formatPublicError(error)
    console.error('Chat API error', publicErr)
    return NextResponse.json(
      {
        error: 'Internal server error',
        ...(isDev ? { detail: publicErr.message } : {}),
      },
      { status: 500 }
    )
  }
}
