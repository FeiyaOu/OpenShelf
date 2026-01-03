/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server'
import { GET } from '@/app/api/auth/me/route'
import { prisma } from '@/lib/prisma'
import jwt from 'jsonwebtoken'

jest.mock('@/lib/prisma', () => ({ prisma: { user: { findUnique: jest.fn() } } }))
jest.mock('jsonwebtoken', () => ({ verify: jest.fn() }))

describe('GET /api/auth/me', () => {
  beforeEach(() => jest.clearAllMocks())

  test('returns 401 when no token cookie', async () => {
    const request = new NextRequest('http://localhost:3000/api/auth/me')
    const response = await GET(request)
    expect(response.status).toBe(401)
  })

  test('returns user payload when token is valid', async () => {
    ;(jwt.verify as jest.Mock).mockReturnValue({ userId: 'u1' })
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({
      id: 'u1',
      email: 'u1@example.com',
      name: 'User One',
      role: 'USER',
      createdAt: new Date('2020-01-01T00:00:00.000Z'),
    })

    const request = new NextRequest('http://localhost:3000/api/auth/me', {
      headers: { cookie: 'token=valid-token' },
    })
    const response = await GET(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.authenticated).toBe(true)
    expect(data.user).toEqual(expect.objectContaining({ id: 'u1', email: 'u1@example.com' }))
    expect(prisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'u1' }, select: expect.any(Object) })
    )
  })
})
