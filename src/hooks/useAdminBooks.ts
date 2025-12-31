'use client'

import { useCallback, useEffect, useState } from 'react'
import type { Book } from '@prisma/client'
import { createBook, deleteBook, listBooks } from '@/lib/api/books'
import type { BookUpsertPayload } from '@/lib/api/books'

export function useAdminBooks() {
  const [books, setBooks] = useState<Book[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const refresh = useCallback(async () => {
    const data = await listBooks()
    setBooks(data)
  }, [])

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      try {
        const data = await listBooks()
        if (!cancelled) setBooks(data)
      } catch (error) {
        console.error('Error fetching books:', error)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  const createAndRefresh = useCallback(
    async (payload: BookUpsertPayload) => {
      await createBook(payload)
      await refresh()
    },
    [refresh]
  )

  const deleteAndRefresh = useCallback(
    async (bookId: string) => {
      await deleteBook(bookId)
      await refresh()
    },
    [refresh]
  )

  return {
    books,
    isLoading,
    refresh,
    createBook: createAndRefresh,
    deleteBook: deleteAndRefresh,
  }
}
