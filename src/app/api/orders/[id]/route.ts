import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'

const allowedStatuses = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const

function getOrderIdFromRequest(request: NextRequest, params?: { id?: string }) {
  const fromParams = params?.id
  if (typeof fromParams === 'string' && fromParams.trim()) return fromParams

  const pathname = request.nextUrl?.pathname || ''
  const parts = pathname.split('/').filter(Boolean)
  const last = parts[parts.length - 1]
  if (!last || last === 'orders') return null
  return last
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const user = await verifyAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const resolvedParams = await (params as any)
    const orderId = getOrderIdFromRequest(request, resolvedParams)
    if (!orderId) {
      return NextResponse.json({ error: 'Order id is required' }, { status: 400 })
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            book: true,
          },
        },
      },
    })

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }

    if (user.role !== 'ADMIN' && order.userId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    return NextResponse.json(order, { status: 200 })
  } catch (error) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const user = await verifyAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const resolvedParams = await (params as any)
    const orderId = getOrderIdFromRequest(request, resolvedParams)
    if (!orderId) {
      return NextResponse.json({ error: 'Order id is required' }, { status: 400 })
    }

    const body = await request.json().catch(() => null)
    const rawStatus = body?.status
    if (typeof rawStatus !== 'string') {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 })
    }

    const normalizedStatus = rawStatus.trim().toUpperCase()
    const isValid = (allowedStatuses as readonly string[]).includes(normalizedStatus)
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { status: normalizedStatus as (typeof allowedStatuses)[number] },
      include: {
        items: {
          include: {
            book: true,
          },
        },
      },
    })

    return NextResponse.json(updated, { status: 200 })
  } catch (error: any) {
    // Prisma throws if record doesn't exist.
    if (error?.code === 'P2025') {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 })
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
