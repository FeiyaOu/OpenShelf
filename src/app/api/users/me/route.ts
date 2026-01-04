import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { comparePassword, generateToken, hashPassword, verifyAuth } from '@/lib/auth'

const updateMeSchema = z
  .object({
    name: z.string().min(1, 'Name is required').max(100, 'Name must be at most 100 characters').optional(),
    email: z.string().email('Invalid email address').optional(),
    currentPassword: z.string().min(1, 'Current password is required').optional(),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(100, 'Password must be at most 100 characters')
      .optional(),
  })
  .refine((data) => !data.newPassword || !!data.currentPassword, {
    message: 'Current password is required',
    path: ['currentPassword'],
  })

export async function PATCH(request: NextRequest) {
  try {
    const authedUser = await verifyAuth(request)
    if (!authedUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    const parsed = updateMeSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    }

    const { name, email, currentPassword, newPassword } = parsed.data

    if (name === undefined && email === undefined && newPassword === undefined) {
      return NextResponse.json({ error: 'No updates provided' }, { status: 400 })
    }

    if (email) {
      const existing = await prisma.user.findUnique({ where: { email } })
      if (existing && existing.id !== authedUser.id) {
        return NextResponse.json({ error: 'Email already exists' }, { status: 400 })
      }
    }

    let nextPasswordHash: string | undefined
    if (newPassword) {
      const current = await prisma.user.findUnique({
        where: { id: authedUser.id },
        select: { id: true, password: true },
      })

      if (!current) {
        return NextResponse.json({ error: 'User not found' }, { status: 401 })
      }

      const ok = await comparePassword(currentPassword!, current.password)
      if (!ok) {
        return NextResponse.json({ error: 'Invalid current password' }, { status: 400 })
      }

      nextPasswordHash = await hashPassword(newPassword)
    }

    const updated = await prisma.user.update({
      where: { id: authedUser.id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(email !== undefined ? { email } : {}),
        ...(nextPasswordHash ? { password: nextPasswordHash } : {}),
      },
      select: { id: true, email: true, name: true, role: true },
    })

    const response = NextResponse.json({ user: updated }, { status: 200 })

    // Refresh the session cookie to keep the session stable after changing email/password.
    const token = generateToken(updated.id)
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })

    return response
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
