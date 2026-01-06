'use client'

import { useCallback, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
}

const QUICK_START = [
  'Tell me about this book',
  'What kind of reader would enjoy it?',
  'What are similar books in this store?',
]

export function ChatWidget() {
  const pathname = usePathname()
  const bookId = useMemo(() => {
    const match = /^\/books\/([^/]+)$/.exec(pathname)
    return match?.[1]
  }, [pathname])

  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const scrollRef = useRef<HTMLDivElement | null>(null)

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [])

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || isSending) return

      setError(null)
      setIsSending(true)

      const nextMessages: ChatMessage[] = [...messages, { role: 'user', content: trimmed }]
      setMessages(nextMessages)
      setDraft('')

      try {
        const history = nextMessages.slice(-8).map((m) => ({ role: m.role, content: m.content }))

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            history,
            bookId,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          const base = String(data?.error || 'Chat request failed')
          const detail = data?.detail ? String(data.detail) : ''
          const status = data?.status ? String(data.status) : ''
          const model = data?.model ? String(data.model) : ''

          const parts = [
            base,
            detail ? `Detail: ${detail}` : '',
            status ? `Status: ${status}` : '',
            model ? `Model: ${model}` : '',
          ].filter(Boolean)

          throw new Error(parts.join(' | '))
        }

        setMessages((prev) => [...prev, { role: 'assistant', content: String(data?.reply ?? '') }])
        queueMicrotask(scrollToBottom)
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Something went wrong'
        setError(msg)
      } finally {
        setIsSending(false)
        queueMicrotask(scrollToBottom)
      }
    },
    [bookId, isSending, messages, scrollToBottom]
  )

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!isOpen && (
        <Button type="button" onClick={() => setIsOpen(true)}>
          Chat
        </Button>
      )}

      {isOpen && (
        <Card className="w-[320px] shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="font-semibold text-gray-900">Book Assistant</p>
                <p className="text-xs text-gray-600">Ask about books in our store</p>
              </div>
              <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>
                Close
              </Button>
            </div>

            <div
              ref={scrollRef}
              className="h-64 overflow-y-auto border border-gray-200 rounded-lg p-2 bg-white"
            >
              {messages.length === 0 ? (
                <div className="space-y-2">
                  <p className="text-sm text-gray-700">
                    {bookId
                      ? 'You can ask about this book, or start with a quick question:'
                      : 'Start with a quick question:'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_START.map((q) => (
                      <Button
                        key={q}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => sendMessage(q)}
                        disabled={isSending}
                      >
                        {q}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={
                        m.role === 'user'
                          ? 'text-sm text-gray-900 bg-gray-100 rounded-lg p-2'
                          : 'text-sm text-gray-900 bg-white rounded-lg p-2 border border-gray-100'
                      }
                    >
                      {m.content}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void sendMessage(draft)
              }}
            >
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={isSending ? 'Sending…' : 'Ask a question…'}
                disabled={isSending}
              />
              <Button type="submit" disabled={isSending || !draft.trim()}>
                Send
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
