'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { formatPrice } from '@/lib/utils'
import type { OrderStatus } from '@/lib/types'

type OrderItem = {
  id: string
  quantity: number
  price: number
  book: {
    id: string
    title: string
    author?: string | null
  }
}

type Order = {
  id: string
  userId: string
  total: number
  status: OrderStatus
  createdAt: string
  shippingAddress: string
  items: OrderItem[]
}

export default function AdminOrdersPage() {
  const router = useRouter()

  const [orders, setOrders] = useState<Order[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updating, setUpdating] = useState<Record<string, boolean>>({})

  const sortedOrders = useMemo(() => {
    return [...orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  }, [orders])

  const statusOptions: OrderStatus[] = [
    'PENDING',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
    'CANCELLED',
  ]

  async function updateOrderStatus(orderId: string, nextStatus: OrderStatus) {
    const prev = orders.find((o) => o.id === orderId)
    const prevStatus = prev?.status
    if (!prevStatus || prevStatus === nextStatus) return

    setUpdating((m) => ({ ...m, [orderId]: true }))
    setOrders((current) =>
      current.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
    )

    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: nextStatus }),
      })

      if (response.status === 401) {
        router.replace('/login?redirect=/admin/orders')
        return
      }

      if (response.status === 403) {
        router.replace('/')
        return
      }

      if (response.status === 404) {
        setError('Order not found (it may have been deleted).')
        setOrders((current) => current.filter((o) => o.id !== orderId))
        return
      }

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(data?.error || 'Failed to update status')
      }

      const updated = (await response.json()) as Order
      setOrders((current) =>
        current.map((o) => (o.id === orderId ? { ...o, status: updated.status } : o))
      )
    } catch (err: any) {
      setOrders((current) =>
        current.map((o) => (o.id === orderId ? { ...o, status: prevStatus } : o))
      )
      setError(err?.message || 'Failed to update status')
    } finally {
      setUpdating((m) => {
        const next = { ...m }
        delete next[orderId]
        return next
      })
    }
  }

  useEffect(() => {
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
          router.replace('/login?redirect=/admin/orders')
          return
        }

        if (response.status === 403) {
          router.replace('/')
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
  }, [router])

  if (isLoading) {
    return (
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Manage Orders</h1>
        <Card>
          <CardContent className="p-6">
            <p className="text-gray-600">Loading orders...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Manage Orders</h1>

      <Card>
        <CardContent className="p-6">
          {error && (
            <div className="text-center py-8">
              <p className="text-gray-600 mb-4">Error: {error}</p>
              <Button onClick={() => router.refresh()}>Retry</Button>
            </div>
          )}

          {!error && sortedOrders.length === 0 && (
            <div className="text-center py-8">
              <p className="text-gray-600">No orders found.</p>
            </div>
          )}

          {!error && sortedOrders.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Order
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Created
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Items
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {sortedOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          #{order.id.slice(0, 8)}
                        </div>
                        <div className="text-xs text-gray-500">{order.id}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{order.userId}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-3">
                          <select
                            className="border border-gray-300 rounded-md px-2 py-1 text-sm text-gray-900 bg-white"
                            value={order.status}
                            disabled={!!updating[order.id]}
                            onChange={(e) =>
                              updateOrderStatus(order.id, e.target.value as OrderStatus)
                            }
                          >
                            {statusOptions.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                          {updating[order.id] && (
                            <span className="text-xs text-gray-500">Saving…</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{formatPrice(order.total)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-500">
                          {new Date(order.createdAt).toLocaleString()}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-700">
                          <div className="text-gray-900 font-medium">
                            {order.items?.length ?? 0} item(s)
                          </div>
                          <ul className="text-gray-500 mt-1 space-y-0.5">
                            {(order.items || []).slice(0, 3).map((item) => (
                              <li key={item.id}>
                                {item.book?.title || 'Book'} × {item.quantity}
                              </li>
                            ))}
                            {(order.items || []).length > 3 && <li>…and more</li>}
                          </ul>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

