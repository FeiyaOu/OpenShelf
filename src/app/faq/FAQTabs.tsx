'use client'

import { useMemo, useState } from 'react'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

export type PolicyKey = 'RETURN_POLICY' | 'PAYMENT_METHOD' | 'DELIVERY_INFORMATION'

export type PolicyRow = {
  key: PolicyKey
  title: string
  content: string
}

function isHeadingLine(line: string): boolean {
  if (!line) return false
  if (line === '📌 Important Notes') return true
  // e.g. "Returns Accepted If:" / "Delivery Fee:" / "When to Pay:"
  if (/:$/.test(line)) return true
  return false
}

function renderPolicyContent(content: string, titleToSkip?: string) {
  const rawLines = content.split(/\r?\n/)

  // Remove leading/trailing empty lines
  while (rawLines.length && rawLines[0]?.trim() === '') rawLines.shift()
  while (rawLines.length && rawLines[rawLines.length - 1]?.trim() === '') rawLines.pop()

  // If first line duplicates the card title (seeded content includes it), skip it.
  const first = rawLines[0]?.trim() ?? ''
  if (titleToSkip && first.toLowerCase() === titleToSkip.trim().toLowerCase()) {
    rawLines.shift()
    while (rawLines.length && rawLines[0]?.trim() === '') rawLines.shift()
  }

  type Block =
    | { kind: 'heading'; text: string }
    | { kind: 'para'; text: string }
    | { kind: 'list'; items: string[] }

  const blocks: Block[] = []
  let pendingPara: string[] = []
  let pendingList: string[] = []
  let afterHeading = false

  const flushPara = () => {
    if (!pendingPara.length) return
    blocks.push({ kind: 'para', text: pendingPara.join(' ') })
    pendingPara = []
  }

  const flushList = () => {
    if (!pendingList.length) return
    blocks.push({ kind: 'list', items: pendingList })
    pendingList = []
  }

  const lines = rawLines.map((l) => l.trim())

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line) {
      // Compact spacing: treat empty lines as a soft separator.
      flushList()
      flushPara()
      afterHeading = false
      continue
    }

    if (isHeadingLine(line)) {
      flushList()
      flushPara()
      blocks.push({ kind: 'heading', text: line.replace(/:$/, '') })
      afterHeading = true
      continue
    }

    const startsBullet = /^[-•]\s+/.test(line)
    const normalized = line.replace(/^[-•]\s+/, '')
    const looksLikeListItem =
      startsBullet ||
      (afterHeading &&
        normalized.length <= 90 &&
        !/[\.!?]$/.test(normalized) &&
        !/:$/.test(normalized))

    if (looksLikeListItem) {
      flushPara()
      pendingList.push(normalized)
      continue
    }

    flushList()
    pendingPara.push(normalized)
    afterHeading = false
  }

  flushList()
  flushPara()

  return (
    <div className="space-y-3">
      {blocks.map((b, idx) => {
        if (b.kind === 'heading') {
          return (
            <h3 key={idx} className="text-base font-semibold text-gray-900">
              {b.text}
            </h3>
          )
        }

        if (b.kind === 'list') {
          return (
            <ul key={idx} className="list-disc pl-5 text-sm text-gray-700 space-y-1">
              {b.items.map((it, j) => (
                <li key={j} className="leading-6">
                  {it}
                </li>
              ))}
            </ul>
          )
        }

        return (
          <p key={idx} className="text-sm text-gray-700 leading-6">
            {b.text}
          </p>
        )
      })}
    </div>
  )
}

export function FAQTabs({ policies }: { policies: PolicyRow[] }) {
  const [activeKey, setActiveKey] = useState<PolicyKey | null>(null)

  const byKey = useMemo(() => {
    const map = new Map<PolicyKey, PolicyRow>()
    for (const p of policies) map.set(p.key, p)
    return map
  }, [policies])

  const active = activeKey ? byKey.get(activeKey) ?? null : null

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-6">
        {policies.map((p) => {
          const isActive = p.key === activeKey
          return (
            <Button
              key={p.key}
              variant={isActive ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setActiveKey(p.key)}
            >
              {p.title}
            </Button>
          )
        })}
      </div>

      {!active ? (
        <Card>
          <CardContent className="p-6 text-gray-600">
            Select a tab above to view the policy.
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-3">
              {active.title}
            </h2>
            {active.content
              ? renderPolicyContent(active.content, active.title)
              : (
                  <p className="text-sm text-gray-600">This policy is not available yet.</p>
                )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
