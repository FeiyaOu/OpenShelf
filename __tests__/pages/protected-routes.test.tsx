import { render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import CartPage from '@/app/cart/page'
import CheckoutPage from '@/app/checkout/page'

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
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

function renderWithAuth(component: React.ReactElement, isAuthenticated = false) {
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

  return render(
    <QueryClientProvider client={queryClient}>
      {component}
    </QueryClientProvider>
  )
}

describe('Protected Routes', () => {
  const mockPush = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    ;(useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
    })
  })

  describe('Cart Page Protection', () => {
    test('should redirect unauthenticated users to login', async () => {
      renderWithAuth(<CartPage />, false)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/login')
      })
    })

    test('should show login prompt for unauthenticated users', async () => {
      renderWithAuth(<CartPage />, false)

      await waitFor(() => {
        expect(screen.getByText('Please Log In')).toBeInTheDocument()
        expect(screen.getByText('You need to log in to view your cart.')).toBeInTheDocument()
      })
    })

    test('should show cart content for authenticated users', async () => {
      // Mock cart API response
      ;(fetch as jest.Mock)
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve({ user: { id: '1', email: 'test@example.com' } }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: () => Promise.resolve([]), // Empty cart
        })

      renderWithAuth(<CartPage />, true)

      await waitFor(() => {
        expect(screen.getByText('Shopping Cart')).toBeInTheDocument()
      })
    })

    test('should show authentication loading state', () => {
      mockAuthContextValue.isLoading = true
      renderWithAuth(<CartPage />, false)
      
      expect(screen.getByText('Checking authentication...')).toBeInTheDocument()
      
      // Reset loading state
      mockAuthContextValue.isLoading = false
    })
  })

  describe('Checkout Page Protection', () => {
    test('should redirect unauthenticated users to login with return URL', async () => {
      renderWithAuth(<CheckoutPage />, false)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/login?redirect=/checkout')
      })
    })

    test('should show login prompt for unauthenticated users', async () => {
      renderWithAuth(<CheckoutPage />, false)

      await waitFor(() => {
        expect(screen.getByText('Please log in to continue with checkout')).toBeInTheDocument()
      })
    })

    test('should show authentication loading state', () => {
      mockAuthContextValue.isLoading = true
      renderWithAuth(<CheckoutPage />, false)
      
      expect(screen.getByText('Loading...')).toBeInTheDocument()
      
      // Reset loading state
      mockAuthContextValue.isLoading = false
    })

    test('should show checkout content for authenticated users with items', async () => {
      // Mock authenticated user and cart with items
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
              quantity: 1,
              book: {
                id: 'book1',
                title: 'Test Book',
                price: 19.99
              }
            }
          ]),
        })

      renderWithAuth(<CheckoutPage />, true)

      await waitFor(() => {
        expect(screen.getByText('Checkout')).toBeInTheDocument()
      })
    })
  })
})