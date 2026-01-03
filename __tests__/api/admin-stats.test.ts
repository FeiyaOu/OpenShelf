/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { GET } from '@/app/api/admin/stats/route'
import { prisma } from '@/lib/prisma'

jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: { count: jest.fn() },
    order: { count: jest.fn(), aggregate: jest.fn() },
    book: { count: jest.fn() },
  },
}))

describe('GET /api/admin/stats', () => {
  beforeEach(() => jest.clearAllMocks())

  test('returns totals and revenue', async () => {
    ;(prisma.user.count as jest.Mock).mockResolvedValue(2)
    ;(prisma.order.count as jest.Mock).mockResolvedValue(3)
    ;(prisma.book.count as jest.Mock).mockResolvedValue(4)
    ;(prisma.order.aggregate as jest.Mock).mockResolvedValue({ _sum: { total: 123 } })

    const req = new NextRequest('http://localhost:3000/api/admin/stats')
    const res = await GET(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data).toEqual({ totalUsers: 2, totalOrders: 3, totalBooks: 4, totalRevenue: 123 })
  })

  test('returns 500 when prisma throws', async () => {
    ;(prisma.user.count as jest.Mock).mockRejectedValue(new Error('db'))

    const req = new NextRequest('http://localhost:3000/api/admin/stats')
    const res = await GET(req)

    expect(res.status).toBe(500)
  })
})
