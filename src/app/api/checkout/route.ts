import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'

/**
 * POST /api/checkout
 * 
 * TODO: Implement checkout/order creation (requires authentication)
 * 
 * This endpoint should:
 * 1. Verify user authentication
 * 2. Get user's cart items
 * 3. Validate cart (check stock availability)
 * 4. Calculate total
 * 5. Create order and order items
 * 6. Update book stock
 * 7. Clear cart
 * 8. Return order details
 * 
 * Example request body:
 * {
 *   "shippingAddress": "123 Main St, City, State, ZIP",
 *   "shippingData": {
 *     "name": "John Doe",
 *     "email": "john@example.com",
 *     "address": "123 Main St",
 *     "city": "City",
 *     "state": "State",
 *     "zip": "12345",
 *     "phone": "555-1234"
 *   }
 * }
 * 
 * Note: You may also want to integrate with a payment gateway (Stripe, PayPal, etc.)
 * before creating the order.
 */
export async function POST(request: NextRequest) {
  try {
    const user = await verifyAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    const { shippingAddress, shippingData } = (body ?? {}) as {
      shippingAddress?: string
      shippingData?: {
        name?: string
        email?: string
        address?: string
        city?: string
        state?: string
        zip?: string
        phone?: string
      }
    }

    const computedShippingAddress =
      (shippingAddress && String(shippingAddress).trim()) ||
      (shippingData
        ? [
            shippingData.name,
            shippingData.address,
            [shippingData.city, shippingData.state, shippingData.zip].filter(Boolean).join(' '),
            shippingData.phone,
            shippingData.email,
          ]
            .map((v) => (v ?? '').toString().trim())
            .filter(Boolean)
            .join(', ')
        : '')

    if (!computedShippingAddress) {
      return NextResponse.json(
        { error: 'Shipping address is required' },
        { status: 400 }
      )
    }

    const result = await prisma.$transaction(async (tx) => {
      const cartItems = await tx.cartItem.findMany({
        where: { userId: user.id },
        include: { book: true },
      })

      if (cartItems.length === 0) {
        return { kind: 'error' as const, status: 400 as const, error: 'Cart is empty' }
      }

      for (const item of cartItems) {
        if (!item.book) {
          return { kind: 'error' as const, status: 404 as const, error: 'Book not found in cart' }
        }
        if (item.quantity <= 0) {
          return { kind: 'error' as const, status: 400 as const, error: 'Invalid cart item quantity' }
        }
        if (item.book.stock < item.quantity) {
          return {
            kind: 'error' as const,
            status: 400 as const,
            error: `Insufficient stock for ${item.book.title}`,
          }
        }
      }

      const subtotal = cartItems.reduce(
        (sum, item) => sum + item.book.price * item.quantity,
        0
      )

      const shipping = subtotal > 0 ? 5.99 : 0
      const total = subtotal + shipping

      const order = await tx.order.create({
        data: {
          userId: user.id,
          total,
          shippingAddress: computedShippingAddress,
        },
      })

      await tx.orderItem.createMany({
        data: cartItems.map((item) => ({
          orderId: order.id,
          bookId: item.bookId,
          quantity: item.quantity,
          price: item.book.price,
        })),
      })

      for (const item of cartItems) {
        const updated = await tx.book.updateMany({
          where: { id: item.bookId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        })

        if (updated.count !== 1) {
          return {
            kind: 'error' as const,
            status: 400 as const,
            error: `Insufficient stock for ${item.book.title}`,
          }
        }
      }

      await tx.cartItem.deleteMany({ where: { userId: user.id } })

      const orderWithItems = await tx.order.findUnique({
        where: { id: order.id },
        include: { items: { include: { book: true } } },
      })

      return {
        kind: 'success' as const,
        order: orderWithItems,
        totals: { subtotal, shipping, total },
      }
    })

    if (result.kind === 'error') {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    return NextResponse.json(
      { order: result.order, totals: result.totals },
      { status: 201 }
    )
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

