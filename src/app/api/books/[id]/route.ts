import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyAdmin } from '@/lib/auth'

/**
 * GET /api/books/[id]
 * 
 * TODO: Implement single book retrieval
 * 
 * This endpoint should:
 * 1. Extract book ID from URL parameters
 * 2. Find book in database
 * 3. Return book or 404 if not found
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const {id} =await params;
    const book = await prisma.book.findUnique({
      where: { id },
    })

    if (!book) {
      return NextResponse.json(
        { error: 'Book not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(book)
  } catch (error) {
    console.error('Error fetching book:', error)
    return NextResponse.json(
      { error: 'Failed to fetch book' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/books/[id]
 * 
 * TODO: Implement book update (Admin only)
 * 
 * This endpoint should:
 * 1. Verify admin authentication
 * 2. Validate request body
 * 3. Update book in database
 * 4. Return updated book
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    // TODO: Verify admin authentication
    const user = await verifyAdmin(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()

    // TODO: Validate request body

    const book = await prisma.book.update({
      where: { id },
      data: {
        title: body.title,
        author: body.author,
        isbn: body.isbn || null,
        description: body.description || null,
        price: parseFloat(body.price),
        condition: body.condition,
        category: body.category,
        imageUrl: body.imageUrl || null,
        stock: parseInt(body.stock) || 1,
      },
    })

    return NextResponse.json(book)
  } catch (error) {
    console.error('Error updating book:', error)
    return NextResponse.json(
      { error: 'Failed to update book' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/books/[id]
 * 
 * TODO: Implement book deletion (Admin only)
 * 
 * This endpoint should:
 * 1. Verify admin authentication
 * 2. Delete book from database
 * 3. Return success response
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    // TODO: Verify admin authentication
    const user = await verifyAdmin(request)
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    await prisma.book.delete({
      where: { id },
    })

    return NextResponse.json({ message: 'Book deleted successfully' })
  } catch (error) {
    console.error('Error deleting book:', error)
    return NextResponse.json(
      { error: 'Failed to delete book' },
      { status: 500 }
    )
  }
}

