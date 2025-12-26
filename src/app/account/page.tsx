'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import type { OrderStatus } from '@/lib/types'

type Order = {
  id: string
  total: number
  status: OrderStatus
  createdAt: string
}

function formatMoney(amount: number) {
  return `$${amount.toFixed(2)}`
}

export default function AccountPage() {
  const router = useRouter()
  const { user, isAuthenticated, isLoading } = useAuth()

  const [orders, setOrders] = useState<Order[]>([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [ordersError, setOrdersError] = useState<string | null>(null)

  const recentOrders = useMemo(() => {
    return [...orders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
  }, [orders])

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login')
    }
  }, [isAuthenticated, isLoading, router])

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated) return

    const controller = new AbortController()

    async function loadOrders() {
      try {
        setOrdersLoading(true)
        setOrdersError(null)

        const response = await fetch('/api/orders', {
          credentials: 'include',
          signal: controller.signal,
        })

        if (response.status === 401) {
          router.push('/login')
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
        setOrdersError(err?.message || 'Failed to load orders')
      } finally {
        setOrdersLoading(false)
      }
    }

    loadOrders()
    return () => controller.abort()
  }, [isAuthenticated, isLoading, router])

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">Loading...</div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Account</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold mb-4">Profile Information</h2>
            <div className="space-y-2">
              <p><strong>Name:</strong> {user?.name || 'Not set'}</p>
              <p><strong>Email:</strong> {user?.email}</p>
              <p><strong>Role:</strong> {user?.role}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold mb-4">Order History</h2>
            {ordersLoading && (
              <p className="text-gray-600">Loading your orders...</p>
            )}

            {!ordersLoading && ordersError && (
              <div className="space-y-3">
                <p className="text-gray-600">Error loading orders: {ordersError}</p>
                <Button variant="outline" onClick={() => router.refresh()}>
                  Retry
                </Button>
              </div>
            )}

            {!ordersLoading && !ordersError && recentOrders.length === 0 && (
              <p className="text-gray-600">
                Your order history will appear here once you place an order.
              </p>
            )}

            {!ordersLoading && !ordersError && recentOrders.length > 0 && (
              <div className="space-y-3">
                <ul className="space-y-2">
                  {recentOrders.map((order) => (
                    <li key={order.id} className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">Order #{order.id.slice(0, 8)}</p>
                        <p className="text-sm text-gray-600">
                          {new Date(order.createdAt).toLocaleDateString()} • {order.status}
                        </p>
                      </div>
                      <p className="font-semibold text-gray-900">{formatMoney(order.total)}</p>
                    </li>
                  ))}
                </ul>
                <Link href="/orders">
                  <Button variant="outline" className="w-full">
                    View All Orders
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

