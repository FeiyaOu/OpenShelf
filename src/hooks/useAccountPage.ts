'use client'

import { useCallback, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useAccountOrders } from '@/hooks/useAccountOrders'

export function useAccountPage() {
  const router = useRouter()
  const { user, isAuthenticated, isLoading } = useAuth()

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login')
    }
  }, [isAuthenticated, isLoading, router])

  const ordersEnabled = !isLoading && isAuthenticated

  const handleUnauthorized = useCallback(() => {
    router.push('/login')
  }, [router])

  const {
    orders,
    isLoading: ordersLoading,
    error: ordersError,
    refresh: retryOrders,
  } = useAccountOrders(ordersEnabled, handleUnauthorized)

  const recentOrders = useMemo(() => {
    return [...orders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5)
  }, [orders])

  return {
    user,
    isAuthenticated,
    isLoading,
    ordersLoading,
    ordersError,
    recentOrders,
    retryOrders,
  }
}
