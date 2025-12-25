/**
 * @jest-environment node
 */

import { POST } from '@/app/api/auth/logout/route'
import { NextRequest } from 'next/server'
import { cookies } from 'next/headers'

jest.mock('next/headers', () => ({
  cookies: jest.fn(),
}))

describe('/api/auth/logout', () => {
  const mockCookies = {
    delete: jest.fn(),
  }

  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(console, 'error').mockImplementation(() => {})
    ;(cookies as jest.Mock).mockReturnValue(mockCookies)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  test('should clear authentication cookies', async () => {
    const request = new NextRequest('http://localhost:3000/api/auth/logout', {
      method: 'POST',
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.message).toBe('Logged out successfully')
    
    // Verify cookies were deleted
    expect(mockCookies.delete).toHaveBeenCalledWith('token')
  })

  test('should set expired cookies in response headers', async () => {
    const request = new NextRequest('http://localhost:3000/api/auth/logout', {
      method: 'POST',
    })

    const response = await POST(request)
    
    // Check that response headers contain expired cookies
    const setCookieHeaders = response.headers.getSetCookie().map(h => h.toLowerCase())
    expect(setCookieHeaders.some(cookie => {
      const clearsCookie = cookie.includes('expires=') || cookie.includes('max-age=0')
      return cookie.includes('token=') && clearsCookie
    })).toBe(true)
  })

  test('should handle errors gracefully', async () => {
    // Mock cookies to throw an error
    ;(cookies as jest.Mock).mockImplementation(() => {
      throw new Error('Cookie error')
    })

    const request = new NextRequest('http://localhost:3000/api/auth/logout', {
      method: 'POST',
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(500)
    expect(data.error).toBe('Logout failed')
  })

  test('should return success message on successful logout', async () => {
    const request = new NextRequest('http://localhost:3000/api/auth/logout', {
      method: 'POST',
    })

    const response = await POST(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toEqual({ message: 'Logged out successfully' })
  })

  test('should call delete for all expected cookies', async () => {
    const request = new NextRequest('http://localhost:3000/api/auth/logout', {
      method: 'POST',
    })

    await POST(request)

    // Verify all expected cookies are deleted
    const expectedCookies = ['token']
    expectedCookies.forEach(cookieName => {
      expect(mockCookies.delete).toHaveBeenCalledWith(cookieName)
    })
    
    expect(mockCookies.delete).toHaveBeenCalledTimes(expectedCookies.length)
  })
})