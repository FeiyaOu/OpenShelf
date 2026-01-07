/**
 * @jest-environment node
 */

import { POST, GET } from '@/app/api/cart/route'
import { PATCH } from '@/app/api/cart/[itemId]/route'
import { NextRequest } from 'next/server'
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
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
      deleteMany: jest.fn(),
    },
  },
}))

jest.mock('@/lib/auth')

const mockPrisma = prisma as unknown as {
  book: { findUnique: jest.Mock }
  cartItem: {
    findFirst: jest.Mock
    create: jest.Mock
    update: jest.Mock
    findMany: jest.Mock
    deleteMany: jest.Mock
  }
}
const mockVerifyAuth = verifyAuth as jest.MockedFunction<typeof verifyAuth>

describe('/api/cart - Stock Validation', () => {
  const mockUser = { id: 'user-1', email: 'test@example.com', name: 'Test User', role: UserRole.USER }
  const mockBook = {
    id: 'book-1',
    title: 'Test Book',
    author: 'Test Author',
    price: 19.99,
    stock: 5, // Only 5 copies available
    condition: 'NEW',
    category: 'Fiction'
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockVerifyAuth.mockResolvedValue(mockUser)
  })

  describe('POST /api/cart - Add to Cart Stock Validation', () => {
    test('should reject adding item when book is out of stock', async () => {
      const outOfStockBook = { ...mockBook, stock: 0 }
      mockPrisma.book.findUnique.mockResolvedValue(outOfStockBook)

      const request = new NextRequest('http://localhost:3000/api/cart', {
        method: 'POST',
        body: JSON.stringify({ bookId: 'book-1', quantity: 1 }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Book is out of stock')
    })

    test('should reject adding more items than available stock', async () => {
      mockPrisma.book.findUnique.mockResolvedValue(mockBook) // 5 in stock
      mockPrisma.cartItem.findFirst.mockResolvedValue(null) // No existing cart item

      const request = new NextRequest('http://localhost:3000/api/cart', {
        method: 'POST',
        body: JSON.stringify({ bookId: 'book-1', quantity: 10 }), // Requesting 10, only 5 available
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Only 5 copies available in stock')
    })

    test('should reject adding when existing cart + new quantity exceeds stock', async () => {
      mockPrisma.book.findUnique.mockResolvedValue(mockBook) // 5 in stock
      mockPrisma.cartItem.findFirst.mockResolvedValue({
        id: 'cart-1',
        userId: 'user-1',
        bookId: 'book-1',
        quantity: 3 // Already have 3 in cart
      })

      const request = new NextRequest('http://localhost:3000/api/cart', {
        method: 'POST',
        body: JSON.stringify({ bookId: 'book-1', quantity: 3 }), // Adding 3 more (total would be 6, exceeds stock of 5)
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Cannot add 3 more. Only 2 more copies available (you already have 3 in cart)')
    })

    test('should successfully add item when stock is sufficient', async () => {
      mockPrisma.book.findUnique.mockResolvedValue(mockBook) // 5 in stock
      mockPrisma.cartItem.findFirst.mockResolvedValue(null) // No existing cart item

      const newCartItem = {
        id: 'cart-1',
        userId: 'user-1',
        bookId: 'book-1',
        quantity: 2,
        book: mockBook
      }
      mockPrisma.cartItem.create.mockResolvedValue(newCartItem)

      const request = new NextRequest('http://localhost:3000/api/cart', {
        method: 'POST',
        body: JSON.stringify({ bookId: 'book-1', quantity: 2 }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data).toEqual(newCartItem)
      expect(mockPrisma.cartItem.create).toHaveBeenCalledWith({
        data: {
          userId: 'user-1',
          bookId: 'book-1',
          quantity: 2
        },
        include: { book: true }
      })
    })
  })

  describe('PATCH /api/cart/[itemId] - Update Quantity Stock Validation', () => {
    test('should reject updating quantity beyond available stock', async () => {
      const existingCartItem = {
        id: 'cart-1',
        userId: 'user-1',
        bookId: 'book-1',
        quantity: 2,
        book: mockBook // 5 in stock
      }
      
      mockPrisma.cartItem.findFirst.mockResolvedValue(existingCartItem)

      const request = new NextRequest('http://localhost:3000/api/cart/book-1', {
        method: 'PATCH',
        body: JSON.stringify({ quantity: 10 }), // Requesting 10, only 5 available
      })

      const response = await PATCH(request, { params: Promise.resolve({ itemId: 'book-1' }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.error).toBe('Only 5 copies available in stock')
    })

    test('should successfully update quantity when within stock limits', async () => {
      const existingCartItem = {
        id: 'cart-1',
        userId: 'user-1',
        bookId: 'book-1',
        quantity: 2,
        book: mockBook // 5 in stock
      }

      const updatedCartItem = {
        ...existingCartItem,
        quantity: 4,
        book: mockBook
      }
      
      mockPrisma.cartItem.findFirst.mockResolvedValue(existingCartItem)
      mockPrisma.cartItem.update.mockResolvedValue(updatedCartItem)

      const request = new NextRequest('http://localhost:3000/api/cart/book-1', {
        method: 'PATCH',
        body: JSON.stringify({ quantity: 4 }), // Updating to 4, within stock of 5
      })

      const response = await PATCH(request, { params: Promise.resolve({ itemId: 'book-1' }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data).toEqual(updatedCartItem)
      expect(mockPrisma.cartItem.update).toHaveBeenCalledWith({
        where: { id: 'cart-1' },
        data: { quantity: 4 },
        include: { book: true }
      })
    })

    test('should remove item when quantity is set to 0', async () => {
      mockPrisma.cartItem.deleteMany.mockResolvedValue({ count: 1 })

      const request = new NextRequest('http://localhost:3000/api/cart/book-1', {
        method: 'PATCH',
        body: JSON.stringify({ quantity: 0 }),
      })

      const response = await PATCH(request, { params: Promise.resolve({ itemId: 'book-1' }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.message).toBe('Item removed from cart')
      expect(mockPrisma.cartItem.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'user-1', bookId: 'book-1' }
      })
    })
  })

  describe('Edge Cases', () => {
    test('should handle book not found', async () => {
      mockPrisma.book.findUnique.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/cart', {
        method: 'POST',
        body: JSON.stringify({ bookId: 'nonexistent-book', quantity: 1 }),
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Book not found')
    })

    test('should handle cart item not found during update', async () => {
      mockPrisma.cartItem.findFirst.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/cart/book-1', {
        method: 'PATCH',
        body: JSON.stringify({ quantity: 2 }),
      })

      const response = await PATCH(request, { params: Promise.resolve({ itemId: 'book-1' }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.error).toBe('Item not found in cart')
    })
  })
})