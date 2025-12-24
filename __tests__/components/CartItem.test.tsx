/**
 * @jest-environment jsdom
 */
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CartItem } from '@/components/cart/CartItem'
import { useCartQuery } from '@/hooks/useCart'
import { Book } from '@prisma/client'

// Mock the cart hook
jest.mock('@/hooks/useCart')
const mockUseCartQuery = useCartQuery as jest.MockedFunction<typeof useCartQuery>

// Mock Next.js components
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ alt, fill: _fill, ...props }: any) => <img alt={alt} {...props} />,
}))

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}))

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

describe('CartItem Component', () => {
  const mockBook: Book = {
    id: 'book-1',
    title: 'Test Book',
    author: 'Test Author',
    isbn: '123-456-789',
    description: 'A test book description',
    price: 19.99,
    condition: 'LIKE_NEW',
    category: 'Fiction',
    imageUrl: 'https://example.com/book.jpg',
    stock: 5,
    createdAt: new Date(),
    updatedAt: new Date(),
  }

  const mockCartHook = {
    items: [],
    isLoading: false,
    error: null,
    addItem: jest.fn(),
    removeItem: jest.fn(),
    updateQuantity: jest.fn(),
    clearCart: jest.fn(),
    getTotalPrice: jest.fn(() => 0),
    getTotalItems: jest.fn(() => 0),
    isAddingItem: false,
    isRemovingItem: false,
    isUpdatingQuantity: false,
    isClearingCart: false,
  }

  beforeEach(() => {
    jest.clearAllMocks()
    mockUseCartQuery.mockReturnValue(mockCartHook)
  })

  test('renders cart item with book information', () => {
    render(
      <CartItem 
        book={mockBook} 
        quantity={2} 
        bookId="book-1" 
      />,
      { wrapper: createWrapper() }
    )

    expect(screen.getByText('Test Book')).toBeInTheDocument()
    expect(screen.getByText('by Test Author')).toBeInTheDocument()
    expect(screen.getByText('$19.99')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('Subtotal: $39.98')).toBeInTheDocument()
  })

  test('renders image when imageUrl is provided', () => {
    render(
      <CartItem 
        book={mockBook} 
        quantity={1} 
        bookId="book-1" 
      />,
      { wrapper: createWrapper() }
    )

    const image = screen.getByAltText('Test Book')
    expect(image).toBeInTheDocument()
    expect(image).toHaveAttribute('src', 'https://example.com/book.jpg')
  })

  test('shows "No Image" when no imageUrl provided', () => {
    const bookWithoutImage = { ...mockBook, imageUrl: null }
    
    render(
      <CartItem 
        book={bookWithoutImage} 
        quantity={1} 
        bookId="book-1" 
      />,
      { wrapper: createWrapper() }
    )

    expect(screen.getByText('No Image')).toBeInTheDocument()
  })

  describe('Quantity Controls', () => {
    test('calls updateQuantity when increase button clicked', async () => {
      render(
        <CartItem 
          book={mockBook} 
          quantity={2} 
          bookId="book-1" 
        />,
        { wrapper: createWrapper() }
      )

      const increaseButton = screen.getByText('+')
      fireEvent.click(increaseButton)

      expect(mockCartHook.updateQuantity).toHaveBeenCalledWith('book-1', 3)
    })

    test('calls updateQuantity when decrease button clicked', async () => {
      render(
        <CartItem 
          book={mockBook} 
          quantity={2} 
          bookId="book-1" 
        />,
        { wrapper: createWrapper() }
      )

      const decreaseButton = screen.getByText('-')
      fireEvent.click(decreaseButton)

      expect(mockCartHook.updateQuantity).toHaveBeenCalledWith('book-1', 1)
    })

    test('disables buttons when updating quantity', () => {
      mockUseCartQuery.mockReturnValue({
        ...mockCartHook,
        isUpdatingQuantity: true,
      })

      render(
        <CartItem 
          book={mockBook} 
          quantity={2} 
          bookId="book-1" 
        />,
        { wrapper: createWrapper() }
      )

      const increaseButton = screen.getByText('+')
      const decreaseButton = screen.getByText('-')

      expect(increaseButton).toBeDisabled()
      expect(decreaseButton).toBeDisabled()
    })

    test('disables buttons when removing item', () => {
      mockUseCartQuery.mockReturnValue({
        ...mockCartHook,
        isRemovingItem: true,
      })

      render(
        <CartItem 
          book={mockBook} 
          quantity={2} 
          bookId="book-1" 
        />,
        { wrapper: createWrapper() }
      )

      const increaseButton = screen.getByText('+')
      const decreaseButton = screen.getByText('-')
      const removeButton = screen.getByText('Removing...')

      expect(increaseButton).toBeDisabled()
      expect(decreaseButton).toBeDisabled()
      expect(removeButton).toBeDisabled()
    })
  })

  describe('Remove Functionality', () => {
    test('calls removeItem when remove button clicked', () => {
      render(
        <CartItem 
          book={mockBook} 
          quantity={1} 
          bookId="book-1" 
        />,
        { wrapper: createWrapper() }
      )

      const removeButton = screen.getByText('Remove')
      fireEvent.click(removeButton)

      expect(mockCartHook.removeItem).toHaveBeenCalledWith('book-1')
    })

    test('shows "Removing..." when isRemovingItem is true', () => {
      mockUseCartQuery.mockReturnValue({
        ...mockCartHook,
        isRemovingItem: true,
      })

      render(
        <CartItem 
          book={mockBook} 
          quantity={1} 
          bookId="book-1" 
        />,
        { wrapper: createWrapper() }
      )

      expect(screen.getByText('Removing...')).toBeInTheDocument()
      expect(screen.queryByText('Remove')).not.toBeInTheDocument()
    })
  })

  describe('Navigation Links', () => {
    test('renders correct book detail links', () => {
      render(
        <CartItem 
          book={mockBook} 
          quantity={1} 
          bookId="book-1" 
        />,
        { wrapper: createWrapper() }
      )

      const bookLinks = screen.getAllByRole('link')
      bookLinks.forEach(link => {
        expect(link).toHaveAttribute('href', '/books/book-1')
      })
    })
  })

  describe('Price Calculations', () => {
    test('calculates subtotal correctly', () => {
      render(
        <CartItem 
          book={{ ...mockBook, price: 15.50 }} 
          quantity={3} 
          bookId="book-1" 
        />,
        { wrapper: createWrapper() }
      )

      expect(screen.getByText('Subtotal: $46.50')).toBeInTheDocument()
    })

    test('handles zero quantity edge case', () => {
      render(
        <CartItem 
          book={mockBook} 
          quantity={0} 
          bookId="book-1" 
        />,
        { wrapper: createWrapper() }
      )

      expect(screen.getByText('Subtotal: $0.00')).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    test('has proper button labels', () => {
      render(
        <CartItem 
          book={mockBook} 
          quantity={2} 
          bookId="book-1" 
        />,
        { wrapper: createWrapper() }
      )

      expect(screen.getByRole('button', { name: '+' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: '-' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument()
    })

    test('has proper image alt text', () => {
      render(
        <CartItem 
          book={mockBook} 
          quantity={1} 
          bookId="book-1" 
        />,
        { wrapper: createWrapper() }
      )

      expect(screen.getByAltText('Test Book')).toBeInTheDocument()
    })
  })
})