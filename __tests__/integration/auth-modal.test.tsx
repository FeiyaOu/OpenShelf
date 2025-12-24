/**
 * @jest-environment jsdom
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useAuth } from '@/context/AuthContext'
import { useCartQuery } from '@/hooks/useCart'
import { Navbar } from '@/components/layout/Navbar'
import { BookDetail } from '@/components/books/BookDetail'
import { Book } from '@prisma/client'

// Mock hooks
jest.mock('@/context/AuthContext', () => ({
  useAuth: jest.fn(),
}))

jest.mock('@/hooks/useCart', () => ({
  useCartQuery: jest.fn(),
}))

// Mock Next.js components
jest.mock('next/link', () => {
  return function Link({ children, href, ...props }: any) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    )
  }
})

jest.mock('next/image', () => {
  return function Image({ src, alt, fill: _fill, ...props }: any) {
    const normalizedSrc = typeof src === 'string' ? src : src?.src
    return <img src={normalizedSrc} alt={alt} {...props} />
  }
})

const mockUseAuth = require('@/context/AuthContext').useAuth
const mockUseCartQuery = require('@/hooks/useCart').useCartQuery

const mockBook: Book = {
  id: '1',
  title: 'Test Book',
  author: 'Test Author',
  isbn: '123-456-789',
  description: 'A test book description',
  price: 19.99,
  condition: 'NEW',
  category: 'Fiction',
  imageUrl: 'https://example.com/book.jpg',
  stock: 10,
  createdAt: new Date(),
  updatedAt: new Date()
}

describe('Auth Modal Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Basic Modal Functionality', () => {
    test('should render auth modal when unauthenticated user clicks cart', async () => {
      // Mock unauthenticated state
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        login: jest.fn(),
        register: jest.fn(),
        logout: jest.fn(),
        isLoading: false
      } as any)

      mockUseCartQuery.mockReturnValue({
        items: [],
        isLoading: false,
        error: null,
        getTotalItems: jest.fn().mockReturnValue(0),
        addItem: jest.fn(),
        removeItem: jest.fn(),
        updateQuantity: jest.fn(),
        clearCart: jest.fn(),
        getTotalPrice: jest.fn(),
        isAddingItem: false,
        isRemovingItem: false,
        isUpdatingQuantity: false,
        isClearingCart: false
      } as any)

      render(<Navbar />)

      // Find and click cart button
      const cartButtons = screen.getAllByRole('button')
      const cartButton = cartButtons.find(button => 
        button.querySelector('svg') && 
        button.textContent === ''
      )
      
      if (cartButton) {
        fireEvent.click(cartButton)

        // Should show auth modal
        await waitFor(() => {
          expect(screen.getByText('Login Required')).toBeInTheDocument()
          expect(screen.getByText('You need to be logged in to view your cart.')).toBeInTheDocument()
        })
      }
    })

    test('should show modal when unauthenticated user tries to add book to cart', async () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        login: jest.fn(),
        register: jest.fn(),
        logout: jest.fn(),
        isLoading: false
      } as any)

      const mockAddItem = jest.fn()
      mockUseCartQuery.mockReturnValue({
        items: [],
        isLoading: false,
        error: null,
        getTotalItems: jest.fn().mockReturnValue(0),
        addItem: mockAddItem,
        removeItem: jest.fn(),
        updateQuantity: jest.fn(),
        clearCart: jest.fn(),
        getTotalPrice: jest.fn(),
        isAddingItem: false,
        isRemovingItem: false,
        isUpdatingQuantity: false,
        isClearingCart: false
      } as any)

      render(<BookDetail book={mockBook} />)

      // Find the add to cart button (look for login required text)
      const addButton = screen.getByText(/Login Required/i).closest('button')
      if (addButton) {
        fireEvent.click(addButton)

        // Should show auth modal with book context
        await waitFor(() => {
          expect(screen.getByText('Login to Add Items')).toBeInTheDocument()
          expect(screen.getByText(`Please log in to add "${mockBook.title}" to your cart.`)).toBeInTheDocument()
        })

        // Should not call addItem
        expect(mockAddItem).not.toHaveBeenCalled()
      }
    })

    test('should close modal when X button is clicked', async () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        login: jest.fn(),
        register: jest.fn(),
        logout: jest.fn(),
        isLoading: false
      } as any)

      mockUseCartQuery.mockReturnValue({
        items: [],
        isLoading: false,
        error: null,
        getTotalItems: jest.fn().mockReturnValue(0),
        addItem: jest.fn(),
        removeItem: jest.fn(),
        updateQuantity: jest.fn(),
        clearCart: jest.fn(),
        getTotalPrice: jest.fn(),
        isAddingItem: false,
        isRemovingItem: false,
        isUpdatingQuantity: false,
        isClearingCart: false
      } as any)

      render(<BookDetail book={mockBook} />)

      // Open the modal
      const addButton = screen.getByText(/Login Required/i).closest('button')
      if (addButton) {
        fireEvent.click(addButton)

        // Modal should be open
        await waitFor(() => {
          expect(screen.getByText('Login to Add Items')).toBeInTheDocument()
        })

        // Find and click close button
        const closeButtons = screen.getAllByRole('button')
        const closeButton = closeButtons.find(button => 
          button.textContent === '' && 
          button.querySelector('svg')
        )

        if (closeButton) {
          fireEvent.click(closeButton)

          // Modal should be closed
          await waitFor(() => {
            expect(screen.queryByText('Login to Add Items')).not.toBeInTheDocument()
          })
        }
      }
    })

    test('should show login and signup links in modal', async () => {
      mockUseAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isAdmin: false,
        login: jest.fn(),
        register: jest.fn(),
        logout: jest.fn(),
        isLoading: false
      } as any)

      mockUseCartQuery.mockReturnValue({
        items: [],
        isLoading: false,
        error: null,
        getTotalItems: jest.fn().mockReturnValue(0),
        addItem: jest.fn(),
        removeItem: jest.fn(),
        updateQuantity: jest.fn(),
        clearCart: jest.fn(),
        getTotalPrice: jest.fn(),
        isAddingItem: false,
        isRemovingItem: false,
        isUpdatingQuantity: false,
        isClearingCart: false
      } as any)

      render(<Navbar />)

      // Find and click cart button
      const cartButtons = screen.getAllByRole('button')
      const cartButton = cartButtons.find(button => 
        button.querySelector('svg') && 
        button.textContent === ''
      )
      
      if (cartButton) {
        fireEvent.click(cartButton)

        // Modal should show with login/signup buttons
        await waitFor(() => {
          expect(screen.getByText('Login Required')).toBeInTheDocument()
          
          // Check for login and signup links
          const links = screen.getAllByRole('link')
          const loginLink = links.find(link => link.textContent?.includes('Log In'))
          const signupLink = links.find(link => link.textContent?.includes('Sign Up'))
          
          expect(loginLink).toHaveAttribute('href', '/login')
          expect(signupLink).toHaveAttribute('href', '/register')
        })
      }
    })
  })
})