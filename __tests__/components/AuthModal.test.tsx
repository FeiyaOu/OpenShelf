/**
 * @jest-environment jsdom
 */

import { render, screen, fireEvent } from '@testing-library/react'
import { AuthModal } from '@/components/auth/AuthModal'

// Mock Next.js Link component
jest.mock('next/link', () => {
  return function Link({ children, href, ...props }: any) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    )
  }
})

describe('AuthModal Component', () => {
  const mockOnClose = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('Rendering', () => {
    test('should not render when isOpen is false', () => {
      render(
        <AuthModal
          isOpen={false}
          onClose={mockOnClose}
          action="cart"
        />
      )

      expect(screen.queryByText('Login Required')).not.toBeInTheDocument()
    })

    test('should render when isOpen is true', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="cart"
        />
      )

      expect(screen.getByText('Login Required')).toBeInTheDocument()
    })
  })

  describe('Cart Action', () => {
    test('should display cart-specific content', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="cart"
        />
      )

      expect(screen.getByText('Login Required')).toBeInTheDocument()
      expect(screen.getByText('You need to be logged in to view your cart.')).toBeInTheDocument()
      expect(screen.getByText('🛒')).toBeInTheDocument()
    })

    test('should have login and signup buttons', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="cart"
        />
      )

      const loginButton = screen.getByRole('button', { name: /log in/i })
      const signupButton = screen.getByRole('button', { name: /sign up/i })

      expect(loginButton).toBeInTheDocument()
      expect(signupButton).toBeInTheDocument()

      // Check links are correct
      expect(loginButton.closest('a')).toHaveAttribute('href', '/login')
      expect(signupButton.closest('a')).toHaveAttribute('href', '/register')
    })
  })

  describe('Add-to-Cart Action', () => {
    test('should display add-to-cart content without book title', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="add-to-cart"
        />
      )

      expect(screen.getByText('Login to Add Items')).toBeInTheDocument()
      expect(screen.getByText('Please log in to add items to your cart.')).toBeInTheDocument()
      expect(screen.getByText('📚')).toBeInTheDocument()
    })

    test('should display add-to-cart content with book title', () => {
      const bookTitle = 'The Great Gatsby'
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="add-to-cart"
          bookTitle={bookTitle}
        />
      )

      expect(screen.getByText('Login to Add Items')).toBeInTheDocument()
      expect(screen.getByText(`Please log in to add "${bookTitle}" to your cart.`)).toBeInTheDocument()
      expect(screen.getByText('📚')).toBeInTheDocument()
    })
  })

  describe('Close Functionality', () => {
    test('should call onClose when close button is clicked', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="cart"
        />
      )

      const closeButton = screen.getByRole('button', { name: '' }) // X button has no text
      fireEvent.click(closeButton)

      expect(mockOnClose).toHaveBeenCalledTimes(1)
    })

    test('should call onClose when backdrop is clicked', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="cart"
        />
      )

      // Click on the backdrop (the first div with fixed positioning)
      const backdrop = document.querySelector('.fixed.inset-0.bg-black')
      expect(backdrop).toBeInTheDocument()
      
      if (backdrop) {
        fireEvent.click(backdrop)
        expect(mockOnClose).toHaveBeenCalledTimes(1)
      }
    })

    test('should call onClose when login button is clicked', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="cart"
        />
      )

      const loginLink = screen.getByRole('button', { name: /log in/i })
      fireEvent.click(loginLink)

      expect(mockOnClose).toHaveBeenCalledTimes(1)
    })

    test('should call onClose when signup button is clicked', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="cart"
        />
      )

      const signupLink = screen.getByRole('button', { name: /sign up/i })
      fireEvent.click(signupLink)

      expect(mockOnClose).toHaveBeenCalledTimes(1)
    })
  })

  describe('Content Styling', () => {
    test('should have proper CSS classes for modal structure', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="cart"
        />
      )

      // Check backdrop
      const backdrop = document.querySelector('.fixed.inset-0.bg-black')
      expect(backdrop).toHaveClass('bg-opacity-50')

      // Check modal container
      const modal = document.querySelector('.bg-white.rounded-lg')
      expect(modal).toHaveClass('shadow-xl')
      expect(modal).toHaveClass('max-w-md')
    })

    test('should display additional info text', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="cart"
        />
      )

      expect(screen.getByText('Don\'t have an account? Sign up to start building your library!')).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    test('should have proper button roles and structure', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="cart"
        />
      )

      const buttons = screen.getAllByRole('button')
      expect(buttons).toHaveLength(3) // Close button, Log In button, Sign Up button

      // Check if buttons are focusable
      buttons.forEach(button => {
        expect(button).not.toHaveAttribute('disabled')
      })
    })

    test('should have proper modal structure for screen readers', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="add-to-cart"
          bookTitle="Test Book"
        />
      )

      // Check heading structure
      const heading = screen.getByRole('heading', { level: 3 })
      expect(heading).toHaveTextContent('Login to Add Items')
    })
  })

  describe('Edge Cases', () => {
    test('should handle empty bookTitle gracefully', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="add-to-cart"
          bookTitle=""
        />
      )

      expect(screen.getByText('Please log in to add items to your cart.')).toBeInTheDocument()
    })

    test('should handle very long book titles', () => {
      const longTitle = 'A'.repeat(100)
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="add-to-cart"
          bookTitle={longTitle}
        />
      )

      expect(screen.getByText(`Please log in to add "${longTitle}" to your cart.`)).toBeInTheDocument()
    })

    test('should handle special characters in book titles', () => {
      const specialTitle = 'Book & Title: "The Sequel" (2023)'
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action="add-to-cart"
          bookTitle={specialTitle}
        />
      )

      expect(screen.getByText(`Please log in to add "${specialTitle}" to your cart.`)).toBeInTheDocument()
    })
  })

  describe('Default Case', () => {
    test('should handle unknown action types gracefully', () => {
      render(
        <AuthModal
          isOpen={true}
          onClose={mockOnClose}
          action={'unknown' as any}
        />
      )

      expect(screen.getByText('Login Required')).toBeInTheDocument()
      expect(screen.getByText('Please log in to continue.')).toBeInTheDocument()
      expect(screen.getByText('🔐')).toBeInTheDocument()
    })
  })
})