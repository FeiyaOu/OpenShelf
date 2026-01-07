// Optional: configure or set up a testing framework before each test.
// If you delete this file, remove `setupFilesAfterEnv` from `jest.config.js`

import '@testing-library/jest-dom'

// Extend expect with custom matchers
expect.extend(require('@testing-library/jest-dom/matchers'))

// Mock IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
}

// Mock ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
}

// Mock fetch globally
global.fetch = jest.fn()

// Polyfill Web Fetch API primitives for Node test environments that don't provide them.
// Next.js Route Handlers rely on global Request/Response/Headers.
try {
  // undici is available in modern Node runtimes (and used under the hood for fetch)
  const undici = require('undici')
  global.Headers = global.Headers || undici.Headers
  global.Request = global.Request || undici.Request
  global.Response = global.Response || undici.Response
} catch {
  // If undici isn't available for some reason, tests that require NextRequest may fail.
}

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter() {
    return {
      push: jest.fn(),
      replace: jest.fn(),
      prefetch: jest.fn(),
    }
  },
  useSearchParams() {
    return new URLSearchParams()
  },
  usePathname() {
    return ''
  },
}))

// Mock Prisma
jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    book: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    cartItem: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    order: {
      findMany: jest.fn(),
      create: jest.fn(),
    },
    orderItem: {
      create: jest.fn(),
    },
    chatMemory: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
    },
    chatAnswerCache: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    storePolicy: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
    },
  },
}))

// Mock AuthContext
jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'test-user-id', email: 'test@example.com', role: 'USER' },
    isLoading: false,
    login: jest.fn(),
    logout: jest.fn(),
    register: jest.fn(),
    refreshMe: jest.fn(),
    updateProfile: jest.fn(),
  }),
  AuthProvider: ({ children }) => children,
}))

// Reset mocks after each test
afterEach(() => {
  jest.clearAllMocks()
})