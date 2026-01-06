import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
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

    const dailyTokenBudget = authedUser ? 8000 : 3000
    const maxRequestsPerMinute = 20

    const safeMaxOutputTokens = Math.min(600, maxOutputTokens ?? 300)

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

    const systemPolicy =
      'You are a helpful, friendly bookstore assistant. You can chat naturally and use general knowledge to help the user (recommendations, themes, reading level, similar books, etc). ' +
      'However, do not invent store-specific facts (price, stock, condition, what we sell) — only state those if they appear in STORE_LISTING_CONTEXT. ' +
      'For Wikipedia-derived facts, only use what appears in WIKIPEDIA_CONTEXT and include the Wikipedia Source URL in a short “Sources” line when you rely on it. ' +
      'If you are unsure or the provided context is missing a specific claim, say so and offer a next-step question.'

    const contextBlock = buildContextBlock({ book, wikipedia })

    const messagesForModel: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      { role: 'system', content: systemPolicy },
      { role: 'system', content: contextBlock },
      ...history.map((m) => ({
        role: (m.role ?? 'user') as 'system' | 'user' | 'assistant',
        content: m.content,
      })),
      { role: 'user', content: message },
    ]

    const estimatedInputTokens = estimateTokensFromMessages(
      messagesForModel.map((m) => ({ role: m.role, content: m.content }))
    )

    // Reserve output tokens up-front to prevent abuse.
    const estimatedTokensToConsume = estimatedInputTokens + safeMaxOutputTokens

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

    return NextResponse.json({
      reply,
      remainingTokens: limit.remainingTokens,
      resetAt: limit.resetAt,
    })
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
