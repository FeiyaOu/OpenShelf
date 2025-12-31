'use client'

import { useCallback, useEffect, useState } from 'react'
import type { OrderStatus } from '@/lib/types'
import { ApiError, listOrders, updateOrderStatus } from '@/lib/api/orders'
import type { AdminOrder } from '@/lib/api/orders'

export function useAdminOrders(options?: {
  onUnauthorized?: () => void
  onForbidden?: () => void
}) {
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updating, setUpdating] = useState<Record<string, boolean>>({})

  const refresh = useCallback(async () => {
    setError(null)
    const data = await listOrders()
    setOrders(Array.isArray(data) ? data : [])
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    ;(async () => {
      try {
        setIsLoading(true)
        setError(null)

        const data = await listOrders({ signal: controller.signal })
        setOrders(Array.isArray(data) ? data : [])
      } catch (err: unknown) {
        if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') return

        if (err instanceof ApiError) {
          if (err.status === 401) {
            options?.onUnauthorized?.()
            return
          }

          if (err.status === 403) {
            options?.onForbidden?.()
            return
          }
        }

        const message = err instanceof Error ? err.message : 'Failed to load orders'
        setError(message)
      } finally {
        setIsLoading(false)
      }
    })()

    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const updateStatus = useCallback(
    async (orderId: string, nextStatus: OrderStatus) => {
      const prev = orders.find((o) => o.id === orderId)
      const prevStatus = prev?.status
      if (!prevStatus || prevStatus === nextStatus) return

      setUpdating((m) => ({ ...m, [orderId]: true }))
      setOrders((current) =>
        current.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      )

      try {
        const updated = await updateOrderStatus(orderId, nextStatus)
        setOrders((current) =>
          current.map((o) => (o.id === orderId ? { ...o, status: updated.status } : o))
        )
      } catch (err: unknown) {
        if (err instanceof ApiError) {
          if (err.status === 401) {
            options?.onUnauthorized?.()
            return
          }

          if (err.status === 403) {
            options?.onForbidden?.()
            return
          }

          if (err.status === 404) {
            setError('Order not found (it may have been deleted).')
            setOrders((current) => current.filter((o) => o.id !== orderId))
            return
          }
        }

        setOrders((current) =>
          current.map((o) => (o.id === orderId ? { ...o, status: prevStatus } : o))
        )

        const message = err instanceof Error ? err.message : 'Failed to update status'
        setError(message)
      } finally {
        setUpdating((m) => {
          const next = { ...m }
          delete next[orderId]
          return next
        })
      }
    },
    [orders, options]
  )

  return {
    orders,
    isLoading,
    error,
    updating,
    refresh,
    updateStatus,
  }
}
