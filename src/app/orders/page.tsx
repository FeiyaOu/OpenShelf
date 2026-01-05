'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader } from '@/components/ui/Card'
import type { OrderStatus } from '@/lib/types'
import { ApiError, cancelOrder } from '@/lib/api/orders'

type OrderItem = {
  id: string
  quantity: number
  price: number
  book: {
    id: string
    title: string
    author?: string | null
    imageUrl?: string | null
  }
}

type Order = {
  id: string
  total: number
  status: OrderStatus
  shippingAddress: string
  createdAt: string
  items: OrderItem[]
}

function formatMoney(amount: number) {
  return `$${amount.toFixed(2)}`
}

export default function OrdersPage() {
  const router = useRouter()
  const { isAuthenticated, isLoading: authLoading } = useAuth()

  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState<Record<string, boolean>>({})

  const sortedOrders = useMemo(() => {
    return [...orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  }, [orders])

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login?redirect=/orders')
    }
  }, [authLoading, isAuthenticated, router])

  useEffect(() => {
    if (authLoading) return
    if (!isAuthenticated) return

    const controller = new AbortController()

    async function loadOrders() {
      try {
        setIsLoading(true)
        setError(null)

        const response = await fetch('/api/orders', {
          credentials: 'include',
          signal: controller.signal,
        })

        if (response.status === 401) {
          router.replace('/login?redirect=/orders')
          return
        }

        if (!response.ok) {
          const data = await response.json().catch(() => null)
          throw new Error(data?.error || 'Failed to load orders')
        }

        const data = (await response.json()) as Order[]
        setOrders(Array.isArray(data) ? data : [])
      } catch (err: any) {
        if (err?.name === 'AbortError') return
        setError(err?.message || 'Failed to load orders')
      } finally {
        setIsLoading(false)
      }
    }

    loadOrders()

    return () => controller.abort()
  }, [authLoading, isAuthenticated, router])

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">Loading...</div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  async function handleCancel(order: Order) {
    if (cancelling[order.id]) return
    if (order.status !== 'PENDING' && order.status !== 'PROCESSING') return

    const prevStatus = order.status
    setError(null)
    setCancelling((m) => ({ ...m, [order.id]: true }))
    setOrders((current) =>
      current.map((o) => (o.id === order.id ? { ...o, status: 'CANCELLED' } : o))
    )

    try {
      await cancelOrder(order.id)
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace('/login?redirect=/orders')
        return
      }

      setOrders((current) =>
        current.map((o) => (o.id === order.id ? { ...o, status: prevStatus } : o))
      )

      const message = err instanceof Error ? err.message : 'Failed to cancel order'
      setError(message)
    } finally {
      setCancelling((m) => {
        const next = { ...m }
        delete next[order.id]
        return next
      })
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My Orders</h1>
        <Link href="/books">
          <Button variant="outline">Browse Books</Button>
        </Link>
      </div>

      {isLoading && (
        <div className="text-center py-12">
          <p className="text-gray-600">Loading orders...</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="text-center py-12">
          <p className="text-gray-600 mb-4">Error loading orders: {error}</p>
          <Button onClick={() => router.refresh()}>Retry</Button>
        </div>
      )}

      {!isLoading && !error && sortedOrders.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-600 text-lg mb-4">You don’t have any orders yet.</p>
          <Link href="/books">
            <Button>Start Shopping</Button>
          </Link>
        </div>
      )}

      {!isLoading && !error && sortedOrders.length > 0 && (
        <div className="space-y-4">
          {sortedOrders.map((order) => (
            <Card key={order.id}>
              <CardHeader className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-gray-900">Order #{order.id.slice(0, 8)}</p>
                  <p className="font-semibold text-gray-900">{formatMoney(order.total)}</p>
                </div>
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <p>{new Date(order.createdAt).toLocaleString()}</p>
                  <p>Status: {order.status}</p>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm text-gray-700">
                  <p className="font-medium text-gray-900">Shipping</p>
                  <p>{order.shippingAddress}</p>
                </div>

                <div className="text-sm text-gray-700">
                  <p className="font-medium text-gray-900">Items ({order.items?.length ?? 0})</p>
                  <ul className="list-disc list-inside space-y-1">
                    {(order.items || []).slice(0, 5).map((item) => (
                      <li key={item.id}>
                        {item.book?.title || 'Book'} × {item.quantity}
                      </li>
                    ))}
                    {(order.items || []).length > 5 && <li>…and more</li>}
                  </ul>
                </div>

                {(order.status === 'PENDING' || order.status === 'PROCESSING') && (
                  <div className="pt-2">
                    <Button
                      variant="outline"
                      disabled={!!cancelling[order.id]}
                      onClick={() => handleCancel(order)}
                    >
                      {cancelling[order.id] ? 'Cancelling...' : 'Cancel Order'}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
