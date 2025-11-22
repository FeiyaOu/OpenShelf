'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/Card'

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalBooks: 0,
    totalOrders: 0,
    totalUsers: 0,
  })

  useEffect(() => {
    // TODO: Fetch stats from API
    // fetch('/api/admin/stats')
    //   .then(res => res.json())
    //   .then(data => setStats(data))
  }, [])

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-600 mb-2">Total Books</h3>
            <p className="text-3xl font-bold text-blue-600">{stats.totalBooks}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-600 mb-2">Total Orders</h3>
            <p className="text-3xl font-bold text-green-600">{stats.totalOrders}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <h3 className="text-lg font-semibold text-gray-600 mb-2">Total Users</h3>
            <p className="text-3xl font-bold text-purple-600">{stats.totalUsers}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6">
          <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
          <div className="space-y-2">
            <p className="text-gray-600">
              • Manage books, orders, and users from the navigation menu above
            </p>
            <p className="text-gray-600">
              • All API endpoints need to be implemented in the /api directory
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

