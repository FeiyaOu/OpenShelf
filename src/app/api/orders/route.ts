import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'

/**
 * GET /api/orders
 * 
 * TODO: Implement order retrieval (requires authentication)
 * 
 * For regular users: Return only their orders
 * For admin users: Return all orders
 * 
 * This endpoint should:
 * 1. Verify user authentication
 * 2. Check if user is admin
 * 3. Fetch orders (user's orders or all orders)
 * 4. Include order items with book details
 * 5. Return orders
 * 
 * Query parameters:
 * - status: Filter by order status
 * - page: Page number for pagination
 * - limit: Items per page
 */
export async function GET(request: NextRequest) {
  try {
    const user = await verifyAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const status = searchParams.get('status')

    const allowedStatuses = ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'] as const
    const where: { userId?: string; status?: (typeof allowedStatuses)[number] } = {}

    if (user.role !== 'ADMIN') {
      where.userId = user.id
    }

    if (status) {
      const normalizedStatus = status.trim().toUpperCase()
      const isValid = (allowedStatuses as readonly string[]).includes(normalizedStatus)
      if (!isValid) {
        return NextResponse.json(
          { error: 'Invalid status' },
          { status: 400 }
        )
      }
      where.status = normalizedStatus as (typeof allowedStatuses)[number]
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        items: {
          include: {
            book: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(orders, { status: 200 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

