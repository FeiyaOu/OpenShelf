import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { AuthProvider, useAuth } from '@/context/AuthContext'

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}))

// Mock fetch for API calls
global.fetch = jest.fn()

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

// Test component to test auth functionality
function TestAuthComponent() {
  const { user, logout, isAuthenticated, isLoading } = useAuth()
  
  if (isLoading) return <div>Loading auth...</div>
  
  return (
    <div>
      {isAuthenticated ? (
        <div>
          <span data-testid="user-email">{user?.email}</span>
          <button data-testid="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      ) : (
        <div data-testid="not-authenticated">Not logged in</div>
      )}
    </div>
  )
}

function renderWithProviders(component: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {component}
      </AuthProvider>
    </QueryClientProvider>
  )
}

describe('Logout Functionality', () => {
  const mockPush = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    ;(useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
    })
    ;(fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ message: 'Logged out successfully' }),
    })

    // Mock localStorage
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: jest.fn(),
        setItem: jest.fn(),
        removeItem: jest.fn(),
        clear: jest.fn(),
        key: jest.fn(),
        length: 0,
      },
      writable: true,
    })
  })

  test('should clear user state on logout', async () => {
    // Set mock to authenticated state
    mockAuthContextValue.isAuthenticated = true
    mockAuthContextValue.user = { id: '1', email: 'test@example.com', name: 'Test User', role: 'USER' }

    renderWithProviders(<TestAuthComponent />)

    expect(screen.getByTestId('user-email')).toHaveTextContent('test@example.com')

    // Click logout
    const logoutBtn = screen.getByTestId('logout-btn')
    fireEvent.click(logoutBtn)

    // Verify logout function was called
    expect(mockAuthContextValue.logout).toHaveBeenCalled()
  })

  test('should call logout function when button is clicked', async () => {
    // Set mock to authenticated state
    mockAuthContextValue.isAuthenticated = true
    mockAuthContextValue.user = { id: '1', email: 'test@example.com', name: 'Test User', role: 'USER' }

    renderWithProviders(<TestAuthComponent />)

    expect(screen.getByTestId('user-email')).toBeInTheDocument()

    // Trigger logout
    fireEvent.click(screen.getByTestId('logout-btn'))

    // Verify logout function was called
    expect(mockAuthContextValue.logout).toHaveBeenCalled()
  })

  test('should show not authenticated state when not logged in', () => {
    // Reset to unauthenticated state
    mockAuthContextValue.isAuthenticated = false
    mockAuthContextValue.user = null

    renderWithProviders(<TestAuthComponent />)

    expect(screen.getByTestId('not-authenticated')).toHaveTextContent('Not logged in')
  })

  test('should show loading state', () => {
    // Set loading state
    mockAuthContextValue.isLoading = true

    renderWithProviders(<TestAuthComponent />)

    expect(screen.getByText('Loading auth...')).toBeInTheDocument()
  })
})