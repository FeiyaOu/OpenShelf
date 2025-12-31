'use client'

import { useCallback } from 'react'
import { BookTable } from '@/components/admin/BookTable'
import { BookForm, BookFormData } from '@/components/admin/BookForm'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { useAdminBooksPage } from '@/hooks/useAdminBooksPage'

export default function AdminBooksPage() {
  const {
    books,
    isLoading,
    showForm,
    openCreateForm,
    closeForm,
    editBook,
    removeBook,
    submitCreate,
  } = useAdminBooksPage()

  

  const handleDelete = useCallback(
    async (bookId: string) => {
      try {
        await removeBook(bookId)
      } catch (error) {
        console.error('Error deleting book:', error)
      }
    },
    [removeBook]
  )

  const handleSubmit = useCallback(
    async (data: BookFormData) => {
      try {
        await submitCreate(data)
      } catch (error) {
        console.error('Error saving book:', error)
      }
    },
    [submitCreate]
  )

  if (isLoading) {
    return <div>Loading books...</div>
  }

  if (showForm) {
    return (
      <div>
        <Button variant="outline" onClick={closeForm} className="mb-4">
          Back to List
        </Button>
        <BookForm
          onSubmit={handleSubmit}
          onCancel={closeForm}
        />
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Manage Books</h1>
        <Button onClick={openCreateForm}>Add New Book</Button>
      </div>

      <Card>
        <CardContent className="p-6">
          <BookTable books={books} onDelete={handleDelete} onEdit={editBook} />
        </CardContent>
      </Card>
    </div>
  )
}

