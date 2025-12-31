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
 * GET /api/books
 * 
 * TODO: Implement book listing with filters
 * 
 * Query parameters:
 * - search: Search in title, author, ISBN
 * - category: Filter by category
 * - condition: Filter by condition (comma-separated)
 * - minPrice: Minimum price
 * - maxPrice: Maximum price
 * - page: Page number for pagination
 * - limit: Items per page
 * 
 * This endpoint should:
 * 1. Extract query parameters
 * 2. Build Prisma query with filters
 * 3. Return paginated results
 * 
 * Example: GET /api/books?search=gatsby&category=Fiction&minPrice=10&maxPrice=20
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const search = searchParams.get('search')
    const category = searchParams.get('category')
    const condition = searchParams.get('condition')
    const minPrice = searchParams.get('minPrice')
    const maxPrice = searchParams.get('maxPrice')

    // TODO: Implement filtering logic
    // Build where clause based on query parameters
    const where: any = {}

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { author: { contains: search, mode: 'insensitive' } },
        { isbn: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (category && category !== 'All') {
      where.category = { contains: category, mode: 'insensitive' }
    }

    if (condition) {
      const conditions = condition.split(',')
      where.condition = { in: conditions }
    }

    if (minPrice) {
      where.price = { ...where.price, gte: parseFloat(minPrice) }
    }

    if (maxPrice) {
      where.price = { ...where.price, lte: parseFloat(maxPrice) }
    }

    const books = await prisma.book.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(books)
  } catch (error) {
    console.error('Error fetching books:', error)
    return NextResponse.json(
      { error: 'Failed to fetch books' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/books
 * 
 * TODO: Implement book creation (Admin only)
 * 
 * This endpoint should:
 * 1. Verify admin authentication (use middleware or check in handler)
 * 2. Validate request body
 * 3. Create book in database
 * 4. Return created book
 * 
 * Example request body:
 * {
 *   "title": "Book Title",
 *   "author": "Author Name",
 *   "isbn": "978-0-123456-78-9",
 *   "description": "Book description",
 *   "price": 19.99,
 *   "condition": "LIKE_NEW",
 *   "category": "Fiction",
 *   "imageUrl": "https://example.com/image.jpg",
 *   "stock": 10
 * }
 */
export async function POST(request: NextRequest) {
  try {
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

    // TODO: Create book
    const book = await prisma.book.create({
      data: parsed.data,
    })

    return NextResponse.json(book, { status: 201 })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target) ? error.meta?.target : []
      if (target.includes('isbn')) {
        return badRequest('ISBN already exists')
      }
      return badRequest('Unique constraint violation')
    }
    console.error('Error creating book:', error)
    return NextResponse.json(
      { error: 'Failed to create book' },
      { status: 500 }
    )
  }
}

