'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useCartQuery } from '@/hooks/useCart'
import { CheckoutForm, ShippingData } from '@/components/checkout/CheckoutForm'
import { OrderSummary } from '@/components/checkout/OrderSummary'
import { Button } from '@/components/ui/Button'

export default function CheckoutPage() {
  const router = useRouter()
  const { user, isAuthenticated, isLoading } = useAuth()
  const { items, getTotalPrice, clearCart } = useCartQuery()
  const [isProcessing, setIsProcessing] = useState(false)

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login?redirect=/checkout')
    }
  }, [isAuthenticated, isLoading, router])

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // Show login prompt if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <p className="text-gray-600 text-lg mb-4">Please log in to continue with checkout</p>
          <Button onClick={() => router.push('/login?redirect=/checkout')}>
            Go to Login
          </Button>
        </div>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-12">
          <p className="text-gray-600 text-lg mb-4">Your cart is empty</p>
          <Button onClick={() => router.push('/books')}>Browse Books</Button>
        </div>
      </div>
    )
  }

  const handleSubmit = async (shippingData: ShippingData) => {
    setIsProcessing(true)
    
    try {
      // TODO: Replace with actual API call
      // const response = await fetch('/api/checkout', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     shippingData,
      //     items: items.map(item => ({
      //       bookId: item.bookId,
      //       quantity: item.quantity,
      //     })),
      //   }),
      // })
      
      // For now, simulate order creation
      console.log('Order data:', { shippingData, items })
      
      // Clear cart and redirect
      clearCart()
      router.push('/account?order=success')
    } catch (error) {
      console.error('Error processing order:', error)
      alert('There was an error processing your order. Please try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <CheckoutForm onSubmit={handleSubmit} />
          
          {/* Payment Section - To be implemented */}
          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800">
              <strong>Note:</strong> Payment integration is to be implemented. 
              This is where you would add Stripe or other payment gateway integration.
            </p>
          </div>
        </div>

        <div className="lg:col-span-1">
          <OrderSummary />
          <Button
            className="w-full mt-4"
            size="lg"
            onClick={() => {
              const form = document.querySelector('form')
              form?.requestSubmit()
            }}
            disabled={isProcessing}
          >
            {isProcessing ? 'Processing...' : 'Place Order'}
          </Button>
        </div>
      </div>
    </div>
  )
}

