/**
 * @jest-environment node
 */

import { NextRequest } from 'next/server'
import { GET, PATCH } from '@/app/api/admin/store-policies/route'
import { prisma } from '@/lib/prisma'
import { verifyAdmin } from '@/lib/auth'

jest.mock('@/lib/auth', () => ({ verifyAdmin: jest.fn() }))

describe('Admin Store Policies API', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(verifyAdmin as jest.Mock).mockResolvedValue({ id: 'admin-1', role: 'ADMIN' })
  })

  test('GET returns 401 when not admin', async () => {
    ;(verifyAdmin as jest.Mock).mockResolvedValueOnce(null)

    const req = new NextRequest('http://localhost:3000/api/admin/store-policies')
    const res = await GET(req)

    expect(res.status).toBe(401)
  })

  test('GET returns policies list for admin', async () => {
    ;(((prisma as any).storePolicy.findMany) as jest.Mock).mockResolvedValue([
      { key: 'RETURN_POLICY', title: 'Return Policy', content: 'A', updatedAt: new Date() },
    ])

    const req = new NextRequest('http://localhost:3000/api/admin/store-policies')
    const res = await GET(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(Array.isArray(data.policies)).toBe(true)
    expect(JSON.stringify(data.policies)).toContain('RETURN_POLICY')
  })

  test('PATCH validates input and updates policy', async () => {
    ;(((prisma as any).storePolicy.upsert) as jest.Mock).mockResolvedValue({
      key: 'DELIVERY_INFORMATION',
      title: 'Delivery Information',
      content: 'NEW',
      updatedAt: new Date(),
    })

    const req = new NextRequest('http://localhost:3000/api/admin/store-policies', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: 'DELIVERY_INFORMATION', content: 'NEW' }),
    })

    const res = await PATCH(req)
    const data = await res.json()

    expect(res.status).toBe(200)
    expect(data.policy.key).toBe('DELIVERY_INFORMATION')
    expect((prisma as any).storePolicy.upsert).toHaveBeenCalled()
  })
})
