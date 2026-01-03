/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { GET, DELETE } from '@/app/api/books/[id]/route'
import { prisma } from '@/lib/prisma'
import { verifyAdmin } from '@/lib/auth'

jest.mock('@/lib/prisma', () => ({
  prisma: { book: { findUnique: jest.fn(), delete: jest.fn() } },
}))

jest.mock('@/lib/auth')
const mockVerifyAdmin = verifyAdmin as jest.MockedFunction<typeof verifyAdmin>

describe('Book by id API Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockVerifyAdmin.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' } as any)
  })

  test('GET /api/books/[id] returns 404 when missing', async () => {
    ;(prisma.book.findUnique as jest.Mock).mockResolvedValue(null)

    const request = new NextRequest('http://localhost:3000/api/books/b1')
    const response = await GET(request, { params: Promise.resolve({ id: 'b1' }) })

    expect(response.status).toBe(404)
  })

  test('GET /api/books/[id] returns book when found', async () => {
    ;(prisma.book.findUnique as jest.Mock).mockResolvedValue({ id: 'b1', title: 'T' })

    const request = new NextRequest('http://localhost:3000/api/books/b1')
    const response = await GET(request, { params: Promise.resolve({ id: 'b1' }) })
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toEqual({ id: 'b1', title: 'T' })
  })

  test('DELETE /api/books/[id] returns 401 when not admin', async () => {
    mockVerifyAdmin.mockResolvedValueOnce(null)

    const request = new NextRequest('http://localhost:3000/api/books/b1', { method: 'DELETE' })
    const response = await DELETE(request, { params: Promise.resolve({ id: 'b1' }) })

    expect(response.status).toBe(401)
  })

  test('DELETE /api/books/[id] deletes and returns success', async () => {
    ;(prisma.book.delete as jest.Mock).mockResolvedValue({ id: 'b1' })

    const request = new NextRequest('http://localhost:3000/api/books/b1', { method: 'DELETE' })
    const response = await DELETE(request, { params: Promise.resolve({ id: 'b1' }) })
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.message).toBe('Book deleted successfully')
    expect(prisma.book.delete).toHaveBeenCalledWith({ where: { id: 'b1' } })
  })
})
