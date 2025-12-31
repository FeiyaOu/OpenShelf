'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Book } from '@prisma/client'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { formatPrice, formatCondition } from '@/lib/utils'
import { useCartQuery } from '@/hooks/useCart'
import { useAuth } from '@/context/AuthContext'
import { useAuthModal } from '@/hooks/useAuthModal'
import { AuthModal } from '@/components/auth/AuthModal'

interface BookDetailProps {
  book: Book
}

export function BookDetail({ book }: BookDetailProps) {
  const { isAuthenticated } = useAuth()
  const { addItem, isAddingItem } = useCartQuery()
  const { isOpen, action, bookTitle, openModal, closeModal } = useAuthModal()
  
  const [quantity, setQuantity] = useState(1)
  const [error, setError] = useState<string | null>(null)

  const handleQuantityChange = (newQuantity: number) => {
    setError(null)
    if (newQuantity < 1) {
      setQuantity(1)
    } else if (newQuantity > book.stock) {
      setQuantity(book.stock)
      setError(`Only ${book.stock} copies available`)
    } else {
      setQuantity(newQuantity)
    }
  }

  const handleAddToCart = async () => {
    // Check authentication first
    if (!isAuthenticated) {
      openModal('add-to-cart', book.title)
      return
    }

    setError(null)
    try {
      await addItem(book, quantity)
      // Reset quantity after successful add
      setQuantity(1)
    } catch (error: any) {
      setError(error.message || 'Failed to add to cart')
    }
  }

  const isOutOfStock = book.stock <= 0
  const maxQuantity = Math.min(book.stock, 10) // Limit UI to max 10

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
              className="object-contain"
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

          {/* Stock Display */}
          <div className="mb-4">
            {isOutOfStock ? (
              <p className="text-red-600 font-semibold">Out of Stock</p>
            ) : book.stock <= 5 ? (
              <p className="text-orange-600 font-semibold">
                Only {book.stock} left in stock
              </p>
            ) : (
              <p className="text-green-600 font-semibold">
                In Stock ({book.stock} available)
              </p>
            )}
          </div>

          {/* Quantity Selection */}
          {!isOutOfStock && (
            <div className="flex items-center space-x-4 mb-4">
              <label htmlFor="quantity" className="text-sm font-medium">
                Quantity:
              </label>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => handleQuantityChange(quantity - 1)}
                  disabled={quantity <= 1}
                  className="w-8 h-8 rounded border border-gray-300 flex items-center justify-center disabled:opacity-50 hover:bg-gray-50"
                >
                  -
                </button>
                <input
                  id="quantity"
                  type="number"
                  min="1"
                  max={maxQuantity}
                  value={quantity}
                  onChange={(e) => handleQuantityChange(parseInt(e.target.value) || 1)}
                  className="w-16 text-center border border-gray-300 rounded px-2 py-1"
                />
                <button
                  type="button"
                  onClick={() => handleQuantityChange(quantity + 1)}
                  disabled={quantity >= book.stock}
                  className="w-8 h-8 rounded border border-gray-300 flex items-center justify-center disabled:opacity-50 hover:bg-gray-50"
                >
                  +
                </button>
              </div>
              <span className="text-sm text-gray-500">
                (Max: {book.stock})
              </span>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="text-red-600 text-sm bg-red-50 p-3 rounded mb-4">
              {error}
            </div>
          )}

          <Button
            onClick={handleAddToCart}
            disabled={isOutOfStock || isAddingItem}
            size="lg"
            className={`w-full md:w-auto mb-6 ${
              isOutOfStock 
                ? 'bg-gray-400 cursor-not-allowed' 
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {isAddingItem ? (
              'Adding to Cart...'
            ) : isOutOfStock ? (
              'Out of Stock'
            ) : !isAuthenticated ? (
              `Add ${quantity} to Cart - ${formatPrice(book.price * quantity)} (Login Required)`
            ) : (
              `Add ${quantity} to Cart - ${formatPrice(book.price * quantity)}`
            )}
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

      {/* Auth Modal */}
      <AuthModal
        isOpen={isOpen}
        onClose={closeModal}
        action={action}
        bookTitle={bookTitle}
      />
    </div>
  )
}

