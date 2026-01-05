import type { OrderStatus } from '@/lib/types'

export type AdminOrderItem = {
  id: string
  quantity: number
  price: number
  book: {
    id: string
    title: string
    author?: string | null
  }
}

export type AdminOrder = {
  id: string
  userId: string
  total: number
  status: OrderStatus
  createdAt: string
  shippingAddress: string
  items: AdminOrderItem[]
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json()
    if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') {
      return data.error
    }
  } catch {
    // ignore
  }

  return `${response.status} ${response.statusText}`.trim()
}

async function assertOk(response: Response): Promise<void> {
  if (response.ok) return
  const message = await getErrorMessage(response)
  throw new ApiError(response.status, message || 'Request failed')
}

export async function listOrders(options?: { signal?: AbortSignal }): Promise<AdminOrder[]> {
  const response = await fetch('/api/orders', {
    method: 'GET',
    credentials: 'include',
    signal: options?.signal,
  })

  await assertOk(response)
  return response.json()
}

export async function updateOrderStatus(
  orderId: string,
  nextStatus: OrderStatus
): Promise<AdminOrder> {
  const response = await fetch(`/api/orders/${orderId}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: nextStatus }),
  })

  await assertOk(response)
  return response.json()
}

export async function cancelOrder(orderId: string): Promise<AdminOrder> {
  const response = await fetch(`/api/orders/${orderId}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'CANCELLED' }),
  })

  await assertOk(response)
  return response.json()
}
