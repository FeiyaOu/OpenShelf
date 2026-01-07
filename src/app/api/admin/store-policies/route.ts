import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { verifyAdmin } from '@/lib/auth'

export const runtime = 'nodejs'

const POLICY_KEYS = ['RETURN_POLICY', 'PAYMENT_METHOD', 'DELIVERY_INFORMATION'] as const

type PolicyKey = (typeof POLICY_KEYS)[number]

const updatePolicySchema = z.object({
  key: z.enum(POLICY_KEYS),
  title: z.string().min(1).max(200).optional(),
  content: z.string().min(1).max(20000),
})

export async function GET(request: NextRequest) {
  const admin = await verifyAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const storePolicy = (prisma as unknown as { storePolicy?: any }).storePolicy
  if (!storePolicy) {
    return NextResponse.json(
      { error: 'StorePolicy model is not available. Run db:generate.' },
      { status: 500 }
    )
  }

  const policies = await storePolicy.findMany({
    where: { key: { in: POLICY_KEYS as unknown as string[] } },
    select: { key: true, title: true, content: true, updatedAt: true },
    orderBy: { key: 'asc' },
  })

  return NextResponse.json({ policies })
}

export async function PATCH(request: NextRequest) {
  const admin = await verifyAdmin(request)
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => null)
  const parsed = updatePolicySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
  }

  const storePolicy = (prisma as unknown as { storePolicy?: any }).storePolicy
  if (!storePolicy) {
    return NextResponse.json(
      { error: 'StorePolicy model is not available. Run db:generate.' },
      { status: 500 }
    )
  }

  const { key, title, content } = parsed.data

  const resolvedTitle =
    title ??
    (key === 'RETURN_POLICY'
      ? 'Return Policy'
      : key === 'PAYMENT_METHOD'
        ? 'Payment Method'
        : 'Delivery Information')

  const updated = await storePolicy.upsert({
    where: { key: key as PolicyKey },
    update: { title: resolvedTitle, content },
    create: { key: key as PolicyKey, title: resolvedTitle, content },
    select: { key: true, title: true, content: true, updatedAt: true },
  })

  return NextResponse.json({ policy: updated })
}
