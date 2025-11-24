import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'

/**
 * GET /api/cart
 * 
 * TODO: Implement cart retrieval (requires authentication)
 * 
 * This endpoint should:
 * 1. Verify user authentication
 * 2. Get user ID from token/session
 * 3. Fetch cart items for user with book details
 * 4. Return cart items
 */
export async function GET(request: NextRequest) {
  try {
    // TODO: Verify authentication
    const user = await verifyAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // TODO: Fetch cart items
    const cartItems = await prisma.cartItem.findMany({
      where: { userId: user.id },
      include: { book: true },
    })



    return NextResponse.json(
      cartItems
    )
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/cart
 * 
 * TODO: Implement add to cart (requires authentication)
 * 
 * This endpoint should:
 * 1. Verify user authentication
 * 2. Extract bookId and quantity from request body
 * 3. Verify book exists and is in stock
 * 4. Create or update cart item
 * 5. Return cart item
 * 
 * Example request body:
 * {
 *   "bookId": "book-id-here",
 *   "quantity": 1
 * }
 */
export async function POST(request: NextRequest) {
  try {
    // TODO: Verify authentication
    const user = await verifyAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { bookId, quantity } = body

    // 1. First check if book exists and get current stock
    const book = await prisma.book.findUnique({
      where: { id: bookId }
    })

    if (!book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 })
    }

    // 2. Check if book is in stock
    if (book.stock <= 0) {
      return NextResponse.json({ 
        error: 'Book is out of stock' 
      }, { status: 400 })
    }

    // 3. Check if requested quantity exceeds available stock
    if (quantity > book.stock) {
      return NextResponse.json({ 
        error: `Only ${book.stock} copies available in stock` 
      }, { status: 400 })
    }

    // 4. Check if user already has this book in cart
    const existingCartItem = await prisma.cartItem.findFirst({
      where: { userId: user.id, bookId }
    })

    if (existingCartItem) {
      // 5. Check if adding more would exceed stock
      const newQuantity = existingCartItem.quantity + quantity
      if (newQuantity > book.stock) {
        return NextResponse.json({ 
          error: `Cannot add ${quantity} more. Only ${book.stock - existingCartItem.quantity} more copies available (you already have ${existingCartItem.quantity} in cart)` 
        }, { status: 400 })
      }

      // Update existing cart item
      const updatedItem = await prisma.cartItem.update({
        where: { id: existingCartItem.id },
        data: { quantity: newQuantity },
        include: { book: true }
      })

      return NextResponse.json(updatedItem)
    }

    // 6. Create new cart item
    const cartItem = await prisma.cartItem.create({
      data: {
        userId: user.id,
        bookId,
        quantity
      },
      include: { book: true }
    })

    return NextResponse.json(cartItem, { status: 201 })

    
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await verifyAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // Clear entire cart
    await prisma.cartItem.deleteMany({
      where: { userId: user.id },
    })

    return NextResponse.json({ message: 'Cart cleared successfully' })
  } catch (error) {
    console.error('Clear cart error:', error)
    return NextResponse.json({ error: 'Failed to clear cart' }, { status: 500 })
  }
}

