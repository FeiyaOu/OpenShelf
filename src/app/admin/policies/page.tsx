'use client'

import { useEffect, useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

type PolicyKey = 'RETURN_POLICY' | 'PAYMENT_METHOD' | 'DELIVERY_INFORMATION'

type PolicyRow = {
  key: PolicyKey
  title: string
  content: string
  updatedAt?: string
}

const POLICY_ORDER: Array<{ key: PolicyKey; fallbackTitle: string }> = [
  { key: 'RETURN_POLICY', fallbackTitle: 'Return Policy' },
  { key: 'PAYMENT_METHOD', fallbackTitle: 'Payment Method' },
  { key: 'DELIVERY_INFORMATION', fallbackTitle: 'Delivery Information' },
]

export default function AdminPoliciesPage() {
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState<PolicyKey | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [policies, setPolicies] = useState<Record<PolicyKey, PolicyRow>>({
    RETURN_POLICY: { key: 'RETURN_POLICY', title: 'Return Policy', content: '' },
    PAYMENT_METHOD: { key: 'PAYMENT_METHOD', title: 'Payment Method', content: '' },
    DELIVERY_INFORMATION: { key: 'DELIVERY_INFORMATION', title: 'Delivery Information', content: '' },
  })

  const ordered = useMemo(
    () => POLICY_ORDER.map((p) => policies[p.key]),
    [policies]
  )

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch('/api/admin/store-policies')
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          throw new Error(data?.error || 'Failed to load policies')
        }

        const rows: PolicyRow[] = Array.isArray(data?.policies) ? data.policies : []
        if (cancelled) return

        setPolicies((prev) => {
          const next = { ...prev }
          for (const row of rows) {
            if (row?.key && next[row.key as PolicyKey]) {
              next[row.key as PolicyKey] = {
                key: row.key as PolicyKey,
                title: row.title ?? next[row.key as PolicyKey].title,
                content: row.content ?? '',
                updatedAt: row.updatedAt,
              }
            }
          }
          return next
        })
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : 'Failed to load policies')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  async function savePolicy(key: PolicyKey) {
    setSavingKey(key)
    setError(null)

    try {
      const row = policies[key]
      const res = await fetch('/api/admin/store-policies', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ key, title: row.title, content: row.content }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to save policy')
      }

      const updated: PolicyRow | null = data?.policy ?? null
      if (updated?.key) {
        setPolicies((prev) => ({
          ...prev,
          [updated.key]: {
            key: updated.key,
            title: updated.title,
            content: updated.content,
            updatedAt: updated.updatedAt,
          },
        }))
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to save policy')
    } finally {
      setSavingKey(null)
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Store Policies</h1>

      {error && (
        <div className="mb-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <Card>
          <CardContent className="p-6">Loading policies...</CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {ordered.map((row) => (
            <Card key={row.key}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">{row.title}</h2>
                    <p className="text-sm text-gray-600">Key: {row.key}</p>
                  </div>
                  <Button
                    onClick={() => savePolicy(row.key)}
                    disabled={savingKey === row.key}
                  >
                    {savingKey === row.key ? 'Saving...' : 'Save'}
                  </Button>
                </div>

                <textarea
                  className="w-full min-h-[260px] px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-transparent"
                  value={row.content}
                  onChange={(e) => {
                    const next = e.target.value
                    setPolicies((prev) => ({
                      ...prev,
                      [row.key]: { ...prev[row.key], content: next },
                    }))
                  }}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
