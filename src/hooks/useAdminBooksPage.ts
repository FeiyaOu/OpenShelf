'use client'

import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { BookFormData } from '@/components/admin/BookForm'
import { useAdminBooks } from '@/hooks/useAdminBooks'

export function useAdminBooksPage() {
  const router = useRouter()
  const { books, isLoading, createBook, deleteBook } = useAdminBooks()

  const [showForm, setShowForm] = useState(false)

  const openCreateForm = useCallback(() => {
    setShowForm(true)
  }, [])

  const closeForm = useCallback(() => {
    setShowForm(false)
  }, [])

  const editBook = useCallback(
    (bookId: string) => {
      router.push(`/admin/books/${bookId}`)
    },
    [router]
  )

  const removeBook = useCallback(
    async (bookId: string) => {
      await deleteBook(bookId)
    },
    [deleteBook]
  )

  const submitCreate = useCallback(
    async (data: BookFormData) => {
      await createBook(data)
      setShowForm(false)
    },
    [createBook]
  )

  return {
    books,
    isLoading,
    showForm,
    openCreateForm,
    closeForm,
    editBook,
    removeBook,
    submitCreate,
  }
}
