/**
 * @jest-environment jsdom
 */
import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useCartQuery } from '@/hooks/useCart'
import { useAuth } from '@/context/AuthContext'

// Mock the auth context
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn(),
}))

const mockUseAuth = require('@/context/AuthContext').useAuth

// Mock fetch globally
global.fetch = jest.fn()

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  Wrapper.displayName = 'QueryClientWrapper'
  return Wrapper
}

describe('useCartQuery Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      user: { id: 'user-1', email: 'test@example.com', name: 'Test User' },
      login: jest.fn(),
      logout: jest.fn(),
      isAdmin: false,
    })
  })

  describe('Cart Data Fetching', () => {
    test('should fetch cart items when authenticated', async () => {
      const mockCartItems = [
        {
          id: 'cart-1',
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

      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockCartItems,
      })

      const { result } = renderHook(() => useCartQuery(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      expect(result.current.items).toEqual(mockCartItems)
      expect(fetch).toHaveBeenCalledWith('/api/cart', { credentials: 'include' })
    })

    test('should not fetch when user is not authenticated', () => {
      mockUseAuth.mockReturnValue({
        isAuthenticated: false,
        user: null,
        login: jest.fn(),
        logout: jest.fn(),
        isAdmin: false,
      })

      renderHook(() => useCartQuery(), {
        wrapper: createWrapper(),
      })

      expect(fetch).not.toHaveBeenCalled()
    })

    test('should handle fetch errors gracefully', async () => {
      ;(global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'))

      const { result } = renderHook(() => useCartQuery(), {
        wrapper: createWrapper(),
      })

      // Wait for the query to complete and have an error
      await waitFor(
        () => {
          expect(result.current.error).toBeTruthy()
          expect(result.current.isLoading).toBe(false)
        },
        { timeout: 3000 }
      )

      // Items should be empty array (default) when there's an error
      expect(result.current.items).toEqual([])
    })
  })

  describe('Cart Mutations', () => {
    test('should add item to cart', async () => {
      ;(global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [],
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [
            {
              id: 'cart-1',
              bookId: 'book-1',
              quantity: 1,
              book: { id: 'book-1', title: 'New Book', price: 15.99 },
            },
          ],
        })

      const { result } = renderHook(() => useCartQuery(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      const mockBook = {
        id: 'book-1',
        title: 'New Book',
        author: 'Author',
        price: 15.99,
        category: 'Fiction',
        isbn: '978-0123456789',
        description: 'Test book description',
        condition: 'NEW' as const,
        imageUrl: '/test.jpg',
        stock: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
      }

      result.current.addItem(mockBook, 1)

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookId: 'book-1', quantity: 1 }),
          credentials: 'include',
        })
      })
    })

    test('should update item quantity', async () => {
      const mockCartItems = [
        {
          id: 'cart-1',
          bookId: 'book-1',
          quantity: 2,
          book: { id: 'book-1', title: 'Test Book', price: 19.99 },
        },
      ]

      ;(global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockCartItems,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        })

      const { result } = renderHook(() => useCartQuery(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      result.current.updateQuantity('book-1', 3)

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/cart/book-1', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantity: 3 }),
          credentials: 'include',
        })
      })
    })

    test('should remove item from cart', async () => {
      ;(global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [],
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        })

      const { result } = renderHook(() => useCartQuery(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      result.current.removeItem('book-1')

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/cart/book-1', {
          method: 'DELETE',
          credentials: 'include',
        })
      })
    })

    test('should clear entire cart', async () => {
      ;(global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => [],
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        })

      const { result } = renderHook(() => useCartQuery(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      result.current.clearCart()

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/cart', {
          method: 'DELETE',
          credentials: 'include',
        })
      })
    })
  })

  describe('Cart Calculations', () => {
    test('should calculate total price correctly', async () => {
      const mockCartItems = [
        {
          id: 'cart-1',
          bookId: 'book-1',
          quantity: 2,
          book: { id: 'book-1', title: 'Book 1', price: 10.99 },
        },
        {
          id: 'cart-2',
          bookId: 'book-2',
          quantity: 1,
          book: { id: 'book-2', title: 'Book 2', price: 15.99 },
        },
      ]

      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockCartItems,
      })

      const { result } = renderHook(() => useCartQuery(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      expect(result.current.getTotalPrice()).toBe(37.97) // (10.99 * 2) + 15.99
    })

    test('should calculate total items correctly', async () => {
      const mockCartItems = [
        {
          id: 'cart-1',
          bookId: 'book-1',
          quantity: 3,
          book: { id: 'book-1', title: 'Book 1', price: 10.99 },
        },
        {
          id: 'cart-2',
          bookId: 'book-2',
          quantity: 2,
          book: { id: 'book-2', title: 'Book 2', price: 15.99 },
        },
      ]

      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockCartItems,
      })

      const { result } = renderHook(() => useCartQuery(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      expect(result.current.getTotalItems()).toBe(5) // 3 + 2
    })
  })

  describe('Race Condition Prevention', () => {
    test('should handle rapid successive mutations', async () => {
      let resolveCounter = 0
      ;(global.fetch as jest.Mock).mockImplementation(() => {
        return new Promise(resolve => {
          setTimeout(() => {
            resolveCounter++
            resolve({
              ok: true,
              json: async () => ({ success: true }),
            })
          }, 50) // Small delay to make mutations detectable
        })
      })

      const { result } = renderHook(() => useCartQuery(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false)
      })

      // Simulate rapid clicking
      result.current.updateQuantity('book-1', 1)
      result.current.updateQuantity('book-1', 2)
      result.current.updateQuantity('book-1', 3)

      // Wait for all mutations to complete
      await waitFor(() => {
        expect(result.current.isUpdatingQuantity).toBe(false)
      })

      // All mutations should have been called
      expect(fetch).toHaveBeenCalledTimes(4) // Initial fetch + 3 updates
    })
  })
})