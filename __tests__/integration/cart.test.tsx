/**
 * @jest-environment jsdom
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import CartPage from '@/app/cart/page'
import { useAuth } from '@/context/AuthContext'

// Mock dependencies
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn(),
}))

const mockUseAuth = require('@/context/AuthContext').useAuth

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}))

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

const mockCartItems = [
  {
    id: 'cart-1',
    userId: 'user-1',
    bookId: 'book-1',
    quantity: 2,
    book: {
      id: 'book-1',
      title: 'The Great Gatsby',
      author: 'F. Scott Fitzgerald',
      price: 15.99,
      category: 'Fiction',
      isbn: '978-0123456789',
      description: 'A classic American novel',
      condition: 'NEW' as const,
      imageUrl: '/test-image.jpg',
      stock: 10,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  },
  {
    id: 'cart-2',
    userId: 'user-1',
    bookId: 'book-2',
    quantity: 1,
    book: {
      id: 'book-2',
      title: 'To Kill a Mockingbird',
      author: 'Harper Lee',
      price: 12.99,
      category: 'Fiction',
      isbn: '978-0987654321',
      description: 'Another classic American novel',
      condition: 'NEW' as const,
      imageUrl: '/test-image-2.jpg',
      stock: 5,
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  },
]

describe('Cart Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      user: { id: 'user-1', email: 'test@example.com', name: 'Test User' },
      login: jest.fn(),
      logout: jest.fn(),
      isAdmin: false,
    })

    // Default successful fetch mock
    ;(global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => mockCartItems,
      status: 200,
    })
  })

  describe('Empty Cart State', () => {
    test('shows empty cart message when no items', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })

      render(<CartPage />, { wrapper: createWrapper() })

      await waitFor(() => {
        expect(screen.getByText('Your cart is empty')).toBeInTheDocument()
      })

      expect(screen.getByText('Browse Books')).toBeInTheDocument()
    })
  })

  describe('Cart with Items', () => {
    const mockCartItems = [
      {
        id: 'cart-1',
        bookId: 'book-1',
        quantity: 2,
        book: {
          id: 'book-1',
          title: 'The Great Gatsby',
          author: 'F. Scott Fitzgerald',
          price: 12.99,
          imageUrl: 'https://example.com/gatsby.jpg',
        },
      },
      {
        id: 'cart-2',
        bookId: 'book-2',
        quantity: 1,
        book: {
          id: 'book-2',
          title: 'To Kill a Mockingbird',
          author: 'Harper Lee',
          price: 14.99,
          imageUrl: null,
        },
      },
    ]

    test('displays cart items correctly', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockCartItems,
      })

      render(<CartPage />, { wrapper: createWrapper() })

      await waitFor(() => {
        expect(screen.getByText('The Great Gatsby')).toBeInTheDocument()
      })

      expect(screen.getByText('To Kill a Mockingbird')).toBeInTheDocument()
      expect(screen.getByText('by F. Scott Fitzgerald')).toBeInTheDocument()
      expect(screen.getByText('by Harper Lee')).toBeInTheDocument()
    })

    test('handles quantity updates correctly', async () => {
      ;(global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockCartItems,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        })

      render(<CartPage />, { wrapper: createWrapper() })

      await waitFor(() => {
        expect(screen.getByText('The Great Gatsby')).toBeInTheDocument()
      })

      // Find and click the increase button for the first item
      const increaseButtons = screen.getAllByText('+')
      fireEvent.click(increaseButtons[0])

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/cart/book-1', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantity: 3 }),
          credentials: 'include',
        })
      })
    })

    test('handles item removal correctly', async () => {
      ;(global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockCartItems,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        })

      render(<CartPage />, { wrapper: createWrapper() })

      await waitFor(() => {
        expect(screen.getByText('The Great Gatsby')).toBeInTheDocument()
      })

      // Find and click the remove button for the first item
      const removeButtons = screen.getAllByText('Remove')
      fireEvent.click(removeButtons[0])

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/cart/book-1', {
          method: 'DELETE',
          credentials: 'include',
        })
      })
    })

    test('handles clear cart functionality', async () => {
      ;(global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockCartItems,
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ success: true }),
        })

      render(<CartPage />, { wrapper: createWrapper() })

      await waitFor(() => {
        expect(screen.getByText('Clear Cart')).toBeInTheDocument()
      })

      const clearCartButton = screen.getByText('Clear Cart')
      fireEvent.click(clearCartButton)

      await waitFor(() => {
        expect(fetch).toHaveBeenCalledWith('/api/cart', {
          method: 'DELETE',
          credentials: 'include',
        })
      })
    })
  })

  describe('Error Handling', () => {
    test('handles API errors gracefully', async () => {
      // Reset all mocks and reject all fetch calls
      ;(global.fetch as jest.Mock).mockRejectedValue(new Error('API Error'))

      render(<CartPage />, { wrapper: createWrapper() })

      // Wait for the error message with longer timeout
      await waitFor(
        () => {
          expect(screen.getByText(/Error loading cart/)).toBeInTheDocument()
        },
        { timeout: 3000 }
      )
    })

    test('handles network errors for mutations', async () => {
      ;(global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockCartItems,
        })
        .mockRejectedValueOnce(new Error('Network error'))

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation()

      render(<CartPage />, { wrapper: createWrapper() })

      await waitFor(() => {
        expect(screen.getByText('The Great Gatsby')).toBeInTheDocument()
      })

      const increaseButtons = screen.getAllByText('+')
      fireEvent.click(increaseButtons[0])

      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalled()
      })

      consoleSpy.mockRestore()
    })
  })

  describe('Race Condition Prevention', () => {
    test('prevents multiple simultaneous operations', async () => {
      ;(global.fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockCartItems,
        })
        .mockImplementation(() => 
          new Promise(resolve => 
            setTimeout(() => resolve({
              ok: true,
              json: async () => ({ success: true }),
            }), 200) // Longer delay to see disabled state
          )
        )

      render(<CartPage />, { wrapper: createWrapper() })

      await waitFor(() => {
        expect(screen.getByText('The Great Gatsby')).toBeInTheDocument()
      })

      const increaseButtons = screen.getAllByText('+')
      
      // Click once to trigger mutation
      fireEvent.click(increaseButtons[0])

      // Check button is disabled during mutation
      await waitFor(() => {
        expect(increaseButtons[0]).toBeDisabled()
      })

      // Wait for mutation to complete
      await waitFor(() => {
        expect(increaseButtons[0]).not.toBeDisabled()
      }, { timeout: 1000 })
    })
  })

  describe('Authentication Integration', () => {
    test('handles unauthenticated state', () => {
      mockUseAuth.mockReturnValue({
        isAuthenticated: false,
        user: null,
        login: jest.fn(),
        logout: jest.fn(),
        isAdmin: false,
      })

      render(<CartPage />, { wrapper: createWrapper() })

      // Should not make any fetch requests when not authenticated
      expect(fetch).not.toHaveBeenCalled()
    })
  })

  describe('Accessibility', () => {
    test('has proper semantic structure', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockCartItems,
      })

      render(<CartPage />, { wrapper: createWrapper() })

      await waitFor(() => {
        expect(screen.getByRole('heading', { name: 'Shopping Cart' })).toBeInTheDocument()
      })

      // Check for proper button roles
      const buttons = screen.getAllByRole('button')
      expect(buttons.length).toBeGreaterThan(0)
    })

    test('supports keyboard navigation', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockCartItems,
      })

      const user = userEvent.setup()

      render(<CartPage />, { wrapper: createWrapper() })

      await waitFor(() => {
        expect(screen.getByText('The Great Gatsby')).toBeInTheDocument()
      })

      // Test that buttons are focusable and keyboard accessible
      const increaseButton = screen.getAllByText('+')[0]
      
      // Click to focus and test keyboard activation
      increaseButton.focus()
      expect(document.activeElement).toBe(increaseButton)
      
      // Test keyboard activation
      await user.keyboard(' ') // Space key
      // Button should be clickable with keyboard
    })
  })
})