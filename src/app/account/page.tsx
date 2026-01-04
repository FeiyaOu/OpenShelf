'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import type { OrderStatus } from '@/lib/types'
import { useAccountPage } from '@/hooks/useAccountPage'
import { useAuth } from '@/context/AuthContext'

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
  const {
    user,
    isAuthenticated,
    isLoading,
    ordersLoading,
    ordersError,
    recentOrders,
    retryOrders,
  } = useAccountPage()

  const { updateProfile, refreshMe } = useAuth()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)

  const initialName = useMemo(() => user?.name ?? '', [user?.name])
  const initialEmail = useMemo(() => user?.email ?? '', [user?.email])

  useEffect(() => {
    setName(initialName)
    setEmail(initialEmail)
  }, [initialEmail, initialName])

  const handleRetryOrders = useCallback(async () => {
    try {
      await retryOrders()
    } catch (e) {
      console.error('Error retrying orders:', e)
    }
  }, [retryOrders])

  const handleSaveProfile = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      setSaveError(null)
      setSaveSuccess(null)

      const trimmedName = name.trim()
      const trimmedEmail = email.trim()
      const trimmedCurrent = currentPassword.trim()
      const trimmedNext = newPassword.trim()

      const wantsPasswordChange = trimmedCurrent.length > 0 || trimmedNext.length > 0
      if (wantsPasswordChange && (!trimmedCurrent || !trimmedNext)) {
        setSaveError('To change your password, enter both current and new password.')
        return
      }

      const updates: {
        name?: string
        email?: string
        currentPassword?: string
        newPassword?: string
      } = {}

      if (trimmedName !== initialName) updates.name = trimmedName
      if (trimmedEmail !== initialEmail) updates.email = trimmedEmail
      if (wantsPasswordChange) {
        updates.currentPassword = trimmedCurrent
        updates.newPassword = trimmedNext
      }

      if (Object.keys(updates).length === 0) {
        setSaveError('No changes to save.')
        return
      }

      setIsSaving(true)
      try {
        await updateProfile(updates)
        await refreshMe()
        setCurrentPassword('')
        setNewPassword('')
        setSaveSuccess('Profile updated successfully.')
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to update profile'
        setSaveError(message)
      } finally {
        setIsSaving(false)
      }
    },
    [
      currentPassword,
      email,
      initialEmail,
      initialName,
      name,
      newPassword,
      refreshMe,
      updateProfile,
    ]
  )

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
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <Input
                label="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
              <Input
                label="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                autoComplete="email"
              />

              <div className="space-y-3">
                <p className="text-sm font-medium text-gray-700">Change Password</p>
                <Input
                  label="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  type="password"
                  autoComplete="current-password"
                />
                <Input
                  label="New password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  type="password"
                  autoComplete="new-password"
                />
              </div>

              {saveError && <p className="text-sm text-red-600">{saveError}</p>}
              {saveSuccess && <p className="text-sm text-green-700">{saveSuccess}</p>}

              <Button type="submit" disabled={isSaving} className="w-full">
                {isSaving ? 'Saving…' : 'Save Changes'}
              </Button>
            </form>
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
                <Button variant="outline" onClick={handleRetryOrders}>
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

