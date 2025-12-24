import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'

/**
 * PUT /api/cart/[itemId]
 * 
 * TODO: Implement update cart item quantity (requires authentication)
 * 
 * This endpoint should:
 * 1. Verify user authentication
 * 2. Verify cart item belongs to user
 * 3. Update quantity
 * 4. Return updated cart item
 * 
 * Example request body:
 * {
 *   "quantity": 3
 * }
 */
// export async function PUT(
//   request: NextRequest,
//   { params }: { params: { itemId: string } }
// ) {
//   try {
//     // TODO: Verify authentication :???what is the situation that the cart is 
//     // updated without authentication? how could it be possible?
//     // does this mean that the user could update the cart without login?
//     const user = await verifyAuth(request)
//     if (!user) {
//       return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
//     }

//     const body = await request.json()
//     const { quantity } = body

//     // TODO: Verify ownership and update
//     // const cartItem = await prisma.cartItem.update({
//     //   where: {
//     //     id: params.itemId,
//     //     userId: user.id, // Ensure user owns this item
//     //   },
//     //   data: { quantity },
//     //   include: { book: true },
//     // })

  
//   } catch (error) {
//     return NextResponse.json(
//       { error: 'Internal server error' },
//       { status: 500 }
//     )
//   }
// }

/** PUT /api/cart/[itemId] */

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const resolvedParams = await params
    console.log('PATCH - Received itemId (bookId):', resolvedParams.itemId) // Debug log
    
    const user = await verifyAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    const { quantity } = await request.json()
    console.log('PATCH - New quantity:', quantity) // Debug log

    if (quantity <= 0) {
      // Remove item if quantity is 0 or negative
      await prisma.cartItem.deleteMany({
        where: { userId: user.id, bookId: resolvedParams.itemId },
      })
      return NextResponse.json({ message: 'Item removed from cart' })
    }

    // 1. Find the cart item first
    const cartItem = await prisma.cartItem.findFirst({
      where: { 
        userId: user.id, 
        bookId: resolvedParams.itemId 
      },
      include: { book: true }
    })

    if (!cartItem) {
      return NextResponse.json({ error: 'Item not found in cart' }, { status: 404 })
    }

    if (!cartItem.book) {
      return NextResponse.json({ error: 'Book not found' }, { status: 404 })
    }

    // 2. Check stock availability
    if (quantity > cartItem.book.stock) {
      return NextResponse.json({ 
        error: `Only ${cartItem.book.stock} copies available in stock` 
      }, { status: 400 })
    }

    // 3. Update the quantity
    const updatedItem = await prisma.cartItem.update({
      where: { id: cartItem.id },
      data: { quantity },
      include: { book: true },
    })

    console.log('PATCH - Updated item:', updatedItem) // Debug log

    return NextResponse.json(updatedItem)
  } catch (error) {
    console.error('Update quantity error:', error)
    return NextResponse.json({ error: 'Failed to update quantity' }, { status: 500 })
  }
}

/**
 * DELETE /api/cart/[itemId]
 * 
 * TODO: Implement remove from cart (requires authentication)
 * 
 * This endpoint should:
 * 1. Verify user authentication
 * 2. Verify cart item belongs to user
 * 3. Delete cart item
 * 4. Return success response
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ itemId: string }> }
) {
  try {
    const resolvedParams = await params
    console.log('DELETE - Received itemId (bookId):', resolvedParams.itemId) // Debug log
    
    const user = await verifyAuth(request)
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // Find and delete the cart item by userId AND bookId
    const deletedItems = await prisma.cartItem.deleteMany({
      where: { 
        userId: user.id, 
        bookId: resolvedParams.itemId  // resolvedParams.itemId is actually the bookId
      },
    })

    console.log('DELETE - Deleted items count:', deletedItems.count) // Debug log

    return NextResponse.json({ 
      message: 'Item removed from cart',
      deletedCount: deletedItems.count 
    })
  } catch (error) {
    console.error('Remove item error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

