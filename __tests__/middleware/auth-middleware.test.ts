/**
 * @jest-environment jsdom
 */

import { NextRequest, NextResponse } from 'next/server'
import { middleware, config } from '../../middleware'
import { jwtVerify } from 'jose'
import { TextDecoder, TextEncoder } from 'util'

;(global as any).TextEncoder = TextEncoder
;(global as any).TextDecoder = TextDecoder

// Mock Next.js server components
jest.mock('next/server', () => ({
  NextRequest: jest.fn(),
  NextResponse: {
    next: jest.fn(() => ({ status: 200 })),
    redirect: jest.fn((url, status) => ({ 
      status: status || 302, 
      url: url.toString(),
      cookies: {
        delete: jest.fn()
      }
    }))
  }
}))

// Mock jose (Edge-compatible JWT verification)
jest.mock('jose', () => ({
  jwtVerify: jest.fn()
}))

// Mock environment variables
const originalEnv = process.env
beforeEach(() => {
  process.env = {
    ...originalEnv,
    JWT_SECRET: 'test-secret'
  }
  jest.clearAllMocks()
})

afterEach(() => {
  process.env = originalEnv
})

describe('Authentication Middleware', () => {
  describe('Protected Route Access', () => {
    test('should redirect unauthenticated user from /cart to /login', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/cart'
        },
        url: 'http://localhost:3000/cart',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      ;(jwtVerify as jest.Mock).mockRejectedValue(new Error('Invalid token'))

      const response = await middleware(mockRequest)

      expect(NextResponse.redirect).toHaveBeenCalledWith(
        new URL('http://localhost:3000/login?redirect=%2Fcart'),
        302
      )
      expect(response).toMatchObject({
        status: 302,
        url: 'http://localhost:3000/login?redirect=%2Fcart'
      })
    })

    test('should redirect unauthenticated user from /checkout to /login', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/checkout'
        },
        url: 'http://localhost:3000/checkout',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.redirect).toHaveBeenCalledWith(
        new URL('http://localhost:3000/login?redirect=%2Fcheckout'),
        302
      )
    })

    test('should redirect unauthenticated user from /admin to /login', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/admin'
        },
        url: 'http://localhost:3000/admin',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.redirect).toHaveBeenCalledWith(
        new URL('http://localhost:3000/login?redirect=%2Fadmin'),
        302
      )
    })

    test('should redirect unauthenticated user from /account to /login', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/account'
        },
        url: 'http://localhost:3000/account',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.redirect).toHaveBeenCalledWith(
        new URL('http://localhost:3000/login?redirect=%2Faccount'),
        302
      )
    })

    test('should redirect unauthenticated user from /orders to /login', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/orders'
        },
        url: 'http://localhost:3000/orders',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.redirect).toHaveBeenCalledWith(
        new URL('http://localhost:3000/login?redirect=%2Forders'),
        302
      )
    })
  })

  describe('Authenticated User Access', () => {
    test('should allow authenticated user to access /cart', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/cart'
        },
        url: 'http://localhost:3000/cart',
        cookies: {
          get: jest.fn().mockReturnValue({ value: 'valid-token' })
        }
      } as unknown as NextRequest

      ;(jwtVerify as jest.Mock).mockResolvedValue({ payload: { userId: 'user123' } })

      const response = await middleware(mockRequest)

      expect(NextResponse.next).toHaveBeenCalled()
      expect(NextResponse.redirect).not.toHaveBeenCalled()
    })

    test('should allow authenticated user to access /checkout', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/checkout'
        },
        url: 'http://localhost:3000/checkout',
        cookies: {
          get: jest.fn().mockReturnValue({ value: 'valid-token' })
        }
      } as unknown as NextRequest

      ;(jwtVerify as jest.Mock).mockResolvedValue({ payload: { userId: 'user123' } })

      const response = await middleware(mockRequest)

      expect(NextResponse.next).toHaveBeenCalled()
      expect(NextResponse.redirect).not.toHaveBeenCalled()
    })

    test('should allow authenticated user to access /admin', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/admin'
        },
        url: 'http://localhost:3000/admin',
        cookies: {
          get: jest.fn().mockReturnValue({ value: 'valid-token' })
        }
      } as unknown as NextRequest

      ;(jwtVerify as jest.Mock).mockResolvedValue({ payload: { userId: 'admin123' } })

      const response = await middleware(mockRequest)

      expect(NextResponse.next).toHaveBeenCalled()
      expect(NextResponse.redirect).not.toHaveBeenCalled()
    })
  })

  describe('Public Route Access', () => {
    test('should allow access to home page without authentication', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/'
        },
        url: 'http://localhost:3000/',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.next).toHaveBeenCalled()
      expect(NextResponse.redirect).not.toHaveBeenCalled()
    })

    test('should allow access to /books without authentication', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/books'
        },
        url: 'http://localhost:3000/books',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.next).toHaveBeenCalled()
      expect(NextResponse.redirect).not.toHaveBeenCalled()
    })

    test('should allow access to /login without authentication', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/login'
        },
        url: 'http://localhost:3000/login',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.next).toHaveBeenCalled()
      expect(NextResponse.redirect).not.toHaveBeenCalled()
    })

    test('should allow access to /register without authentication', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/register'
        },
        url: 'http://localhost:3000/register',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.next).toHaveBeenCalled()
      expect(NextResponse.redirect).not.toHaveBeenCalled()
    })
  })

  describe('Authenticated Users on Auth Pages', () => {
    test('should redirect authenticated user from /login to /', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/login'
        },
        url: 'http://localhost:3000/login',
        cookies: {
          get: jest.fn().mockReturnValue({ value: 'valid-token' })
        }
      } as unknown as NextRequest

      ;(jwtVerify as jest.Mock).mockResolvedValue({ payload: { userId: 'user123' } })

      const response = await middleware(mockRequest)

      expect(NextResponse.redirect).toHaveBeenCalledWith(
        new URL('http://localhost:3000/')
      )
    })

    test('should redirect authenticated user from /register to /', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/register'
        },
        url: 'http://localhost:3000/register',
        cookies: {
          get: jest.fn().mockReturnValue({ value: 'valid-token' })
        }
      } as unknown as NextRequest

      ;(jwtVerify as jest.Mock).mockResolvedValue({ payload: { userId: 'user123' } })

      const response = await middleware(mockRequest)

      expect(NextResponse.redirect).toHaveBeenCalledWith(
        new URL('http://localhost:3000/')
      )
    })
  })

  describe('Invalid Token Handling', () => {
    test('should redirect user with invalid token from protected route', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/cart'
        },
        url: 'http://localhost:3000/cart',
        cookies: {
          get: jest.fn().mockReturnValue({ value: 'invalid-token' })
        }
      } as unknown as NextRequest

      ;(jwtVerify as jest.Mock).mockRejectedValue(new Error('Invalid token'))

      const response = await middleware(mockRequest)

      expect(NextResponse.redirect).toHaveBeenCalledWith(
        new URL('http://localhost:3000/login?redirect=%2Fcart'),
        302
      )
    })

    test('should clear invalid auth cookie on redirect', async () => {
      const mockCookies = {
        delete: jest.fn()
      }
      
      const mockRequest = {
        nextUrl: {
          pathname: '/cart'
        },
        url: 'http://localhost:3000/cart',
        cookies: {
          get: jest.fn().mockReturnValue({ value: 'invalid-token' })
        }
      } as unknown as NextRequest

      ;(jwtVerify as jest.Mock).mockRejectedValue(new Error('Invalid token'))

      const mockRedirectResponse = {
        status: 302,
        cookies: mockCookies
      }

      ;(NextResponse.redirect as jest.Mock).mockReturnValue(mockRedirectResponse)

      await middleware(mockRequest)

      expect(mockCookies.delete).toHaveBeenCalledWith('token')
    })
  })

  describe('API Route Handling', () => {
    test('should skip middleware for non-auth API routes', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/api/books'
        },
        url: 'http://localhost:3000/api/books',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.next).toHaveBeenCalled()
      expect(NextResponse.redirect).not.toHaveBeenCalled()
    })

    test('should skip middleware for static files', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/_next/static/chunks/app.js'
        },
        url: 'http://localhost:3000/_next/static/chunks/app.js',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.next).toHaveBeenCalled()
      expect(NextResponse.redirect).not.toHaveBeenCalled()
    })

    test('should skip middleware for favicon', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/favicon.ico'
        },
        url: 'http://localhost:3000/favicon.ico',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.next).toHaveBeenCalled()
      expect(NextResponse.redirect).not.toHaveBeenCalled()
    })
  })

  describe('Edge Cases', () => {
    test('should handle missing JWT_SECRET', async () => {
      delete process.env.JWT_SECRET

      const mockRequest = {
        nextUrl: {
          pathname: '/cart'
        },
        url: 'http://localhost:3000/cart',
        cookies: {
          get: jest.fn().mockReturnValue({ value: 'some-token' })
        }
      } as unknown as NextRequest

      ;(jwtVerify as jest.Mock).mockRejectedValue(new Error('Invalid token'))

      const response = await middleware(mockRequest)

      expect(NextResponse.redirect).toHaveBeenCalledWith(
        new URL('http://localhost:3000/login?redirect=%2Fcart'),
        302
      )
    })

    test('should handle nested protected routes', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/cart/checkout'
        },
        url: 'http://localhost:3000/cart/checkout',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.redirect).toHaveBeenCalledWith(
        new URL('http://localhost:3000/login?redirect=%2Fcart%2Fcheckout'),
        302
      )
    })

    test('should handle admin sub-routes', async () => {
      const mockRequest = {
        nextUrl: {
          pathname: '/admin/books'
        },
        url: 'http://localhost:3000/admin/books',
        cookies: {
          get: jest.fn().mockReturnValue(undefined)
        }
      } as unknown as NextRequest

      const response = await middleware(mockRequest)

      expect(NextResponse.redirect).toHaveBeenCalledWith(
        new URL('http://localhost:3000/login?redirect=%2Fadmin%2Fbooks'),
        302
      )
    })
  })

  describe('Configuration', () => {
    test('should have correct matcher configuration', () => {
      expect(config.matcher).toEqual([
        '/((?!api/(?!auth)|_next/static|_next/image|favicon.ico).*)'
      ])
    })
  })
})