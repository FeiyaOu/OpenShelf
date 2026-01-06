/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { GET, POST, DELETE } from '@/app/api/cart/route'
import { PATCH, DELETE as DELETE_ITEM } from '@/app/api/cart/[itemId]/route'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'
import { UserRole } from '@prisma/client'

// Mock dependencies
jest.mock('@/lib/prisma', () => ({
  prisma: {
    book: {
      findUnique: jest.fn(),
    },
    cartItem: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      deleteMany: jest.fn(),
      findFirst: jest.fn(),
    },
  },
}))

jest.mock('@/lib/auth')
const mockVerifyAuth = verifyAuth as jest.MockedFunction<typeof verifyAuth>

const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  name: 'Test User',
  role: UserRole.USER,
}

describe('Cart API Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockVerifyAuth.mockResolvedValue(mockUser)
  })

  describe('GET /api/cart', () => {
    test('should return user cart items', async () => {
      const mockCartItems = [
        {
          id: 'cart-1',
          userId: 'user-1',
          bookId: 'book-1',
          quantity: 2,
          book: {
            id: 'book-1',
            title: 'Test Book',
            author: 'Test Author',
            price: 19.99,
          },
        },
      ]

      ;(prisma.cartItem.findMany as jest.Mock).mockResolvedValue(mockCartItems)

      const request = new NextRequest('http://localhost:3000/api/cart')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(mockCartItems)
      expect(prisma.cartItem.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        include: { book: true },
      })
    })

    test('should return 401 if user not authenticated', async () => {
      mockVerifyAuth.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/cart')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(401)
      expect(data.error).toBe('Unauthorized')
    })

    test('should handle database errors', async () => {
      ;(prisma.cartItem.findMany as jest.Mock).mockRejectedValue(
        new Error('Database error')
      )

      const request = new NextRequest('http://localhost:3000/api/cart')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.error).toBe('Internal server error')
    })
  })

  describe('POST /api/cart', () => {
    test('should add new item to cart', async () => {
      const mockBook = {
        id: 'book-1',
        title: 'Test Book',
        price: 19.99,
        stock: 10,
      }
      const mockCartItem = {
        id: 'cart-1',
        userId: 'user-1',
        bookId: 'book-1',
        quantity: 1,
        book: { id: 'book-1', title: 'Test Book', price: 19.99 },
      }

      ;(prisma.book.findUnique as jest.Mock).mockResolvedValue(mockBook)
      ;(prisma.cartItem.findFirst as jest.Mock).mockResolvedValue(null)
      ;(prisma.cartItem.create as jest.Mock).mockResolvedValue(mockCartItem)

      const request = new NextRequest('http://localhost:3000/api/cart', {
        method: 'POST',
        body: JSON.stringify({ bookId: 'book-1', quantity: 1 }),
        headers: { 'Content-Type': 'application/json' },
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data).toEqual(mockCartItem)
      expect(prisma.cartItem.create).toHaveBeenCalledWith({
        data: { userId: 'user-1', bookId: 'book-1', quantity: 1 },
        include: { book: true },
      })
    })

    test('should update existing item quantity', async () => {
      const mockBook = {
        id: 'book-1',
        title: 'Test Book',
        price: 19.99,
        stock: 10,
      }
      const existingItem = {
        id: 'cart-1',
        userId: 'user-1',
        bookId: 'book-1',
        quantity: 1,
      }

      const updatedItem = {
        ...existingItem,
        quantity: 3,
        book: { id: 'book-1', title: 'Test Book', price: 19.99 },
      }

      ;(prisma.book.findUnique as jest.Mock).mockResolvedValue(mockBook)
      ;(prisma.cartItem.findFirst as jest.Mock).mockResolvedValue(existingItem)
      ;(prisma.cartItem.update as jest.Mock).mockResolvedValue(updatedItem)

      const request = new NextRequest('http://localhost:3000/api/cart', {
        method: 'POST',
        body: JSON.stringify({ bookId: 'book-1', quantity: 2 }),
        headers: { 'Content-Type': 'application/json' },
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(updatedItem)
      expect(prisma.cartItem.update).toHaveBeenCalledWith({
        where: { id: 'cart-1' },
        data: { quantity: 3 }, // 1 + 2
        include: { book: true },
      })
    })
  })

  describe('DELETE /api/cart', () => {
    test('should clear entire cart', async () => {
      ;(prisma.cartItem.deleteMany as jest.Mock).mockResolvedValue({ count: 3 })

      const request = new NextRequest('http://localhost:3000/api/cart', {
        method: 'DELETE',
      })

      const response = await DELETE(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Cart cleared successfully')
      expect(prisma.cartItem.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
      })
    })
  })

  describe('PATCH /api/cart/[itemId]', () => {
    test('should update item quantity', async () => {
      const cartItem = {
        id: 'cart-1',
        userId: 'user-1',
        bookId: 'book-1',
        quantity: 1,
        book: { id: 'book-1', title: 'Test Book', price: 19.99, stock: 10 },
      }

      const updatedItem = {
        ...cartItem,
        quantity: 3,
        book: { id: 'book-1', title: 'Test Book', price: 19.99 },
      }

      ;(prisma.cartItem.findFirst as jest.Mock).mockResolvedValue(cartItem)
      ;(prisma.cartItem.update as jest.Mock).mockResolvedValue(updatedItem)

      const request = new NextRequest('http://localhost:3000/api/cart/book-1', {
        method: 'PATCH',
        body: JSON.stringify({ quantity: 3 }),
        headers: { 'Content-Type': 'application/json' },
      })

      const params = Promise.resolve({ itemId: 'book-1' })
      const response = await PATCH(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(updatedItem)
    })

    test('should remove item when quantity <= 0', async () => {
      ;(prisma.cartItem.deleteMany as jest.Mock).mockResolvedValue({ count: 1 })

      const request = new NextRequest('http://localhost:3000/api/cart/book-1', {
        method: 'PATCH',
        body: JSON.stringify({ quantity: 0 }),
        headers: { 'Content-Type': 'application/json' },
      })

      const params = Promise.resolve({ itemId: 'book-1' })
      const response = await PATCH(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Item removed from cart')
      expect(prisma.cartItem.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', bookId: 'book-1' },
      })
    })

    test('should return 404 if item not found', async () => {
      ;(prisma.cartItem.findFirst as jest.Mock).mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/cart/book-1', {
        method: 'PATCH',
        body: JSON.stringify({ quantity: 3 }),
        headers: { 'Content-Type': 'application/json' },
      })

      const params = Promise.resolve({ itemId: 'book-1' })
      const response = await PATCH(request, { params })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Item not found in cart')
    })
  })

  describe('DELETE /api/cart/[itemId]', () => {
    test('should remove specific item', async () => {
      ;(prisma.cartItem.deleteMany as jest.Mock).mockResolvedValue({ count: 1 })

      const request = new NextRequest('http://localhost:3000/api/cart/book-1', {
        method: 'DELETE',
      })

      const params = Promise.resolve({ itemId: 'book-1' })
      const response = await DELETE_ITEM(request, { params })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Item removed from cart')
      expect(data.deletedCount).toBe(1)
      expect(prisma.cartItem.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', bookId: 'book-1' },
      })
    })
  })

  describe('Authentication', () => {
    test('should return 401 for all routes when not authenticated', async () => {
      mockVerifyAuth.mockResolvedValue(null)

      const routes = [
        { method: 'GET', url: 'http://localhost:3000/api/cart', handler: GET },
        { method: 'POST', url: 'http://localhost:3000/api/cart', handler: POST },
        { method: 'DELETE', url: 'http://localhost:3000/api/cart', handler: DELETE },
      ]

      for (const route of routes) {
        const request = new NextRequest(route.url, { method: route.method })
        const response = await route.handler(request)
        const data = await response.json()

        expect(response.status).toBe(401)
        expect(data.error).toMatch(/Unauthorized|Authentication required/)
      }
    })
  })
})