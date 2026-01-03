/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { GET, POST } from '@/app/api/books/route'
import { prisma } from '@/lib/prisma'
import { verifyAdmin } from '@/lib/auth'

jest.mock('@/lib/prisma', () => ({
  prisma: { book: { findMany: jest.fn(), create: jest.fn() } },
}))

jest.mock('@/lib/auth', () => ({ verifyAdmin: jest.fn() }))
const mockVerifyAdmin = verifyAdmin as jest.MockedFunction<typeof verifyAdmin>

describe('Books API Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockVerifyAdmin.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' } as any)
  })

  test('GET /api/books builds filters from query params', async () => {
    ;(prisma.book.findMany as jest.Mock).mockResolvedValue([])

    const req = new NextRequest(
      'http://localhost:3000/api/books?search=gatsby&category=Fiction&condition=NEW,GOOD&minPrice=10&maxPrice=20'
    )
    const res = await GET(req)

    expect(res.status).toBe(200)
    expect(prisma.book.findMany).toHaveBeenCalledWith({
      where: {
        OR: [
          { title: { contains: 'gatsby', mode: 'insensitive' } },
          { author: { contains: 'gatsby', mode: 'insensitive' } },
          { isbn: { contains: 'gatsby', mode: 'insensitive' } },
        ],
        category: { contains: 'Fiction', mode: 'insensitive' },
        condition: { in: ['NEW', 'GOOD'] },
        price: { gte: 10, lte: 20 },
      },
      orderBy: { createdAt: 'desc' },
    })
  })

  test('POST /api/books returns 401 when not admin', async () => {
    mockVerifyAdmin.mockResolvedValueOnce(null)

    const req = new NextRequest('http://localhost:3000/api/books', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'T', author: 'A', category: 'Fiction', price: 1, condition: 'GOOD', stock: 1 }),
    })

    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  test('POST /api/books accepts category array and creates a book', async () => {
    ;(prisma.book.create as jest.Mock).mockResolvedValue({ id: 'b1' })

    const req = new NextRequest('http://localhost:3000/api/books', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        title: 'T',
        author: 'A',
        isbn: '',
        description: '',
        category: ['Fiction', 'Classic'],
        imageUrl: '',
        price: '19.99',
        condition: 'GOOD',
        stock: '2',
      }),
    })

    const res = await POST(req)

    expect(res.status).toBe(201)
    expect(prisma.book.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ category: 'Fiction, Classic', stock: 2 }) })
    )
  })
})
