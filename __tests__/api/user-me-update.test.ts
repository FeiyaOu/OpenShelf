/**
 * @jest-environment node
 */

import { PATCH } from '@/app/api/users/me/route'
import { NextRequest } from 'next/server'
import { prisma } from '@/lib/prisma'
import { comparePassword, generateToken, hashPassword, verifyAuth } from '@/lib/auth'

jest.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}))

jest.mock('@/lib/auth', () => ({
  verifyAuth: jest.fn(),
  comparePassword: jest.fn(),
  hashPassword: jest.fn(),
  generateToken: jest.fn(),
}))

describe('PATCH /api/users/me', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('returns 401 when unauthenticated', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue(null)

    const request = new NextRequest('http://localhost:3000/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify({ name: 'New Name' }),
    })

    const response = await PATCH(request)
    const data = await response.json()

    expect(response.status).toBe(401)
    expect(data.error).toBe('Unauthorized')
  })

  test('returns 400 when no updates provided', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue({ id: 'u1' })

    const request = new NextRequest('http://localhost:3000/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify({}),
    })

    const response = await PATCH(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('No updates provided')
  })

  test('returns 400 when email is already in use', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue({ id: 'u1' })
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'other' })

    const request = new NextRequest('http://localhost:3000/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify({ email: 'taken@example.com' }),
    })

    const response = await PATCH(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('Email already exists')
  })

  test('updates name/email and refreshes token cookie', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue({ id: 'u1' })
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue(null)

    const updatedUser = { id: 'u1', name: 'Updated', email: 'new@example.com', role: 'USER' }
    ;(prisma.user.update as jest.Mock).mockResolvedValue(updatedUser)
    ;(generateToken as jest.Mock).mockReturnValue('new.jwt.token')

    const request = new NextRequest('http://localhost:3000/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify({ name: 'Updated', email: 'new@example.com' }),
    })

    const response = await PATCH(request)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.user).toEqual(updatedUser)

    const setCookie = response.headers.getSetCookie().join('\n').toLowerCase()
    expect(setCookie).toContain('token=')
  })

  test('rejects password change if current password is wrong', async () => {
    ;(verifyAuth as jest.Mock).mockResolvedValue({ id: 'u1' })
    ;(prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'u1', password: 'hash' })
    ;(comparePassword as jest.Mock).mockResolvedValue(false)

    const request = new NextRequest('http://localhost:3000/api/users/me', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword: 'bad', newPassword: 'newpassword123' }),
    })

    const response = await PATCH(request)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.error).toBe('Invalid current password')
    expect(hashPassword).not.toHaveBeenCalled()
  })
})
