/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { GET as GET_ORDERS } from '@/app/api/orders/route'
import { GET as GET_ORDER } from '@/app/api/orders/[id]/route'
import { PATCH as PATCH_ORDER } from '@/app/api/orders/[id]/route'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'

jest.mock('@/lib/prisma', () => ({
  prisma: {
    order: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}))

jest.mock('@/lib/auth')
const mockVerifyAuth = verifyAuth as jest.MockedFunction<typeof verifyAuth>

describe('Orders API Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('GET /api/orders', () => {
    test('returns 401 when unauthenticated', async () => {
      mockVerifyAuth.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/orders')
      const response = await GET_ORDERS(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    test('returns only user orders for regular user', async () => {
      mockVerifyAuth.mockResolvedValue({
        id: 'user-1',
        email: 'u@example.com',
        name: 'User',
        role: 'USER',
      })

      const mockOrders = [{ id: 'order-1', userId: 'user-1', items: [] }]
      ;(prisma.order.findMany as jest.Mock).mockResolvedValue(mockOrders)

      const request = new NextRequest('http://localhost:3000/api/orders')
      const response = await GET_ORDERS(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockOrders)
      expect(prisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 'user-1' } })
      )
    })

    test('returns all orders for admin user', async () => {
      mockVerifyAuth.mockResolvedValue({
        id: 'admin-1',
        email: 'a@example.com',
        name: 'Admin',
        role: 'ADMIN',
      })

      const mockOrders = [
        { id: 'order-1', userId: 'user-1', items: [] },
        { id: 'order-2', userId: 'user-2', items: [] },
      ]
      ;(prisma.order.findMany as jest.Mock).mockResolvedValue(mockOrders)

      const request = new NextRequest('http://localhost:3000/api/orders')
      const response = await GET_ORDERS(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockOrders)
      expect(prisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: {} })
      )
    })

    test('returns 400 for invalid status', async () => {
      mockVerifyAuth.mockResolvedValue({
        id: 'user-1',
        email: 'u@example.com',
        name: 'User',
        role: 'USER',
      })

      const request = new NextRequest(
        'http://localhost:3000/api/orders?status=NOT_A_REAL_STATUS'
      )
      const response = await GET_ORDERS(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Invalid status')
    })
  })

  describe('GET /api/orders/[id]', () => {
    test('returns 404 when order not found', async () => {
      mockVerifyAuth.mockResolvedValue({
        id: 'user-1',
        email: 'u@example.com',
        name: 'User',
        role: 'USER',
      })
      ;(prisma.order.findUnique as jest.Mock).mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/orders/order-1')
      const response = await GET_ORDER(request, { params: { id: 'order-1' } })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Order not found')
    })

    test('returns 403 when order belongs to another user', async () => {
      mockVerifyAuth.mockResolvedValue({
        id: 'user-1',
        email: 'u@example.com',
        name: 'User',
        role: 'USER',
      })

      ;(prisma.order.findUnique as jest.Mock).mockResolvedValue({
        id: 'order-1',
        userId: 'user-2',
        items: [],
      })

      const request = new NextRequest('http://localhost:3000/api/orders/order-1')
      const response = await GET_ORDER(request, { params: { id: 'order-1' } })
      const data = await response.json()

      expect(response.status).toBe(403)
      expect(data.error).toBe('Forbidden')
    })

    test('returns order when it belongs to the user', async () => {
      mockVerifyAuth.mockResolvedValue({
        id: 'user-1',
        email: 'u@example.com',
        name: 'User',
        role: 'USER',
      })

      const mockOrder = {
        id: 'order-1',
        userId: 'user-1',
        items: [{ id: 'item-1', bookId: 'book-1', quantity: 1, price: 9.99 }],
      }
      ;(prisma.order.findUnique as jest.Mock).mockResolvedValue(mockOrder)

      const request = new NextRequest('http://localhost:3000/api/orders/order-1')
      const response = await GET_ORDER(request, { params: { id: 'order-1' } })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockOrder)
      expect(prisma.order.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'order-1' } })
      )
    })
  })

  describe('PATCH /api/orders/[id]', () => {
    test('returns 401 when unauthenticated', async () => {
      mockVerifyAuth.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/orders/order-1', {
        method: 'PATCH',
        body: JSON.stringify({ status: 'SHIPPED' }),
      })

      const response = await PATCH_ORDER(request, { params: { id: 'order-1' } })
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    test('returns 403 when not admin', async () => {
      mockVerifyAuth.mockResolvedValue({
        id: 'user-1',
        email: 'u@example.com',
        name: 'User',
        role: 'USER',
      })

      const request = new NextRequest('http://localhost:3000/api/orders/order-1', {
        method: 'PATCH',
        body: JSON.stringify({ status: 'SHIPPED' }),
      })

      const response = await PATCH_ORDER(request, { params: { id: 'order-1' } })
      const data = await response.json()

      expect(response.status).toBe(403)
      expect(data.error).toBe('Forbidden')
    })

    test('returns 400 for invalid status', async () => {
      mockVerifyAuth.mockResolvedValue({
        id: 'admin-1',
        email: 'a@example.com',
        name: 'Admin',
        role: 'ADMIN',
      })

      const request = new NextRequest('http://localhost:3000/api/orders/order-1', {
        method: 'PATCH',
        body: JSON.stringify({ status: 'NOT_A_REAL_STATUS' }),
      })

      const response = await PATCH_ORDER(request, { params: { id: 'order-1' } })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Invalid status')
    })

    test('returns 404 when order not found', async () => {
      mockVerifyAuth.mockResolvedValue({
        id: 'admin-1',
        email: 'a@example.com',
        name: 'Admin',
        role: 'ADMIN',
      })

      ;(prisma.order.update as jest.Mock).mockRejectedValue({ code: 'P2025' })

      const request = new NextRequest('http://localhost:3000/api/orders/order-1', {
        method: 'PATCH',
        body: JSON.stringify({ status: 'SHIPPED' }),
      })

      const response = await PATCH_ORDER(request, { params: { id: 'order-1' } })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Order not found')
    })

    test('updates status for admin and returns updated order', async () => {
      mockVerifyAuth.mockResolvedValue({
        id: 'admin-1',
        email: 'a@example.com',
        name: 'Admin',
        role: 'ADMIN',
      })

      const updatedOrder = {
        id: 'order-1',
        userId: 'user-1',
        status: 'SHIPPED',
        items: [],
      }
      ;(prisma.order.update as jest.Mock).mockResolvedValue(updatedOrder)

      const request = new NextRequest('http://localhost:3000/api/orders/order-1', {
        method: 'PATCH',
        body: JSON.stringify({ status: 'SHIPPED' }),
      })

      const response = await PATCH_ORDER(request, { params: { id: 'order-1' } })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(updatedOrder)
      expect(prisma.order.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'order-1' },
          data: { status: 'SHIPPED' },
        })
      )
    })
  })
})
