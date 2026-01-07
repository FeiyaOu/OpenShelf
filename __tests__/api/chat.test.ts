/**
 * @jest-environment node
 */

import { NextRequest } from 'next/server'
import { POST } from '@/app/api/chat/route'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'
import { __resetChatLimitsForTests } from '@/lib/chat/limits'
import { __resetWikipediaCacheForTests } from '@/lib/wiki/cache'

const openAIChatCreateMock = jest.fn()

jest.mock('openai', () => ({
  __esModule: true,
  default: jest.fn().mockImplementation(() => ({
    chat: {
      completions: {
        create: openAIChatCreateMock,
      },
    },
  })),
}))

jest.mock('@/lib/auth', () => ({
  verifyAuth: jest.fn(),
}))

describe('POST /api/chat', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    __resetChatLimitsForTests()
    __resetWikipediaCacheForTests()

    ;(global.fetch as unknown) = jest.fn()

    process.env.OPENAI_API_KEY = 'test-key'
    process.env.OPENAI_MODEL = 'gpt-5-mini'

    openAIChatCreateMock.mockResolvedValue({
      choices: [{ message: { content: 'MOCK_OPENAI_REPLY' } }],
    })
  })

  test('returns 400 on invalid input', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue(null)

    const request = new NextRequest('http://localhost:3000/api/chat', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '1.2.3.4',
        'user-agent': 'jest',
      },
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('Invalid input')
  })

  test('includes book context when bookId is provided', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue({ id: 'u1' })
    ;(prisma.book.findUnique as jest.Mock).mockResolvedValue({
      title: 'Test Book',
      author: 'Test Author',
      description: 'A short description',
      category: 'Fiction',
      condition: 'GOOD',
      price: 10,
      stock: 2,
    })

    const request = new NextRequest('http://localhost:3000/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message: 'Tell me more?', history: [], bookId: 'b1' }),
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '5.6.7.8',
        'user-agent': 'jest',
      },
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(String(data.reply)).toContain('MOCK_OPENAI_REPLY')
    expect(prisma.book.findUnique).toHaveBeenCalled()
    expect(openAIChatCreateMock).toHaveBeenCalled()

    const callArg = openAIChatCreateMock.mock.calls[0]?.[0]
    const sentMessages = callArg?.messages ?? []
    expect(JSON.stringify(sentMessages)).toContain('STORE_LISTING_CONTEXT')
    expect(JSON.stringify(sentMessages)).toContain('Title: Test Book')
  })

  test('caches the "this book about" template by bookId and skips OpenAI on repeat', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue({ id: 'u1' })
    ;(prisma.book.findUnique as jest.Mock).mockResolvedValue({
      title: 'Test Book',
      author: 'Test Author',
      description: 'A short description',
      category: 'Fiction',
      condition: 'GOOD',
      price: 10,
      stock: 2,
    })

    // 1) Cache lookup miss
    ;(((prisma as any).chatAnswerCache.findFirst) as jest.Mock)
      .mockResolvedValueOnce(null)
      // 2) Existing entry lookup miss before create
      .mockResolvedValueOnce(null)

    const makeReq = () =>
      new NextRequest('http://localhost:3000/api/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: 'What is this book about?',
          history: [],
          bookId: 'b1',
        }),
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '5.6.7.8',
          'user-agent': 'jest',
        },
      })

    const r1 = await POST(makeReq())
    const d1 = await r1.json()

    expect(r1.status).toBe(200)
    expect(d1.cacheHit).toBe(false)
    expect(openAIChatCreateMock).toHaveBeenCalledTimes(1)
    expect((prisma as any).chatAnswerCache.create).toHaveBeenCalledTimes(1)

    // Second request should return cached answer and NOT call OpenAI.
    ;(((prisma as any).chatAnswerCache.findFirst) as jest.Mock).mockResolvedValueOnce({
      answer: 'CACHED_ANSWER',
    })

    const r2 = await POST(makeReq())
    const d2 = await r2.json()

    expect(r2.status).toBe(200)
    expect(d2.cacheHit).toBe(true)
    expect(String(d2.reply)).toBe('CACHED_ANSWER')
    expect(openAIChatCreateMock).toHaveBeenCalledTimes(1)
  })

  test('injects store policy context for policy-related questions', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue({ id: 'u1' })

    ;(((prisma as any).storePolicy.findUnique) as jest.Mock).mockResolvedValue({
      title: 'Delivery Information',
      content: 'DELIVERY_POLICY_TEXT',
    })

    const request = new NextRequest('http://localhost:3000/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: 'What are your delivery options and delivery fee?',
        history: [],
      }),
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '5.6.7.8',
        'user-agent': 'jest',
      },
    })

    const response = await POST(request)
    expect(response.status).toBe(200)

    expect((prisma as any).storePolicy.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { key: 'DELIVERY_INFORMATION' } })
    )

    const callArg = openAIChatCreateMock.mock.calls[0]?.[0]
    const sentMessages = callArg?.messages ?? []

    const sent = JSON.stringify(sentMessages)
    expect(sent).toContain('STORE_POLICY_CONTEXT')
    expect(sent).toContain('Key: DELIVERY_INFORMATION')
    expect(sent).toContain('Title: Delivery Information')
    expect(sent).toContain('DELIVERY_POLICY_TEXT')
  })

  test('fetches Wikipedia when user asks about "this book"', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue({ id: 'u1' })
    ;(prisma.book.findUnique as jest.Mock).mockResolvedValue({
      title: 'Dune',
      author: 'Frank Herbert',
      description: null,
      category: 'Sci-Fi',
      condition: 'GOOD',
      price: 12,
      stock: 3,
    })

    ;(global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      text: async () =>
        '<html><body><p>Dune is a 1965 science fiction novel by Frank Herbert.</p></body></html>',
    })

    const request = new NextRequest('http://localhost:3000/api/chat', {
      method: 'POST',
      body: JSON.stringify({
        message: 'Tell me about this book',
        history: [],
        bookId: 'b1',
      }),
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '5.6.7.8',
        'user-agent': 'jest',
      },
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(String(data.reply)).toContain('MOCK_OPENAI_REPLY')
    expect(global.fetch).toHaveBeenCalled()
    expect(String((global.fetch as jest.Mock).mock.calls[0]?.[0])).toContain(
      'en.wikipedia.org/api/rest_v1/page/html/Dune'
    )

    const callArg = openAIChatCreateMock.mock.calls[0]?.[0]
    const sentMessages = callArg?.messages ?? []
    expect(JSON.stringify(sentMessages)).toContain('WIKIPEDIA_CONTEXT')
    expect(JSON.stringify(sentMessages)).toContain('Title: Dune')
  })

  test('caches Wikipedia evidence for 1 day (no second fetch)', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue({ id: 'u1' })

    ;(global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      text: async () =>
        '<html><body><p>The Hobbit is a children\'s fantasy novel by J. R. R. Tolkien.</p></body></html>',
    })

    const makeReq = () =>
      new NextRequest('http://localhost:3000/api/chat', {
        method: 'POST',
        body: JSON.stringify({ message: 'The Hobbit', history: [] }),
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '1.1.1.1',
          'user-agent': 'jest',
        },
      })

    const r1 = await POST(makeReq())
    expect(r1.status).toBe(200)
    expect(global.fetch).toHaveBeenCalledTimes(1)

    const r2 = await POST(makeReq())
    expect(r2.status).toBe(200)
    expect(global.fetch).toHaveBeenCalledTimes(1)
  })

  test('enforces daily token budget for anonymous users', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue(null)

    const headers = {
      'content-type': 'application/json',
      'x-forwarded-for': '9.9.9.9',
      'user-agent': 'jest',
    }

    const makeReq = () =>
      new NextRequest('http://localhost:3000/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: 'hi',
          history: [],
          maxOutputTokens: 600,
        }),
      })

    // Anonymous daily budget is 3000; exact request count depends on token estimation.
    let okCount = 0
    let limitedResponse: Response | null = null

    for (let i = 0; i < 12; i++) {
      const r = await POST(makeReq())
      if (r.status === 200) {
        okCount += 1
        continue
      }
      if (r.status === 429) {
        limitedResponse = r
        break
      }
      throw new Error(`Unexpected status: ${r.status}`)
    }

    expect(okCount).toBeGreaterThanOrEqual(1)
    expect(limitedResponse).not.toBeNull()

    const data = await limitedResponse!.json()
    expect(String(data.error)).toMatch(/limit/i)
  })
})
