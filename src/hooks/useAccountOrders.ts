'use client'

import { useCallback, useEffect, useState } from 'react'
import { ApiError, listOrders } from '@/lib/api/orders'
import type { AdminOrder } from '@/lib/api/orders'

export type AccountOrder = Pick<AdminOrder, 'id' | 'total' | 'status' | 'createdAt'>

export function useAccountOrders(
  enabled: boolean,
  onUnauthorized?: () => void
) {
  const [orders, setOrders] = useState<AccountOrder[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setError(null)
    setIsLoading(true)

    try {
      const data = await listOrders()
      const safe = Array.isArray(data) ? data : []

      setOrders(
        safe.map((o) => ({
          id: o.id,
          total: o.total,
          status: o.status,
          createdAt: o.createdAt,
        }))
      )
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.()
        return
      }

      const message = err instanceof Error ? err.message : 'Failed to load orders'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }, [onUnauthorized])

  useEffect(() => {
    if (!enabled) return

    const controller = new AbortController()

    ;(async () => {
      try {
        setIsLoading(true)
        setError(null)

        const data = await listOrders({ signal: controller.signal })
        const safe = Array.isArray(data) ? data : []

        setOrders(
          safe.map((o) => ({
            id: o.id,
            total: o.total,
            status: o.status,
            createdAt: o.createdAt,
          }))
        )
      } catch (err: unknown) {
        if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') return

        if (err instanceof ApiError && err.status === 401) {
          onUnauthorized?.()
          return
        }

        const message = err instanceof Error ? err.message : 'Failed to load orders'
        setError(message)
      } finally {
        setIsLoading(false)
      }
    })()

    return () => controller.abort()
  }, [enabled, onUnauthorized])

  return { orders, isLoading, error, refresh }
}
