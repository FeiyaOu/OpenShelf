'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { Book } from '@prisma/client'
import { BookDetail } from '@/components/books/BookDetail'

export default  function BookDetailPage() {
  const params = useParams()
  const bookId = params.id as string
  const [book, setBook] = useState<Book | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // TODO: Replace with actual API call
    // fetch(`/api/books/${bookId}`)
    //   .then(res => res.json())
    //   .then(data => setBook(data))
    console.log('Fetching book with ID:', bookId)
    fetchBook()
  }, [bookId])

  const fetchBook = async () => {
    try {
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

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">Loading book details...</div>
      </div>
    )
  }

  if (!book) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Book not found</h1>
          <p className="text-gray-600">The book you&apos;re looking for doesn&apos;t exist.</p>
        </div>
      </div>
    )
  }

  return <BookDetail book={book} />
}

