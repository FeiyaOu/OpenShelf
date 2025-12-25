'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { useCartQuery } from '@/hooks/useCart'
import { formatPrice } from '@/lib/utils'
import { Book } from '@prisma/client'
import Image from 'next/image'
import Link from 'next/link'

interface CartItemProps {
  book: Book
  quantity: number
  bookId: string // Add the actual bookId from cart item
}

export function CartItem({ book, quantity, bookId }: CartItemProps) {
  const { updateQuantity, removeItem, isUpdatingQuantity, isRemovingItem } = useCartQuery()
  const [error, setError] = useState<string | null>(null)

  const handleIncrement = async () => {
    const newQuantity = quantity + 1
    
    // Check stock limit on client side first
    if (newQuantity > book.stock) {
      setError(`Only ${book.stock} copies available`)
      return
    }

    setError(null)
    try {
      console.log('Increase button clicked - bookId:', bookId, 'book.title:', book.title)
      await updateQuantity(bookId, newQuantity)
    } catch (error: any) {
      setError(error.message)
    }
  }

  const handleDecrement = async () => {
    setError(null)
    try {
      console.log('Decrease button clicked - bookId:', bookId, 'book.title:', book.title)
      if (quantity > 1) {
        await updateQuantity(bookId, quantity - 1)
      } else {
        await removeItem(bookId)
      }
    } catch (error: any) {
      setError(error.message)
    }
  }

  const handleRemove = async () => {
    setError(null)
    try {
      console.log('Remove button clicked - bookId:', bookId, 'book.title:', book.title)
      await removeItem(bookId)
    } catch (error: any) {
      setError(error.message)
    }
  }

  const isAtMaxStock = quantity >= book.stock

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex gap-4">
          <Link href={`/books/${book.id}`} className="flex-shrink-0">
            <div className="relative w-24 h-32 bg-gray-200 rounded">
              {book.imageUrl ? (
                <Image
                  src={book.imageUrl}
                  alt={book.title}
                  fill
                  className="object-cover rounded"
                />
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400 text-xs">
                  No Image
                </div>
              )}
            </div>
          </Link>
          
          <div className="flex-grow">
            <Link href={`/books/${book.id}`}>
              <h3 className="font-semibold text-lg hover:text-blue-600">{book.title}</h3>
            </Link>
            <p className="text-gray-600 text-sm">by {book.author}</p>
            <p className="text-lg font-bold text-blue-600 mt-2">
              {formatPrice(book.price)}
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Stock: {book.stock} available
            </p>
            
            {/* Error Message */}
            {error && (
              <div className="text-red-600 text-sm bg-red-50 p-2 rounded mt-2">
                {error}
              </div>
            )}
            
            <div className="flex items-center gap-4 mt-4">
              <div className="flex items-center gap-2">
                <label className="text-sm">Quantity:</label>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isUpdatingQuantity || isRemovingItem}
                    onClick={handleDecrement}
                  >
                    -
                  </Button>
                  <span className="w-8 text-center">{quantity}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isUpdatingQuantity || isRemovingItem || isAtMaxStock}
                    onClick={handleIncrement}
                    className={isAtMaxStock ? 'opacity-50 cursor-not-allowed' : ''}
                  >
                    +
                  </Button>
                </div>
                {isAtMaxStock && (
                  <span className="text-xs text-orange-600">Max stock reached</span>
                )}
              </div>
              
              <Button
                variant="ghost"
                size="sm"
                disabled={isRemovingItem}
                onClick={handleRemove}
                className="text-red-600 hover:text-red-700"
              >
                {isRemovingItem ? 'Removing...' : 'Remove'}
              </Button>
            </div>
            
            <p className="text-right mt-2 font-semibold">
              Subtotal: {formatPrice(book.price * quantity)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

