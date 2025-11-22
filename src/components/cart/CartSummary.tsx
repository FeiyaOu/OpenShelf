'use client'

import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { formatPrice } from '@/lib/utils'
import Link from 'next/link'
import { useCartQuery } from '@/hooks/useCart'

export function CartSummary() {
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

  const subtotal = getTotalPrice()
  const shipping = subtotal > 0 ? 5.99 : 0
  const total = subtotal + shipping

  return (
    <Card>
      <CardContent className="p-6">
        <h2 className="text-2xl font-bold mb-4">Order Summary</h2>
        
        <div className="space-y-2 mb-4">
          <div className="flex justify-between">
            <span>Items ({getTotalItems()})</span>
            <span>{formatPrice(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <span>{formatPrice(shipping)}</span>
          </div>
          <div className="border-t pt-2 flex justify-between font-bold text-lg">
            <span>Total</span>
            <span>{formatPrice(total)}</span>
          </div>
        </div>

        <Link href="/checkout" className="block">
          <Button className="w-full" size="lg" disabled={getTotalItems() === 0}>
            Proceed to Checkout
          </Button>
        </Link>
      </CardContent>
    </Card>
  )
}

