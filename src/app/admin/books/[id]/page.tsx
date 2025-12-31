'use client'

import { useMemo } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { BookForm, BookFormData } from '@/components/admin/BookForm'
import { Button } from '@/components/ui/Button'
import { useAdminBook } from '@/hooks/useAdminBook'

export default function AdminEditBookPage() {
  const router = useRouter()
  const params = useParams()
  const bookId = useMemo(() => params.id as string, [params.id])
  const { book, isLoading, save } = useAdminBook(bookId)

  const handleSubmit = async (data: BookFormData) => {
    try {
      await save(data)
      router.push('/admin/books')
    } catch (error) {
      console.error('Error updating book:', error)
    }
  }

  if (isLoading) {
    return <div>Loading book...</div>
  }

  return (
    <div>
      <Button variant="outline" onClick={() => router.push('/admin/books')} className="mb-4">
        Back to Books
      </Button>
      <BookForm
        book={book}
        onSubmit={handleSubmit}
        onCancel={() => router.push('/admin/books')}
      />
    </div>
  )
}

