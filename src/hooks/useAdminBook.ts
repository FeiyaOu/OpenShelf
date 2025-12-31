'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Book } from '@prisma/client'
import { getBook, updateBook } from '@/lib/api/books'
import type { BookUpsertPayload } from '@/lib/api/books'

export function useAdminBook(bookId: string | null | undefined) {
  const [book, setBook] = useState<Book | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    if (!bookId) {
      setIsLoading(false)
      return
    }

    ;(async () => {
      try {
        const data = await getBook(bookId)
        if (!cancelled) setBook(data)
      } catch (error) {
        console.error('Error fetching book:', error)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [bookId])

  const save = useCallback(
    async (payload: BookUpsertPayload) => {
      if (!bookId) return
      const updated = await updateBook(bookId, payload)
      setBook(updated)
    },
    [bookId]
  )

  return { book, isLoading, save }
}
