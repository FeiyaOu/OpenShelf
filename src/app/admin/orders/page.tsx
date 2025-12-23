'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/Card'

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([])

  useEffect(() => {
    // TODO: Fetch orders from API
    // fetch('/api/orders')
    //   .then(res => res.json())
    //   .then(data => setOrders(data))
  }, [])

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Manage Orders</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-gray-600">
            Order management will be available once you implement the /api/orders endpoint.
          </p>
          <p className="text-gray-600 mt-4">
            You&apos;ll need to:
          </p>
          <ul className="list-disc list-inside text-gray-600 mt-2 space-y-1">
            <li>Create GET /api/orders endpoint to fetch all orders</li>
            <li>Add authentication middleware to verify admin access</li>
            <li>Display orders in a table with status, customer info, and items</li>
            <li>Add functionality to update order status</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}

