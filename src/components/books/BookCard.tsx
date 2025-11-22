import Link from 'next/link'
import Image from 'next/image'
import { Book } from '@prisma/client'
import { Card, CardContent } from '@/components/ui/Card'
import { formatPrice, formatCondition } from '@/lib/utils'

interface BookCardProps {
  book: Book
}

export function BookCard({ book }: BookCardProps) {
  return (
    <Link href={`/books/${book.id}`}>
      <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
        <div className="relative w-full h-64 bg-gray-200">
          {book.imageUrl ? (
            <Image
              src={book.imageUrl}
              alt={book.title}
              fill
              className="object-cover"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              No Image
            </div>
          )}
        </div>
        <CardContent className="p-4">
          <h3 className="font-semibold text-lg mb-2 line-clamp-2">{book.title}</h3>
          <p className="text-gray-600 text-sm mb-2">by {book.author}</p>
          <div className="flex items-center justify-between">
            <span className="text-xl font-bold text-blue-600">
              {formatPrice(book.price)}
            </span>
            <span className="text-xs bg-gray-100 px-2 py-1 rounded">
              {formatCondition(book.condition)}
            </span>
          </div>
          {book.stock > 0 ? (
            <p className="text-sm text-green-600 mt-2">In Stock ({book.stock})</p>
          ) : (
            <p className="text-sm text-red-600 mt-2">Out of Stock</p>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}

