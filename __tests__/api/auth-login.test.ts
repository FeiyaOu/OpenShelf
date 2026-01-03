/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { POST } from '@/app/api/auth/login/route'
import { prisma } from '@/lib/prisma'
import { comparePassword, generateToken } from '@/lib/auth'

jest.mock('@/lib/prisma', () => ({ prisma: { user: { findUnique: jest.fn() } } }))
jest.mock('@/lib/auth', () => {
  const actual = jest.requireActual('@/lib/auth')
  return { ...actual, comparePassword: jest.fn(), generateToken: jest.fn() }
})

describe('POST /api/auth/login', () => {
  beforeEach(() => jest.clearAllMocks())

  test('returns 400 for invalid input', async () => {
    const req = new NextRequest('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  test('sets token cookie and returns user without password', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'u1',
      email: 'u1@example.com',
      name: 'User',
      role: 'USER',
      password: 'hashed',
    })
    ;(comparePassword as jest.Mock).mockResolvedValue(true)
    ;(generateToken as jest.Mock).mockReturnValue('tok')

    const req = new NextRequest('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'u1@example.com', password: 'password123' }),
    })
    const res = await POST(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(res.cookies.get('token')?.value).toBe('tok')
    expect(data.user.password).toBeUndefined()
  })
})
