'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Book } from '@prisma/client'
import { BookTable } from '@/components/admin/BookTable'
import { BookForm, BookFormData } from '@/components/admin/BookForm'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'

export default function AdminBooksPage() {
  const router = useRouter()
  const [books, setBooks] = useState<Book[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingBook, setEditingBook] = useState<Book | null>(null)

  useEffect(() => {
    fetchBooks()
  }, [])

  const fetchBooks = async () => {
    try {
      // TODO: Replace with actual API call
      const response = await fetch('/api/books')
      if (response.ok) {
        const data = await response.json()
        setBooks(data)
      }
    } catch (error) {
      console.error('Error fetching books:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingBook(null)
    setShowForm(true)
  }

  const handleEdit = (bookId: string) => {
    setEditingBook(books.find((b) => b.id === bookId) || null)
    router.push(`/admin/books/${bookId}`)
  }

  const handleDelete = async (bookId: string) => {
    try {
      // TODO: Replace with actual API call
      // const response = await fetch(`/api/books/${bookId}`, {
      //   method: 'DELETE',
      // })
      // if (response.ok) {
      //   fetchBooks()
      // }
      const response = await fetch(`/api/books/${bookId}`, { method: 'DELETE' })
      
      if (response.ok) {
         fetchBooks()
       }
      else{
        throw new Error('Failed to delete book')
      } 
      console.log('Delete book:', bookId)
      // For now, just remove from local state
      // setBooks(books.filter((b) => b.id !== bookId))
    } catch (error) {
      console.error('Error deleting book:', error)
    }
  }

  const handleSubmit = async (data: BookFormData) => {
    try {
      // TODO: Replace with actual API call
      // const url = editingBook ? `/api/books/${editingBook.id}` : '/api/books'
      // const method = editingBook ? 'PUT' : 'POST'
      const url = '/api/books'
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      if (response.ok) {
        fetchBooks()
        setShowForm(false)
        setEditingBook(null)
      }

      /////
    
    } catch (error) {
      console.error('Error saving book:', error)
    }
  }

  if (isLoading) {
    return <div>Loading books...</div>
  }

  if (showForm) {
    return (
      <div>
        <Button variant="outline" onClick={() => setShowForm(false)} className="mb-4">
          Back to List
        </Button>
        <BookForm
         
          onSubmit={handleSubmit}
          onCancel={() => {
            setShowForm(false)
            setEditingBook(null)
          }}
        />
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Manage Books</h1>
        <Button onClick={handleCreate}>Add New Book</Button>
      </div>

      <Card>
        <CardContent className="p-6">
          <BookTable books={books} onDelete={handleDelete} onEdit={handleEdit} />
        </CardContent>
      </Card>
    </div>
  )
}

