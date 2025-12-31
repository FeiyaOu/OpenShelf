'use client'

import { useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminOrders } from '@/hooks/useAdminOrders'
import type { OrderStatus } from '@/lib/types'

export function useAdminOrdersPage() {
  const router = useRouter()

  const { orders, isLoading, error, updating, refresh, updateStatus } = useAdminOrders({
    onUnauthorized: () => router.replace('/login?redirect=/admin/orders'),
    onForbidden: () => router.replace('/'),
  })

  const sortedOrders = useMemo(() => {
    return [...orders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
  }, [orders])

  const statusOptions: OrderStatus[] = useMemo(
    () => ['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'],
    []
  )

  return {
    isLoading,
    error,
    updating,
    statusOptions,
    orders: sortedOrders,
    retry: refresh,
    updateStatus,
  }
}
