/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { PATCH } from '@/app/api/orders/[id]/route'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'

jest.mock('@/lib/prisma', () => ({
  prisma: {
    $transaction: jest.fn(),
    order: {
      findUnique: jest.fn(),
      updateMany: jest.fn(),
      update: jest.fn(),
    },
    book: {
      update: jest.fn(),
    },
  },
}))

jest.mock('@/lib/auth')
const mockVerifyAuth = verifyAuth as jest.MockedFunction<typeof verifyAuth>

describe('Order cancel API', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('returns 401 when unauthenticated', async () => {
    mockVerifyAuth.mockResolvedValue(null)

    const req = new NextRequest('http://localhost:3000/api/orders/order-1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'CANCELLED' }),
    })

    const res = await PATCH(req, { params: { id: 'order-1' } } as any)
    expect(res.status).toBe(401)
  })

  test('user can cancel own PENDING order and restocks', async () => {
    mockVerifyAuth.mockResolvedValue({ id: 'user-1', email: 'u@test.com', role: 'USER' } as any)

    ;(prisma.$transaction as jest.Mock).mockImplementation(async (fn: any) => {
      const tx = {
        order: {
          findUnique: jest
            .fn()
            .mockResolvedValueOnce({
              id: 'order-1',
              userId: 'user-1',
              status: 'PENDING',
              items: [{ bookId: 'book-1', quantity: 2 }],
            })
            .mockResolvedValueOnce({ id: 'order-1', status: 'CANCELLED' }),
          updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        },
        book: {
          update: jest.fn().mockResolvedValue({ id: 'book-1' }),
        },
      }
      return fn(tx)
    })

    const req = new NextRequest('http://localhost:3000/api/orders/order-1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'CANCELLED' }),
    })

    const res = await PATCH(req, { params: { id: 'order-1' } } as any)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.status).toBe('CANCELLED')
  })

  test('user cannot cancel SHIPPED order', async () => {
    mockVerifyAuth.mockResolvedValue({ id: 'user-1', email: 'u@test.com', role: 'USER' } as any)

    ;(prisma.$transaction as jest.Mock).mockImplementation(async (fn: any) => {
      const tx = {
        order: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'order-1',
            userId: 'user-1',
            status: 'SHIPPED',
            items: [{ bookId: 'book-1', quantity: 2 }],
          }),
          updateMany: jest.fn(),
        },
        book: {
          update: jest.fn(),
        },
      }
      return fn(tx)
    })

    const req = new NextRequest('http://localhost:3000/api/orders/order-1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'CANCELLED' }),
    })

    const res = await PATCH(req, { params: { id: 'order-1' } } as any)
    expect(res.status).toBe(400)
  })

  test("user cannot cancel someone else's order", async () => {
    mockVerifyAuth.mockResolvedValue({ id: 'user-1', email: 'u@test.com', role: 'USER' } as any)

    ;(prisma.$transaction as jest.Mock).mockImplementation(async (fn: any) => {
      const tx = {
        order: {
          findUnique: jest.fn().mockResolvedValue({
            id: 'order-1',
            userId: 'user-2',
            status: 'PENDING',
            items: [],
          }),
          updateMany: jest.fn(),
        },
        book: {
          update: jest.fn(),
        },
      }
      return fn(tx)
    })

    const req = new NextRequest('http://localhost:3000/api/orders/order-1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'CANCELLED' }),
    })

    const res = await PATCH(req, { params: { id: 'order-1' } } as any)
    expect(res.status).toBe(403)
  })
})
