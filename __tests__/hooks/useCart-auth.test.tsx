import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useCartQuery } from '@/hooks/useCart'

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ push: jest.fn() })),
}))

// Mock AuthContext
const mockAuthContextValue = {
  user: null as any,
  isAuthenticated: false,
  isLoading: false,
  isAdmin: false,
  login: jest.fn(),
  logout: jest.fn(),
  register: jest.fn()
}

jest.mock('@/context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => mockAuthContextValue,
}))

global.fetch = jest.fn()

function createWrapper(isAuthenticated = false) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  // Set mock auth state
  mockAuthContextValue.isAuthenticated = isAuthenticated
  mockAuthContextValue.user = isAuthenticated 
    ? { id: '1', email: 'test@example.com', name: 'Test User', role: 'USER' }
    : null

  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  )
  Wrapper.displayName = 'QueryClientWrapper'
  return Wrapper
}

describe('useCart Authentication Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('should return empty cart data when not authenticated', async () => {
    const { result } = renderHook(() => useCartQuery(), {
      wrapper: createWrapper(false)
    })

    await waitFor(() => {
      expect(result.current.items).toEqual([])
      expect(result.current.isLoading).toBe(false)
      expect(result.current.error).toBe(null)
    })
  })

  test('should disable cart operations when not authenticated', async () => {
    const { result } = renderHook(() => useCartQuery(), {
      wrapper: createWrapper(false)
    })

    await waitFor(() => {
      expect(typeof result.current.addItem).toBe('function')
      expect(typeof result.current.removeItem).toBe('function')
      expect(typeof result.current.updateQuantity).toBe('function')
      expect(typeof result.current.clearCart).toBe('function')
    })

    // These should be no-op functions when not authenticated
    result.current.addItem({
      id: 'book1',
      title: 'Test Book',
      author: 'Test Author',
      price: 10.99,
      condition: 'NEW',
      category: 'Fiction',
      stock: 5,
      isbn: '978-0123456789',
      description: 'Test description',
      imageUrl: null,
      createdAt: new Date(),
      updatedAt: new Date()
    })

    // Should not make any API calls for adding items
    expect(fetch).not.toHaveBeenCalledWith('/api/cart', expect.any(Object))
  })

  test('should fetch cart data when authenticated', async () => {
    // Setup authenticated mock
    ;(fetch as jest.Mock)
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ user: { id: '1', email: 'test@example.com' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([
          {
            id: 'cart1',
            bookId: 'book1',
            quantity: 2,
            book: {
              id: 'book1',
              title: 'Test Book',
              author: 'Test Author',
              price: 10.99
            }
          }
        ]),
      })

    const { result } = renderHook(() => useCartQuery(), {
      wrapper: createWrapper(true)
    })

    await waitFor(() => {
      expect(result.current.items).toHaveLength(1)
      expect(result.current.items[0].book.title).toBe('Test Book')
    })
  })

  test('should return correct total calculations for authenticated users', async () => {
    // Mock cart with items
    ;(fetch as jest.Mock)
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ user: { id: '1', email: 'test@example.com' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([
          {
            id: 'cart1',
            bookId: 'book1',
            quantity: 2,
            book: { id: 'book1', title: 'Book 1', price: 10.00 }
          },
          {
            id: 'cart2',
            bookId: 'book2',
            quantity: 1,
            book: { id: 'book2', title: 'Book 2', price: 15.99 }
          }
        ]),
      })

    const { result } = renderHook(() => useCartQuery(), {
      wrapper: createWrapper(true)
    })

    await waitFor(() => {
      expect(result.current.getTotalItems()).toBe(3) // 2 + 1
      expect(result.current.getTotalPrice()).toBe(35.99) // (10.00 * 2) + (15.99 * 1)
    })
  })

  test('should return zero totals when not authenticated', async () => {
    const { result } = renderHook(() => useCartQuery(), {
      wrapper: createWrapper(false)
    })

    await waitFor(() => {
      expect(result.current.getTotalItems()).toBe(0)
      expect(result.current.getTotalPrice()).toBe(0)
    })
  })

  test('should disable loading states when not authenticated', async () => {
    const { result } = renderHook(() => useCartQuery(), {
      wrapper: createWrapper(false)
    })

    await waitFor(() => {
      expect(result.current.isAddingItem).toBe(false)
      expect(result.current.isRemovingItem).toBe(false)
      expect(result.current.isUpdatingQuantity).toBe(false)
      expect(result.current.isClearingCart).toBe(false)
    })
  })
})