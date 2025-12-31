import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyAdmin } from '@/lib/auth'
import { BookCondition } from '@prisma/client'
import { Prisma } from '@prisma/client'

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 })
}

function parseBookPayload(body: any) {
  const title = typeof body?.title === 'string' ? body.title.trim() : ''
  const author = typeof body?.author === 'string' ? body.author.trim() : ''
  const isbn = typeof body?.isbn === 'string' ? body.isbn.trim() : ''
  const description = typeof body?.description === 'string' ? body.description.trim() : ''
  const category = Array.isArray(body?.category)
    ? body.category
        .filter((x: unknown) => typeof x === 'string')
        .map((s: string) => s.trim())
        .filter(Boolean)
        .join(', ')
    : typeof body?.category === 'string'
      ? body.category.trim()
      : ''
  const imageUrl = typeof body?.imageUrl === 'string' ? body.imageUrl.trim() : ''

  const price = typeof body?.price === 'number' ? body.price : Number(body?.price)
  const stock = Number.parseInt(String(body?.stock ?? ''), 10)

  if (!title) return { ok: false as const, error: 'Title is required' }
  if (!author) return { ok: false as const, error: 'Author is required' }
  if (!category) return { ok: false as const, error: 'Category is required' }
  if (!Number.isFinite(price)) return { ok: false as const, error: 'Price must be a valid number' }
  if (!Number.isFinite(stock)) return { ok: false as const, error: 'Stock must be a valid integer' }
  if (stock < 0) return { ok: false as const, error: 'Stock cannot be negative' }

  const condition = body?.condition
  if (!Object.values(BookCondition).includes(condition)) {
    return { ok: false as const, error: 'Condition is invalid' }
  }

  return {
    ok: true as const,
    data: {
      title,
      author,
      isbn: isbn || null,
      description: description || null,
      price,
      condition,
      category,
      imageUrl: imageUrl || null,
      stock,
    },
  }
}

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

    const parsed = parseBookPayload(body)
    if (!parsed.ok) {
      return badRequest(parsed.error)
    }

    const book = await prisma.book.update({
      where: { id },
      data: parsed.data,
    })

    return NextResponse.json(book)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target) ? error.meta?.target : []
      if (target.includes('isbn')) {
        return badRequest('ISBN already exists')
      }
      return badRequest('Unique constraint violation')
    }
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

