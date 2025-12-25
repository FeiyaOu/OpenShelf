/**
 * @jest-environment jsdom
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useRouter, useSearchParams } from 'next/navigation'
import { LoginForm } from '@/components/auth/LoginForm'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactNode } from 'react'

let mockIsAuthenticated = false

const mockLogin = jest.fn(async (email: string, password: string) => {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'Login failed')
  }

  mockIsAuthenticated = true
})

jest.mock('@/context/AuthContext', () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => children,
  useAuth: () => ({
    user: mockIsAuthenticated
      ? { id: '1', email: 'test@example.com', name: 'Test User', role: 'USER' }
      : null,
    isLoading: false,
    isAuthenticated: mockIsAuthenticated,
    isAdmin: false,
    login: mockLogin,
    logout: jest.fn(),
    register: jest.fn(),
  }),
}))

import { AuthProvider } from '@/context/AuthContext'

// Mock Next.js hooks
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
}))

// Mock fetch
global.fetch = jest.fn()

const mockPush = jest.fn()
const mockReplace = jest.fn()
const mockGet = jest.fn()

beforeEach(() => {
  mockIsAuthenticated = false
  ;(useRouter as jest.Mock).mockReturnValue({
    push: mockPush,
    replace: mockReplace,
  })
  
  ;(useSearchParams as jest.Mock).mockReturnValue({
    get: mockGet,
  })
  
  jest.clearAllMocks()
})

// Test wrapper with providers
const TestWrapper = ({ children }: { children: ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })
  
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {children}
      </AuthProvider>
    </QueryClientProvider>
  )
}

describe('Authentication Flow Integration Tests', () => {
  describe('Login Flow with Redirect', () => {
    test('should redirect to cart after successful login from cart access attempt', async () => {
      // Mock redirect parameter
      mockGet.mockReturnValue('/cart')
      
      // Mock successful login response
      ;(fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          user: { id: '1', email: 'test@example.com', name: 'Test User' }
        }),
      })

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      // Fill in login form
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /login/i })

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'password123' } })

      // Submit form
      fireEvent.click(loginButton)

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/cart')
      })
    })

    test('should redirect to checkout after successful login from checkout access attempt', async () => {
      // Mock redirect parameter
      mockGet.mockReturnValue('/checkout')
      
      // Mock successful login response
      ;(fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          user: { id: '1', email: 'test@example.com', name: 'Test User' }
        }),
      })

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      // Fill in login form
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /login/i })

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'password123' } })

      // Submit form
      fireEvent.click(loginButton)

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/checkout')
      })
    })

    test('should redirect to admin after successful login from admin access attempt', async () => {
      // Mock redirect parameter
      mockGet.mockReturnValue('/admin')
      
      // Mock successful login response
      ;(fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          user: { id: '1', email: 'admin@example.com', name: 'Admin User', role: 'ADMIN' }
        }),
      })

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      // Fill in login form
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /login/i })

      fireEvent.change(emailInput, { target: { value: 'admin@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'adminpass' } })

      // Submit form
      fireEvent.click(loginButton)

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/admin')
      })
    })

    test('should redirect to home page after successful login without redirect param', async () => {
      // Mock no redirect parameter
      mockGet.mockReturnValue(null)
      
      // Mock successful login response
      ;(fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          user: { id: '1', email: 'test@example.com', name: 'Test User' }
        }),
      })

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      // Fill in login form
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /login/i })

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'password123' } })

      // Submit form
      fireEvent.click(loginButton)

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/')
      })
    })

    test('should show redirect message when accessing from protected route', () => {
      // Mock redirect parameter
      mockGet.mockReturnValue('/cart')

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      // Should show redirect message
      expect(screen.getByText('Please log in to access /cart')).toBeInTheDocument()
    })

    test('should not show redirect message for direct login access', () => {
      // Mock no redirect parameter
      mockGet.mockReturnValue(null)

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      // Should not show redirect message
      expect(screen.queryByText(/Please log in to access/)).not.toBeInTheDocument()
    })
  })

  describe('Login Error Handling', () => {
    test('should show error message for invalid credentials', async () => {
      // Mock redirect parameter
      mockGet.mockReturnValue('/cart')
      
      // Mock failed login response
      ;(fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: () => Promise.resolve({
          error: 'Invalid credentials'
        }),
      })

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      // Fill in login form
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /login/i })

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } })

      // Submit form
      fireEvent.click(loginButton)

      await waitFor(() => {
        expect(screen.getByText('Invalid credentials')).toBeInTheDocument()
      })

      // Should not redirect on error
      expect(mockReplace).not.toHaveBeenCalled()
    })

    test('should show error message for network failure', async () => {
      // Mock redirect parameter
      mockGet.mockReturnValue('/cart')
      
      // Mock network error
      ;(fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'))

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      // Fill in login form
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /login/i })

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'password123' } })

      // Submit form
      fireEvent.click(loginButton)

      await waitFor(() => {
        expect(screen.getByText('Network error')).toBeInTheDocument()
      })

      // Should not redirect on error
      expect(mockReplace).not.toHaveBeenCalled()
    })
  })

  describe('Already Authenticated User Behavior', () => {
    test('should redirect authenticated user away from login page', async () => {
      mockIsAuthenticated = true

      // Mock redirect parameter
      mockGet.mockReturnValue('/cart')

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/cart')
      })
    })

    test('should redirect authenticated user to home if no redirect param', async () => {
      mockIsAuthenticated = true

      // Mock no redirect parameter
      mockGet.mockReturnValue(null)

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/')
      })
    })
  })

  describe('Form Validation', () => {
    test('should require email field', async () => {
      mockGet.mockReturnValue(null)

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      const loginButton = screen.getByRole('button', { name: /login/i })
      const passwordInput = screen.getByLabelText(/password/i)

      fireEvent.change(passwordInput, { target: { value: 'password123' } })
      fireEvent.click(loginButton)

      // Form should not submit without email
      expect(fetch).not.toHaveBeenCalled()
    })

    test('should require password field', async () => {
      mockGet.mockReturnValue(null)

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      const loginButton = screen.getByRole('button', { name: /login/i })
      const emailInput = screen.getByLabelText(/email/i)

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
      fireEvent.click(loginButton)

      // Form should not submit without password
      expect(fetch).not.toHaveBeenCalled()
    })

    test('should require valid email format', async () => {
      mockGet.mockReturnValue(null)

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      const loginButton = screen.getByRole('button', { name: /login/i })
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)

      fireEvent.change(emailInput, { target: { value: 'invalid-email' } })
      fireEvent.change(passwordInput, { target: { value: 'password123' } })
      fireEvent.click(loginButton)

      // Form should not submit with invalid email
      expect(fetch).not.toHaveBeenCalled()
    })
  })

  describe('Loading States', () => {
    test('should show loading state during login', async () => {
      mockGet.mockReturnValue(null)
      
      // Mock delayed response
      ;(fetch as jest.Mock).mockImplementation(() => 
        new Promise(resolve => 
          setTimeout(() => resolve({
            ok: true,
            json: () => Promise.resolve({
              user: { id: '1', email: 'test@example.com' }
            })
          }), 100)
        )
      )

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /login/i })

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'password123' } })
      fireEvent.click(loginButton)

      // Should show loading state
      expect(screen.getByText('Logging in...')).toBeInTheDocument()
      expect(loginButton).toBeDisabled()

      // Wait for completion
      await waitFor(() => {
        expect(screen.queryByText('Logging in...')).not.toBeInTheDocument()
      })
    })
  })

  describe('URL Parameter Handling', () => {
    test('should handle encoded redirect URLs', async () => {
      // Mock encoded redirect parameter
      mockGet.mockReturnValue('/admin/books?category=fiction')
      
      // Mock successful login response
      ;(fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          user: { id: '1', email: 'admin@example.com', name: 'Admin User' }
        }),
      })

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /login/i })

      fireEvent.change(emailInput, { target: { value: 'admin@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'adminpass' } })
      fireEvent.click(loginButton)

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/admin/books?category=fiction')
      })
    })

    test('should handle special characters in redirect URLs', async () => {
      // Mock redirect with special characters
      mockGet.mockReturnValue('/books/search?q=science%20fiction&sort=price')
      
      // Mock successful login response
      ;(fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({
          user: { id: '1', email: 'test@example.com', name: 'Test User' }
        }),
      })

      render(
        <TestWrapper>
          <LoginForm />
        </TestWrapper>
      )

      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /login/i })

      fireEvent.change(emailInput, { target: { value: 'test@example.com' } })
      fireEvent.change(passwordInput, { target: { value: 'password123' } })
      fireEvent.click(loginButton)

      await waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith('/books/search?q=science%20fiction&sort=price')
      })
    })
  })
})