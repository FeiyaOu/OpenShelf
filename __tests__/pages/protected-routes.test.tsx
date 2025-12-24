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

let mockCartItems: any[] = []

jest.mock('@/hooks/useCart', () => ({
  useCartQuery: () => ({
    items: mockCartItems,
    isLoading: false,
    error: null,
    clearCart: jest.fn(),
    getTotalPrice: jest.fn(() => 0),
  }),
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
  const mockReplace = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    mockAuthContextValue.isAuthenticated = false
    mockAuthContextValue.isLoading = false
    mockAuthContextValue.user = null
    mockCartItems = []
    ;(useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
      replace: mockReplace,
    })
  })

  describe('Cart Page Protection', () => {
    test('should redirect unauthenticated users to login', async () => {
      renderWithAuth(<CartPage />, false)

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/login?redirect=/cart')
      })
    })

    test('should render nothing for unauthenticated users (client redirect)', async () => {
      renderWithAuth(<CartPage />, false)

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/login?redirect=/cart')
      })

      expect(document.body.textContent).toBe('')
    })

    test('should show cart content for authenticated users', async () => {
      renderWithAuth(<CartPage />, true)

      await waitFor(() => {
        expect(screen.getByText('Shopping Cart')).toBeInTheDocument()
      })
    })

    test('should show authentication loading state', () => {
      mockAuthContextValue.isLoading = true
      const { container } = renderWithAuth(<CartPage />, false)

      expect(container.querySelector('.animate-pulse')).not.toBeNull()
      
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
      mockCartItems = [
        {
          id: 'cart1',
          bookId: 'book1',
          quantity: 1,
          book: {
            id: 'book1',
            title: 'Test Book',
            price: 19.99,
          },
        },
      ]

      renderWithAuth(<CheckoutPage />, true)

      await waitFor(() => {
        expect(screen.getByText('Checkout')).toBeInTheDocument()
      })
    })
  })
})