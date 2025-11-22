'use client'

import { Card, CardContent } from '@/components/ui/Card'
import { useCartQuery } from '@/hooks/useCart'
import { formatPrice } from '@/lib/utils'

export function OrderSummary() {
  const { items, getTotalPrice } = useCartQuery()
  const subtotal = getTotalPrice()
  const shipping = subtotal > 0 ? 5.99 : 0
  const total = subtotal + shipping

  return (
    <Card>
      <CardContent className="p-6">
        <h2 className="text-2xl font-bold mb-4">Order Summary</h2>
        
        <div className="space-y-2 mb-4">
          {items.map((item) => (
            <div key={item.bookId} className="flex justify-between text-sm">
              <span>
                {item.book.title} x{item.quantity}
              </span>
              <span>{formatPrice(item.book.price * item.quantity)}</span>
            </div>
          ))}
        </div>

        <div className="border-t pt-4 space-y-2">
          <div className="flex justify-between">
            <span>Subtotal</span>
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
      </CardContent>
    </Card>
  )
}

