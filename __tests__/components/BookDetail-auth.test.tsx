import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BookDetail } from '@/components/books/BookDetail'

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

const mockBook = {
  id: 'book1',
  title: 'Test Book',
  author: 'Test Author',
  price: 19.99,
  condition: 'NEW' as const,
  category: 'Fiction',
  stock: 5,
  isbn: '978-0123456789',
  description: 'A great test book',
  imageUrl: '/test-book.jpg',
  createdAt: new Date(),
  updatedAt: new Date(),
}

function renderWithAuth(isAuthenticated = false) {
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
      <BookDetail book={mockBook} />
    </QueryClientProvider>
  )
}

describe('BookDetail Authentication Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('should render book details regardless of auth state', async () => {
    renderWithAuth(false)

    expect(screen.getByText('Test Book')).toBeInTheDocument()
    expect(screen.getByText('by Test Author')).toBeInTheDocument()
    expect(screen.getByText('$19.99')).toBeInTheDocument()
    expect(screen.getByText('In Stock (5 available)')).toBeInTheDocument()
  })

  test('should show add to cart button when not authenticated', async () => {
    renderWithAuth(false)

    const addToCartBtn = screen.getByRole('button', { name: /add to cart/i })
    expect(addToCartBtn).toBeInTheDocument()
    expect(addToCartBtn).not.toBeDisabled()
  })

  test('should not make API call when clicking add to cart while not authenticated', async () => {
    renderWithAuth(false)

    const addToCartBtn = screen.getByRole('button', { name: /add to cart/i })
    fireEvent.click(addToCartBtn)

    // Wait a moment to ensure no API call is made
    await new Promise(resolve => setTimeout(resolve, 100))

    // Should not make API call when not authenticated
    expect(fetch).not.toHaveBeenCalledWith('/api/cart', expect.any(Object))
  })

  test('should make API call when authenticated user clicks add to cart', async () => {
    ;(fetch as jest.Mock)
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ user: { id: '1', email: 'test@example.com' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve([]), // Empty cart initially
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          id: 'cart1',
          bookId: 'book1',
          quantity: 1,
          book: mockBook
        }),
      })

    renderWithAuth(true)

    await waitFor(() => {
      const addToCartBtn = screen.getByRole('button', { name: /add to cart/i })
      fireEvent.click(addToCartBtn)
    })

    // Should make API call when authenticated
    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookId: 'book1', quantity: 1 }),
        credentials: 'include',
      })
    })
  })

  test('should disable button when book is out of stock regardless of auth state', () => {
    const outOfStockBook = { ...mockBook, stock: 0 }
    
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    })

    ;(fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ user: null }),
    })

    render(
      <QueryClientProvider client={queryClient}>
        <BookDetail book={outOfStockBook} />
      </QueryClientProvider>
    )

    expect(screen.getByText('Out of Stock')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /add to cart/i })).toBeDisabled()
  })

  test('should show book description when available', () => {
    renderWithAuth(false)

    expect(screen.getByText('Description')).toBeInTheDocument()
    expect(screen.getByText('A great test book')).toBeInTheDocument()
  })

  test('should show ISBN when available', () => {
    renderWithAuth(false)

    expect(screen.getByText('ISBN:')).toBeInTheDocument()
    expect(screen.getByText('978-0123456789')).toBeInTheDocument()
  })

  test('should show category information', () => {
    renderWithAuth(false)

    expect(screen.getByText('Category:')).toBeInTheDocument()
    expect(screen.getByText('Fiction')).toBeInTheDocument()
  })

  test('should display book condition', () => {
    renderWithAuth(false)

    expect(screen.getByText('New')).toBeInTheDocument()
  })
})