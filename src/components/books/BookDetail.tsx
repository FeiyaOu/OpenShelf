'use client'

import Image from 'next/image'
import { Book } from '@prisma/client'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { formatPrice, formatCondition } from '@/lib/utils'
import { useCartQuery } from '@/hooks/useCart'

interface BookDetailProps {
  book: Book
}

export function BookDetail({ book }: BookDetailProps) {
  const { addItem } = useCartQuery()

  const handleAddToCart = () => {
    addItem(book, 1)
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Book Image */}
        <div className="relative w-full h-96 bg-gray-200 rounded-lg overflow-hidden">
          {book.imageUrl ? (
            <Image
              src={book.imageUrl}
              alt={book.title}
              fill
              className="object-cover"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              No Image Available
            </div>
          )}
        </div>

        {/* Book Info */}
        <div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{book.title}</h1>
          <p className="text-2xl text-gray-600 mb-4">by {book.author}</p>
          
          <div className="mb-6">
            <span className="text-3xl font-bold text-blue-600">
              {formatPrice(book.price)}
            </span>
            <span className="ml-4 text-sm bg-gray-100 px-3 py-1 rounded">
              {formatCondition(book.condition)}
            </span>
          </div>

          {book.isbn && (
            <p className="text-sm text-gray-600 mb-4">
              <span className="font-semibold">ISBN:</span> {book.isbn}
            </p>
          )}

          <div className="mb-6">
            <p className="font-semibold mb-2">Category:</p>
            <span className="text-gray-600">{book.category}</span>
          </div>

          {book.stock > 0 ? (
            <p className="text-green-600 mb-4">In Stock ({book.stock} available)</p>
          ) : (
            <p className="text-red-600 mb-4">Out of Stock</p>
          )}

          <Button
            onClick={handleAddToCart}
            disabled={book.stock === 0}
            size="lg"
            className="w-full md:w-auto mb-6"
          >
            Add to Cart
          </Button>

          {book.description && (
            <Card className="mt-6">
              <CardContent className="p-6">
                <h2 className="font-semibold text-lg mb-2">Description</h2>
                <p className="text-gray-700">{book.description}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

