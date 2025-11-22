'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Book } from '@prisma/client'
import { BookForm, BookFormData } from '@/components/admin/BookForm'
import { Button } from '@/components/ui/Button'

export default function AdminEditBookPage() {
  const router = useRouter()
  const params = useParams()
  const bookId = params.id as string
  const [book, setBook] = useState<Book | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (bookId) {
      fetchBook()
    }
  }, [bookId])

  const fetchBook = async () => {
    try {
      // TODO: Replace with actual API call
      const response = await fetch(`/api/books/${bookId}`)
      if (response.ok) {
        const data = await response.json()
        setBook(data)
      }
    } catch (error) {
      console.error('Error fetching book:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (data: BookFormData) => {
    try {
      // TODO: Replace with actual API call
      // const response = await fetch(`/api/books/${bookId}`, {
      //   method: 'PUT',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(data),
      // })
      // if (response.ok) {
      //   router.push('/admin/books')
      // }
      console.log('Update book:', data)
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

