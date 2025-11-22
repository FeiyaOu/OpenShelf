'use client'

import { CartItem } from '@/components/cart/CartItem'
import { CartSummary } from '@/components/cart/CartSummary'
import { Button } from '@/components/ui/Button'
import Link from 'next/link'
import { useCartQuery } from '@/hooks/useCart'

export default function CartPage() {
  const {
    items,
    isLoading,
    error,
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    getTotalPrice,
    getTotalItems,
    isAddingItem
  } = useCartQuery()

  if (isLoading) return <div>Loading cart...</div>
  if (error) return <div>Error loading cart: {error.message}</div>

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>
        <div className="text-center py-12">
          <p className="text-gray-600 text-lg mb-4">Your cart is empty</p>
          <Link href="/books">
            <Button>Browse Books</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Shopping Cart</h1>
        <Button variant="ghost" onClick={clearCart}>
          Clear Cart
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {items.length > 0 && console.log('FULL CART DEBUG:', items.map(item => ({
            cartId: item.id,
            bookId: item.bookId, 
            bookObjectId: item.book.id,
            bookTitle: item.book.title,
            quantity: item.quantity
          })))}
          {items.map((item) => (
            <CartItem 
              key={item.bookId} 
              book={item.book} 
              quantity={item.quantity} 
              bookId={item.bookId} 
            />
          ))}
        </div>

        <div className="lg:col-span-1">
          <CartSummary />
        </div>
      </div>
    </div>
  )
}

