import { prisma } from '@/lib/prisma'
import { FAQTabs, type PolicyKey, type PolicyRow } from './FAQTabs'

export const runtime = 'nodejs'

const POLICY_ORDER: PolicyKey[] = [
  'RETURN_POLICY',
  'PAYMENT_METHOD',
  'DELIVERY_INFORMATION',
]

const FALLBACK: Record<PolicyKey, PolicyRow> = {
  RETURN_POLICY: { key: 'RETURN_POLICY', title: 'Return Policy', content: '' },
  PAYMENT_METHOD: { key: 'PAYMENT_METHOD', title: 'Payment Method', content: '' },
  DELIVERY_INFORMATION: {
    key: 'DELIVERY_INFORMATION',
    title: 'Delivery Information',
    content: '',
  },
}

export default async function FAQPage() {
  const storePolicy = (prisma as unknown as { storePolicy?: any }).storePolicy

  const rows: PolicyRow[] = storePolicy
    ? await storePolicy.findMany({
        where: { key: { in: POLICY_ORDER } },
        select: { key: true, title: true, content: true },
        orderBy: { key: 'asc' },
      })
    : []

  const byKey = new Map<PolicyKey, PolicyRow>()
  for (const r of rows) {
    if (r?.key) byKey.set(r.key as PolicyKey, r)
  }

  const ordered = POLICY_ORDER.map((key) => byKey.get(key) ?? FALLBACK[key])

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">FAQ</h1>
      <p className="text-gray-600 mb-8">
        Common questions about returns, payment, and delivery.
      </p>

      <FAQTabs policies={ordered} />
    </div>
  )
}
