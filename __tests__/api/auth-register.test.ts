/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { POST } from '@/app/api/auth/register/route'
import { prisma } from '@/lib/prisma'
import { hashPassword, generateToken } from '@/lib/auth'

jest.mock('@/lib/prisma', () => ({ prisma: { user: { findUnique: jest.fn(), create: jest.fn() } } }))
jest.mock('@/lib/auth', () => {
  const actual = jest.requireActual('@/lib/auth')
  return { ...actual, hashPassword: jest.fn(), generateToken: jest.fn() }
})

describe('POST /api/auth/register', () => {
  beforeEach(() => jest.clearAllMocks())

  test('returns 400 when email already exists', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'u1' })
    const req = new NextRequest('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'N', email: 'u1@example.com', password: 'password123' }),
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  test('creates user and sets token cookie', async () => {
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(null)
    ;(hashPassword as jest.Mock).mockResolvedValue('hp')
    ;(prisma.user.create as jest.Mock).mockResolvedValue({
      id: 'u2',
      email: 'u2@example.com',
      name: 'N',
      role: 'USER',
      password: 'hp',
    })
    ;(generateToken as jest.Mock).mockReturnValue('tok')

    const req = new NextRequest('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'N', email: 'u2@example.com', password: 'password123' }),
    })
    const res = await POST(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(res.cookies.get('token')?.value).toBe('tok')
    expect(data.user.password).toBeUndefined()
  })
})
